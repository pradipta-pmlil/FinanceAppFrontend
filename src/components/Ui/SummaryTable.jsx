import React, { useState, useMemo } from "react";

export default function SummaryTable({ data = [], totalData = [] }) {
  const [coreSort, setCoreSort] = useState(null); // null | "asc" | "desc"
  const [bankSort, setBankSort] = useState(null); // null | "asc" | "desc"

  const fmtInt = (n) =>
    Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });

  const fmtAmt = (n) =>
    Number(n || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getPercentColor = (val) => {
    const num = parseFloat(val);
    if (num >= 99) return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (num >= 90) return "text-blue-700 bg-blue-50 border-blue-200";
    return "text-amber-700 bg-amber-50 border-amber-200";
  };

  const handleCoreSort = () => {
    setBankSort(null);
    setCoreSort((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const handleBankSort = () => {
    setCoreSort(null);
    setBankSort((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  const sortedData = useMemo(() => {
    if (coreSort) {
      return [...data].sort((a, b) =>
        coreSort === "asc"
          ? a.reconciliation_rate_core - b.reconciliation_rate_core
          : b.reconciliation_rate_core - a.reconciliation_rate_core,
      );
    }
    if (bankSort) {
      return [...data].sort((a, b) =>
        bankSort === "asc"
          ? a.reconciliation_rate_bank - b.reconciliation_rate_bank
          : b.reconciliation_rate_bank - a.reconciliation_rate_bank,
      );
    }
    return data;
  }, [data, coreSort, bankSort]);

  const SortButton = ({ active, onClick }) => {
    const isAsc = active === "asc";
    const isDesc = active === "desc";

    return (
      <button
        onClick={onClick}
        title={
          !active
            ? "Sort ascending"
            : isAsc
              ? "Sort descending"
              : "Sort ascending"
        }
        className="inline-flex items-center justify-center w-5 h-5 rounded cursor-pointer transition-all duration-150"
        style={{
          border: active ? "1.5px solid #0f172a" : "1.5px solid #94a3b8",
          background: active ? "#1e293b" : "#ffffff",
          color: active ? "#ffffff" : "#334155",
          boxShadow: active
            ? "0 1px 4px rgba(0,0,0,0.25)"
            : "0 1px 3px rgba(0,0,0,0.15)",
        }}
      >
        <svg viewBox="0 0 10 14" width="10" height="14" fill="none">
          <path
            d="M5 1L2 5H8L5 1Z"
            fill="currentColor"
            opacity={isDesc ? 0.3 : 1}
          />
          <path
            d="M5 13L2 9H8L5 13Z"
            fill="currentColor"
            opacity={isAsc ? 0.3 : 1}
          />
        </svg>
      </button>
    );
  };

  return (
    <div
      className="bg-white border border-slate-200/60 rounded-xl shadow-sm p-4 flex flex-col w-full"
      style={{ maxHeight: "480px" }}
    >
      {/* HEADER */}
      <div className="px-1 pb-2 border-b border-slate-200 flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-bold text-slate-800">
          Bank-wise Reconciliation Summary
        </h2>
      </div>

      {/* TABLE CONTAINER */}
      <div className="mt-3 border border-slate-200 rounded-lg overflow-hidden flex-1 min-h-0 flex flex-col">
        <div className="overflow-x-auto flex flex-col flex-1 min-h-0">
          <table
            className="w-full text-sm border-collapse"
            style={{ tableLayout: "fixed" }}
          >
            <colgroup>
              <col style={{ width: "3%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
            </colgroup>

            {/* STICKY THEAD */}
            <thead className="flex-shrink-0">
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                  #
                </th>
                <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-wider text-slate-500 font-bold border-r border-slate-200">
                  Bank Code
                </th>
                <th
                  colSpan={3}
                  className="px-4 py-2.5 text-center text-[10px] uppercase tracking-wider text-slate-500 font-bold bg-blue-100/80 border-l border-slate-200"
                >
                  <div className="flex items-center justify-center gap-2">
                    <span>Core System</span>
                    <SortButton active={coreSort} onClick={handleCoreSort} />
                  </div>
                </th>
                <th
                  colSpan={3}
                  className="px-4 py-2.5 text-center text-[10px] uppercase tracking-wider text-slate-500 font-bold bg-purple-100/80 border-l border-slate-200"
                >
                  <div className="flex items-center justify-center gap-2">
                    <span>Bank System</span>
                    <SortButton active={bankSort} onClick={handleBankSort} />
                  </div>
                </th>
              </tr>

              <tr className="border-b border-slate-200 text-[9px] uppercase bg-slate-50">
                <th className="bg-slate-50"></th>
                <th className="bg-slate-50 border-r border-slate-200"></th>
                <th className="px-4 py-1.5 text-right bg-blue-100/50 border-l font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Transactions
                </th>
                <th className="px-4 py-1.5 text-right bg-blue-100/50 font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Match Rate
                </th>
                <th className="px-4 py-1.5 text-right bg-blue-100/50 font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Amount
                </th>
                <th className="px-4 py-1.5 text-right bg-purple-100/50 border-l font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Transactions
                </th>
                <th className="px-4 py-1.5 text-right bg-purple-100/50 font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Match Rate
                </th>
                <th className="px-4 py-1.5 text-right bg-purple-100/50 font-semibold text-[9px] uppercase tracking-wider text-slate-500">
                  Amount
                </th>
              </tr>
            </thead>
          </table>

          {/* SCROLLABLE TBODY WRAPPER */}
          <div className="overflow-y-auto flex-1 min-h-0 custom-scrollbar">
            <table
              className="w-full text-sm border-collapse"
              style={{ tableLayout: "fixed" }}
            >
              <colgroup>
                <col style={{ width: "3%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "14.5%" }} />
                <col style={{ width: "14.5%" }} />
                <col style={{ width: "14.5%" }} />
                <col style={{ width: "14.5%" }} />
                <col style={{ width: "14.5%" }} />
                <col style={{ width: "14.5%" }} />
              </colgroup>

              <tbody className="divide-y divide-slate-100">
                {sortedData.map((row, index) => (
                  <tr
                    key={row.bankcode || index}
                    className="hover:bg-slate-50/50 transition-all"
                  >
                    <td className="px-4 py-3 text-[10px] text-slate-400">
                      {index + 1}
                    </td>

                    <td className="px-4 py-3 font-bold bg-white border-r border-slate-200 text-xs text-slate-900">
                      {row.bankcode}
                    </td>

                    {/* CORE — Transactions */}
                    <td className="px-4 py-3 text-right border-l bg-blue-50/40">
                      <div className="text-xs text-slate-700 font-medium">
                        {fmtInt(row.total_transactions_core)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        <span className="text-indigo-500">
                          {fmtInt(row.reconciled_count_core)}
                        </span>
                        {" / "}
                        <span className="text-rose-400">
                          {fmtInt(row.unreconciled_count_core)}
                        </span>
                      </div>
                    </td>

                    {/* CORE — Match Rate */}
                    <td className="px-4 py-3 text-right bg-blue-50/40">
                      <span
                        className={`px-2 py-1 rounded text-[10px] border ${getPercentColor(row.reconciliation_rate_core)}`}
                      >
                        {fmtAmt(row.reconciliation_rate_core)}%
                      </span>
                    </td>

                    {/* CORE — Amount */}
                    <td className="px-4 py-3 text-right bg-blue-50/40">
                      <div className="text-xs text-slate-700 font-medium">
                        {fmtAmt(row.total_amount_core)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        <span className="text-indigo-500">
                          {fmtAmt(row.reconciled_amount_core)}
                        </span>
                        {" / "}
                        <span className="text-rose-400">
                          {fmtAmt(row.unreconciled_amount_core)}
                        </span>
                      </div>
                    </td>

                    {/* BANK — Transactions */}
                    <td className="px-4 py-3 text-right border-l bg-purple-50/40">
                      <div className="text-xs text-slate-700 font-medium">
                        {fmtInt(row.total_transactions_bank)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        <span className="text-purple-500">
                          {fmtInt(row.reconciled_count_bank)}
                        </span>
                        {" / "}
                        <span className="text-rose-400">
                          {fmtInt(row.unreconciled_count_bank)}
                        </span>
                      </div>
                    </td>

                    {/* BANK — Match Rate */}
                    <td className="px-4 py-3 text-right bg-purple-50/40">
                      <span
                        className={`px-2 py-1 rounded text-[10px] border ${getPercentColor(row.reconciliation_rate_bank)}`}
                      >
                        {fmtAmt(row.reconciliation_rate_bank)}%
                      </span>
                    </td>

                    {/* BANK — Amount */}
                    <td className="px-4 py-3 text-right bg-purple-50/40">
                      <div className="text-xs text-slate-700 font-medium">
                        {fmtAmt(row.total_amount_bank)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        <span className="text-purple-500">
                          {fmtAmt(row.reconciled_amount_bank)}
                        </span>
                        {" / "}
                        <span className="text-rose-400">
                          {fmtAmt(row.unreconciled_amount_bank)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}

                {/* TOTAL ROW */}
                {totalData.map((row, index) => (
                  <tr
                    key={index}
                    className="bg-emerald-600 text-white font-bold"
                  >
                    <td></td>
                    <td className="px-4 py-2 bg-emerald-600 text-xs border-r border-emerald-500">
                      {row.bankcode || "Grand Total"}
                    </td>

                    <td className="px-4 py-2 text-right border-l text-xs">
                      <div>{fmtInt(row.total_transactions_core)}</div>
                      <div className="text-[10px] text-emerald-200 mt-0.5">
                        {fmtInt(row.reconciled_count_core)} /{" "}
                        {fmtInt(row.unreconciled_count_core)}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right text-xs">
                      {fmtAmt(row.reconciliation_rate_core)}%
                    </td>
                    <td className="px-4 py-2 text-right text-xs">
                      <div>{fmtAmt(row.total_amount_core)}</div>
                      <div className="text-[10px] text-emerald-200 mt-0.5">
                        {fmtAmt(row.reconciled_amount_core)} /{" "}
                        {fmtAmt(row.unreconciled_amount_core)}
                      </div>
                    </td>

                    <td className="px-4 py-2 text-right border-l text-xs">
                      <div>{fmtInt(row.total_transactions_bank)}</div>
                      <div className="text-[10px] text-emerald-200 mt-0.5">
                        {fmtInt(row.reconciled_count_bank)} /{" "}
                        {fmtInt(row.unreconciled_count_bank)}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right text-xs">
                      {fmtAmt(row.reconciliation_rate_bank)}%
                    </td>
                    <td className="px-4 py-2 text-right text-xs">
                      <div>{fmtAmt(row.total_amount_bank)}</div>
                      <div className="text-[10px] text-emerald-200 mt-0.5">
                        {fmtAmt(row.reconciled_amount_bank)} /{" "}
                        {fmtAmt(row.unreconciled_amount_bank)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
