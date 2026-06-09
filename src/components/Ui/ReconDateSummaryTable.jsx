import React from "react";

const fmtInt = (value) =>
  value == null
    ? "-"
    : Number(value).toLocaleString(undefined, {
        maximumFractionDigits: 0,
      });

const fmtDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const varianceBadge = (delta) => {
  if (delta == null) return "bg-slate-100 text-slate-500 border-slate-200";
  if (delta === 0) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (Math.abs(delta) <= 25) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
};

export default function ReconDateSummaryTable({
  data = [],
  loading = false,
  error = null,
  onRetry,
}) {
  const hasRows = Array.isArray(data) && data.length > 0;

  const renderSkeleton = () =>
    Array.from({ length: 6 }).map((_, rowIdx) => (
      <tr key={`recon-date-skeleton-${rowIdx}`} className="animate-pulse">
        {Array.from({ length: 7 }).map((_, cellIdx) => (
          <td key={`cell-${cellIdx}`} className="px-4 py-3">
            <div className="h-3.5 rounded bg-slate-200/80"></div>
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
          <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
            No recon date summary available.
          </td>
        </tr>
      );
    }

    return data.map((row, index) => {
      const delta =
        row.TotalBankTransactions != null && row.TotalCoreTransactions != null
          ? row.TotalBankTransactions - row.TotalCoreTransactions
          : null;

      return (
        <tr
          key={`${row.BankCode || "bank"}-${index}`}
          className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60 transition-colors"
        >
          <td className="px-3 py-2 text-[10px] font-semibold text-slate-400 whitespace-nowrap">
            {index + 1}
          </td>
          <td className="px-3 py-2 text-[11px] font-bold text-slate-900 whitespace-nowrap">
            {row.BankCode || "-"}
          </td>
          <td className="px-3 py-2 text-xs text-slate-700">
            <div className="font-semibold text-slate-900 text-[11px]">
              {fmtDate(row.MinCoreDate)}
              <span className="text-slate-400 mx-1">to</span>
              {fmtDate(row.MaxCoreDate)}
            </div>
            <p className="text-[9px] text-slate-400 uppercase tracking-wide">
              Core Window
            </p>
          </td>
          <td className="px-3 py-2 text-left tabular-nums text-slate-700 text-xs font-semibold whitespace-nowrap">
            {fmtInt(row.TotalCoreTransactions)}
          </td>
          <td className="px-3 py-2 text-xs text-slate-700">
            <div className="font-semibold text-slate-900 text-[11px]">
              {fmtDate(row.MinBankDate)}
              <span className="text-slate-400 mx-1">to</span>
              {fmtDate(row.MaxBankDate)}
            </div>
            <p className="text-[9px] text-slate-400 uppercase tracking-wide">
              Bank Window
            </p>
          </td>
          <td className="px-3 py-2 text-left tabular-nums text-slate-700 text-xs font-semibold whitespace-nowrap">
            {fmtInt(row.TotalBankTransactions)}
          </td>
          <td className="px-3 py-2 text-left">
            <span
              className={`inline-flex items-center justify-end gap-1 rounded-full border px-3 py-1 text-[11px] font-bold ${varianceBadge(
                delta
              )}`}
            >
              {delta == null ? "No Data" : delta > 0 ? `+${fmtInt(delta)}` : fmtInt(delta)}
            </span>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-black text-slate-900">Recon Date Summary</h2>
          <p className="text-xs text-slate-500">
            Min and max transaction dates compared across core and bank systems.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping"></span>
          {loading ? "Loading" : `${data.length} banks`}
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              className="text-[10px] font-semibold uppercase tracking-wide text-rose-700 underline"
              onClick={() => onRetry()}
            >
              Retry
            </button>
          )}
        </div>
      )}

      <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto max-h-[440px] custom-scrollbar text-xs">
          <table className="w-full text-sm">
            <colgroup>
              <col className="w-10" />
              <col className="w-14" />
              <col className="w-28" />
              <col className="w-10" />
              <col className="w-28" />
              <col className="w-12" />
              <col className="w-12" />
            </colgroup>
            <thead className="bg-slate-50 text-[9px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 text-left font-bold w-8">#</th>
                <th className="px-3 py-2 text-left font-bold">Bank</th>
                <th className="px-3 py-2 text-left font-bold">Core Window</th>
                <th className="px-3 py-2 text-left font-bold">Core Txn</th>
                <th className="px-3 py-2 text-left font-bold">Bank Window</th>
                <th className="px-3 py-2 text-left font-bold">Bank Txn</th>
                <th className="px-3 py-2 text-left font-bold">Variance</th>
              </tr>
            </thead>
            <tbody>{renderRows()}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
