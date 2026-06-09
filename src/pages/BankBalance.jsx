import { useEffect, useMemo, useState, useRef } from "react";
import MainLayout from "../components/Layout/MainLayout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/Ui/select";
import { fetchBanks } from "../api/banks";
import {
  createBankBalance,
  fetchBankAccountMapping,
  fetchBankBalances,
  fetchCoreBalanceSingle,
} from "../api/bankBalances";
import {
  Landmark,
  Loader2,
  Plus,
  RefreshCcw,
  Download,
  SlidersHorizontal,
  BarChart3,
} from "lucide-react";
import * as XLSX from "xlsx";

const toISODate = (date) => date.toISOString().slice(0, 10);
const getYesterdayISO = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
};
const subtractDaysFromYesterdayISO = (daysFromYesterday) => {
  const d = new Date();
  d.setDate(d.getDate() - 1 - daysFromYesterday);
  return toISODate(d);
};

const DEFAULT_DATE = getYesterdayISO();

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

const getRowKey = (row) => {
  const bankCode = getField(row, ["bankcode", "bank_code", "bank", "Bank"]);
  const accountNo = getField(row, [
    "bankaccountno",
    "bank_account_no",
    "accountno",
    "account_no",
    "account_number",
    "Account No",
  ]);
  const ledgerNo = getField(row, ["ledgerno", "ledger_no", "Ledger"]);
  const date = getField(row, ["balance_date", "date", "as_of_date", "Date"]);
  return `${bankCode}__${accountNo}__${ledgerNo}__${String(date).slice(0, 10)}`;
};

function EmptyFilterState({ onApply }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 select-none">
      {/* Decorative rings */}
      <div className="relative mb-8">
        <div className="absolute inset-0 rounded-full bg-indigo-50 scale-[2.6] opacity-40" />
        <div className="absolute inset-0 rounded-full bg-indigo-100 scale-[1.8] opacity-50" />
        <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-xl shadow-indigo-200">
          <BarChart3 className="w-9 h-9 text-white" strokeWidth={1.5} />
        </div>
      </div>

      <h3 className="text-lg font-black text-slate-800 tracking-tight mb-1.5">
        No data loaded yet
      </h3>
      <p className="text-xs font-medium text-slate-400 text-center max-w-xs leading-relaxed mb-6">
        Select a date range and optionally a bank, then click{" "}
        <span className="font-bold text-indigo-500">Apply Filters</span> to load
        balance records.
      </p>
    </div>
  );
}

