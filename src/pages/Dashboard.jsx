import { useState, useEffect, useCallback, useMemo } from "react";
import InsightCards from "../components/Ui/InsightCards";
import api from "../api/axios";
import MainLayout from "../components/Layout/MainLayout";
import {
  fetchDashboardBars,
  fetchDashboardSummary,
  fetchDashboardRecon,
  fetchDashboardCoreAging,
  fetchDashboardBankAging,
  fetchDashboardReconDateSummary,
  fetchBranchReconStatus,
} from "../api/dashboard";
import { fetchBanks } from "../api/banks";
import {
  fetchBankAccountMapping,
  fetchBankBalances,
} from "../api/bankBalances";

import FilterCard from "../components/Ui/FilterCard";
import SummaryTable from "../components/Ui/SummaryTable";
import ReconFlagChart from "../components/Ui/ReconFlagChart";
import CoreAgingTable from "../components/Ui/CoreAgingTable";
import BankAgingTable from "../components/Ui/BankAgingTable";
import ReconDateSummaryTable from "../components/Ui/ReconDateSummaryTable";
import BalanceTrendChart from "../components/Ui/BalanceTrendChart";
import BranchReconciliationChart from "../components/Ui/BranchReconciliationChart";

const DEFAULT_START = "2026-02-12";
const DEFAULT_AGE = 1;

const getTodayDateString = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const AGING_BUCKETS = [
  { label: "0-3 days", value: 1 },
  { label: "4-7 days", value: 2 },
  { label: "8-15 days", value: 3 },
  { label: "16-30 days", value: 4 },
  { label: "31+ days", value: 5 },
];

const extractArray = (response) => {
  if (Array.isArray(response)) return response;
  if (response && Array.isArray(response.data)) return response.data;
  return [];
};

const getField = (row, keys) => {
  for (const key of keys) {
    if (row && Object.prototype.hasOwnProperty.call(row, key)) {
      return row[key];
    }
  }
  return "";
};

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return value;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseAgeValue = (value) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : DEFAULT_AGE;
};

const formatNumber = (num) =>
  toNumber(num).toLocaleString(undefined, { maximumFractionDigits: 2 });

const mergeReconByFlag = (arrays) => {
  const map = new Map();

  arrays.flat().forEach((row) => {
    const key = row.reconflag ?? "null";

    if (map.has(key)) {
      const existing = map.get(key);
      existing.transaction_count += toNumber(row.transaction_count);
      existing.reconciled_in_flag += toNumber(row.reconciled_in_flag);
      existing.total_amount += toNumber(row.total_amount);
    } else {
      map.set(key, {
        reconflag: row.reconflag,
        flag_description: row.flag_description,
        transaction_count: toNumber(row.transaction_count),
        reconciled_in_flag: toNumber(row.reconciled_in_flag),
        total_amount: toNumber(row.total_amount),
        success_rate: toNumber(row.success_rate),
      });
    }
  });

  return Array.from(map.values()).sort(
    (a, b) => (a.reconflag ?? 0) - (b.reconflag ?? 0),
  );
};

const DEFAULT_BAR_ITEM = {
  Source: "",
  Total_Transactions: 0,
  Reconciled: 0,
  Unreconciled: 0,
  Reconciliation_Rate: 0,
  Total_Credit_Amount: 0,
  Total_Debit_Amount: 0,
};

