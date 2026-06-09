import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import MainLayout from "../../components/Layout/MainLayout";
import BRSPanel from "../../components/Reports/BRSPanel";
import { fetchBanks } from "../../api/banks";
import { fetchBankAccountMapping } from "../../api/bankBalances";
import {
  fetchStandingInstructions,
  createStandingInstruction,
  deleteStandingInstruction,
} from "../../api/standingInstructions";
import api from "../../api/axios";
import {
  FileBarChart2,
  Download,
  Search,
  Database,
  Building2,
  ClipboardList,
  LayoutList,
  Loader2,
  Receipt,
  Calendar,
  Filter,
  User,
  Wallet,
  FolderOpen,
  FileText,
  ArrowDown,
  ArrowUp,
  Landmark,
  ArrowUpDown,
  Trash2,
} from "lucide-react";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
/** NCHL QR payments ledger — Details / Summary variants */
const NCHL_BANK_CODE = "QRNCHL";
const DEFAULT_START = "2025-07-17";
const DEFAULT_END = new Date().toISOString().split("T")[0];
const DEFAULT_COMPANY_NAME = import.meta.env.VITE_COMPANY_NAME || "Company";

/** Bank Stat / Reports accent — matches design reference */
const RP = {
  purple: "#5E48D9",
  purpleSoft: "rgba(94, 72, 217, 0.12)",
};

const createEmptyBRSState = () => ({
  bankCredit: [],
  bankDebit: [],
  coreCredit: [],
  coreDebit: [],
});

const createEmptyEndBalances = () => ({
  bankBalance: 0,
  coreBalance: 0,
});

const DATE_FIELDS = [
  "transactiondate",
  "transaction_date",
  "date",
  "txn_date",
  "valuedate",
  "valuedatecore",
];
const BRANCH_FIELDS = ["branch", "branchname", "branch_name", "bankbranch"];
const BANK_FIELDS = ["bankcode", "bank_code", "bank", "bankname", "bank_name"];
const VOUCHER_FIELDS = [
  "voucherno",
  "voucher_no",
  "vouchernumber",
  "voucher",
  "documentno",
];
const REMARK_FIELDS = [
  "bankremarks",
  "coreremarks",
  "remarks",
  "ledgerremarks",
  "ledgerremarksnarration",
  "narration",
  "description",
  "narrationremarks",
  "remark",
  "particulars",
  "details",
  "transactionremarks",
  "txnremarks",
  "note",
  "notes",
  "memo",
  "reference",
  "transactiondescription",
  "txndescription",
];
const DEBIT_FIELDS = [
  "debit",
  "debitamount",
  "dramount",
  "dr_amount",
  "coredebit",
  "bankdebit",
];
const CREDIT_FIELDS = [
  "credit",
  "creditamount",
  "cramount",
  "cr_amount",
  "corecredit",
  "bankcredit",
];

const toLowerKeyMap = (row = {}) => {
  return Object.keys(row).reduce((acc, key) => {
    acc[key.toLowerCase()] = row[key];
    return acc;
  }, {});
};

const blankIfNullishString = (value) => {
  if (value === null || value === undefined) return "";
  const s = String(value).trim();
  if (!s) return "";
  return s.toLowerCase() === "null" ? "" : s;
};

const pickValue = (map, fields) => {
  for (const field of fields) {
    const target = field.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(map, target)) {
      return map[target];
    }
  }
  return null;
};

const sanitizeDate = (value) => {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString().split("T")[0];
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    return trimmed.includes("T") ? trimmed.split("T")[0] : trimmed.slice(0, 10);
  }
  return value;
};

const toNumericAmount = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/,/g, "");
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  }
  return 0;
};

const BALANCE_FIELDS = [
  "balance",
  "runningbalance",
  "running_balance",
  "closingbalance",
  "bal",
  "ledgerbalance",
  "bankbalance",
];

const CHEQUE_NO_FIELDS = [
  "chequeno",
  "cheque_no",
  "chequenumber",
  "cheque_number",
  "chqno",
  "chq_no",
  "instrumentno",
  "instrument_no",
  "chq_number",
  "checkno",
  "check_no",
];
const STORE_LABEL_FIELDS = ["storelabel", "store_label", "store", "storename"];

const BANK_TXN_DETAIL_COLUMN_KEYS = [
  "TransactionDate",
  "Valuedate",
  "description",
  "debit",
  "credit",
  "balance",
  "chequeNo",
];

const BANK_TXN_DETAIL_HEADER_LABELS = {
  TransactionDate: "Transaction Date",
  Valuedate: "Value Date",
  description: "Description",
  debit: "Debit",
  credit: "Credit",
  balance: "Balance",
  chequeNo: "Cheque No",
};

/** Fluid columns: equal-ish date + amount + cheque tracks; description grows with viewport */
const BANK_TXN_GRID_TEMPLATE =
  "minmax(4.5rem,1fr) minmax(4.5rem,1fr) minmax(8rem,2.4fr) minmax(3.5rem,1fr) minmax(3.5rem,1fr) minmax(3.5rem,1fr) minmax(4rem,1fr)";

const extractBankTxnDetailRows = (res) => {
  const body = res?.data;
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.data)) return body.data;
  if (body && Array.isArray(body.records)) return body.records;
  if (body && Array.isArray(body.results)) return body.results;
  return [];
};

const extractDailyReportBalanceRows = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.data?.results)) return payload.data.results;
  if (Array.isArray(payload?.data?.records)) return payload.data.records;
  if (Array.isArray(payload?.records)) return payload.records;
  if (Array.isArray(payload?.results)) return payload.results;
  if (typeof payload === "object") {
    const maybeRow =
      payload?.data && typeof payload.data === "object"
        ? payload.data
        : payload;
    if (
      maybeRow &&
      (Object.prototype.hasOwnProperty.call(
        maybeRow,
        "systemcalculatedbankbalance",
      ) ||
        Object.prototype.hasOwnProperty.call(
          maybeRow,
          "SystemCalculatedBankBalance",
        ) ||
        Object.prototype.hasOwnProperty.call(
          maybeRow,
          "systemCalculatedBankBalance",
        ))
    ) {
      return [maybeRow];
    }
  }
  return [];
};

const extractOpeningBalanceCandidates = (node) => {
  const out = [];
  const walk = (x, depth) => {
    if (depth > 6 || x == null) return;
    if (Array.isArray(x)) {
      x.forEach((v) => walk(v, depth + 1));
      return;
    }
    if (typeof x !== "object") return;

    for (const [k, v] of Object.entries(x)) {
      if (typeof k === "string") {
        const normalized = k
          .trim()
          .toLowerCase()
          .replace(/[^a-z]/g, "");
        if (
          normalized === "systemcalculatedbankbalance" ||
          normalized === "openingbalance"
        ) {
          out.push(v);
          continue;
        }
      }
      walk(v, depth + 1);
    }
  };
  walk(node, 0);
  return out;
};

const parseSystemCalculatedOpeningBalance = (payload) => {
  const direct = extractDailyReportBalanceRows(payload);
  const candidates = direct.length
    ? direct.flatMap((row) => extractOpeningBalanceCandidates(row))
    : extractOpeningBalanceCandidates(payload);

  if (!candidates.length) return null;
  const total = candidates.reduce((acc, raw) => {
    const v = toNumericAmount(raw);
    return acc + (Number.isFinite(v) ? v : 0);
  }, 0);
  return Number.isFinite(total) ? total : null;
};

const normalizeBankTxnDetailRow = (row) => {
  const map = toLowerKeyMap(row);
  const txDate = sanitizeDate(
    pickValue(map, ["transactiondate", "transaction_date", "txn_date", "date"]),
  );
  const valueDate = sanitizeDate(
    pickValue(map, ["valuedate", "value_date", "valuedatecore"]),
  );
  const chequeRaw = pickValue(map, CHEQUE_NO_FIELDS);
  const chequeNo = blankIfNullishString(chequeRaw);
  const description = pickValue(map, [
    "description",
    "narration",
    "narrationremarks",
    "remarks",
    "bankremarks",
  ]);
  const debit = toNumericAmount(pickValue(map, DEBIT_FIELDS));
  const credit = toNumericAmount(pickValue(map, CREDIT_FIELDS));
  const balance = toNumericAmount(pickValue(map, BALANCE_FIELDS));

  return {
    TransactionDate: txDate || "",
    Valuedate: valueDate || "",
    description: description != null ? String(description) : "",
    debit,
    credit,
    balance,
    chequeNo,
  };
};

const enrichBankLedgerRowWithChequeno = (row) => {
  const map = toLowerKeyMap(row);
  const bankCode = String(pickValue(map, BANK_FIELDS) || "").toUpperCase();
  const chequeRaw = pickValue(map, CHEQUE_NO_FIELDS);
  const storeLabelRaw =
    bankCode === NCHL_BANK_CODE ? pickValue(map, STORE_LABEL_FIELDS) : null;
  const cheque = blankIfNullishString(chequeRaw ?? storeLabelRaw);
  return { ...row, Chequeno: cheque };
};

/** Branch label for Core ledger rows across API naming variants */
const coreRowBranchDisplay = (row = {}) => {
  const explicit =
    row.BranchName ?? row.branchName ?? row.branchname ?? row.Branchname;
  if (explicit != null && String(explicit).trim() !== "")
    return String(explicit).trim();
  const map = toLowerKeyMap(row);
  const b = pickValue(map, BRANCH_FIELDS);
  return b != null ? String(b).trim() : "";
};

const ledgerCompareChequeKey = (a, b, dir) => {
  const mult = dir === "asc" ? 1 : -1;
  const sa = String(a ?? "").trim();
  const sb = String(b ?? "").trim();
  if (!sa && !sb) return 0;
  if (!sa) return mult;
  if (!sb) return -mult;
  const na = parseInt(sa.replace(/\D/g, ""), 10);
  const nb = parseInt(sb.replace(/\D/g, ""), 10);
  if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb)
    return (na - nb) * mult;
  return sa.localeCompare(sb, undefined, { numeric: true }) * mult;
};

const groupBankLedgerByChequeno = (rows = []) => {
  const map = new Map();
  for (const row of rows) {
    const chq = blankIfNullishString(row?.Chequeno);
    const key = chq || "__NO_CHEQUE__";
    let agg = map.get(key);
    if (!agg) {
      agg = {
        Chequeno: chq || "—",
        BankCode: "",
        BranchName: "",
        debit: 0,
        credit: 0,
        __txnCount: 0,
      };
      map.set(key, agg);
    }
    if (!agg.BankCode) {
      const lower = toLowerKeyMap(row);
      const bc = pickValue(lower, BANK_FIELDS);
      agg.BankCode = bc != null ? String(bc).trim() : "";
    }
    const lower = toLowerKeyMap(row);
    const branch = blankIfNullishString(pickValue(lower, BRANCH_FIELDS));
    if (branch) {
      if (!agg.BranchName) agg.BranchName = branch;
      else if (agg.BranchName !== branch) agg.BranchName = "Multiple";
    }
    const debit = toNumericAmount(pickValue(lower, DEBIT_FIELDS));
    const credit = toNumericAmount(pickValue(lower, CREDIT_FIELDS));
    agg.debit += debit;
    agg.credit += credit;
    agg.__txnCount += 1;
  }
  return Array.from(map.values());
};

const groupCoreLedgerByBranch = (rows = []) => {
  const map = new Map();
  for (const row of rows) {
    const branch = coreRowBranchDisplay(row) || "(No branch)";
    let agg = map.get(branch);
    if (!agg) {
      agg = {
        BankCode: "",
        BranchName: branch,
        DrAmount: 0,
        CrAmount: 0,
        __txnCount: 0,
      };
      map.set(branch, agg);
    }
    const lower = toLowerKeyMap(row);
    const bankCode = blankIfNullishString(pickValue(lower, BANK_FIELDS));
    if (bankCode) {
      if (!agg.BankCode) agg.BankCode = bankCode;
      else if (agg.BankCode !== bankCode) agg.BankCode = "Multiple";
    }
    agg.DrAmount += toNumericAmount(
      row?.DrAmount ?? row?.DRAMOUNT ?? row?.drAmount ?? row?.debit,
    );
    agg.CrAmount += toNumericAmount(
      row?.CrAmount ?? row?.CRAMOUNT ?? row?.crAmount ?? row?.credit,
    );
    agg.__txnCount += 1;
  }
  return Array.from(map.values());
};

