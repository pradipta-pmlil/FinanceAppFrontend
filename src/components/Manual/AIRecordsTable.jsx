import { Sparkles, Check, X } from "lucide-react";

const ROW_HEIGHT = 52; // Fixed height for all rows to sync across tables

export default function AIRecordsTable({
  title,
  count,
  selected,
  total,
  columns,
  rows,
  selectedIds = [],
  onToggleSelect,
  onClear,
  variant = 'ai', // 'core' or 'ai'
}) {
  const isCore = variant === 'core';

  const theme = isCore
    ? {
        icon: <Sparkles className="w-4 h-4" />,
        primary: "text-emerald-600",
        bg: "bg-emerald-50/50",
        stripe: "bg-emerald-100/30",
        checkbox: "bg-emerald-500 border-emerald-500",
        headerBg: "bg-emerald-600",
        border: "border-emerald-100/50",
      }
    : {
        icon: <Sparkles className="w-4 h-4" />,
        primary: "text-purple-600",
        bg: "bg-purple-50/50",
        stripe: "bg-purple-100/30",
        checkbox: "bg-purple-500 border-purple-500",
        headerBg: "bg-purple-600",
        border: "border-purple-100/50",
      };

  // Helper for Long text (Narration) that needs to wrap
  const renderWrappableText = (text, isSelected, isEmptyRow) => {
    if (isEmptyRow) return <span className="text-slate-300 text-[10px]">-</span>;
    return (
      <div
        title={typeof text === "string" ? text : ""}
        className={`
          text-[10px] font-semibold leading-relaxed
          ${isSelected ? "text-slate-700" : "text-slate-600"}
          break-words max-w-full overflow-hidden
        `}
        style={{ 
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}
      >
        {text}
      </div>
    );
  };

  // Helper for Short text (Bank, Branch) that should NOT wrap
  const renderSingleLineText = (text, isSelected, isEmptyRow) => {
    if (isEmptyRow) return <span className="text-slate-300 text-[10px]">-</span>;
    return (
      <div
        title={typeof text === "string" ? text : ""}
        className={`
          text-[10px] font-bold whitespace-nowrap truncate
          ${isSelected ? "text-slate-700" : "text-slate-600"}
        `}
      >
        {text}
      </div>
    );
  };

  return (
    <div className="bg-white flex flex-col w-full h-full border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
      {/* HEADER */}
      <div className="px-5 py-3 border-b border-gray-100 bg-gradient-to-r from-purple-50 to-white shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${theme.bg} ${theme.primary}`}>
              {theme.icon}
            </div>
            <h3 className={`text-sm font-black tracking-tight ${theme.primary} uppercase`}>
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-3">
            {onClear && selected > 0 && (
              <button
                onClick={onClear}
                className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}

            <span
              className={`px-3 py-1 ${theme.bg} ${theme.primary} rounded-full text-[9px] font-black uppercase tracking-widest`}
            >
              {count} Rows
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-2 ml-11">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total: <span className={`${theme.primary} font-black text-sm`}>{total}</span>
          </p>
        </div>
      </div>

      {/* TABLE */}
      <div className="flex-grow overflow-auto min-h-[400px]">
        <table className="w-full border-separate border-spacing-0 table-fixed">
          <thead className="sticky top-0 z-30 shadow-sm">
            <tr className={theme.headerBg} style={{ height: '40px' }}>
              <th 
                className="w-[45px] py-3 text-center text-[9px] font-black text-white uppercase border-b border-white/10"
                style={{ height: '40px' }}
              >
                SN
              </th>
              {/* Dynamic column headers with optimized widths */}
              {(() => {
                const headerList = ["Rec ID", ...columns];
                return headerList.map((col, idx) => {
                  let colWidth = "w-auto";

                  if (isCore) {
                    const widths = [
                      "w-[16%]", // Rec ID - Increased so date doesn't squash
                      "w-[19%]", // Bank
                      "w-[28%]", // Narration - reduced slightly to give space to ID/Bank
                      "w-[22%]", // Branch
                      "w-[18%]", // Debit
                      "w-[18%]", // Credit
                    ];
                    colWidth = widths[idx] || "w-auto";
                  } else {
                    const widths = [
                      "w-[16%]",
                      "w-[14%]",
                      "w-[32%]",
                      "w-[13%]",
                      "w-[20%]",
                    ];
                    colWidth = widths[idx] || "w-auto";
                  }

                  return (
                    <th
                      key={idx}
                      className={`${colWidth} px-4 py-3 text-[9px] font-black text-white uppercase border-b border-white/10 text-left`}
                      style={{ height: '40px' }}
                    >
                      <div className="truncate">{col}</div>
                    </th>
                  );
                });
              })()}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {rows.map((row, index) => {
              const isSelected = selectedIds.includes(row.id);
              const isEmptyRow = row.id?.includes("empty-");
              const rowBg = index % 2 === 0 ? "bg-white" : theme.stripe;
              const activeBg = isSelected ? theme.bg : rowBg;
              const opacity = isEmptyRow ? "opacity-40" : "";

              return (
                <tr
                  key={row.id}
                  onClick={() => !isEmptyRow && onToggleSelect && onToggleSelect(row.original)}
                  className={`group cursor-pointer transition-all duration-150 ${activeBg} ${opacity} hover:brightness-95`}
                  style={{ 
                    height: `${ROW_HEIGHT}px`, 
                    minHeight: `${ROW_HEIGHT}px`,
                    maxHeight: `${ROW_HEIGHT}px`
                  }}
                >
                  {/* Serial Number Column */}
                  <td
                    className={`border-r ${isSelected ? theme.border : "border-gray-100"} transition-colors`}
                    style={{ 
                      height: `${ROW_HEIGHT}px`,
                      verticalAlign: 'middle',
                      padding: '0 4px'
                    }}
                  >
                    <div className="flex flex-col items-center justify-center gap-1 w-full h-full">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                          isSelected
                            ? `${theme.checkbox} border-transparent shadow-sm`
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 text-white stroke-[4px]" />}
                      </div>
                      <span className="text-[8px] font-bold text-slate-300">{index + 1}</span>
                    </div>
                  </td>

                  {/* Recommendation ID Column */}
                  <td 
                    className="px-4 border-l border-gray-50/50"
                    style={{ 
                      height: `${ROW_HEIGHT}px`,
                      verticalAlign: 'middle'
                    }}
                  >
                    <div className="flex flex-col justify-center h-full">
                      <span
                        className={`text-[10px] font-black leading-none mb-0.5 ${
                          isSelected ? theme.primary : "text-slate-700"
                        }`}
                      >
                        {row.col1}
                      </span>
                      <span className="text-[8px] text-slate-400 font-semibold whitespace-nowrap">
                        {row.original?.date || "-"}
                      </span>
                    </div>
                  </td>

                  {/* Render columns based on variant */}
                  {isCore ? (
                    <>
                      {/* Bank Name - Single Line */}
                      <td 
                        className="px-4 border-l border-gray-50/50"
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {renderSingleLineText(row.col2, isSelected, isEmptyRow)}
                      </td>
                      
                      {/* Narration - Wrappable */}
                      <td 
                        className="px-4 border-l border-gray-50/50"
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {renderWrappableText(row.col3, isSelected, isEmptyRow)}
                      </td>
                      
                      {/* Branch - Single Line */}
                      <td 
                        className="px-4 border-l border-gray-50/50"
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {renderSingleLineText(row.col4, isSelected, isEmptyRow)}
                      </td>
                      
                      {/* Debit */}
                      <td
                        className={`px-4 text-[11px] font-bold text-right tabular-nums border-l border-gray-50/50 whitespace-nowrap ${
                          isSelected ? theme.primary : "text-slate-700"
                        }`}
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {isEmptyRow ? "-" : row.col5}
                      </td>
                      
                      {/* Credit */}
                      <td
                        className={`px-4 text-[11px] font-black text-right tabular-nums border-l border-gray-50/50 whitespace-nowrap ${
                          isSelected ? theme.primary : "text-slate-800"
                        }`}
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {isEmptyRow ? "-" : row.col6}
                      </td>
                    </>
                  ) : (
                    <>
                      <td
                        className={`px-4 text-[10px] font-bold text-center border-l border-gray-50/50 whitespace-nowrap ${
                          isSelected ? theme.primary : "text-slate-600"
                        }`}
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {isEmptyRow ? "-" : row.col2}
                      </td>
                      <td 
                        className="px-4 border-l border-gray-50/50"
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {renderWrappableText(row.col3, isSelected, isEmptyRow)}
                      </td>
                      <td 
                        className="px-4 text-[10px] font-semibold border-l border-gray-50/50 text-slate-600 whitespace-nowrap"
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {isEmptyRow ? "-" : row.col4}
                      </td>
                      <td
                        className={`px-4 text-[11px] font-bold text-right tabular-nums border-l border-gray-50/50 whitespace-nowrap ${
                          isSelected ? theme.primary : "text-slate-700"
                        }`}
                        style={{ height: `${ROW_HEIGHT}px`, verticalAlign: 'middle' }}
                      >
                        {isEmptyRow ? "-" : row.col5}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}