export default function Dashboard() {
  const [bankCode, setBankCode] = useState("all");
  const [accountNo, setAccountNo] = useState("all");
  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(() => getTodayDateString());
  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(false);
  const [accountOptions, setAccountOptions] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [branchReconData, setBranchReconData] = useState([]);
  const [branchReconLoading, setBranchReconLoading] = useState(false);
  const [branchReconError, setBranchReconError] = useState(null);

  const [qrStoreData, setQrStoreData] = useState(null);
  const [qrStoreLoading, setQrStoreLoading] = useState(false);

  const [barData, setBarData] = useState({
    bank: { ...DEFAULT_BAR_ITEM },
    core: { ...DEFAULT_BAR_ITEM },
  });
  const [barLoading, setBarLoading] = useState(false);
  const [barError, setBarError] = useState(null);

  const [summaryData, setSummaryData] = useState(null);
  const [reconData, setReconData] = useState([]);
  const [reconLoading, setReconLoading] = useState(false);
  const [reconError, setReconError] = useState(null);

  const [coreAgingData, setCoreAgingData] = useState([]);
  const [coreAgingLoading, setCoreAgingLoading] = useState(false);
  const [coreAgingError, setCoreAgingError] = useState(null);
  const [coreAgeFilter, setCoreAgeFilter] = useState(DEFAULT_AGE);

  const [bankAgingData, setBankAgingData] = useState([]);
  const [bankAgingLoading, setBankAgingLoading] = useState(false);
  const [bankAgingError, setBankAgingError] = useState(null);
  const [bankAgeFilter, setBankAgeFilter] = useState(DEFAULT_AGE);

  const [reconDateSummaryData, setReconDateSummaryData] = useState([]);
  const [reconDateSummaryLoading, setReconDateSummaryLoading] = useState(false);
  const [reconDateSummaryError, setReconDateSummaryError] = useState(null);

  const [balanceTrendData, setBalanceTrendData] = useState([]);
  const [balanceTrendLoading, setBalanceTrendLoading] = useState(true);
  const [balanceTrendError, setBalanceTrendError] = useState(null);

  const filteredSummaryData = useMemo(() => {
    const rows = summaryData?.comparison_data || [];
    const mapped = rows.map((row) => ({
      bankcode: row.bankcode || row.bank || "",
      total_transactions_core: toNumber(row.total_transactions_core),
      reconciled_count_core: toNumber(row.reconciled_count_core),
      unreconciled_count_core: toNumber(row.unreconciled_count_core),
      reconciliation_rate_core: toNumber(row.reconciliation_rate_core),
      total_amount_core: toNumber(row.total_amount_core),
      reconciled_amount_core: toNumber(row.reconciled_amount_core),
      unreconciled_amount_core: toNumber(row.unreconciled_amount_core),
      total_transactions_bank: toNumber(row.total_transactions_bank),
      reconciled_count_bank: toNumber(row.reconciled_count_bank),
      unreconciled_count_bank: toNumber(row.unreconciled_count_bank),
      reconciliation_rate_bank: toNumber(row.reconciliation_rate_bank),
      total_amount_bank: toNumber(row.total_amount_bank),
      reconciled_amount_bank: toNumber(row.reconciled_amount_bank),
      unreconciled_amount_bank: toNumber(row.unreconciled_amount_bank),
    }));
    if (!bankCode || bankCode === "all") return mapped;
    const code = bankCode.toLowerCase();
    return mapped.filter((row) => (row.bankcode || "").toLowerCase() === code);
  }, [summaryData, bankCode]);

  const filteredTotalData = useMemo(() => {
    const totals = summaryData?.total_data || [];
    return totals.map((row) => ({
      bankcode: row.bankcode || "Grand Total",
      total_transactions_core: toNumber(row.total_transactions_core),
      reconciled_count_core: toNumber(row.reconciled_count_core),
      unreconciled_count_core: toNumber(row.unreconciled_count_core),
      reconciliation_rate_core: toNumber(row.reconciliation_rate_core),
      total_amount_core: toNumber(row.total_amount_core),
      reconciled_amount_core: toNumber(row.reconciled_amount_core),
      unreconciled_amount_core: toNumber(row.unreconciled_amount_core),
      total_transactions_bank: toNumber(row.total_transactions_bank),
      reconciled_count_bank: toNumber(row.reconciled_count_bank),
      unreconciled_count_bank: toNumber(row.unreconciled_count_bank),
      reconciliation_rate_bank: toNumber(row.reconciliation_rate_bank),
      total_amount_bank: toNumber(row.total_amount_bank),
      reconciled_amount_bank: toNumber(row.reconciled_amount_bank),
      unreconciled_amount_bank: toNumber(row.unreconciled_amount_bank),
    }));
  }, [summaryData]);

  const filteredCoreAgingData = useMemo(() => {
    const rows = Array.isArray(coreAgingData) ? coreAgingData : [];
    if (!bankCode || bankCode === "all") return rows;
    const code = String(bankCode).toLowerCase();
    return rows.filter(
      (row) => String(row?.bankcode || "").toLowerCase() === code,
    );
  }, [coreAgingData, bankCode]);

  const filteredBankAgingData = useMemo(() => {
    const rows = Array.isArray(bankAgingData) ? bankAgingData : [];
    if (!bankCode || bankCode === "all") return rows;
    const code = String(bankCode).toLowerCase();
    return rows.filter((row) => {
      const value = row?.bankcode ?? row?.BankCode ?? row?.bank_code;
      return String(value || "").toLowerCase() === code;
    });
  }, [bankAgingData, bankCode]);

  const filteredReconDateSummaryData = useMemo(() => {
    const rows = Array.isArray(reconDateSummaryData)
      ? reconDateSummaryData
      : [];
    if (!bankCode || bankCode === "all") return rows;
    const code = String(bankCode).toLowerCase();
    return rows.filter(
      (row) =>
        String(
          row?.BankCode || row?.bankcode || row?.bank_code || "",
        ).toLowerCase() === code,
    );
  }, [reconDateSummaryData, bankCode]);
  const loadQrStoreData = useCallback(async () => {
    try {
      setQrStoreLoading(true);
      const res = await api.get("/bank-txn-detail", {
        params: {
          bank_code: "QRNCHL",
          recon_value: 0, // match what reports page uses
          start_date: start, // use same date range as dashboard filters
          end_date: end,
        },
      });
      setQrStoreData(res?.data ?? null);
    } catch (err) {
      console.error("QR store data API error:", err);
      setQrStoreData(null);
    } finally {
      setQrStoreLoading(false);
    }
  }, [start, end]); // re-fetch when date range changes

  useEffect(() => {
    loadQrStoreData();
  }, [loadQrStoreData]);

  const loadBars = useCallback(async () => {
    try {
      setBarLoading(true);
      setBarError(null);
      const params = {
        bank_code: bankCode || "all",
        start_date: start || DEFAULT_START,
        end_date: end || getTodayDateString(),
      };
      const data = await fetchDashboardBars(params);
      const normalise = (raw) => {
        if (raw && typeof raw === "object") {
          return { ...DEFAULT_BAR_ITEM, ...raw };
        }
        return { ...DEFAULT_BAR_ITEM, Reconciliation_Rate: Number(raw || 0) };
      };
      setBarData({
        bank: normalise(data?.bank),
        core: normalise(data?.core),
      });
    } catch (err) {
      console.error("Dashboard bars API error:", err);
      setBarError("Failed to load dashboard bars");
      setBarData({
        bank: { ...DEFAULT_BAR_ITEM },
        core: { ...DEFAULT_BAR_ITEM },
      });
    } finally {
      setBarLoading(false);
    }
  }, [bankCode, start, end]);

  const loadSummary = useCallback(async () => {
    try {
      const params = {
        bank_code: bankCode || "all",
        start_date: start || DEFAULT_START,
        end_date: end || getTodayDateString(),
      };
      const data = await fetchDashboardSummary(params);
      setSummaryData(data);
    } catch (err) {
      console.error("Dashboard summary API error:", err);
      setSummaryData(null);
    }
  }, [bankCode, start, end]);

  const loadRecon = useCallback(async () => {
    setReconLoading(true);
    setReconError(null);

    try {
      const dateParams = {
        start_date: start,
        end_date: end,
      };

      let response;

      if (bankCode && bankCode !== "all") {
        response = await fetchDashboardRecon({
          ...dateParams,
          bank_code: bankCode,
        });
      } else {
        response = await fetchDashboardRecon(dateParams);
      }

      console.log("RAW API RESPONSE:", response);

      const extracted = extractArray(response);

      console.log("EXTRACTED DATA:", extracted);

      setReconData(extracted);
    } catch (err) {
      console.error("Dashboard recon API error:", err);
      setReconError("Failed to load reconciliation flags");
      setReconData([]);
    } finally {
      setReconLoading(false);
    }
  }, [bankCode, start, end]);

  const loadCoreAging = useCallback(async (ageParam) => {
    try {
      setCoreAgingLoading(true);
      setCoreAgingError(null);
      const targetAge = parseAgeValue(
        typeof ageParam === "number" ? ageParam : DEFAULT_AGE,
      );
      const data = await fetchDashboardCoreAging({ age: targetAge });
      setCoreAgingData(extractArray(data));
    } catch (err) {
      console.error("Dashboard core aging API error:", err);
      setCoreAgingError("Failed to load core aging data");
      setCoreAgingData([]);
    } finally {
      setCoreAgingLoading(false);
    }
  }, []);

  const loadBankAging = useCallback(async (ageParam) => {
    try {
      setBankAgingLoading(true);
      setBankAgingError(null);
      const targetAge = parseAgeValue(
        typeof ageParam === "number" ? ageParam : DEFAULT_AGE,
      );
      const data = await fetchDashboardBankAging({ age: targetAge });
      setBankAgingData(extractArray(data));
    } catch (err) {
      console.error("Dashboard bank aging API error:", err);
      setBankAgingError("Failed to load bank aging data");
      setBankAgingData([]);
    } finally {
      setBankAgingLoading(false);
    }
  }, []);

  const handleCoreAgeChange = useCallback((value) => {
    setCoreAgeFilter(parseAgeValue(value));
  }, []);

  const handleBankAgeChange = useCallback((value) => {
    setBankAgeFilter(parseAgeValue(value));
  }, []);

  const loadReconDateSummary = useCallback(async () => {
    try {
      setReconDateSummaryLoading(true);
      setReconDateSummaryError(null);
      const data = await fetchDashboardReconDateSummary();
      setReconDateSummaryData(extractArray(data));
    } catch (err) {
      console.error("Dashboard recon date summary API error:", err);
      setReconDateSummaryError("Failed to load recon date summary data");
      setReconDateSummaryData([]);
    } finally {
      setReconDateSummaryLoading(false);
    }
  }, []);

  const loadBalanceTrend = useCallback(async () => {
    try {
      setBalanceTrendLoading(true);
      setBalanceTrendError(null);
      const params = {
        start_date: start || DEFAULT_START,
        end_date: end || getTodayDateString(),
      };
      if (bankCode && bankCode !== "all") params.bank_code = bankCode;
      if (accountNo && accountNo !== "all") params.account_number = accountNo;

      const data = await fetchBankBalances(params);
      const rows = Array.isArray(data) ? data : extractArray(data);
      const grouped = new Map();

      rows.forEach((row) => {
        const date = getField(row, [
          "balance_date",
          "date",
          "as_of_date",
          "Date",
        ]);
        if (!date) return;
        const bank = getField(row, ["bankcode", "bank_code", "bank", "Bank"]);
        if (bankCode && bankCode !== "all" && String(bank) !== String(bankCode))
          return;
        const account = getField(row, [
          "bankaccountno",
          "bank_account_no",
          "accountno",
          "account_no",
          "account_number",
          "Account No",
        ]);
        if (
          accountNo &&
          accountNo !== "all" &&
          String(account) !== String(accountNo)
        )
          return;

        const bankBalance = toNumber(
          getField(row, [
            "bank_balance",
            "balance_amount",
            "balance",
            "amount",
            "Bank (API)",
          ]),
        );
        const coreBalance = toNumber(
          getField(row, [
            "core_balance",
            "coreamount",
            "core_amount",
            "Core (API)",
          ]),
        );
        const dateKey = String(date).slice(0, 10);
        const existing = grouped.get(dateKey) || {
          date: dateKey,
          bankBalance: 0,
          coreBalance: 0,
        };
        existing.bankBalance += bankBalance;
        existing.coreBalance += coreBalance;
        grouped.set(dateKey, existing);
      });

      const trendRows = Array.from(grouped.values()).sort(
        (a, b) => new Date(a.date) - new Date(b.date),
      );
      setBalanceTrendData(trendRows);
    } catch (err) {
      console.error("Dashboard balance trend API error:", err);
      setBalanceTrendError("Failed to load balance trend data");
      setBalanceTrendData([]);
    } finally {
      setBalanceTrendLoading(false);
    }
  }, [bankCode, accountNo, start, end]);

  useEffect(() => {
    loadBars();
  }, [loadBars]);
  useEffect(() => {
    loadSummary();
  }, [loadSummary]);
  useEffect(() => {
    loadBalanceTrend();
  }, [loadBalanceTrend]);
  useEffect(() => {
    loadCoreAging(coreAgeFilter);
  }, [coreAgeFilter, loadCoreAging]);
  useEffect(() => {
    loadBankAging(bankAgeFilter);
  }, [bankAgeFilter, loadBankAging]);
  useEffect(() => {
    loadReconDateSummary();
  }, [loadReconDateSummary]);
  useEffect(() => {
    loadRecon();
  }, [loadRecon]);
  const loadBranchRecon = useCallback(async () => {
    try {
      setBranchReconLoading(true);
      setBranchReconError(null);

      const response = await fetchBranchReconStatus({
        start_date: start,
        end_date: end,
      });

      const rows = extractArray(response);

      // Sort highest reconciliation first
      const sorted = rows.sort(
        (a, b) =>
          toNumber(b.Reconciliation_Rate) - toNumber(a.Reconciliation_Rate),
      );

      setBranchReconData(sorted);
    } catch (err) {
      console.error("Branch recon API error:", err);
      setBranchReconError("Failed to load branch reconciliation status");
      setBranchReconData([]);
    } finally {
      setBranchReconLoading(false);
    }
  }, [start, end]);
  useEffect(() => {
    loadBranchRecon();
  }, [loadBranchRecon]);

  useEffect(() => {
    let cancelled = false;
    async function loadBanksList() {
      try {
        setBanksLoading(true);
        const list = await fetchBanks();
        if (!cancelled)
          setBanks(Array.isArray(list) ? list : extractArray(list));
      } catch (err) {
        if (!cancelled) setBanks([]);
        console.error("Failed to load banks for dashboard filters", err);
      } finally {
        if (!cancelled) setBanksLoading(false);
      }
    }
    loadBanksList();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAccounts() {
      if (!bankCode || bankCode === "all") {
        setAccountOptions([]);
        setAccountNo("all");
        return;
      }
      try {
        setAccountsLoading(true);
        const list = await fetchBankAccountMapping(bankCode);
        if (!cancelled) {
          setAccountOptions(Array.isArray(list) ? list : extractArray(list));
          setAccountNo("all");
        }
      } catch (err) {
        if (!cancelled) {
          setAccountOptions([]);
          setAccountNo("all");
        }
      } finally {
        if (!cancelled) setAccountsLoading(false);
      }
    }
    loadAccounts();
    return () => {
      cancelled = true;
    };
  }, [bankCode]);

  return (
    <MainLayout>
      <main className="min-h-screen bg-slate-50 p-6 lg:p-8 xl:p-12 w-full mx-auto space-y-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Reconciliation Dashboard
            </h1>
            <p className="text-slate-500 font-medium">
              System matching overview and financial reconciliation status.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-400 bg-white px-3 py-1.5 rounded-full shadow-sm border border-slate-100">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            System Operational
          </div>
        </div>

        {/* FILTERS */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-1">
          <FilterCard
            bankCode={bankCode}
            setBankCode={setBankCode}
            start={start}
            setStart={setStart}
            end={end}
            setEnd={setEnd}
            banks={banks}
            banksLoading={banksLoading}
            accountNo={accountNo}
            setAccountNo={setAccountNo}
            accountOptions={accountOptions}
            accountsLoading={accountsLoading}
            orientation="horizontal"
          />
        </div>
        {/* INSIGHT CARDS */}
        <InsightCards
          summaryData={summaryData}
          summaryLoading={barLoading}
          branchReconData={branchReconData}
          branchLoading={branchReconLoading}
          qrStoreData={qrStoreData}
          qrStoreLoading={qrStoreLoading}
        />

        {/* OVERVIEW */}
        <section>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 flex flex-col gap-3 min-w-0 lg:h-full lg:min-h-0">
              {/* Bank Reconciliation Rate Card */}
              <div className="flex flex-1 min-h-[7rem] flex-col justify-center bg-white border border-slate-200 rounded-lg shadow-sm p-3 relative overflow-hidden group hover:border-indigo-200 transition-colors">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                  <div className="w-16 h-16 bg-indigo-500 rounded-full blur-xl translate-x-8 -translate-y-8"></div>
                </div>
                <div className="relative z-10 w-full">
                  <div className="flex justify-between items-end mb-2">
                    <div>
                      <h3 className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider mb-0.5">
                        Bank Reconciliation Rate
                      </h3>
                      <div className="flex items-baseline gap-1.5">
                        <p className="text-2xl font-black text-slate-800 tabular-nums tracking-tight">
                          {barLoading
                            ? "..."
                            : toNumber(
                                barData.bank.Reconciliation_Rate,
                              ).toFixed(2)}
                          <span className="text-base text-slate-400 ml-0.5">
                            %
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                        Target: 100%
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner mb-3">
                    <div
                      className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 h-full rounded-full shadow-lg relative"
                      style={{
                        width: `${Math.min(Math.max(toNumber(barData.bank.Reconciliation_Rate), 0), 100)}%`,
                        transition: "width 1.5s cubic-bezier(0.4, 0, 0.2, 1)",
                      }}
                    >
                      <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
                    </div>
                  </div>
                  {!barLoading && (
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-2">
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Total transaction
                        </p>
                        <p className="text-xs font-bold text-slate-700 tabular-nums">
                          {formatNumber(barData.bank.Total_Transactions)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Reconciled
                        </p>
                        <p className="text-xs font-bold text-indigo-600 tabular-nums">
                          {formatNumber(barData.bank.Reconciled)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Unreconciled
                        </p>
                        <p className="text-xs font-bold text-rose-500 tabular-nums">
                          {formatNumber(barData.bank.Unreconciled)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Core System Match Rate Card */}
              <div className="flex flex-1 min-h-[7rem] flex-col justify-center bg-white border border-slate-200 rounded-lg shadow-sm p-3 relative overflow-hidden group hover:border-emerald-200 transition-colors">
                <div className="absolute top-0 right-0 p-2 opacity-10">
                  <div className="w-16 h-16 bg-emerald-500 rounded-full blur-xl translate-x-8 -translate-y-8"></div>
                </div>
                <div className="relative z-10 w-full">
                  <div className="flex justify-between items-end mb-2">
                    <div>
                      <h3 className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider mb-0.5">
                        Core System Match Rate
                      </h3>
                      <div className="flex items-baseline gap-1.5">
                        <p className="text-2xl font-black text-slate-800 tabular-nums tracking-tight">
                          {barLoading
                            ? "..."
                            : toNumber(
                                barData.core.Reconciliation_Rate,
                              ).toFixed(2)}
                          <span className="text-base text-slate-400 ml-0.5">
                            %
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        Target: 100%
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner mb-3">
                    <div
                      className="bg-gradient-to-r from-emerald-400 to-teal-500 h-full rounded-full shadow-lg relative"
                      style={{
                        width: `${Math.min(Math.max(toNumber(barData.core.Reconciliation_Rate), 0), 100)}%`,
                        transition: "width 1.5s cubic-bezier(0.4, 0, 0.2, 1)",
                      }}
                    >
                      <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
                    </div>
                  </div>
                  {!barLoading && (
                    <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-2">
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Total transaction
                        </p>
                        <p className="text-xs font-bold text-slate-700 tabular-nums">
                          {formatNumber(barData.core.Total_Transactions)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Reconciled
                        </p>
                        <p className="text-xs font-bold text-emerald-600 tabular-nums">
                          {formatNumber(barData.core.Reconciled)}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                          Unreconciled
                        </p>
                        <p className="text-xs font-bold text-rose-500 tabular-nums">
                          {formatNumber(barData.core.Unreconciled)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 min-w-0 flex flex-col lg:h-full lg:min-h-0 min-h-[20rem]">
              <div className="w-full flex-1 min-h-0 flex flex-col">
                <BalanceTrendChart
                  data={balanceTrendData}
                  loading={balanceTrendLoading}
                  error={balanceTrendError}
                  onRetry={loadBalanceTrend}
                  bankCode={bankCode}
                  accountNo={accountNo}
                  fillHeight
                />
              </div>
            </div>
          </div>
        </section>

        {/* BANK-WISE RECONCILIATION */}
        <section className="mt-6">
          <SummaryTable
            data={filteredSummaryData}
            totalData={filteredTotalData}
          />
        </section>

        {/* AGING TABLES */}
        <section className="mt-6">
          <div className="flex flex-col lg:flex-row gap-6 items-stretch">
            <div className="order-1 lg:order-1 lg:w-[55%] min-w-0 flex lg:h-[640px]">
              <CoreAgingTable
                data={filteredCoreAgingData}
                loading={coreAgingLoading}
                error={coreAgingError}
                onRetry={loadCoreAging}
                activeAge={coreAgeFilter}
                onAgeChange={handleCoreAgeChange}
                ageFilters={AGING_BUCKETS}
              />
            </div>
            <div className="order-2 lg:order-2 lg:w-[45%] min-w-0 flex lg:h-[640px]">
              <BankAgingTable
                data={filteredBankAgingData}
                loading={bankAgingLoading}
                error={bankAgingError}
                onRetry={loadBankAging}
                activeAge={bankAgeFilter}
                onAgeChange={handleBankAgeChange}
                ageFilters={AGING_BUCKETS}
              />
            </div>
          </div>
        </section>

        {/* RECON FLAGS & DATE SUMMARY */}
        <section className="space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            <div>
              {reconLoading ? (
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 flex items-center justify-center text-slate-400 text-sm">
                  Loading reconciliation flags...
                </div>
              ) : reconError ? (
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 flex flex-col items-center justify-center gap-3">
                  <p className="text-rose-500 text-sm">{reconError}</p>

                  <button
                    onClick={loadRecon}
                    className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 transition-colors"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <ReconFlagChart data={reconData} />
              )}
            </div>

            <div>
              <BranchReconciliationChart
                data={branchReconData}
                loading={branchReconLoading}
                error={branchReconError}
              />
            </div>
          </div>

          <div>
            <ReconDateSummaryTable
              data={filteredReconDateSummaryData}
              loading={reconDateSummaryLoading}
              error={reconDateSummaryError}
              onRetry={loadReconDateSummary}
            />
          </div>
        </section>
      </main>
    </MainLayout>
  );
}
