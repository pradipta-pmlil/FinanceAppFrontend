import React from "react";

export default function ReconFlagTable({ data = [] }) {
  const fmtInt = (n) =>
    Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  const fmtAmt = (n) =>
    Number(n || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const total = data.reduce(
    (acc, row) => {
      acc.txn += row.transaction_count || 0;
      acc.reconciled += row.reconciled_in_flag || 0;
      acc.amount += row.total_amount || 0;
      return acc;
    },
    { txn: 0, reconciled: 0, amount: 0 },
  );

  // Helper for success rate color
  const getSuccessColor = (rate) => {
    const r = parseFloat(rate || 0);
    if (r >= 98) return "text-emerald-600 bg-emerald-50 border-emerald-100";
    if (r >= 90) return "text-blue-600 bg-blue-50 border-blue-100";
    if (r >= 50) return "text-amber-600 bg-amber-50 border-amber-100";
    return "text-rose-600 bg-rose-50 border-rose-100";
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col w-full h-full">
      {/* HEADER */}
      <div className="px-6 py-4 border-b border-slate-100 bg-white rounded-t-xl">
        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <span className="w-1 h-5 bg-rose-500 rounded-full"></span>
          Reconciliation Flags
        </h2>
      </div>

      <div className="overflow-x-auto flex-1 custom-scrollbar">
        <table className="w-full table-fixed text-sm text-left whitespace-nowrap">
          <colgroup>
            <col className="w-10" />
            <col className="w-12" />
            <col className="w-28" />
            <col className="w-20" />
            <col className="w-20" />
            <col className="w-20" />
            <col className="w-20" />
          </colgroup>
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-3 font-semibold tracking-wider w-12">#</th>
              <th className="px-4 py-3 font-semibold tracking-wider w-16">
                Flag
              </th>
              <th className="px-4 py-3 font-semibold tracking-wider">
                Description
              </th>
              <th className="px-4 py-3 text-left font-semibold tracking-wider">
                Txn Count
              </th>
              <th className="px-4 py-3 text-left font-semibold tracking-wider">
                Reconciled
              </th>
              <th className="px-4 py-3 text-left font-semibold tracking-wider">
                Success %
              </th>
              <th className="px-4 py-3 text-left font-semibold tracking-wider">
                Total Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, index) => (
              <tr
                key={`${row.reconflag ?? "null"}-${index}`}
                className="hover:bg-slate-50 transition-colors duration-150"
              >
                <td className="px-4 py-4 text-slate-400 text-xs font-medium">
                  {index + 1}
                </td>

                {/* Flag Badge */}
                <td className="px-4 py-4">
                  <span className="inline-flex items-center justify-center min-w-[30px] px-2 py-1 rounded text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 font-mono shadow-sm">
                    {row.reconflag ?? "-"}
                  </span>
                </td>

                <td className="px-4 py-4 text-slate-700 font-medium">
                  {row.flag_description}
                </td>

                <td className="px-4 py-4 text-left tabular-nums text-slate-600">
                  {fmtInt(row.transaction_count)}
                </td>

                <td className="px-4 py-4 text-left tabular-nums text-slate-600">
                  {fmtInt(row.reconciled_in_flag)}
                </td>

                <td className="px-4 py-4 text-left tabular-nums">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getSuccessColor(
                      row.success_rate,
                    )}`}
                  >
                    {fmtAmt(row.success_rate)}%
                  </span>
                </td>

                <td className="px-4 py-4 text-left tabular-nums font-semibold text-slate-800">
                  {row.total_amount != null ? fmtAmt(row.total_amount) : "-"}
                </td>
              </tr>
            ))}
          </tbody>

          {data.length > 0 && (
            <tfoot className="sticky bottom-0 z-10">
              <tr className="bg-slate-50 border-t-2 border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
                <td className="px-4 py-3"></td>
                <td
                  className="px-4 py-3 font-bold text-slate-800 text-xs uppercase tracking-wide"
                  colSpan={2}
                >
                  Total Summary
                </td>
                <td className="px-4 py-3 text-left font-black text-slate-900 tabular-nums">
                  {fmtInt(total.txn)}
                </td>
                <td className="px-4 py-3 text-left font-black text-slate-900 tabular-nums">
                  {fmtInt(total.reconciled)}
                </td>
                <td className="px-4 py-3 text-left font-bold text-slate-400">
                  -
                </td>
                <td className="px-4 py-3 text-left font-black text-slate-900 tabular-nums text-sm">
                  {fmtAmt(total.amount)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