const ledgerNormKey = (key) =>
  String(key)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const buildBankUnreconciledColumns = (keys) => {
  const allowed = new Set([
    "sn",
    "no",
    "sno",
    "transactiondate",
    "narrationremarks",
    "description",
    "dramount",
    "cramount",
    "debit",
    "credit",
    "bankcode",
    "chequeno",
  ]);
  const filtered = keys.filter((key) => allowed.has(ledgerNormKey(key)));
  const deduped = [];
  const seen = new Set();
  for (const k of filtered) {
    const n = ledgerNormKey(k);
    if (seen.has(n)) continue;
    seen.add(n);
    deduped.push(k);
  }
  const withCheque = deduped.some((k) => ledgerNormKey(k) === "chequeno")
    ? deduped
    : [...deduped, "Chequeno"];
  const order = [
    "sn",
    "no",
    "sno",
    "transactiondate",
    "chequeno",
    "description",
    "narrationremarks",
    "debit",
    "dramount",
    "credit",
    "cramount",
    "bankcode",
    "bankaccountno",
  ];
  const rank = (name) => {
    const n = ledgerNormKey(name);
    const i = order.indexOf(n);
    return i === -1 ? 999 : i;
  };
  return [...withCheque].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    return String(a).localeCompare(String(b));
  });
};

const buildCoreUnreconciledColumns = (keys) => {
  const allowed = new Set([
    "sn",
    "no",
    "sno",
    "transactiondate",
    "branchname",
    "branch",
    "narrationremarks",
    "description",
    "dramount",
    "debit",
    "cramount",
    "credit",
    "bankcode",
    "voucherno",
    "approvalstatus",
  ]);
  const filtered = keys.filter((key) => {
    const n = ledgerNormKey(key);
    if (n === "reconvalue" || n === "reconflag") return false;
    return allowed.has(n);
  });
  const hasBranchCol = filtered.some((k) => {
    const n = ledgerNormKey(k);
    return n === "branchname" || n === "branch";
  });
  const withBranch = hasBranchCol ? filtered : [...filtered, "BranchName"];
  const order = [
    "sn",
    "no",
    "sno",
    "transactiondate",
    "branchname",
    "branch",
    "description",
    "narrationremarks",
    "debit",
    "dramount",
    "credit",
    "cramount",
    "bankcode",
    "bankaccountno",
    "voucherno",
    "approvalstatus",
  ];
  const rank = (name) => {
    const n = ledgerNormKey(name);
    const i = order.indexOf(n);
    return i === -1 ? 999 : i;
  };
  return [...withBranch].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    return String(a).localeCompare(String(b));
  });
};

const normalizeRowsForBRS = (rows = []) => {
  return rows.map((row) => {
    const map = toLowerKeyMap(row);
    const date = sanitizeDate(pickValue(map, DATE_FIELDS));
    const branch = pickValue(map, BRANCH_FIELDS);
    const bankCode = pickValue(map, BANK_FIELDS);
    const voucher = pickValue(map, VOUCHER_FIELDS);
    const remarks = pickValue(map, REMARK_FIELDS);
    const debit = toNumericAmount(pickValue(map, DEBIT_FIELDS));
    const credit = toNumericAmount(pickValue(map, CREDIT_FIELDS));

    return {
      date: date || "",
      branch: branch ? String(branch) : "",
      bankCode: bankCode ? String(bankCode) : "",
      voucher: voucher ? String(voucher) : "",
      remarks: remarks ? String(remarks) : "",
      debit,
      credit,
    };
  });
};

const normalizeUnreconRow = (row = {}) => {
  const map = toLowerKeyMap(row);
  const voucher = pickValue(map, VOUCHER_FIELDS);
  const debit = toNumericAmount(pickValue(map, DEBIT_FIELDS));
  const credit = toNumericAmount(pickValue(map, CREDIT_FIELDS));
  return {
    voucher: voucher ? String(voucher) : "",
    debit,
    credit,
  };
};

const CORE_STAT_COLUMNS = [
  "TransactionDate",
  "BranchName",
  "LedgerNo",
  "BankCode",
  "SubledgerNo",
  "VoucherNo",
  "DrAmount",
  "CrAmount",
];

const CORE_STAT_GRID_TEMPLATE =
  "minmax(7rem,1.2fr) minmax(7rem,1.4fr) minmax(5rem,0.9fr) minmax(5rem,0.9fr) minmax(7rem,1.1fr) minmax(8rem,1.2fr) minmax(6rem,1fr) minmax(6rem,1fr)";

const normalizeCoreStatRow = (row = {}) => {
  const tx =
    row?.TransactionDate != null
      ? String(row.TransactionDate).split("T")[0]
      : "";
  return {
    TransactionDate: tx,
    BranchName: row?.BranchName ?? "",
    LedgerNo: row?.LedgerNo ?? "",
    BankCode: row?.BankCode ?? "",
    SubledgerNo: row?.SubledgerNo ?? "",
    VoucherNo: row?.VoucherNo ?? "",
    DrAmount: toNumericAmount(row?.DrAmount),
    CrAmount: toNumericAmount(row?.CrAmount),
  };
};

