import { useState, useMemo } from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";

const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444"];

const STATUS_COLORS = {
  high: { bg: "bg-emerald-50", text: "text-emerald-700", label: "Good" },
  mid: { bg: "bg-amber-50", text: "text-amber-700", label: "Mid" },
  low: { bg: "bg-rose-50", text: "text-rose-600", label: "Low" },
};

const getStatus = (rate) => {
  if (rate >= 90) return "high";
  if (rate >= 70) return "mid";
  return "low";
};

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return value;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatNumber = (num) =>
  toNumber(num).toLocaleString(undefined, { maximumFractionDigits: 2 });

const SORT_OPTIONS = [
  { value: "rate_asc", label: "Rate: Lowest first" },
  { value: "rate_desc", label: "Rate: Highest first" },
  { value: "name_asc", label: "Branch name A–Z" },
  { value: "txn_desc", label: "Transactions: Most first" },
  { value: "unrecon_desc", label: "Unreconciled: Most first" },
];

export default function BranchReconciliationChart({
  data = [],
  loading,
  error,
  onRetry,
}) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState("rate_asc");
  const [quickFilter, setQuickFilter] = useState("all");

  const processed = useMemo(() => {
    let rows = data.map((branch) => ({
      ...branch,
      _rate: toNumber(branch.Reconciliation_Rate),
      _total: toNumber(branch.Total_Transactions),
      _unrecon:
        toNumber(branch.Total_Transactions) - toNumber(branch.Reconciled_Count),
    }));

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          (r.branchname || "").toLowerCase().includes(q) ||
          String(r.branchcode || "")
            .toLowerCase()
            .includes(q),
      );
    }

    if (quickFilter !== "all") {
      rows = rows.filter((r) => getStatus(r._rate) === quickFilter);
    }

    rows = [...rows].sort((a, b) => {
      switch (sortKey) {
        case "rate_asc":
          return a._rate - b._rate;
        case "rate_desc":
          return b._rate - a._rate;
        case "name_asc":
          return (a.branchname || "").localeCompare(b.branchname || "");
        case "txn_desc":
          return b._total - a._total;
        case "unrecon_desc":
          return b._unrecon - a._unrecon;
        default:
          return 0;
      }
    });

    return rows;
  }, [data, search, sortKey, quickFilter]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 flex items-center justify-center text-slate-400 text-sm h-[400px]">
        Loading branch reconciliation...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 flex flex-col items-center justify-center gap-3 h-[400px]">
        <p className="text-rose-500 text-sm">{error}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const lowCount = data.filter(
    (r) => getStatus(toNumber(r.Reconciliation_Rate)) === "low",
  ).length;

  return (
    // Fixed height container — inner list scrolls, page does NOT grow
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col h-[450px]">
      {/* Header */}
      <div className="mb-4 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Branch Reconciliation Status
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              {data.length} branches · {processed.length} shown
            </p>
          </div>
          {lowCount > 0 && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse inline-block" />
              {lowCount} low
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-2 mb-4 shrink-0">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="6.5" cy="6.5" r="5" />
            <path d="M10.5 10.5l3.5 3.5" />
          </svg>
          <input
            type="text"
            placeholder="Search by branch name or code…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 bg-slate-50 placeholder:text-slate-400"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <div className="flex gap-1.5 ml-auto">
            {[
              { id: "all", label: "All" },
              { id: "low", label: "Low (<70%)" },
              { id: "mid", label: "Mid (70–89%)" },
              { id: "high", label: "High (≥90%)" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setQuickFilter(f.id)}
                className={`text-[11px] font-medium px-2 py-1 rounded-full border transition-all ${
                  quickFilter === f.id
                    ? f.id === "low"
                      ? "bg-rose-50 text-rose-600 border-rose-200"
                      : f.id === "mid"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : f.id === "high"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable list — this is the ONLY thing that grows */}
      <div className="overflow-y-auto flex-1 space-y-3 pr-1">
        {processed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <p className="text-sm">No branches match your filters.</p>
            <button
              onClick={() => {
                setSearch("");
                setQuickFilter("all");
              }}
              className="mt-2 text-xs text-indigo-500 hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          processed.map((branch, index) => {
            const rate = branch._rate;
            const status = getStatus(rate);
            const sc = STATUS_COLORS[status];
            const unrecon = branch._unrecon;

            return (
              <div
                key={branch.branchcode}
                className={`border rounded-xl p-4 transition-all hover:shadow-sm ${
                  status === "low"
                    ? "border-rose-100 bg-rose-50/30 hover:border-rose-200"
                    : status === "mid"
                      ? "border-amber-100 bg-amber-50/20 hover:border-amber-200"
                      : "border-slate-100 bg-slate-50/60 hover:border-indigo-200"
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Radial */}
                  <div className="w-20 h-20 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart
                        innerRadius="70%"
                        outerRadius="100%"
                        data={[{ value: rate }]}
                        startAngle={90}
                        endAngle={-270}
                      >
                        <RadialBar
                          dataKey="value"
                          cornerRadius={10}
                          fill={
                            status === "low"
                              ? "#ef4444"
                              : status === "mid"
                                ? "#f59e0b"
                                : COLORS[index % COLORS.length]
                          }
                        />
                      </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="-mt-14 text-center">
                      <p className="text-base font-black text-slate-800">
                        {rate.toFixed(0)}%
                      </p>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-800 truncate text-sm">
                          {branch.branchname}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Code: {branch.branchcode}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${sc.bg} ${sc.text}`}
                      >
                        {sc.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-3">
                      <div className="bg-white rounded-lg p-2 border border-slate-100">
                        <p className="text-[10px] uppercase text-slate-400">
                          Total
                        </p>
                        <p className="font-bold text-slate-700 text-xs">
                          {formatNumber(branch.Total_Transactions)}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-100">
                        <p className="text-[10px] uppercase text-slate-400">
                          Reconciled
                        </p>
                        <p className="font-bold text-emerald-600 text-xs">
                          {formatNumber(branch.Reconciled_Count)}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-100">
                        <p className="text-[10px] uppercase text-slate-400">
                          Unreconciled
                        </p>
                        <p
                          className={`font-bold text-xs ${unrecon > 0 ? "text-rose-500" : "text-slate-400"}`}
                        >
                          {formatNumber(unrecon)}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-2 border border-slate-100">
                        <p className="text-[10px] uppercase text-slate-400">
                          Credit
                        </p>
                        <p className="font-bold text-slate-700 text-xs truncate">
                          {formatNumber(branch.Total_Credit)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