export default function BankBalance() {
  const yesterdayISO = useMemo(() => getYesterdayISO(), []);
  const rollingStartISO = useMemo(
    () => subtractDaysFromYesterdayISO(6),
    [],
  );

  const [banks, setBanks] = useState([]);
  const [accountOptions, setAccountOptions] = useState([]);
  const [balances, setBalances] = useState([]);
  const [hasLoaded, setHasLoaded] = useState(false); // ← NEW: tracks whether user has ever applied filters
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [fetchingRowKey, setFetchingRowKey] = useState(null);
  const [cooldownRowKey, setCooldownRowKey] = useState(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [focusedRowKey, setFocusedRowKey] = useState(null);
  const [focusedRowData, setFocusedRowData] = useState(null);
  const cooldownIntervalRef = useRef(null);

  const [form, setForm] = useState({
    bank_code: "",
    bankaccountno: "",
    ledgerno: "",
    balance_date: DEFAULT_DATE,
    bank_balance: "",
    core_balance: "",
  });

  // ── Filters: not auto-applied on mount ─────────────────────────────────────
  const [listFilters, setListFilters] = useState({
    bank_code: "all",
    start_date: rollingStartISO,
    end_date: yesterdayISO,
  });

  useEffect(() => {
    let mounted = true;
    fetchBanks()
      .then((data) => {
        if (mounted) setBanks(data || []);
      })
      .catch(() => {
        if (mounted) setBanks([]);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!form.bank_code) {
      setAccountOptions([]);
      return undefined;
    }
    fetchBankAccountMapping(form.bank_code)
      .then((data) => {
        if (!active) return;
        setAccountOptions(data || []);
        const firstAccount = data?.[0]?.bankaccountno || "";
        const firstLedger = data?.[0]?.ledgerno || "";
        setForm((prev) => ({
          ...prev,
          bankaccountno: prev.bankaccountno || firstAccount,
          ledgerno: prev.ledgerno || firstLedger,
        }));
      })
      .catch(() => {
        if (active) setAccountOptions([]);
      });
    return () => {
      active = false;
    };
  }, [form.bank_code]);

  // ── loadBalances is now only called explicitly (no useEffect auto-trigger) ──
  const loadBalances = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        start_date: listFilters.start_date || rollingStartISO,
        end_date: listFilters.end_date || yesterdayISO,
        bank_code:
          listFilters.bank_code === "all" ? undefined : listFilters.bank_code,
      };
      const data = await fetchBankBalances(params);
      setBalances(data || []);
      setHasLoaded(true); // mark that user has triggered at least one load
    } catch {
      setBalances([]);
      setError("Failed to load balances");
      setHasLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  // ── Apply Filters button handler ───────────────────────────────────────────
  const handleApplyFilters = () => {
    clearFocus();
    loadBalances();
  };

  useEffect(() => {
    return () => {
      clearInterval(cooldownIntervalRef.current);
    };
  }, []);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleAccountChange = (event) => {
    const selectedAccount = event.target.value;
    const match = accountOptions.find(
      (item) => item.bankaccountno === selectedAccount,
    );
    setForm((prev) => ({
      ...prev,
      bankaccountno: selectedAccount,
      ledgerno: match?.ledgerno ? String(match.ledgerno) : "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isMappingValid) {
      setError("Bank code, account number, and ledger must match the mapping.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        bank_code: form.bank_code,
        account_number: form.bankaccountno,
        ledger_no: Number(form.ledgerno) || form.ledgerno,
        balance_date: form.balance_date,
        bank_balance: toNumber(form.bank_balance),
        core_balance: toNumber(form.core_balance),
      };
      await createBankBalance(payload, {
        start_date: listFilters.start_date || rollingStartISO,
        end_date: listFilters.end_date || yesterdayISO,
        bank_code: form.bank_code || undefined,
        account_number: form.bankaccountno || undefined,
      });
      setForm((prev) => ({ ...prev, bank_balance: "", core_balance: "" }));
      // Reload only if filters have been applied before
      if (hasLoaded) await loadBalances();
    } catch {
      setError("Failed to save balance");
    } finally {
      setSaving(false);
    }
  };

  const handleFetch = async (row) => {
    const rowKey = getRowKey(row);
    const bankCode = getField(row, ["bankcode", "bank_code", "bank", "Bank"]);
    const ledgerNo = getField(row, ["ledgerno", "ledger_no", "Ledger"]);
    const date = getField(row, ["balance_date", "date", "as_of_date", "Date"]);
    const balanceDate = date ? String(date).slice(0, 10) : getTodayISO();

    if (cooldownRowKey && cooldownRowKey !== rowKey) return;

    setFetchingRowKey(rowKey);
    setFocusedRowKey(rowKey);
    setFocusedRowData(row);
    setError("");

    try {
      await fetchCoreBalanceSingle({
        fromDate: balanceDate,
        toDate: balanceDate,
        ledgerNo,
      });

      const params = {
        start_date: listFilters.start_date || rollingStartISO,
        end_date: listFilters.end_date || yesterdayISO,
        bank_code:
          listFilters.bank_code === "all" ? undefined : listFilters.bank_code,
      };
      const freshData = await fetchBankBalances(params);
      const freshRows = freshData || [];
      setBalances(freshRows);

      const freshRow = freshRows.find((r) => getRowKey(r) === rowKey);
      if (freshRow) setFocusedRowData(freshRow);

      setFetchingRowKey(null);
      setCooldownRowKey(rowKey);
      setCooldownSeconds(10);
      clearInterval(cooldownIntervalRef.current);
      cooldownIntervalRef.current = setInterval(() => {
        setCooldownSeconds((s) => {
          if (s <= 1) {
            clearInterval(cooldownIntervalRef.current);
            setCooldownRowKey(null);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } catch {
      setFetchingRowKey(null);
      setError(`Failed to fetch core balance for bank ${bankCode}`);
    }
  };

  const clearFocus = () => {
    setFocusedRowKey(null);
    setFocusedRowData(null);
  };

  const rows = useMemo(() => balances || [], [balances]);

  const displayRows = useMemo(() => {
    if (!focusedRowKey) return rows;
    if (focusedRowData) return [focusedRowData];
    const match = rows.find((row) => getRowKey(row) === focusedRowKey);
    return match ? [match] : [];
  }, [rows, focusedRowKey, focusedRowData]);

  const selectedAccount = useMemo(
    () =>
      accountOptions.find((item) => item.bankaccountno === form.bankaccountno),
    [accountOptions, form.bankaccountno],
  );
  const ledgerOptions = selectedAccount ? [selectedAccount] : accountOptions;

  const isMappingValid = useMemo(() => {
    if (!form.bank_code || !form.bankaccountno || !form.ledgerno) return false;
    const match = accountOptions.find(
      (item) =>
        item.bankaccountno === form.bankaccountno &&
        String(item.ledgerno) === String(form.ledgerno),
    );
    return Boolean(match);
  }, [accountOptions, form.bank_code, form.bankaccountno, form.ledgerno]);

  const downloadExcel = () => {
    if (!rows || rows.length === 0) return alert("No data to export");
    const exportRows = rows.map((row) => {
      const bankCode = getField(row, ["bankcode", "bank_code", "bank", "Bank"]);
      const accountNo = getField(row, [
        "bankaccountno",
        "bank_account_no",
        "accountno",
        "account_no",
        "account_number",
        "Account No",
      ]);
      const ledgerNo = getField(row, ["ledgerno", "ledger_no", "Ledger"]);
      const date = getField(row, [
        "balance_date",
        "date",
        "as_of_date",
        "Date",
      ]);
      const bankBalance = getField(row, [
        "bank_balance",
        "balance_amount",
        "balance",
        "amount",
        "Bank (API)",
      ]);
      const coreBalance = getField(row, [
        "core_balance",
        "coreamount",
        "core_amount",
        "Core (API)",
      ]);
      const systemCalc = getField(row, [
        "System Calculated",
        "system_calculated",
      ]);
      const bankCoreGap = getField(row, ["Bank-Core Gap", "bank_core_gap"]);
      const syncGap = getField(row, ["Sync Gap", "sync_gap"]);
      const reconStatus = getField(row, ["Recon Status", "recon_status"]);
      return {
        "Bank Code": bankCode || "",
        "Account No.": accountNo || "",
        "Ledger No.": ledgerNo || "",
        Date: date ? String(date).slice(0, 10) : "",
        "Bank Balance":
          bankBalance === "" ||
          bankBalance === null ||
          bankBalance === undefined
            ? ""
            : toNumber(bankBalance),
        "Core Balance":
          coreBalance === "" ||
          coreBalance === null ||
          coreBalance === undefined
            ? ""
            : toNumber(coreBalance),
        "System Calculated":
          systemCalc === "" || systemCalc === null || systemCalc === undefined
            ? ""
            : toNumber(systemCalc),
        "Bank-Core Gap":
          bankCoreGap === "" ||
          bankCoreGap === null ||
          bankCoreGap === undefined
            ? ""
            : toNumber(bankCoreGap),
        "Sync Gap":
          syncGap === "" || syncGap === null || syncGap === undefined
            ? ""
            : toNumber(syncGap),
        "Recon Status": reconStatus || "",
      };
    });
    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Balances");
    const fileName = `bank-balance_${(listFilters.end_date || DEFAULT_DATE).slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const reconBadge = (status) => {
    if (!status || status === "-")
      return <span className="text-slate-300">—</span>;
    const lc = String(status).toLowerCase();
    const color = lc.includes("match")
      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
      : lc.includes("fail") || lc.includes("mismatch")
        ? "bg-rose-50 text-rose-700 border-rose-100"
        : "bg-amber-50 text-amber-700 border-amber-100";
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${color}`}
      >
        {status}
      </span>
    );
  };

  const numCell = (val) =>
    val === "" || val === null || val === undefined ? (
      <span className="text-slate-300">—</span>
    ) : (
      <span className="tabular-nums">{toNumber(val).toLocaleString()}</span>
    );

  return (
    <MainLayout>
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col p-4 md:p-6">
        {/* ── Header ── */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
              <Landmark className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Bank Balance
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                Insert Particular Bank Balance
              </p>
            </div>
          </div>
        </div>

        {/* ── Insert Form ── */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-6">
          <form
            onSubmit={handleSubmit}
            className="flex flex-nowrap items-end gap-2 overflow-x-auto scrollbar-hide"
          >
            {/* Bank Code */}
            <div className="space-y-1 min-w-[130px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Bank Code
              </label>
              <select
                value={form.bank_code}
                onChange={handleChange("bank_code")}
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="">Select Bank</option>
                {banks.map((b) => (
                  <option
                    key={b.bankcode || b.code}
                    value={b.bankcode || b.code}
                  >
                    {b.bankname || b.name} ({b.bankcode || b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Account No. */}
            <div className="space-y-1 min-w-[150px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Account No.
              </label>
              <select
                value={form.bankaccountno}
                onChange={handleAccountChange}
                disabled={!form.bank_code}
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
              >
                <option value="">Select Account</option>
                {accountOptions.map((item) => (
                  <option key={item.bankaccountno} value={item.bankaccountno}>
                    {item.bankaccountno}
                  </option>
                ))}
              </select>
            </div>

            {/* Ledger No. */}
            <div className="space-y-1 min-w-[110px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Ledger No.
              </label>
              <select
                value={form.ledgerno}
                onChange={handleChange("ledgerno")}
                disabled={!form.bank_code || !!form.bankaccountno}
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
              >
                <option value="">Select Ledger</option>
                {ledgerOptions.map((item) => (
                  <option
                    key={`${item.bankaccountno}-${item.ledgerno}`}
                    value={item.ledgerno}
                  >
                    {item.ledgerno}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div className="space-y-1 min-w-[120px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Date
              </label>
              <input
                type="date"
                value={form.balance_date}
                onChange={handleChange("balance_date")}
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Bank Balance */}
            <div className="space-y-1 min-w-[120px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Bank Balance
              </label>
              <input
                type="number"
                value={form.bank_balance}
                onChange={handleChange("bank_balance")}
                placeholder="0.00"
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Core Balance */}
            <div className="space-y-1 min-w-[120px]">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                Core Balance
              </label>
              <input
                type="number"
                value={form.core_balance}
                onChange={handleChange("core_balance")}
                placeholder="0.00"
                className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={saving || !isMappingValid}
              className="bg-indigo-600 hover:bg-indigo-700 text-white h-9 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Insert
            </button>
          </form>

          {error && (
            <p className="mt-3 text-xs font-semibold text-rose-500">{error}</p>
          )}
        </div>

        {/* ── Table Card ── */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-5 py-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Current Balances
              </h2>
              {focusedRowKey && (
                <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 rounded-lg px-2 py-1">
                  <span className="text-[9px] font-black text-indigo-500 uppercase tracking-wider">
                    Showing fetched row
                  </span>
                  <button
                    type="button"
                    onClick={clearFocus}
                    className="text-[9px] font-black text-indigo-400 hover:text-indigo-700 underline uppercase tracking-wider"
                  >
                    Show All
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2">
              {/* Bank filter */}
              <div className="space-y-1 flex flex-col">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Bank
                </label>
                <Select
                  value={listFilters.bank_code}
                  onValueChange={(value) =>
                    setListFilters((prev) => ({ ...prev, bank_code: value }))
                  }
                >
                  <SelectTrigger className="h-8 min-w-[120px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent
                    side="bottom"
                    align="start"
                    avoidCollisions={false}
                  >
                    <SelectItem value="all">All</SelectItem>
                    {banks.map((b) => (
                      <SelectItem
                        key={b.bankcode || b.code}
                        value={b.bankcode || b.code}
                      >
                        {b.bankcode || b.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Start date */}
              <div className="space-y-1 flex flex-col">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  Start
                </label>
                <input
                  type="date"
                  value={listFilters.start_date}
                  onChange={(e) =>
                    setListFilters((prev) => ({
                      ...prev,
                      start_date: e.target.value,
                    }))
                  }
                  className="h-8 bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              {/* End date */}
              <div className="space-y-1 flex flex-col">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-wider ml-1">
                  End
                </label>
                <input
                  type="date"
                  value={listFilters.end_date}
                  onChange={() => {}}
                  max={yesterdayISO}
                  min={yesterdayISO}
                  disabled
                  className="h-8 bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              {/* ── Apply Filters button ── */}
              <div className="space-y-1 flex flex-col">
                <label className="text-[9px] font-black text-transparent uppercase tracking-wider ml-1">
                  Apply
                </label>
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  disabled={loading}
                  className="h-8 flex items-center gap-1.5 px-3 rounded-lg text-[10px] font-black text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all shadow-sm shadow-indigo-200 disabled:opacity-50 uppercase tracking-wide"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  )}
                  Apply Filters
                </button>
              </div>

              {/* Refresh — only shown after first load */}
              {hasLoaded && (
                <div className="space-y-1 flex flex-col">
                  <label className="text-[9px] font-black text-transparent uppercase tracking-wider ml-1">
                    Refresh
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      clearFocus();
                      loadBalances();
                    }}
                    disabled={loading}
                    className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-50 border border-slate-200"
                  >
                    {loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCcw className="w-3.5 h-3.5" />
                    )}
                    Refresh
                  </button>
                </div>
              )}

              {/* Export */}
              {hasLoaded && (
                <div className="space-y-1 flex flex-col">
                  <label className="text-[9px] font-black text-transparent uppercase tracking-wider ml-1">
                    Export
                  </label>
                  <button
                    type="button"
                    onClick={downloadExcel}
                    disabled={loading || rows.length === 0}
                    className="h-8 flex items-center gap-1.5 px-2.5 rounded-lg text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 disabled:opacity-50"
                    title="Download (.xlsx)"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ── Body: empty state OR table ── */}
          {!hasLoaded ? (
            <EmptyFilterState />
          ) : loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 py-16">
              <Loader2 className="w-8 h-8 animate-spin mb-3" />
              <p className="font-black uppercase tracking-widest text-[10px]">
                Loading…
              </p>
            </div>
          ) : displayRows.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 py-16">
              <p className="font-black uppercase tracking-widest text-[10px]">
                No records found
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse text-xs table-fixed">
                <thead className="bg-slate-50 sticky top-0 z-10">
                  <tr>
                    <th className="px-2 py-2 w-[70px] text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Bank
                    </th>
                    <th className="px-2 py-2 w-[150px] text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Account No.
                    </th>
                    <th className="px-2 py-2 w-[90px] text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Ledger
                    </th>
                    <th className="px-2 py-2 w-[100px] text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Date
                    </th>
                    <th className="px-2 py-2 w-[90px] text-right text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Bank Bal.
                    </th>
                    <th className="px-2 py-2 w-[120px] text-right text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Core Bal.
                    </th>
                    <th className="px-2 py-2 w-[120px] text-right text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Sys. Calc.
                    </th>
                    <th className="px-2 py-2 w-[120px] text-right text-[10px] font-black uppercase tracking-wider text-slate-400">
                      B-C Gap
                    </th>
                    <th className="px-2 py-2 w-[130px] text-right text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Sync Gap
                    </th>
                    <th className="px-4 py-2 w-[110px] text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Recon
                    </th>
                    <th className="px-2 py-2 w-[100px] text-center text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {displayRows.map((row, index) => {
                    const rowKey = getRowKey(row);
                    const bankCode = getField(row, [
                      "bankcode",
                      "bank_code",
                      "bank",
                      "Bank",
                    ]);
                    const accountNo = getField(row, [
                      "bankaccountno",
                      "bank_account_no",
                      "accountno",
                      "account_no",
                      "account_number",
                      "Account No",
                    ]);
                    const ledgerNo = getField(row, [
                      "ledgerno",
                      "ledger_no",
                      "Ledger",
                    ]);
                    const date = getField(row, [
                      "balance_date",
                      "date",
                      "as_of_date",
                      "Date",
                    ]);
                    const bankBalance = getField(row, [
                      "bank_balance",
                      "balance_amount",
                      "balance",
                      "amount",
                      "Bank (API)",
                    ]);
                    const coreBalance = getField(row, [
                      "core_balance",
                      "coreamount",
                      "core_amount",
                      "Core (API)",
                    ]);
                    const systemCalc = getField(row, [
                      "System Calculated",
                      "system_calculated",
                    ]);
                    const bankCoreGap = getField(row, [
                      "Bank-Core Gap",
                      "bank_core_gap",
                    ]);
                    const syncGap = getField(row, ["Sync Gap", "sync_gap"]);
                    const reconStatus = getField(row, [
                      "Recon Status",
                      "recon_status",
                    ]);

                    const isFetchingThis = fetchingRowKey === rowKey;
                    const isInCooldown =
                      cooldownRowKey && cooldownRowKey !== rowKey;
                    const isDisabled = isFetchingThis || !!isInCooldown;

                    return (
                      <tr
                        key={rowKey || index}
                        className="hover:bg-indigo-50/30 transition-colors"
                      >
                        <td className="px-2 py-1.5 font-semibold text-slate-700 truncate">
                          {bankCode || "—"}
                        </td>
                        <td className="px-2 py-1.5 text-slate-600 font-mono truncate">
                          {accountNo || "—"}
                        </td>
                        <td className="px-2 py-1.5 text-slate-600 truncate">
                          {ledgerNo || "—"}
                        </td>
                        <td className="px-2 py-1.5 text-slate-500 truncate">
                          {date ? String(date).slice(0, 10) : "—"}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-700">
                          {numCell(bankBalance)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-700">
                          {numCell(coreBalance)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-700">
                          {numCell(systemCalc)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-700">
                          {numCell(bankCoreGap)}
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-700">
                          {numCell(syncGap)}
                        </td>
                        <td className="px-4 py-1.5">
                          {reconBadge(reconStatus)}
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleFetch(row)}
                            disabled={isDisabled}
                            title={
                              isFetchingThis
                                ? "Fetching..."
                                : isInCooldown
                                  ? `Locked — ${cooldownSeconds}s remaining`
                                  : `Fetch core balance for ${bankCode}`
                            }
                            className={`
                              inline-flex items-center justify-center
                              px-2.5 py-1 rounded-lg w-full
                              text-[10px] font-black uppercase tracking-wide
                              transition-all active:scale-95 whitespace-nowrap
                              ${
                                isFetchingThis
                                  ? "bg-indigo-100 text-indigo-400 cursor-wait"
                                  : isInCooldown
                                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200"
                              }
                            `}
                          >
                            {isFetchingThis ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isInCooldown ? (
                              `${cooldownSeconds}s`
                            ) : (
                              "Fetch"
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
