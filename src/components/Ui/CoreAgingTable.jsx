import React from "react";

const fmtAmt = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtDate = (value) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch (err) {
    return value;
  }
};

const badgeColor = (days) => {
  if (days <= 3) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (days <= 7) return "bg-amber-50 text-amber-700 border-amber-200";
  if (days <= 15) return "bg-orange-50 text-orange-700 border-orange-200";
  if (days <= 30) return "bg-rose-50 text-rose-700 border-rose-200";
  return "bg-slate-200 text-slate-700 border-slate-300";
};

const AGE_FILTERS = [
  { label: "0-3 days", value: 1 },
  { label: "4-7 days", value: 2 },
  { label: "8-15 days", value: 3 },
  { label: "16-30 days", value: 4 },
  { label: "31+ days", value: 5 },
];

export default function CoreAgingTable({
  data = [],
  loading = false,
  error = null,
  onRetry,
  activeAge,
  onAgeChange,
  ageFilters = AGE_FILTERS,
}) {
  const rows = Array.isArray(data) ? data : [];
  const selectedFilter = ageFilters.find(
    (filter) => filter.value === activeAge,
  );
  const filterLabel = selectedFilter?.label || "selected range";
  const hasRows = rows.length > 0;

  const renderSkeleton = () =>
    Array.from({ length: 6 }).map((_, idx) => (
      <tr key={`core-aging-skeleton-${idx}`} className="animate-pulse">
        {Array.from({ length: 7 }).map((_, cellIdx) => (
          <td key={`cell-${cellIdx}`} className="px-3 py-1.5">
            <div className="h-4 rounded bg-slate-200/70"></div>
          </td>
        ))}
      </tr>
    ));

  const renderRows = () => {
    if (loading) {
      return renderSkeleton();
    }

    if (!hasRows) {
      return (
        <tr>
          <td
            colSpan={7}
            className="px-4 py-12 text-center text-sm text-slate-500"
          >
            {`No unreconciled core entries for ${filterLabel}.`}
          </td>
        </tr>
      );
    }

    return rows.map((row, index) => (
      <tr
        key={`${row.voucherno || "voucher"}-${index}`}
        className="odd:bg-white even:bg-slate-50/40 hover:bg-slate-50 transition-colors"
      >
        <td className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 whitespace-nowrap">
          {index + 1}
        </td>
        <td className="px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
          {fmtDate(row.transactiondate)}
        </td>
        <td className="px-3 py-1.5 text-xs font-bold text-slate-900 whitespace-nowrap">
          {row.bankcode || "-"}
        </td>
        <td className="px-3 py-1.5 text-xs font-mono text-slate-600 whitespace-nowrap truncate">
          {row.voucherno || "-"}
        </td>
        <td className="px-3 py-1.5 text-right text-xs text-slate-700 tabular-nums whitespace-nowrap">
          {fmtAmt(row.Debit)}
        </td>
        <td className="px-3 py-1.5 text-right text-xs text-slate-700 tabular-nums whitespace-nowrap">
          {fmtAmt(row.Credit)}
        </td>
        <td className="px-3 py-1.5 text-left">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0 text-[11px] font-bold ${badgeColor(
              row.DaysOutstanding || 0,
            )}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
            {row.DaysOutstanding ?? "-"} days
          </span>
        </td>
      </tr>
    ));
  };

  const filtersToRender = ageFilters.length ? ageFilters : AGE_FILTERS;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 h-full flex flex-col min-h-0 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-black text-slate-900">
            Core Aging (Unreconciled)
          </h2>
          <p className="text-xs text-slate-500 hidden sm:block">
            Detailed list of unreconciled core entries grouped by backend aging
            buckets.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping"></span>
          {loading ? "Refreshing" : `${rows.length} entries`}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-3 flex flex-wrap gap-2">
        {filtersToRender.map((filter) => {
          const isActive = activeAge === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => onAgeChange?.(filter.value)}
              className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold tracking-wide transition-colors ${
                isActive
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-300 hover:border-slate-400"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Error */}
      {error && (
        <div className="mt-3 flex items-center justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              className="text-xs font-semibold uppercase tracking-wide text-rose-700 underline"
              onClick={() => onRetry(activeAge)}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden flex-1 min-h-0">
        <div className="overflow-y-auto overflow-x-auto h-full custom-scrollbar">
          <table className="w-full text-xs border-collapse">
            <colgroup>
              <col className="w-[6%]" />
              <col className="w-[18%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[12%]" />
              <col className="w-[12%]" />
              <col className="w-[12%]" />
            </colgroup>

            {/* Header */}
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 sticky top-0 z-10">
              <tr>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">
                  #
                </th>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">
                  Txn Date
                </th>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">
                  Bank
                </th>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">
                  Voucher No.
                </th>
                <th className="px-3 py-2 text-right font-bold whitespace-nowrap">
                  Debit
                </th>
                <th className="px-3 py-2 text-right font-bold whitespace-nowrap">
                  Credit
                </th>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">
                  Days
                </th>
              </tr>
            </thead>

            {/* Body */}
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && !loading ? (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-6">
                    No data available
                  </td>
                </tr>
              ) : (
                renderRows() // ✅ KEEP YOUR ORIGINAL FUNCTION
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