export default function Reports() {
  const location = useLocation();

  // ── Parse URL search params for auto-filter (e.g. ?bank_code=QRNCHL&recon_value=0)
  const urlParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const urlBankCode = urlParams.get("bank_code") || null;
  const urlReconValue = urlParams.get("recon_value");
  const urlReconValueNum =
    urlReconValue !== null && urlReconValue !== ""
      ? Number(urlReconValue)
      : null;

  const [reportType, setReportType] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "bank") return "bank";
    if (tab === "core") return "core";
    if (tab === "brs") return "brs";
    if (tab === "coreStat") return "coreStat";
    // fallback to path-based detection
    const path = location.pathname.toLowerCase();
    if (path.includes("core-stat")) return "coreStat";
    if (path.includes("core")) return "core";
    if (path.includes("brs")) return "brs";
    if (path.includes("standing")) return "standing";
    if (path.includes("bank") && !path.includes("bank-txn")) return "bank";
    return "coreStat";
  });

  const [data, setData] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [brsLoading, setBrsLoading] = useState(false);
  const [brsError, setBrsError] = useState("");
  const [brsData, setBrsData] = useState(createEmptyBRSState);
  const [brsEndBalances, setBrsEndBalances] = useState(createEmptyEndBalances);
  const [siForm, setSiForm] = useState({ bank_code: "", message: "" });
  const [siSubmitting, setSiSubmitting] = useState(false);
  const [siError, setSiError] = useState("");
  const [bankStatOpeningBalance, setBankStatOpeningBalance] = useState(null);
  const [bankStatOpeningLoading, setBankStatOpeningLoading] = useState(false);
  const [bankStatAccountNo, setBankStatAccountNo] = useState("");
  const [coreStatData, setCoreStatData] = useState([]);
  const [coreStatLoading, setCoreStatLoading] = useState(false);
  const [coreStatError, setCoreStatError] = useState("");
  const [coreStatAccountNo, setCoreStatAccountNo] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const [esExcess, setEsExcess] = useState(0);
  const [esShort, setEsShort] = useState(0);

  const [deletingRowId, setDeletingRowId] = useState(null);

  // ── Initialize filters from URL params if present, otherwise use defaults
  const [filters, setFilters] = useState(() => ({
    recon_value: urlReconValueNum !== null ? urlReconValueNum : 0,
    bank_code: urlBankCode || "all",
    start_date: DEFAULT_START,
    end_date: DEFAULT_END,
  }));

  /** NCHL (QRNCHL) bank unreconciled: Details vs Summary-by-cheque */
  const [bankNchlReportVariant, setBankNchlReportVariant] = useState("details");
  const [bankChequeSortDir, setBankChequeSortDir] = useState("asc");
  const [bankTxnCountSortDir, setBankTxnCountSortDir] = useState("none");
  const [selectedBankSummaryCheque, setSelectedBankSummaryCheque] =
    useState("");

  /** Core unreconciled: Details vs summarized by branch */
  const [coreLedgerVariant, setCoreLedgerVariant] = useState("details");
  const [coreDetailBranchSortDir, setCoreDetailBranchSortDir] =
    useState("none");
  const [coreDetailTxnDateSortDir, setCoreDetailTxnDateSortDir] =
    useState("none");
  const [coreSummarySortField, setCoreSummarySortField] = useState("branch");
  const [coreSummarySortDir, setCoreSummarySortDir] = useState("asc");

  const [bankDateSortDir, setBankDateSortDir] = useState("none"); // 'none' | 'asc' | 'desc'
  const [descriptionSearch, setDescriptionSearch] = useState("");

  const token = localStorage.getItem("access_token");
  const isBRSView = reportType === "brs";
  const isStandingInstructionView = reportType === "standing";
  const isBankTxnDetailView = reportType === "bankTxnDetail";
  const primaryLoading = isBRSView ? brsLoading : loading;

  useEffect(() => {
    if (urlBankCode || urlReconValueNum !== null) {
      setFilters((prev) => ({
        ...prev,
        ...(urlBankCode ? { bank_code: urlBankCode } : {}),
        ...(urlReconValueNum !== null ? { recon_value: urlReconValueNum } : {}),
      }));
    }
  }, [urlBankCode, urlReconValueNum]);

  const fetchBankStatOpeningBalance = useCallback(
    async ({ bankCode, startDate, accountNumber }) => {
      const selectedBankCode = String(bankCode || "").trim();
      const startD = String(startDate || "").slice(0, 10);
      if (
        !selectedBankCode ||
        selectedBankCode.toLowerCase() === "all" ||
        !startD
      ) {
        setBankStatOpeningBalance(null);
        setBankStatOpeningLoading(false);
        return;
      }

      try {
        setBankStatOpeningLoading(true);
        const requestParams = {
          start_date: startD,
          end_date: startD,
          bank_code: selectedBankCode,
          account_number: String(accountNumber || "").trim(),
        };
        const res = await api.get("/daily-report-balance/", {
          params: requestParams,
        });
        const rows = extractDailyReportBalanceRows(res?.data);
        const first = rows?.[0] || {};
        const raw = first?.systemcalculatedbankbalance;
        const opening = toNumericAmount(raw);
        setBankStatOpeningBalance(Number.isFinite(opening) ? opening : null);
      } catch (e) {
        setBankStatOpeningBalance(null);
      } finally {
        setBankStatOpeningLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    const params = new URLSearchParams(location.search);
    const tab = params.get("tab");

    // If a tab param is present, it takes priority
    if (tab === "bank") {
      setReportType("bank");
      return;
    }
    if (tab === "core") {
      setReportType("core");
      return;
    }
    if (tab === "brs") {
      setReportType("brs");
      return;
    }
    if (tab === "coreStat") {
      setReportType("coreStat");
      return;
    }
    if (tab === "bankTxnDetail") {
      setReportType("bankTxnDetail");
      return;
    }
    if (tab === "standing") {
      setReportType("standing");
      return;
    }

    if (path.includes("core-stat")) {
      setReportType("coreStat");
      return;
    }
    const type = path.includes("core")
      ? "core"
      : path.includes("brs")
        ? "brs"
        : path.includes("standing")
          ? "standing"
          : path.includes("bank") && !path.includes("bank-txn")
            ? "bank"
            : "coreStat";
    setReportType(type);
  }, [location.pathname, location.search]);

  useEffect(() => {
    async function loadBanks() {
      try {
        const bankList = await fetchBanks();
        setBanks(bankList);
      } catch (err) {
        setBanks([]);
      }
    }
    loadBanks();
  }, []);

  const normalizeCoreData = (rows) =>
    rows.map((r) => ({
      ...r,
      TransactionDate:
        typeof r.TransactionDate === "string"
          ? r.TransactionDate.split("T")[0]
          : r.TransactionDate,
    }));

  const fetchESTotals = useCallback(async () => {
    try {
      const params = { filter: "core", recon_value: -1 };

      if (filters.bank_code && filters.bank_code !== "all") {
        params.bank_code = filters.bank_code;
      }
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;

      const res = await api
        .get("/unrecon-list/", { params })
        .catch(() => ({ data: { data: { core: [] } } }));

      const coreRows = Array.isArray(res?.data?.data?.core)
        ? res.data.data.core
        : [];

      const esRows = coreRows.filter((r) =>
        String(r?.voucherno ?? r?.VoucherNo ?? "")
          .toUpperCase()
          .startsWith("ES"),
      );

      const totalExcess = esRows.reduce(
        (sum, r) => sum + (Number(r.dramount ?? r.DrAmount ?? 0) || 0),
        0,
      );
      const totalShort = esRows.reduce(
        (sum, r) => sum + (Number(r.cramount ?? r.CrAmount ?? 0) || 0),
        0,
      );

      setEsExcess(totalExcess);
      setEsShort(totalShort);
    } catch (err) {
      setEsExcess(0);
      setEsShort(0);
    }
  }, [filters.bank_code, filters.start_date, filters.end_date]);

  const fetchBRSBreakdown = useCallback(async () => {
    if (!token) {
      return;
    }
    setBrsLoading(true);
    setBrsError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const params = { ...filters, recon_value: 0 };
      const endDateParams = {
        start_date: filters.start_date,
        end_date: filters.end_date,
        bank_code: filters.bank_code === "all" ? undefined : filters.bank_code,
      };
      const [bankRes, coreRes] = await Promise.all([
        axios.get(`${BASE_URL}/bank-txn-detail`, { params, headers }),
        axios.get(`${BASE_URL}/core-txn-detail`, { params, headers }),
      ]);

      let endBalances = createEmptyEndBalances();
      try {
        let endRes;
        try {
          endRes = await api.get("/daily-report-balance/", {
            params: endDateParams,
          });
        } catch (innerErr) {
          endRes = await axios.get(`${BASE_URL}/daily-report-balance/`, {
            params: endDateParams,
            headers,
          });
        }
        const endRows = endRes?.data?.data || [];
        const normalizedRows = endRows.map((row) => {
          const rawDate = row?.Date || row?.date || row?.balance_date;
          const date = rawDate ? String(rawDate).slice(0, 10) : "";
          return { ...row, __date: date };
        });
        const bankFilter =
          filters.bank_code === "all"
            ? ""
            : String(filters.bank_code).toLowerCase();
        const filteredRows = bankFilter
          ? normalizedRows.filter((row) => {
              const rowBank = String(
                row?.Bank || row?.bank_code || row?.bankcode || "",
              ).toLowerCase();
              return rowBank === bankFilter;
            })
          : normalizedRows;
        const targetDate = filters.end_date
          ? String(filters.end_date).slice(0, 10)
          : "";
        const targetRows = targetDate
          ? filteredRows.filter((row) => row.__date === targetDate)
          : [];
        const latestDate = filteredRows.reduce((latest, row) => {
          if (!row.__date) return latest;
          if (!latest) return row.__date;
          return row.__date > latest ? row.__date : latest;
        }, "");
        const latestRows = latestDate
          ? filteredRows.filter((row) => row.__date === latestDate)
          : [];
        const rowsForBalance = targetRows.length > 0 ? targetRows : latestRows;
        endBalances = rowsForBalance.reduce((acc, row) => {
          const bankValue = Number(
            row?.["Bank (API)"] ?? row?.bank_balance ?? 0,
          );
          const coreValue = Number(
            row?.["Core (API)"] ?? row?.core_balance ?? 0,
          );
          return {
            bankBalance:
              acc.bankBalance + (Number.isFinite(bankValue) ? bankValue : 0),
            coreBalance:
              acc.coreBalance + (Number.isFinite(coreValue) ? coreValue : 0),
          };
        }, createEmptyEndBalances());
      } catch (err) {
        endBalances = createEmptyEndBalances();
      }

      const bankRows = normalizeRowsForBRS(bankRes?.data?.data || []);
      const coreRows = normalizeRowsForBRS(coreRes?.data?.data || []);

      setBrsData({
        bankCredit: bankRows.filter((row) => row.credit > 0),
        bankDebit: bankRows.filter((row) => row.debit > 0),
        coreCredit: coreRows.filter((row) => row.credit > 0),
        coreDebit: coreRows.filter((row) => row.debit > 0),
      });
      setBrsEndBalances(endBalances);

      fetchESTotals();
    } catch (err) {
      setBrsError("Unable to load BRS data. Please try again.");
      setBrsData(createEmptyBRSState());
      setBrsEndBalances(createEmptyEndBalances());
    } finally {
      setBrsLoading(false);
    }
  }, [filters, token, fetchESTotals]);

  const fetchCoreStat = useCallback(async () => {
    const selectedBankCode = String(filters.bank_code || "").toLowerCase();
    if (!token) return;
    if (!selectedBankCode || selectedBankCode === "all") {
      setCoreStatData([]);
      setCoreStatError("");
      setCoreStatAccountNo("");
      return;
    }
    setCoreStatLoading(true);
    setCoreStatError("");
    try {
      const params = {
        recon_value: -1,
        ...(filters.bank_code &&
        String(filters.bank_code).toLowerCase() !== "all"
          ? { bank_code: filters.bank_code }
          : {}),
        start_date: filters.start_date,
        end_date: filters.end_date,
      };
      const res = await api.get("/core-txn-detail", { params });
      const rows = res?.data?.data || [];
      const list = Array.isArray(rows) ? rows : [];
      const firstRow = list?.[0] || {};
      const acct =
        firstRow?.BankAccountNo ??
        firstRow?.bankaccountno ??
        firstRow?.bank_account_no ??
        firstRow?.bankAccountNo ??
        "";
      setCoreStatAccountNo(acct ? String(acct).trim() : "");
      setCoreStatData(list.map(normalizeCoreStatRow));
    } catch (e) {
      setCoreStatData([]);
      setCoreStatError("Unable to load Core Stat. Please try again.");
      setCoreStatAccountNo("");
    } finally {
      setCoreStatLoading(false);
    }
  }, [filters, token]);

  const fetchData = async () => {
    if (!token) return alert("Please login again");
    if (reportType === "coreStat") {
      fetchCoreStat();
      return;
    }
    if (reportType === "standing") {
      setLoading(true);
      try {
        const rows = await fetchStandingInstructions(
          filters.bank_code !== "all" ? filters.bank_code : undefined,
        );
        setData(rows);
      } catch (err) {
        setData([]);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (reportType === "brs") {
      fetchBRSBreakdown();
      return;
    }
    if (reportType === "bankTxnDetail") {
      setLoading(true);
      try {
        const selectedBankCode = String(filters.bank_code || "").toLowerCase();
        if (!selectedBankCode || selectedBankCode === "all") {
          setData([]);
          setBankStatOpeningBalance(null);
          return;
        }
        const params = {
          recon_value: -1,
          bank_code:
            filters.bank_code &&
            String(filters.bank_code).toLowerCase() !== "all"
              ? filters.bank_code
              : "all",
          start_date: filters.start_date,
          end_date: filters.end_date,
        };
        const res = await api.get("/bank-txn-detail", { params });
        const rows = extractBankTxnDetailRows(res);
        setData(rows.map(normalizeBankTxnDetailRow));

        await fetchBankStatOpeningBalance({
          bankCode: filters.bank_code,
          startDate: filters.start_date,
          accountNumber: "",
        });
      } catch (err) {
        setData([]);
      } finally {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      const endpoint =
        reportType === "bank" ? "/bank-txn-detail" : "/core-txn-detail";
      const res = await axios.get(`${BASE_URL}${endpoint}`, {
        params: filters,
        headers: { Authorization: `Bearer ${token}` },
      });
      const rows = res?.data?.data || [];
      if (reportType === "bank") {
        setData(rows.map(enrichBankLedgerRowWithChequeno));
      } else {
        const norm = normalizeCoreData(rows).map((r) => ({
          ...r,
          BranchName: coreRowBranchDisplay(r),
        }));
        setData(norm);
      }
    } catch (err) {
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setData([]);
    setHasSearched(false);
    setBankStatOpeningBalance(null);
    setBankStatAccountNo("");
    setLoading(false);
    setCoreStatData([]);
    setCoreStatAccountNo("");
    setCoreStatError("");
    setCoreStatLoading(false);
    setBrsData(createEmptyBRSState());
    setBrsEndBalances(createEmptyEndBalances());
    setBrsError("");
    setEsExcess(0);
    setEsShort(0);
    setBankTxnCountSortDir("none");
    setSelectedBankSummaryCheque("");
    setBankDateSortDir("none");
    setCoreDetailTxnDateSortDir("none");
    setDescriptionSearch("");
    // Restore URL params if present — don't wipe them on tab switch
    setFilters((prev) => ({
      ...prev,
      ...(urlBankCode ? { bank_code: urlBankCode } : {}),
      ...(urlReconValueNum !== null ? { recon_value: urlReconValueNum } : {}),
    }));
  }, [reportType]);

  useEffect(() => {
    if (reportType === "brs") {
      fetchESTotals();
    }
  }, [reportType, fetchESTotals]);

  useEffect(() => {
    if (reportType !== "bankTxnDetail") return;
    const selectedBankCode = String(filters.bank_code || "").toLowerCase();
    if (!selectedBankCode || selectedBankCode === "all") {
      setData([]);
      setBankStatOpeningBalance(null);
      setBankStatAccountNo("");
    }
  }, [reportType, filters.bank_code]);

  useEffect(() => {
    if (reportType !== "coreStat") return;
    const selectedBankCode = String(filters.bank_code || "").toLowerCase();
    if (!selectedBankCode || selectedBankCode === "all") {
      setCoreStatData([]);
      setCoreStatError("");
      return;
    }
    fetchCoreStat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportType, filters.bank_code]);

  useEffect(() => {
    if (reportType !== "bankTxnDetail") return;
    const selectedBankCode = String(filters.bank_code || "").toLowerCase();
    if (!selectedBankCode || selectedBankCode === "all") {
      setBankStatAccountNo("");
      return;
    }
    (async () => {
      try {
        const list = await fetchBankAccountMapping(filters.bank_code);
        const firstRow = (list || [])?.[0] || {};
        const first =
          firstRow?.bankaccountno ??
          firstRow?.BankAccountno ??
          firstRow?.bankAccountNo ??
          firstRow?.bank_account_no ??
          firstRow?.account_number ??
          firstRow?.accountNumber ??
          firstRow?.AccountNumber ??
          "";
        setBankStatAccountNo(first ? String(first).trim() : "");
      } catch (e) {
        setBankStatAccountNo("");
      }
    })();
  }, [reportType, filters.bank_code]);

  useEffect(() => {
    if (reportType !== "bankTxnDetail") return;
    fetchBankStatOpeningBalance({
      bankCode: filters.bank_code,
      startDate: filters.start_date,
      accountNumber: "",
    });
  }, [
    reportType,
    filters.bank_code,
    filters.start_date,
    filters.end_date,
    fetchBankStatOpeningBalance,
    hasSearched,
  ]);

  const deleteRow = async (id) => {
    setDeletingRowId(id);
    try {
      await deleteStandingInstruction(id);
      const rows = await fetchStandingInstructions(
        filters.bank_code !== "all" ? filters.bank_code : undefined,
      );
      setData(rows);
    } catch (err) {
      alert("Unable to delete instruction. Please try again.");
    } finally {
      setDeletingRowId(null);
    }
  };
  const submitStandingInstruction = async () => {
    if (!token) return alert("Please login again");
    setSiError("");

    const bankCode = String(siForm.bank_code || "").trim();
    const message = String(siForm.message || "").trim();
    if (!bankCode) {
      setSiError("Please select a bank code.");
      return;
    }
    if (!message) {
      setSiError("Please enter a standing instruction message.");
      return;
    }

    setSiSubmitting(true);
    try {
      await createStandingInstruction({ bank_code: bankCode, message });
      setSiForm({ bank_code: bankCode, message: "" });
      const rows = await fetchStandingInstructions(filters.bank_code);
      setData(rows);
    } catch (err) {
      setSiError("Unable to save standing instruction. Please try again.");
    } finally {
      setSiSubmitting(false);
    }
  };

  const downloadBankTxnDetailExcel = () => {
    if (data.length === 0) return alert("No data to export");

    const selectedBank = (banks || []).find(
      (b) =>
        String(b?.bankcode || b?.code || "").toLowerCase() ===
        String(filters.bank_code || "").toLowerCase(),
    );
    const bankLabel =
      filters.bank_code && String(filters.bank_code).toLowerCase() !== "all"
        ? String(
            selectedBank?.bankcode ||
              selectedBank?.code ||
              filters.bank_code ||
              "",
          )
        : "All";

    const toMDY = (v) => {
      if (!v) return "";
      const s = String(v).trim().slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const [y, m, d] = s.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        return Number.isNaN(dt.getTime()) ? "" : dt.toLocaleDateString("en-US");
      }
      const dt = new Date(v);
      return Number.isNaN(dt.getTime())
        ? String(v)
        : dt.toLocaleDateString("en-US");
    };

    const numOrZero = (v) => {
      if (v === null || v === undefined || v === "") return 0;
      if (typeof v === "number") return Number.isFinite(v) ? v : 0;
      const n = Number(String(v).replace(/,/g, ""));
      return Number.isFinite(n) ? n : 0;
    };

    const chequeForExcel = (v) => {
      if (v === null || v === undefined) return "";
      const s = String(v).trim();
      return s === "" || s.toLowerCase() === "null" ? "" : s;
    };

    const sheetRows = [];
    sheetRows.push([DEFAULT_COMPANY_NAME]);
    sheetRows.push([]);
    sheetRows.push(["Bank Name", bankLabel]);
    sheetRows.push(["From Date", toMDY(filters.start_date)]);
    sheetRows.push(["To Date", toMDY(filters.end_date)]);
    const debitSum = (data || []).reduce(
      (acc, r) => acc + numOrZero(r?.debit),
      0,
    );
    const creditSum = (data || []).reduce(
      (acc, r) => acc + numOrZero(r?.credit),
      0,
    );
    const diff = debitSum - creditSum;
    const opening = numOrZero(bankStatOpeningBalance);
    const closing = opening + diff;
    sheetRows.push(["Opening Balance", opening]);
    sheetRows.push(["Closing Balance", closing]);
    sheetRows.push([
      "Sno",
      "transactiondate",
      "Value Date",
      "description",
      "debit",
      "credit",
      "balance",
      "chequeno",
    ]);

    data.forEach((r, i) => {
      sheetRows.push([
        i + 1,
        toMDY(r.TransactionDate),
        toMDY(r.Valuedate),
        r.description != null ? String(r.description) : "",
        numOrZero(r.debit),
        numOrZero(r.credit),
        numOrZero(r.balance),
        chequeForExcel(r.chequeNo),
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    const lastCol = 7;
    ws["!cols"] = [
      { wch: 6 },
      { wch: 12 },
      { wch: 12 },
      { wch: 38 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 18 },
    ];
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } }];

    const range = XLSX.utils.decode_range(ws["!ref"] || "A1");
    const firstDataRow = 8;
    for (let R = Math.max(firstDataRow, range.s.r); R <= range.e.r; R += 1) {
      for (const C of [4, 5, 6]) {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        if (cell && typeof cell.v === "number") {
          cell.t = "n";
          cell.z = "#,##0.00";
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bank Stat");
    const safeBank = String(
      filters.bank_code === "all" ? "all-banks" : filters.bank_code || "bank",
    )
      .replace(/[^\w\-]+/g, "_")
      .slice(0, 40);
    const fileName = `bank_txn_detail_${safeBank}_${(filters.end_date || DEFAULT_END).slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName, { bookType: "xlsx" });
  };

  const downloadBRSExcel = () => {
    const selectedBank = (banks || []).find(
      (b) =>
        String(b?.bankcode || b?.code || "").toLowerCase() ===
        String(filters.bank_code || "").toLowerCase(),
    );
    const shouldShowBankName =
      Boolean(filters?.bank_code) &&
      String(filters.bank_code).toLowerCase() !== "all";
    const bankName = shouldShowBankName
      ? selectedBank?.bankname || selectedBank?.name || ""
      : "";

    const asLocalDate = (yyyyMmDd) => {
      if (!yyyyMmDd) return null;
      const s = String(yyyyMmDd).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
      const [y, m, d] = s.split("-").map((v) => Number(v));
      const dt = new Date(y, m - 1, d);
      return Number.isNaN(dt.getTime()) ? null : dt;
    };

    const startDt = asLocalDate(filters.start_date);
    const endDt = asLocalDate(filters.end_date);
    const monthYear =
      endDt || startDt
        ? (endDt || startDt).toLocaleString("en-US", {
            month: "long",
            year: "numeric",
          })
        : "";
    const generatedOn = new Date().toLocaleString("en-US");

    const headers = [
      "Date",
      "Branch",
      "Bank Code",
      "Voucher No",
      "Remarks",
      "Debit",
      "Credit",
    ];
    const sections = [
      { key: "bankCredit", title: "A. Bank credit (Unreconciled)" },
      { key: "bankDebit", title: "B. Bank debit (Unreconciled)" },
      { key: "coreCredit", title: "C. Core credit (Unreconciled)" },
      { key: "coreDebit", title: "D. Core debit (Unreconciled)" },
    ];

    const toNumber = (value) => {
      if (value === null || value === undefined || value === "") return 0;
      if (typeof value === "number") return Number.isFinite(value) ? value : 0;
      const parsed = Number(String(value).replace(/,/g, ""));
      return Number.isFinite(parsed) ? parsed : 0;
    };

    const sheetRows = [];
    sheetRows.push([DEFAULT_COMPANY_NAME]);
    sheetRows.push(["Bank Reconciliation Statement (BRS)"]);
    sheetRows.push([]);
    if (bankName) sheetRows.push(["Bank", bankName]);
    if (monthYear) sheetRows.push(["Month", monthYear]);
    if (startDt || endDt) {
      sheetRows.push([
        "Period",
        `${filters.start_date || ""}${filters.start_date && filters.end_date ? " to " : ""}${filters.end_date || ""}`.trim(),
      ]);
    }
    sheetRows.push(["Generated On", generatedOn]);
    sheetRows.push([]);

    const endCoreBalance = toNumber(brsEndBalances?.coreBalance);
    const endBankBalance = toNumber(brsEndBalances?.bankBalance);
    const totals = sections.reduce((acc, section) => {
      const rows = Array.isArray(brsData?.[section.key])
        ? brsData[section.key]
        : [];
      const debit = rows.reduce((s, r) => s + toNumber(r?.debit), 0);
      const credit = rows.reduce((s, r) => s + toNumber(r?.credit), 0);
      acc[section.key] = { debit, credit };
      return acc;
    }, {});
    const summaryBankCredit = totals.bankCredit?.credit || 0;
    const summaryBankDebit = totals.bankDebit?.debit || 0;
    const summaryCoreCredit = totals.coreCredit?.credit || 0;
    const summaryCoreDebit = totals.coreDebit?.debit || 0;
    const formulaOne =
      endCoreBalance +
      summaryBankCredit -
      summaryBankDebit +
      summaryCoreCredit -
      summaryCoreDebit;
    const formulaTwo = endBankBalance - formulaOne;

    sheetRows.push(["Summary"]);
    sheetRows.push(["I. Core balance on End Date", endCoreBalance]);
    sheetRows.push(["II. Bank balance on End Date", endBankBalance]);
    sheetRows.push(["A. Bank Credit", summaryBankCredit]);
    sheetRows.push(["B. Bank Debit", summaryBankDebit]);
    sheetRows.push(["C. Core Credit", summaryCoreCredit]);
    sheetRows.push(["D. Core Debit", summaryCoreDebit]);
    sheetRows.push(["I + A - B + C - D", formulaOne]);
    sheetRows.push(["II - (I + A - B + C - D)", formulaTwo]);
    sheetRows.push([]);

    for (const section of sections) {
      const rows = Array.isArray(brsData?.[section.key])
        ? brsData[section.key]
        : [];
      sheetRows.push([section.title]);
      sheetRows.push(headers);

      let totalDebit = 0;
      let totalCredit = 0;
      for (const r of rows) {
        const debit = toNumber(r?.debit);
        const credit = toNumber(r?.credit);
        totalDebit += debit;
        totalCredit += credit;
        sheetRows.push([
          r?.date || "",
          r?.branch || "",
          r?.bankCode || "",
          r?.voucher || "",
          r?.remarks || "",
          debit,
          credit,
        ]);
      }

      sheetRows.push([
        "",
        "",
        "",
        "",
        "Section Total",
        totalDebit,
        totalCredit,
      ]);
      sheetRows.push([]);
    }

    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    ws["!cols"] = [
      { wch: 14 },
      { wch: 22 },
      { wch: 14 },
      { wch: 18 },
      { wch: 48 },
      { wch: 16 },
      { wch: 16 },
    ];
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
    ];

    const range = XLSX.utils.decode_range(ws["!ref"] || "A1:A1");
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        if (!cell) continue;
        if (C === 5 || C === 6) {
          if (typeof cell.v === "number") {
            cell.t = "n";
            cell.z = "#,##0.00";
          }
        }
        if (
          C === 0 &&
          typeof cell.v === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(cell.v)
        ) {
          cell.z = "yyyy-mm-dd";
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "BRS");
    const safeBank = String(
      filters.bank_code === "all" ? "all-banks" : filters.bank_code || "bank",
    )
      .replace(/[^\w\-]+/g, "_")
      .slice(0, 40);
    const fileName = `brs_${safeBank}_${(filters.end_date || DEFAULT_END).slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName, { bookType: "xlsx" });
  };

  const allKeys =
    !isBankTxnDetailView && data.length ? Object.keys(data[0]) : [];

  const EXCLUDED_COLUMNS = [
    "bankdepositdate",
    "banknarration",
    "amountwithdrawfrombank",
    "amountdepositinbank",
  ];

  const nonNullColumns = allKeys.filter((key) => {
    const lowerKey = key.toLowerCase();
    if (EXCLUDED_COLUMNS.includes(lowerKey)) return false;
    return data.some(
      (row) =>
        row?.[key] !== null && row?.[key] !== undefined && row?.[key] !== "",
    );
  });

  const STANDING_INSTRUCTION_COLUMNS = [
    "sn",
    "bank_code",
    "message",
    "created_at",
  ];
  const columns =
    reportType === "coreStat"
      ? CORE_STAT_COLUMNS
      : isBankTxnDetailView
        ? BANK_TXN_DETAIL_COLUMN_KEYS
        : filters.recon_value === 0 && reportType === "bank"
          ? buildBankUnreconciledColumns(nonNullColumns)
          : filters.recon_value === 0 && reportType === "core"
            ? buildCoreUnreconciledColumns(nonNullColumns)
            : nonNullColumns;

  const isNchlUnreconBank =
    reportType === "bank" &&
    filters.recon_value === 0 &&
    String(filters.bank_code || "").toUpperCase() === NCHL_BANK_CODE &&
    !isBankTxnDetailView;

  /** Core Bank/Core ledger grid (excluding Bank Stat drill-down) — both reconciled & unreconciled */
  const isCoreLedgerReport = reportType === "core" && !isBankTxnDetailView;

  const isQrNchlSelected =
    String(filters.bank_code || "").toUpperCase() === NCHL_BANK_CODE;
  const showReportTypeCell = isNchlUnreconBank || reportType === "core";

  const { ledgerTableColumns, ledgerTableRows } = useMemo(() => {
    if (
      isBankTxnDetailView ||
      reportType === "coreStat" ||
      reportType === "brs"
    ) {
      return { ledgerTableColumns: columns, ledgerTableRows: data };
    }

    if (isNchlUnreconBank && bankNchlReportVariant === "summary") {
      let rows = groupBankLedgerByChequeno(data);
      rows.sort((a, b) => {
        if (bankTxnCountSortDir !== "none") {
          const mult = bankTxnCountSortDir === "asc" ? 1 : -1;
          const byTxn = (a.__txnCount - b.__txnCount) * mult;
          if (byTxn !== 0) return byTxn;
        }
        return ledgerCompareChequeKey(
          a.Chequeno,
          b.Chequeno,
          bankChequeSortDir,
        );
      });
      const labelKey = isQrNchlSelected ? "StoreLabel" : "Chequeno";
      const withSn = rows.map((r, idx) => ({
        ...r,
        __sn: idx + 1,
        [labelKey]: r.Chequeno,
      }));
      return {
        ledgerTableColumns: [
          "__sn",
          "BankCode",
          labelKey,
          "debit",
          "credit",
          "__txnCount",
        ],
        ledgerTableRows: withSn,
      };
    }

    if (isNchlUnreconBank && bankNchlReportVariant === "details") {
      const rows = [...data].sort((a, b) =>
        ledgerCompareChequeKey(a.Chequeno, b.Chequeno, bankChequeSortDir),
      );
      return { ledgerTableColumns: columns, ledgerTableRows: rows };
    }

    if (isCoreLedgerReport && coreLedgerVariant === "summarized") {
      let rows = groupCoreLedgerByBranch(data);
      const mult = coreSummarySortDir === "asc" ? 1 : -1;
      rows.sort((a, b) => {
        if (coreSummarySortField === "branch") {
          return (
            String(a.BranchName).localeCompare(
              String(b.BranchName),
              undefined,
              {
                numeric: true,
                sensitivity: "base",
              },
            ) * mult
          );
        }
        const txnA = Number(a.__txnCount) || 0;
        const txnB = Number(b.__txnCount) || 0;
        return (txnA - txnB) * mult;
      });
      const withSn = rows.map((r, idx) => ({ ...r, __sn: idx + 1 }));
      return {
        ledgerTableColumns: [
          "__sn",
          "BankCode",
          "BranchName",
          "DrAmount",
          "CrAmount",
          "__txnCount",
        ],
        ledgerTableRows: withSn,
      };
    }

    if (isCoreLedgerReport && coreLedgerVariant === "details") {
      let rows = [...data];

      if (coreDetailBranchSortDir !== "none") {
        const mult = coreDetailBranchSortDir === "asc" ? 1 : -1;
        rows.sort(
          (a, b) =>
            coreRowBranchDisplay(a).localeCompare(
              coreRowBranchDisplay(b),
              undefined,
              { numeric: true, sensitivity: "base" },
            ) * mult,
        );
      }

      if (coreDetailTxnDateSortDir !== "none") {
        const mult = coreDetailTxnDateSortDir === "asc" ? 1 : -1;
        rows.sort((a, b) => {
          const da = String(
            a?.TransactionDate ??
              a?.transactionDate ??
              a?.transactiondate ??
              "",
          );
          const db = String(
            b?.TransactionDate ??
              b?.transactionDate ??
              b?.transactiondate ??
              "",
          );
          return da.localeCompare(db) * mult;
        });
      }

      return { ledgerTableColumns: columns, ledgerTableRows: rows };
    }

    return { ledgerTableColumns: columns, ledgerTableRows: data };
  }, [
    isBankTxnDetailView,
    reportType,
    columns,
    data,
    isNchlUnreconBank,
    bankNchlReportVariant,
    bankChequeSortDir,
    bankTxnCountSortDir,
    isCoreLedgerReport,
    coreLedgerVariant,
    coreDetailBranchSortDir,
    coreDetailTxnDateSortDir,
    coreSummarySortField,
    coreSummarySortDir,
    isQrNchlSelected,
  ]);

  const displayedLedgerRows = useMemo(() => {
    let rows = ledgerTableRows;

    // 1. Filter by NCHL cheque selection
    if (
      isNchlUnreconBank &&
      bankNchlReportVariant === "details" &&
      selectedBankSummaryCheque
    ) {
      rows = rows.filter(
        (row) =>
          blankIfNullishString(row?.Chequeno) ===
          blankIfNullishString(selectedBankSummaryCheque),
      );
    }

    // 2. Strip timestamps from TransactionDate for Bank reports
    if (reportType === "bank") {
      rows = rows.map((row) => {
        const raw =
          row?.TransactionDate ??
          row?.transactionDate ??
          row?.transactiondate ??
          "";
        const stripped = raw ? String(raw).split("T")[0].slice(0, 10) : raw;
        return {
          ...row,
          TransactionDate: stripped,
          transactionDate: stripped,
          transactiondate: stripped,
        };
      });
    }

    // 3. Description keyword search (Bank reports)
    if (reportType === "bank" && descriptionSearch.trim()) {
      const kw = descriptionSearch.trim().toLowerCase();
      rows = rows.filter((row) => {
        // Search across all remark/description-like fields
        return (
          REMARK_FIELDS.some((field) => {
            const val = row?.[field] ?? row?.[field.toLowerCase()] ?? "";
            return String(val).toLowerCase().includes(kw);
          }) ||
          String(
            row?.narrationremarks ??
              row?.NarrationRemarks ??
              row?.description ??
              row?.Description ??
              "",
          )
            .toLowerCase()
            .includes(kw)
        );
      });
    }

    // 4. Sort by TransactionDate for Bank reports
    if (reportType === "bank" && bankDateSortDir !== "none") {
      const mult = bankDateSortDir === "asc" ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        const da = String(
          a?.TransactionDate ?? a?.transactionDate ?? a?.transactiondate ?? "",
        );
        const db = String(
          b?.TransactionDate ?? b?.transactionDate ?? b?.transactiondate ?? "",
        );
        return da.localeCompare(db) * mult;
      });
    }

    return rows;
  }, [
    isNchlUnreconBank,
    bankNchlReportVariant,
    selectedBankSummaryCheque,
    ledgerTableRows,
    reportType,
    descriptionSearch,
    bankDateSortDir,
  ]);

  const formatBankTxnAmount = (value) => {
    if (value === null || value === undefined || value === "") return "";
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const columnHeaderLabel = (c) => {
    if (isBankTxnDetailView && BANK_TXN_DETAIL_HEADER_LABELS[c]) {
      return BANK_TXN_DETAIL_HEADER_LABELS[c];
    }
    if (c === "__sn") return "S.N.";
    if (c === "__txnCount") return "No. of Transaction";
    if (c === "StoreLabel") return "StoreLabel";
    if (ledgerNormKey(c) === "chequeno")
      return isQrNchlSelected ? "StoreLabel" : "Cheque no";
    return c.replace(/([A-Z])/g, " $1").trim();
  };

  const isLedgerAmountColumnKey = (c) => {
    const n = ledgerNormKey(c);
    return (
      n === "debit" || n === "credit" || n === "dramount" || n === "cramount"
    );
  };
  const isRemarkColumn = (c) => {
    const n = ledgerNormKey(c);
    return (
      n === "narrationremarks" ||
      n === "description" ||
      n === "remarks" ||
      n === "narration" ||
      n === "bankremarks" ||
      n === "coreremarks" ||
      n === "ledgerremarks" ||
      n === "particulars" ||
      n === "details" ||
      n === "transactionremarks" ||
      n === "txnremarks" ||
      n === "memo" ||
      n === "note" ||
      n === "notes" ||
      n === "reconremarks" ||
      n === "corenarration" ||
      n === "corevoucherno"
    );
  };

  const downloadExcel = () => {
    if (!displayedLedgerRows?.length) return alert("No data to export");
    if (reportType === "bankTxnDetail") {
      downloadBankTxnDetailExcel();
      return;
    }
    const headersRow = ledgerTableColumns.map((col) => columnHeaderLabel(col));
    const rowsAoa = displayedLedgerRows.map((row) =>
      ledgerTableColumns.map((col) => {
        const v = row[col];
        if (col === "__txnCount") {
          const n = typeof v === "number" ? v : Number(v);
          return Number.isFinite(n) ? n : (v ?? "");
        }
        if (isLedgerAmountColumnKey(col)) {
          const n =
            typeof v === "number"
              ? v
              : Number(String(v ?? "").replace(/,/g, ""));
          return Number.isFinite(n) ? n : (v ?? "");
        }
        return v ?? "";
      }),
    );
    const worksheet = XLSX.utils.aoa_to_sheet([headersRow, ...rowsAoa]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    const fileName = `${reportType}-report.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const isBankTxnAmountColumn = (c) =>
    isBankTxnDetailView && ["debit", "credit", "balance"].includes(c);

  const bankTxnHeaderMeta = (c) => {
    switch (c) {
      case "TransactionDate":
        return { icon: Calendar, iconClass: "text-blue-600" };
      case "Valuedate":
        return { icon: Calendar, iconClass: "text-blue-600" };
      case "description":
        return { icon: FileText, iconClass: "text-blue-600" };
      case "debit":
        return { icon: ArrowDown, iconClass: "text-emerald-600" };
      case "credit":
        return { icon: ArrowUp, iconClass: "text-rose-500" };
      case "balance":
        return { icon: Landmark, iconClass: "text-blue-600" };
      case "chequeNo":
      case "Chequeno":
        return { icon: Receipt, iconClass: "text-blue-600" };
      default:
        return { icon: null, iconClass: "text-blue-600" };
    }
  };

  const bankTxnGridClass =
    "grid w-full min-w-0 gap-x-2 gap-y-0 sm:gap-x-3 md:gap-x-4 lg:gap-x-5";

  const bankTxnHeaderCellClass = (c) => {
    const base =
      "min-w-0 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-blue-900";
    if (c === "balance") return `${base} justify-end pr-4 sm:pr-6 md:pr-8`;
    if (c === "chequeNo") return `${base} text-left pl-3 sm:pl-4 md:pl-5`;
    if (isBankTxnAmountColumn(c)) return `${base} justify-end`;
    return `${base} justify-start`;
  };

  const bankTxnBodyCellClass = (c) => {
    const base =
      "min-w-0 text-sm font-medium text-slate-600 whitespace-normal break-words";
    if (c === "balance") return `${base} text-right pr-4 sm:pr-6 md:pr-8`;
    if (c === "chequeNo") return `${base} text-left pl-3 sm:pl-4 md:pl-5`;
    if (isBankTxnAmountColumn(c)) return `${base} text-right`;
    return `${base} text-left`;
  };

  const formatFilterDate = (d) => {
    if (!d) return "—";
    const s = String(d).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return String(d);
    const [y, m, dd] = s.split("-").map(Number);
    return new Date(y, m - 1, dd).toLocaleDateString("en-US");
  };

  const formatStatBalance = (v) => {
    if (v === null || v === undefined) return "—";
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const bankStatBankLabel =
    !filters.bank_code || String(filters.bank_code).toLowerCase() === "all"
      ? "—"
      : (() => {
          const b = (banks || []).find(
            (x) =>
              String(x?.bankcode || x?.code || "").toLowerCase() ===
              String(filters.bank_code).toLowerCase(),
          );
          if (b)
            return `${b.bankname || b.name} (${b.bankcode || b.code})`.trim();
          return String(filters.bank_code);
        })();

  const bankStatOpeningOrLoading = () => {
    if ((loading && isBankTxnDetailView) || bankStatOpeningLoading) {
      return (
        <Loader2
          className="h-4 w-4 animate-spin text-indigo-500"
          aria-label="Loading"
        />
      );
    }
    return formatStatBalance(bankStatOpeningBalance);
  };

  const bankStatDebitCreditDiff = useMemo(() => {
    if (!isBankTxnDetailView) return 0;
    const rows = Array.isArray(data) ? data : [];
    const debitSum = rows.reduce((acc, r) => acc + (Number(r?.debit) || 0), 0);
    const creditSum = rows.reduce(
      (acc, r) => acc + (Number(r?.credit) || 0),
      0,
    );
    return debitSum - creditSum;
  }, [data, isBankTxnDetailView]);

  const bankStatClosingBalance = useMemo(() => {
    const opening =
      typeof bankStatOpeningBalance === "number"
        ? bankStatOpeningBalance
        : Number(bankStatOpeningBalance);
    if (!Number.isFinite(opening)) return null;
    const closing = opening + bankStatDebitCreditDiff;
    return Number.isFinite(closing) ? closing : null;
  }, [bankStatOpeningBalance, bankStatDebitCreditDiff]);

  const bankStatClosingOrLoading = () => {
    if ((loading && isBankTxnDetailView) || bankStatOpeningLoading) {
      return (
        <Loader2
          className="h-4 w-4 animate-spin text-indigo-500"
          aria-label="Loading"
        />
      );
    }
    return formatStatBalance(bankStatClosingBalance);
  };
  const standingRows =
    reportType === "standing"
      ? data.filter(
          (r) =>
            filters.bank_code === "all" ||
            String(r.BankCode ?? r.bank_code ?? "").toLowerCase() ===
              String(filters.bank_code).toLowerCase(),
        )
      : [];
  return (
    <MainLayout>
      <div className="flex min-h-0 flex-1 flex-col bg-[#F8FAFC] p-4 font-sans md:p-8">
        {/* --- HEADER --- */}
        <div className="mb-8 flex shrink-0 flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-5">
            <div
              className={`rounded-[1.5rem] border p-4 shadow-sm ${
                reportType === "bankTxnDetail"
                  ? "border-[#5E48D9]/15 bg-[#5E48D9]/[0.08]"
                  : "border-slate-100 bg-white"
              }`}
            >
              <FileBarChart2
                className={`h-8 w-8 ${
                  reportType === "bankTxnDetail" ? "" : "text-indigo-600"
                }`}
                style={
                  reportType === "bankTxnDetail"
                    ? { color: RP.purple }
                    : undefined
                }
              />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                {reportType === "standing" && "stand. Inst."}
                {reportType === "bankTxnDetail" && "Bank Stat"}
                {reportType === "coreStat" && "Core Stat"}
                {reportType === "bank" && "Bank Reports"}
                {reportType === "core" && "Core Reports"}
                {reportType === "brs" && "Bank Reconciliation"}
              </h1>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                {reportType === "standing"
                  ? `Configuration • ${data.length} Records`
                  : reportType === "coreStat"
                    ? "—"
                    : reportType === "brs"
                      ? "Unreconciled snapshot"
                      : `Transaction Ledger • ${displayedLedgerRows.length} Records`}
              </p>
            </div>
          </div>

          {/* TAB SWITCHER */}
          <div className="max-w-full overflow-x-auto scrollbar-hide">
            <div className="flex w-max p-1.5 bg-slate-200/50 rounded-full border border-slate-100">
              <button
                onClick={() => setReportType("coreStat")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black normal-case tracking-widest transition-all whitespace-nowrap ${
                  reportType === "coreStat"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <FileBarChart2 className="w-3.5 h-3.5" />
                Core Stat
              </button>
              <button
                onClick={() => setReportType("bankTxnDetail")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black normal-case tracking-widest transition-all whitespace-nowrap ${
                  reportType === "bankTxnDetail"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                Bank Stat
              </button>
              <button
                onClick={() => setReportType("standing")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black normal-case tracking-widest transition-all whitespace-nowrap ${
                  reportType === "standing"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                stand. Inst.
              </button>
              <button
                onClick={() => setReportType("bank")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  reportType === "bank"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Bank
              </button>
              <button
                onClick={() => setReportType("core")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  reportType === "core"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                Core
              </button>
              <button
                onClick={() => setReportType("brs")}
                className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  reportType === "brs"
                    ? "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-lg shadow-indigo-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                BRS
              </button>
            </div>
          </div>
        </div>

        {/* --- FILTERS --- */}
        {isStandingInstructionView ? (
          <div className="mb-8 shrink-0 space-y-4">
            <div className="rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {" "}
                {/* Bank filter + Search */}
                <div className="md:col-span-5 space-y-2">
                  {" "}
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                    Filter by Bank
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={filters.bank_code}
                      onChange={(e) => {
                        setFilters((prev) => ({
                          ...prev,
                          bank_code: e.target.value,
                        }));
                      }}
                      className="flex-1 bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="all">All Banks</option>
                      {banks?.map((b) => (
                        <option
                          key={b.bankcode || b.code}
                          value={b.bankcode || b.code}
                        >
                          {b.bankname || b.name} ({b.bankcode || b.code})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setLoading(true);
                        fetchStandingInstructions(
                          filters.bank_code !== "all"
                            ? filters.bank_code
                            : undefined,
                        )
                          .then((rows) => setData(rows))
                          .catch(() => setData([]))
                          .finally(() => setLoading(false));
                      }}
                      disabled={loading}
                      className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-indigo-100"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      Search
                    </button>
                  </div>
                </div>
                {/* New instruction bank */}
                <div className="md:col-span-3 space-y-2">
                  {" "}
                  <label className="text-[10px] font-black text-slate-400 tracking-wider ml-1 normal-case">
                    Bank (new instruction)
                  </label>
                  <select
                    value={siForm.bank_code}
                    onChange={(e) =>
                      setSiForm((prev) => ({
                        ...prev,
                        bank_code: e.target.value,
                      }))
                    }
                    className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">Select bank</option>
                    {banks?.map((b) => (
                      <option
                        key={b.bankcode || b.code}
                        value={b.bankcode || b.code}
                      >
                        {b.bankname || b.name} ({b.bankcode || b.code})
                      </option>
                    ))}
                  </select>
                </div>
                {/* Message input */}
                <div className="md:col-span-3 space-y-2">
                  {" "}
                  <label className="text-[10px] font-black text-slate-400 tracking-wider ml-1 normal-case">
                    Standing Instruction
                  </label>
                  <input
                    type="text"
                    value={siForm.message}
                    onChange={(e) =>
                      setSiForm((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                    placeholder="Enter standing instruction..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                  {siError && (
                    <p className="text-xs font-semibold text-rose-600">
                      {siError}
                    </p>
                  )}
                </div>
                {/* Add button */}
                <div className="md:col-span-1 flex justify-end">
                  {" "}
                  <button
                    type="button"
                    onClick={submitStandingInstruction}
                    disabled={siSubmitting}
                    className="w-20 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
                  >
                    {siSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Add"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isBRSView ? (
          <div className="mb-6 shrink-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 items-end">
              <div className="space-y-1 sm:col-span-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) =>
                    setFilters({ ...filters, start_date: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-1 sm:col-span-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.end_date}
                  onChange={(e) =>
                    setFilters({ ...filters, end_date: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-1 sm:col-span-1 xl:col-span-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Bank Code
                </label>
                <select
                  value={filters.bank_code}
                  onChange={(e) =>
                    setFilters({ ...filters, bank_code: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="all">All Banks</option>
                  {banks?.map((b) => (
                    <option
                      key={b.bankcode || b.code}
                      value={b.bankcode || b.code}
                    >
                      {b.bankname || b.name} ({b.bankcode || b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1 invisible">
                  Apply
                </label>
                <div className="flex gap-3">
                  <button
                    onClick={fetchBRSBreakdown}
                    disabled={primaryLoading}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                  >
                    {primaryLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                    Apply Filter
                  </button>
                  <button
                    type="button"
                    onClick={downloadBRSExcel}
                    disabled={primaryLoading}
                    className="p-3 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-all active:scale-95 border border-emerald-100 disabled:opacity-50"
                    title="Download BRS (.xlsx)"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : reportType === "coreStat" ? (
          <div className="mb-6 shrink-0 space-y-4">
            <div className="rounded-[1.25rem] border border-slate-100 bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                  <Filter
                    className="h-3.5 w-3.5 shrink-0 text-indigo-600"
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    Filter Core Stat
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-5">
                <div className="space-y-2 lg:col-span-4">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Bank
                  </label>
                  <div className="flex h-11 min-h-[2.75rem] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-indigo-400/40 focus-within:ring-2 focus-within:ring-indigo-200/40">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                      <Building2
                        className="h-[18px] w-[18px] shrink-0 text-indigo-600"
                        aria-hidden
                      />
                    </span>
                    <select
                      value={filters.bank_code}
                      onChange={(e) =>
                        setFilters({ ...filters, bank_code: e.target.value })
                      }
                      className="h-full min-w-0 flex-1 cursor-pointer border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none lg:min-w-[16rem]"
                    >
                      <option value="all">Select bank</option>
                      {banks?.map((b) => (
                        <option
                          key={b.bankcode || b.code}
                          value={b.bankcode || b.code}
                        >
                          {b.bankname || b.name} ({b.bankcode || b.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="min-w-0 lg:col-span-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
                    <div className="min-w-0 flex-1 space-y-2">
                      <span className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        From date
                      </span>
                      <div className="flex h-11 min-h-[2.75rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-indigo-400/40 focus-within:ring-2 focus-within:ring-indigo-200/40">
                        <Calendar
                          className="h-4 w-4 shrink-0 text-indigo-600"
                          aria-hidden
                        />
                        <input
                          type="date"
                          value={filters.start_date}
                          onChange={(e) =>
                            setFilters({
                              ...filters,
                              start_date: e.target.value,
                            })
                          }
                          className="min-h-0 min-w-0 flex-1 border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <span className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        To date
                      </span>
                      <div className="flex h-11 min-h-[2.75rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-indigo-400/40 focus-within:ring-2 focus-within:ring-indigo-200/40">
                        <Calendar
                          className="h-4 w-4 shrink-0 text-indigo-600"
                          aria-hidden
                        />
                        <input
                          type="date"
                          value={filters.end_date}
                          onChange={(e) =>
                            setFilters({ ...filters, end_date: e.target.value })
                          }
                          className="min-h-0 min-w-0 flex-1 border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 lg:col-span-3">
                  <div className="flex h-11 min-h-[2.75rem] items-stretch gap-5 flex-nowrap">
                    <button
                      type="button"
                      onClick={fetchCoreStat}
                      disabled={coreStatLoading}
                      className="flex h-full min-h-0 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(79,70,229,0.25)] transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50"
                    >
                      {coreStatLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Search
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : isBankTxnDetailView ? (
          <div className="mb-6 shrink-0 space-y-4">
            <div className="rounded-[1.25rem] border border-slate-100 bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: RP.purpleSoft }}
                >
                  <Filter
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: RP.purple }}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-black tracking-tight text-slate-900">
                    Filter Bank Statement
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-5">
                <div className="space-y-2 lg:col-span-4">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Bank
                  </label>
                  <div className="flex h-11 min-h-[2.75rem] items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-[#5E48D9]/40 focus-within:ring-2 focus-within:ring-[#5E48D9]/15">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                      <Building2
                        className="h-[18px] w-[18px] shrink-0"
                        style={{ color: RP.purple }}
                        aria-hidden
                      />
                    </span>
                    <select
                      value={filters.bank_code}
                      onChange={(e) =>
                        setFilters({ ...filters, bank_code: e.target.value })
                      }
                      className="h-full min-w-0 flex-1 cursor-pointer border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none lg:min-w-[16rem]"
                    >
                      <option value="all">Select bank</option>
                      {banks?.map((b) => (
                        <option
                          key={b.bankcode || b.code}
                          value={b.bankcode || b.code}
                        >
                          {b.bankname || b.name} ({b.bankcode || b.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="min-w-0 lg:col-span-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
                    <div className="min-w-0 flex-1 space-y-2">
                      <span className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        From date
                      </span>
                      <div className="flex h-11 min-h-[2.75rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-[#5E48D9]/40 focus-within:ring-2 focus-within:ring-[#5E48D9]/15">
                        <Calendar
                          className="h-4 w-4 shrink-0"
                          style={{ color: RP.purple }}
                          aria-hidden
                        />
                        <input
                          type="date"
                          value={filters.start_date}
                          onChange={(e) =>
                            setFilters({
                              ...filters,
                              start_date: e.target.value,
                            })
                          }
                          className="min-h-0 min-w-0 flex-1 border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <span className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        To date
                      </span>
                      <div className="flex h-11 min-h-[2.75rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-[#5E48D9]/40 focus-within:ring-2 focus-within:ring-[#5E48D9]/15">
                        <Calendar
                          className="h-4 w-4 shrink-0"
                          style={{ color: RP.purple }}
                          aria-hidden
                        />
                        <input
                          type="date"
                          value={filters.end_date}
                          onChange={(e) =>
                            setFilters({ ...filters, end_date: e.target.value })
                          }
                          className="min-h-0 min-w-0 flex-1 border-none bg-transparent py-0 text-sm font-semibold text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 lg:col-span-3">
                  <label className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Actions
                  </label>
                  <div className="flex h-11 min-h-[2.75rem] items-stretch gap-5 flex-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setHasSearched(true);
                        fetchData();
                      }}
                      disabled={primaryLoading}
                      className="flex h-full min-h-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#5E48D9] px-5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(94,72,217,0.28)] transition-all hover:bg-[#5040c4] active:scale-[0.98] disabled:opacity-50"
                    >
                      {primaryLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={downloadExcel}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-500 bg-white text-emerald-600 transition-all hover:bg-emerald-50 active:scale-[0.98]"
                      title="Download Excel"
                      aria-label="Download Excel"
                    >
                      <Download className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ── Bank / Core filter — now includes auto-selected Status + Bank from URL params */
          <div className="mb-8 shrink-0 rounded-[2rem] border border-slate-100 bg-white p-6 shadow-sm">
            <div
              className={`grid grid-cols-1 items-end gap-6 md:grid-cols-2 ${
                reportType === "bank"
                  ? showReportTypeCell
                    ? "lg:grid-cols-7"
                    : "lg:grid-cols-6"
                  : showReportTypeCell
                    ? "lg:grid-cols-6"
                    : "lg:grid-cols-5"
              }`}
            >
              <div className="space-y-2">
                <label className="ml-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Status
                </label>
                <select
                  value={filters.recon_value}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      recon_value: Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                >
                  <option value={0}>Unreconciled</option>
                  <option value={1}>Reconciled</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Bank
                </label>
                <select
                  value={filters.bank_code}
                  onChange={(e) =>
                    setFilters({ ...filters, bank_code: e.target.value })
                  }
                  className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="all">All Banks</option>
                  {banks?.map((b) => (
                    <option
                      key={b.bankcode || b.code}
                      value={b.bankcode || b.code}
                    >
                      {b.bankname || b.name} ({b.bankcode || b.code})
                    </option>
                  ))}
                </select>
              </div>

              {(isNchlUnreconBank || reportType === "core") && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                    Report type
                  </label>
                  <div className="flex items-stretch gap-3">
                    {isNchlUnreconBank ? (
                      <select
                        value={bankNchlReportVariant}
                        onChange={(e) => {
                          setSelectedBankSummaryCheque("");
                          setBankNchlReportVariant(e.target.value);
                        }}
                        className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="details">Details</option>
                        <option value="summary">Summary</option>
                      </select>
                    ) : null}

                    {reportType === "core" ? (
                      <select
                        value={coreLedgerVariant}
                        onChange={(e) => setCoreLedgerVariant(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="details">Details</option>
                        <option value="summarized">Summarized</option>
                      </select>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Start
                </label>
                <input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) =>
                    setFilters({ ...filters, start_date: e.target.value })
                  }
                  className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  End
                </label>
                <input
                  type="date"
                  value={filters.end_date}
                  onChange={(e) =>
                    setFilters({ ...filters, end_date: e.target.value })
                  }
                  className="w-full bg-slate-50 border-none rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              {/* Description keyword search — only for Bank reports */}
              {reportType === "bank" && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider ml-1">
                    Search Description
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={descriptionSearch}
                      onChange={(e) => setDescriptionSearch(e.target.value)}
                      placeholder="Keyword…"
                      className="w-full bg-slate-50 border-none rounded-2xl pl-9 pr-4 py-3 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    {descriptionSearch && (
                      <button
                        type="button"
                        onClick={() => setDescriptionSearch("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSelectedBankSummaryCheque("");
                    fetchData();
                  }}
                  disabled={primaryLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-100"
                >
                  {primaryLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  Search
                </button>
                <button
                  type="button"
                  onClick={downloadExcel}
                  className="p-3 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-2xl transition-all active:scale-95 border border-emerald-100"
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- STATEMENT SUMMARY (Bank Stat) --- */}
        {isBankTxnDetailView && (
          <div className="sticky top-16 z-30 mb-6 bg-[#F8FAFC] pb-3">
            <div className="rounded-[1.25rem] border border-slate-100 bg-white px-4 py-5 shadow-sm sm:rounded-2xl sm:px-6 sm:py-6">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: RP.purpleSoft }}
                >
                  <Receipt
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: RP.purple }}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-black tracking-tight text-slate-900">
                    Statement Summary
                  </h3>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {[
                  {
                    key: "bankCode",
                    label: "Bank code",
                    value: bankStatBankLabel,
                    icon: Building2,
                    iconWrap: "bg-[#EDEAFF] text-[#5E48D9]",
                  },
                  {
                    key: "acct",
                    label: "Bank account no",
                    value: bankStatAccountNo || "—",
                    icon: User,
                    iconWrap: "bg-sky-100 text-sky-700",
                  },
                  {
                    key: "from",
                    label: "From date",
                    value: formatFilterDate(filters.start_date),
                    icon: Calendar,
                    iconWrap: "bg-emerald-100 text-emerald-700",
                  },
                  {
                    key: "to",
                    label: "To date",
                    value: formatFilterDate(filters.end_date),
                    icon: Calendar,
                    iconWrap: "bg-amber-100 text-amber-700",
                  },
                  {
                    key: "open",
                    label: "Opening balance",
                    value: bankStatOpeningOrLoading(),
                    icon: Wallet,
                    iconWrap: "bg-[#EDEAFF] text-[#5E48D9]",
                  },
                  {
                    key: "close",
                    label: "Closing balance",
                    value: bankStatClosingOrLoading(),
                    icon: Wallet,
                    iconWrap: "bg-red-100 text-red-600",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.key}
                      className="flex min-w-0 gap-3 rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm"
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconWrap}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          {item.label}
                        </div>
                        <div className="mt-0.5 flex min-h-[1.25rem] items-center text-sm font-bold text-slate-800">
                          {item.value}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {reportType === "coreStat" && (
          <div className="sticky top-16 z-30 mb-6 bg-[#F8FAFC] pb-3">
            <div className="rounded-[1.25rem] border border-slate-100 bg-white px-4 py-5 shadow-sm sm:rounded-2xl sm:px-6 sm:py-6">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: RP.purpleSoft }}
                >
                  <Database
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: RP.purple }}
                    aria-hidden
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-black tracking-tight text-slate-900">
                    Statement Summary
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {[
                  {
                    key: "bankCode",
                    label: "Bank code",
                    value: bankStatBankLabel,
                    icon: Building2,
                    iconWrap: "bg-[#EDEAFF] text-[#5E48D9]",
                  },
                  {
                    key: "acct",
                    label: "Bank account no",
                    value: coreStatAccountNo || "—",
                    icon: User,
                    iconWrap: "bg-sky-100 text-sky-700",
                  },
                  {
                    key: "from",
                    label: "From date",
                    value: formatFilterDate(filters.start_date),
                    icon: Calendar,
                    iconWrap: "bg-emerald-100 text-emerald-700",
                  },
                  {
                    key: "to",
                    label: "To date",
                    value: formatFilterDate(filters.end_date),
                    icon: Calendar,
                    iconWrap: "bg-amber-100 text-amber-700",
                  },
                  {
                    key: "open",
                    label: "Opening balance",
                    value: "—",
                    icon: Wallet,
                    iconWrap: "bg-[#EDEAFF] text-[#5E48D9]",
                  },
                  {
                    key: "close",
                    label: "Closing balance",
                    value: "—",
                    icon: Wallet,
                    iconWrap: "bg-red-100 text-red-600",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.key}
                      className="flex min-w-0 gap-3 rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm"
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconWrap}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          {item.label}
                        </div>
                        <div className="mt-0.5 flex min-h-[1.25rem] items-center text-sm font-bold text-slate-800">
                          {item.value}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* --- TABLE / BRS --- */}
        <div className="flex flex-col overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.02)]">
          {reportType === "brs" ? (
            <BRSPanel
              loading={brsLoading}
              data={brsData}
              endBalances={brsEndBalances}
              filters={filters}
              error={brsError}
              onRetry={fetchBRSBreakdown}
              esExcess={esExcess}
              esShort={esShort}
            />
          ) : reportType === "coreStat" ? (
            <div className="max-h-[70vh] overflow-y-auto overflow-x-auto scrollbar-hide">
              {coreStatError ? (
                <div className="p-4 sm:p-6">
                  <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    {coreStatError}
                  </div>
                </div>
              ) : null}

              {coreStatLoading ? (
                <div className="p-4 sm:p-6">
                  <div className="flex items-center justify-center py-12 text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                </div>
              ) : coreStatData.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-4 py-12 text-center text-slate-400 sm:px-6 sm:py-16">
                  <LayoutList className="mb-4 h-16 w-16 opacity-20" />
                  <p className="text-xs font-black uppercase tracking-widest text-slate-300">
                    No records found
                  </p>
                </div>
              ) : (
                <div className="w-full min-w-0">
                  <div
                    className={`${bankTxnGridClass} sticky top-0 z-10 overflow-hidden rounded-t-2xl border-b border-[#D6E6FF] bg-[#EAF3FF] px-2 py-3.5 sm:px-3 sm:py-4 md:px-4`}
                    style={{ gridTemplateColumns: CORE_STAT_GRID_TEMPLATE }}
                  >
                    {CORE_STAT_COLUMNS.map((c) => (
                      <div
                        key={c}
                        className={`min-w-0 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-blue-900 ${
                          c === "DrAmount" || c === "CrAmount"
                            ? "justify-end"
                            : "justify-start"
                        }`}
                      >
                        <span className="truncate">{c}</span>
                      </div>
                    ))}
                  </div>

                  <div className="divide-y divide-slate-50">
                    {coreStatData.map((r, i) => (
                      <div
                        key={i}
                        className={`${bankTxnGridClass} px-2 py-3 sm:px-3 sm:py-3.5 hover:bg-slate-50/50 transition-colors`}
                        style={{ gridTemplateColumns: CORE_STAT_GRID_TEMPLATE }}
                      >
                        {CORE_STAT_COLUMNS.map((c) => (
                          <div
                            key={c}
                            className={`min-w-0 text-sm font-medium text-slate-600 whitespace-normal break-words ${
                              c === "DrAmount" || c === "CrAmount"
                                ? "text-right"
                                : "text-left"
                            }`}
                          >
                            {c === "DrAmount" || c === "CrAmount" ? (
                              <span className="font-mono tabular-nums">
                                {formatBankTxnAmount(r?.[c])}
                              </span>
                            ) : (
                              (r?.[c] ?? "")
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto overflow-x-auto scrollbar-hide">
              {data.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-4 py-12 text-center text-slate-400 sm:px-6 sm:py-16">
                  {isBankTxnDetailView &&
                  String(filters.bank_code || "").toLowerCase() === "all" ? (
                    <>
                      <div
                        className="mb-6 flex h-24 w-24 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: RP.purpleSoft }}
                      >
                        <FolderOpen
                          className="h-12 w-12"
                          style={{ color: RP.purple }}
                          strokeWidth={1.25}
                        />
                      </div>
                      <p className="text-lg font-black text-slate-700">
                        No data to display
                      </p>
                      <p className="mt-2 max-w-sm text-sm text-slate-500">
                        Select a bank code to see statement data.
                      </p>
                    </>
                  ) : (
                    <>
                      <LayoutList className="mb-4 h-16 w-16 opacity-20" />
                      <p className="text-xs font-black uppercase tracking-widest text-slate-300">
                        {reportType === "standing"
                          ? "No standing instructions found"
                          : "No records found"}
                      </p>
                    </>
                  )}
                </div>
              ) : isBankTxnDetailView ? (
                <div className="w-full min-w-0">
                  <div
                    className={`${bankTxnGridClass} sticky top-0 z-10 overflow-hidden rounded-t-2xl border-b border-[#D6E6FF] bg-[#EAF3FF] px-2 py-3.5 sm:px-3 sm:py-4 md:px-4`}
                    style={{ gridTemplateColumns: BANK_TXN_GRID_TEMPLATE }}
                  >
                    {columns.map((c) => {
                      const meta = bankTxnHeaderMeta(c);
                      const Icon = meta.icon;
                      return (
                        <div key={c} className={bankTxnHeaderCellClass(c)}>
                          {Icon ? (
                            <Icon
                              className={`h-4 w-4 shrink-0 ${meta.iconClass}`}
                            />
                          ) : null}
                          <span className="truncate">
                            {columnHeaderLabel(c)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="divide-y divide-slate-50">
                    {data.map((r, i) => (
                      <div
                        key={i}
                        className={`${bankTxnGridClass} px-2 py-3 sm:px-3 sm:py-3.5 hover:bg-slate-50/50 transition-colors`}
                        style={{ gridTemplateColumns: BANK_TXN_GRID_TEMPLATE }}
                      >
                        {columns.map((c) => (
                          <div key={c} className={bankTxnBodyCellClass(c)}>
                            {c === "debit" ||
                            c === "credit" ||
                            c === "balance" ? (
                              <span className="font-mono tabular-nums">
                                {formatBankTxnAmount(r[c])}
                              </span>
                            ) : c === "chequeNo" ? (
                              blankIfNullishString(r[c])
                            ) : (
                              (r[c] ?? "")
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 rounded-2xl border border-slate-100 bg-white px-2 py-2 shadow-sm sm:px-3">
                    {(() => {
                      const rows = data || [];
                      const debitSum = rows.reduce(
                        (acc, r) => acc + (Number(r?.debit) || 0),
                        0,
                      );
                      const creditSum = rows.reduce(
                        (acc, r) => acc + (Number(r?.credit) || 0),
                        0,
                      );
                      const diff = debitSum - creditSum;

                      const labelClass =
                        "text-[10px] font-black uppercase tracking-widest text-slate-900";
                      const valueClass =
                        "mt-0.5 truncate font-mono text-sm font-semibold tabular-nums text-slate-600";

                      return (
                        <div
                          className={`${bankTxnGridClass} items-start px-2 sm:px-3 md:px-4`}
                          style={{
                            gridTemplateColumns: BANK_TXN_GRID_TEMPLATE,
                          }}
                        >
                          {columns.map((c) => {
                            if (c === "description") {
                              return (
                                <div key={c} className="min-w-0">
                                  <div className={labelClass}>Total</div>
                                  <div className={valueClass}>
                                    {String(rows.length)}
                                  </div>
                                </div>
                              );
                            }
                            if (c === "debit") {
                              return (
                                <div key={c} className="min-w-0 text-right">
                                  <div className={labelClass}>Debit sum</div>
                                  <div className={valueClass}>
                                    {formatBankTxnAmount(debitSum)}
                                  </div>
                                </div>
                              );
                            }
                            if (c === "credit") {
                              return (
                                <div
                                  key={c}
                                  className="min-w-0 text-right -mr-2 sm:-mr-3 md:-mr-4"
                                >
                                  <div className={labelClass}>Credit sum</div>
                                  <div className={valueClass}>
                                    {formatBankTxnAmount(creditSum)}
                                  </div>
                                </div>
                              );
                            }
                            if (c === "balance") {
                              const opening =
                                typeof bankStatOpeningBalance === "number"
                                  ? bankStatOpeningBalance
                                  : Number(bankStatOpeningBalance);
                              const closing = Number.isFinite(opening)
                                ? opening + diff
                                : null;
                              return (
                                <div
                                  key={c}
                                  className="min-w-0 text-right -mr-2 sm:-mr-3 md:-mr-4 pr-0"
                                >
                                  <div
                                    className={`${labelClass} whitespace-nowrap`}
                                  >
                                    Debit - Credit
                                  </div>
                                  <div className={valueClass}>
                                    {formatBankTxnAmount(diff)}
                                  </div>
                                  <div
                                    className={`${labelClass} mt-2 whitespace-nowrap`}
                                  >
                                    Closing
                                  </div>
                                  <div className={valueClass}>
                                    {formatBankTxnAmount(closing)}
                                  </div>
                                </div>
                              );
                            }
                            return <div key={c} className="min-w-0" />;
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                <div className="w-full overflow-x-auto relative">
                  <table className="w-full min-w-max table-auto text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-[#EAF3FF] [&>tr]:bg-[#EAF3FF]">
                      {" "}
                      <tr>
                        {(reportType === "standing"
                          ? STANDING_INSTRUCTION_COLUMNS
                          : ledgerTableColumns
                        ).map((c) => {
                          const normC = ledgerNormKey(c);
                          const isSortableStoreLabel =
                            isNchlUnreconBank &&
                            bankNchlReportVariant === "summary" &&
                            (normC === "chequeno" || normC === "storelabel");
                          const isSortableTxnCount =
                            (isNchlUnreconBank &&
                              bankNchlReportVariant === "summary" &&
                              normC === "txncount") ||
                            (isCoreLedgerReport &&
                              coreLedgerVariant === "summarized" &&
                              normC === "txncount");
                          const isSortableBranch =
                            isCoreLedgerReport &&
                            coreLedgerVariant === "summarized" &&
                            normC === "branchname";
                          const isSortableColumn =
                            isSortableStoreLabel ||
                            isSortableTxnCount ||
                            isSortableBranch;

                          const isSortableTxnDate =
                            (reportType === "bank" || reportType === "core") &&
                            normC === "transactiondate";

                          const isSortableCoreBranch =
                            isCoreLedgerReport &&
                            coreLedgerVariant === "details" &&
                            (normC === "branchname" || normC === "branch");

                          const getSortDir = () => {
                            if (isSortableStoreLabel) return bankChequeSortDir;
                            if (isSortableTxnCount) {
                              if (isNchlUnreconBank) return bankTxnCountSortDir;
                              return coreSummarySortField === "txnCount"
                                ? coreSummarySortDir
                                : "none";
                            }
                            if (isSortableBranch)
                              return coreSummarySortField === "branch"
                                ? coreSummarySortDir
                                : "none";
                            return "none";
                          };

                          const handleSortClick = () => {
                            if (isSortableStoreLabel) {
                              setBankChequeSortDir((d) =>
                                d === "asc" ? "desc" : "asc",
                              );
                            } else if (isSortableTxnCount) {
                              if (isNchlUnreconBank) {
                                setBankTxnCountSortDir((d) =>
                                  d === "none"
                                    ? "asc"
                                    : d === "asc"
                                      ? "desc"
                                      : "none",
                                );
                              } else {
                                if (coreSummarySortField === "txnCount") {
                                  setCoreSummarySortDir((d) =>
                                    d === "asc" ? "desc" : "asc",
                                  );
                                } else {
                                  setCoreSummarySortField("txnCount");
                                  setCoreSummarySortDir("asc");
                                }
                              }
                            } else if (isSortableBranch) {
                              if (coreSummarySortField === "branch") {
                                setCoreSummarySortDir((d) =>
                                  d === "asc" ? "desc" : "asc",
                                );
                              } else {
                                setCoreSummarySortField("branch");
                                setCoreSummarySortDir("asc");
                              }
                            }
                          };

                          const sortDir = getSortDir();

                          const siHeaderLabel = (col) => {
                            if (col === "sn") return "S.N.";
                            if (col === "bank_code") return "Bank Code";
                            if (col === "message")
                              return "Standing Instruction";
                            if (col === "created_at") return "Created At";
                            return col;
                          };

                          return (
                            <th
                              key={c}
                              // AFTER
                              onClick={
                                isSortableColumn
                                  ? handleSortClick
                                  : isSortableTxnDate
                                    ? () => {
                                        if (reportType === "bank") {
                                          setBankDateSortDir((d) =>
                                            d === "none"
                                              ? "asc"
                                              : d === "asc"
                                                ? "desc"
                                                : "none",
                                          );
                                        } else {
                                          setCoreDetailTxnDateSortDir((d) =>
                                            d === "none"
                                              ? "asc"
                                              : d === "asc"
                                                ? "desc"
                                                : "none",
                                          );
                                        }
                                      }
                                    : isSortableCoreBranch
                                      ? () =>
                                          setCoreDetailBranchSortDir((d) =>
                                            d === "none"
                                              ? "asc"
                                              : d === "asc"
                                                ? "desc"
                                                : "none",
                                          )
                                      : undefined
                              }
                              className={`border-b border-[#D6E6FF] whitespace-nowrap ${reportType === "core" ? "px-2 py-2" : "px-4 py-3"}  font-extrabold uppercase leading-tight tracking-[0.06em] text-xs text-blue-700 ${
                                isLedgerAmountColumnKey(c)
                                  ? "text-right"
                                  : "text-left"
                              }${isRemarkColumn(c) ? "max-w-[180px] w-[280px]" : ""}   
  ${ledgerNormKey(c) === "chequeno" ? "w-44" : ""}
  ${ledgerNormKey(c) === "transactiondate" ? "w-24" : ""} 
    ${ledgerNormKey(c) === "voucherno" ? "w-12" : ""} 

  ${ledgerNormKey(c) === "approvalstatus" ? "w-10" : ""}    
  ${ledgerNormKey(c) === "credit" || ledgerNormKey(c) === "cramount" ? "w-20" : ""}     ${
    isSortableColumn || isSortableTxnDate || isSortableCoreBranch
      ? "cursor-pointer select-none hover:bg-[#daeaff] transition-colors"
      : ""
  }`}
                            >
                              <div
                                className={`flex items-center gap-1 ${
                                  isLedgerAmountColumnKey(c)
                                    ? "justify-end"
                                    : "justify-start"
                                }`}
                              >
                                <span className="truncate">
                                  {reportType === "standing"
                                    ? siHeaderLabel(c)
                                    : columnHeaderLabel(c)}
                                </span>

                                {isSortableColumn && (
                                  <span className="ml-1 shrink-0 inline-flex items-center">
                                    {sortDir === "none" ? (
                                      <ArrowUpDown className="w-3 h-3 text-blue-400" />
                                    ) : sortDir === "asc" ? (
                                      <ArrowUp className="w-3 h-3 text-indigo-600" />
                                    ) : (
                                      <ArrowDown className="w-3 h-3 text-indigo-600" />
                                    )}
                                  </span>
                                )}

                                {isSortableTxnDate && (
                                  <span className="ml-1 shrink-0 inline-flex items-center">
                                    {(reportType === "bank"
                                      ? bankDateSortDir
                                      : coreDetailTxnDateSortDir) === "none" ? (
                                      <ArrowUpDown className="w-3 h-3 text-blue-400" />
                                    ) : (reportType === "bank"
                                        ? bankDateSortDir
                                        : coreDetailTxnDateSortDir) ===
                                      "asc" ? (
                                      <ArrowUp className="w-3 h-3 text-indigo-600" />
                                    ) : (
                                      <ArrowDown className="w-3 h-3 text-indigo-600" />
                                    )}
                                  </span>
                                )}

                                {isSortableCoreBranch && (
                                  <span className="ml-1 shrink-0 inline-flex items-center">
                                    {coreDetailBranchSortDir === "none" ? (
                                      <ArrowUpDown className="w-3 h-3 text-blue-400" />
                                    ) : coreDetailBranchSortDir === "asc" ? (
                                      <ArrowUp className="w-3 h-3 text-indigo-600" />
                                    ) : (
                                      <ArrowDown className="w-3 h-3 text-indigo-600" />
                                    )}
                                  </span>
                                )}
                              </div>
                            </th>
                          );
                        })}
                        {reportType === "standing" && (
                          <th className="border-b border-[#D6E6FF] px-4 py-3 w-10 text-xs font-extrabold uppercase text-blue-700 text-center">
                            Action
                          </th>
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {reportType === "standing" &&
                        standingRows.length === 0 && (
                          <tr>
                            <td
                              colSpan={STANDING_INSTRUCTION_COLUMNS.length + 1}
                              className="px-4 py-10 text-center text-sm text-slate-400"
                            >
                              {filters.bank_code !== "all"
                                ? `No standing instructions found for bank "${filters.bank_code}".`
                                : "No standing instructions found."}
                            </td>
                          </tr>
                        )}
                      {reportType === "standing"
                        ? data
                            .filter(
                              (r) =>
                                filters.bank_code === "all" ||
                                String(
                                  r.BankCode ?? r.bank_code ?? "",
                                ).toLowerCase() ===
                                  String(filters.bank_code).toLowerCase(),
                            )
                            .map((r, i) => (
                              <tr
                                key={r.id ?? i}
                                className="hover:bg-slate-50 transition-colors"
                              >
                                <td className="px-4 py-2 text-sm text-slate-500 whitespace-nowrap">
                                  {i + 1}
                                </td>
                                <td className="px-4 py-2 text-sm text-slate-500 whitespace-nowrap">
                                  <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                                    {r.BankCode ?? r.bank_code ?? "—"}
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-sm text-slate-600 whitespace-normal break-words max-w-[400px]">
                                  {r.StandingInstruction ?? r.message ?? ""}
                                </td>
                                <td className="px-4 py-2 text-sm text-slate-400 whitespace-nowrap">
                                  {r.created_at
                                    ? String(r.created_at).slice(0, 10)
                                    : "—"}
                                </td>

                                <td className="px-4 py-2 text-center">
                                  <button
                                    onClick={() => deleteRow(r.id)}
                                    disabled={deletingRowId === r.id}
                                    className="flex items-center justify-center w-8 h-8 rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-100 transition-all active:scale-95 disabled:opacity-50"
                                    title="Delete"
                                  >
                                    {deletingRowId === r.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Trash2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </td>
                              </tr>
                            ))
                        : displayedLedgerRows.map((r, i) => (
                            <tr
                              key={i}
                              className="hover:bg-slate-50 transition-colors"
                            >
                              {ledgerTableColumns.map((c) => (
                                <td
                                  key={c}
                                  className={`${reportType === "core" ? "px-2 py-1" : "px-4 py-2"}text-sm leading-snug text-slate-500 ${
                                    isLedgerAmountColumnKey(c)
                                      ? "text-right font-mono tabular-nums whitespace-nowrap"
                                      : isRemarkColumn(c)
                                        ? "text-left whitespace-normal break-words w-[380px] max-w-[600px]"
                                        : ledgerNormKey(c) === "chequeno"
                                          ? "text-left whitespace-nowrap w-20 max-w-[80px]"
                                          : ledgerNormKey(c) ===
                                              "transactiondate"
                                            ? "text-left whitespace-nowrap w-24 max-w-[96px]"
                                            : ledgerNormKey(c) ===
                                                "approvalstatus"
                                              ? "text-left whitespace-nowrap w-24 max-w-[96px]"
                                              : ledgerNormKey(c) === "credit" ||
                                                  ledgerNormKey(c) ===
                                                    "cramount"
                                                ? "text-right font-mono tabular-nums whitespace-nowrap w-20 max-w-[80px]"
                                                : "text-left whitespace-nowrap"
                                  }`}
                                >
                                  {c === "__sn" ? (
                                    <span>{i + 1}</span>
                                  ) : c === "__txnCount" ? (
                                    <span>{r[c] ?? ""}</span>
                                  ) : isLedgerAmountColumnKey(c) ? (
                                    formatBankTxnAmount(r[c])
                                  ) : (
                                    (r[c] ?? "")
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
