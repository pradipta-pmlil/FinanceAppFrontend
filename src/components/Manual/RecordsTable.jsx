import { useState } from "react";
import { Database, Landmark, Check, X, FileText } from "lucide-react"; // Added 'X' icon

export default function RecordsTable({
  title,
  selected,
  columns,
  rows,
  selectedIds = [],
  onToggleSelect,
  onClear, // <--- New Prop accepted here
  variant, // 'ai' | 'core' | undefined - allows forced rendering mode
  scrollHeight,
}) {
  const isCore = variant === 'core' ? true : title?.toLowerCase().includes("core");
  const isAI = variant === 'ai' ? true : (title?.toLowerCase().includes("ai") || title?.toLowerCase().includes("recommendation"));
  const isRaw = variant === 'ai-raw';
  const isManual = !isCore && !isAI && !isRaw;
  const hasFileColumn = columns?.some(
    (col) => typeof col === "string" && col.toLowerCase() === "file"
  );

  const theme = isCore
    ? {
        icon: <Database className="w-4 h-4" />,
        primary: "text-emerald-600",
        bg: "bg-emerald-50/50",
        stripe: "bg-emerald-100/30",
        checkbox: "bg-emerald-500 border-emerald-500",
        headerBg: "bg-emerald-600",
        border: "border-emerald-100/50",
      }
    : {
        icon: <Landmark className="w-4 h-4" />,
        primary: "text-indigo-600",
        bg: "bg-indigo-50/50",
        stripe: "bg-indigo-100/30",
        checkbox: "bg-indigo-500 border-indigo-500",
        headerBg: "bg-[#7c6df2]",
        border: "border-indigo-100/50",
      };

  const renderTextCell = (text, isSelected) => {
  return (
    <div
      title={typeof text === "string" ? text : ""}
      className={`
        text-[10px] font-bold leading-[1.2]
        ${isSelected ? "text-slate-700" : "text-slate-500"}
        overflow-hidden
        line-clamp-2
        cursor-help
      `}
    >
      {text}
    </div>
  );
};

  const normalizeFileUrl = (rawPath) => {
    if (rawPath === 0 || rawPath === "0") return null;
    if (!rawPath || typeof rawPath !== "string") return null;
    const trimmed = rawPath.trim();
    if (!trimmed || trimmed === "0") return null;

    // Already a web URL (most common for PDFs served by backend)
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    // Some backends send "http:example.com/a.pdf" (missing //)
    if (/^https?:[^/]/i.test(trimmed)) return trimmed.replace(/^https?:/i, (m) => `${m}//`);

    if (trimmed.startsWith("file://")) return trimmed;
    if (trimmed.startsWith("\\\\")) {
      const withoutPrefix = trimmed.replace(/^\\\\+/, "");
      return `file://${withoutPrefix.replace(/\\/g, "/")}`;
    }
    if (trimmed.startsWith("//")) {
      // Protocol-relative URL from backend (e.g. "//host/path/to.pdf")
      // Treat it as a web URL, not a file path.
      return `${window.location.protocol}${trimmed}`;
    }
    if (/^[A-Za-z]:\\/.test(trimmed)) {
      return `file:///${trimmed.replace(/\\/g, "/")}`;
    }
    if (/^[A-Za-z]:\//.test(trimmed)) {
      return `file:///${trimmed}`;
    }

    // Relative path from API (e.g. "/media/a.pdf" or "media/a.pdf") → open on current origin
    if (trimmed.startsWith("/")) return `${window.location.origin}${trimmed}`;
    if (!trimmed.includes("://") && !trimmed.includes("\\") && !trimmed.startsWith("#")) {
      // "media/a.pdf" -> "https://current-host/media/a.pdf"
      if (trimmed.includes("/")) return `${window.location.origin}/${trimmed.replace(/^\/+/, "")}`;
    }

    // If the API is returning host/path without protocol, default to http://
    // Examples: "10.0.0.5:8080/files/a.pdf", "example.com/a.pdf", "localhost:3000/a.pdf"
    const looksLikeHostOrDomain =
      /^(localhost)(:\d+)?(\/|$)/i.test(trimmed) ||
      /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/|$)/.test(trimmed) ||
      /^[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:\d+)?(\/|$)/.test(trimmed);

    if (looksLikeHostOrDomain) return `http://${trimmed}`;

    // Fallback: still try http://, since users expect a clickable web link here.
    return `http://${trimmed.replace(/^\/+/, "")}`;
  };

  const renderFileCell = (rawPath) => {
    const fileUrl = normalizeFileUrl(rawPath);
    if (!fileUrl) return null;

    return (
      <a
        href={encodeURI(fileUrl)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
        title={fileUrl}
        className="inline-flex items-center justify-center text-slate-500 hover:text-slate-700 cursor-pointer pointer-events-auto"
      >
        <FileText className="w-3.5 h-3.5" />
      </a>
    );
  };

  const bodyStyle = scrollHeight ? { maxHeight: scrollHeight } : undefined;

  return (
    // Set to w-full to use all available space in its parent container
    <div className="bg-white flex flex-col w-full h-full border border-gray-100 overflow-hidden">
      {/* HEADER SECTION - Tighter padding */}
      <div className="px-3 py-2 border-b border-gray-100 bg-white shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${theme.bg} ${theme.primary}`}>
              {theme.icon}
            </div>
            <h3 className={`text-sm font-black tracking-tight ${theme.primary} uppercase`}>
              {title}
            </h3>
          </div>

          {/* RIGHT SIDE ACTIONS */}
          <div className="flex items-center gap-3">
            {/* Clear Button - Only shows if items are selected and onClear is passed */}
            {onClear && selected > 0 && (
                <button 
                  onClick={onClear}
                  className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded transition-colors"
                >
                  <X className="w-3 h-3" /> Clear
                </button>
            )}

            <span className={`px-2 py-0.5 ${theme.bg} ${theme.primary} rounded-full text-[8px] font-black uppercase tracking-widest`}>
              {rows.length} Total
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 ml-9">
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
            Sum: <span className={`${theme.primary} font-black`}>{selected || "0.00"}</span>
          </p>
        </div>
      </div>

      {/* TABLE BODY - Forced table-fixed and no scroll */}
      <div className="flex-grow overflow-y-auto overflow-x-hidden" style={bodyStyle}>
        <table className="w-full border-separate border-spacing-0 table-fixed"> 
          <thead className="sticky top-0 z-30 shadow-sm">
            <tr className={theme.headerBg}>
              <th className="w-[30px] py-2 text-center text-[9px] font-black text-white uppercase border-b border-white/10 border-r border-white/10">
                SN
              </th>
              {/* If rows include a RecommendationID, render a Rec ID header before the configured columns */}
              {(() => {
                const extraHeaders = [];
                // Only add Rec ID header for AI tables to avoid impacting non-AI tables
                if (!isRaw && isAI && rows && rows[0] && (rows[0].original?.RecommendationID !== undefined || rows[0].RecommendationID !== undefined)) {
                  extraHeaders.push("Rec ID");
                }
                const headerList = isRaw ? (rows[0] ? Object.keys(rows[0]) : []) : [...extraHeaders, ...columns];
                return headerList.map((c, idx) => {
                  // Aggressive width management to prevent horizontal scrolling
                  let colWidth = "w-auto";
                  if (isCore) {
                    // Core: give more space to Narration, tighten Debit/Credit
                    const widths = hasFileColumn
                      ? [
                          "w-[10%]", // Bank Code
                          "w-[12%]", // Branch
                          "w-[24%]", // Narration
                          "w-[8%]",  // Debit (narrow)
                          "w-[8%]",  // Credit (narrow)
                          "w-[14%]", // Voucher No
                          "w-[12%]", // Subledger No
                          "w-[6%]",  // File
                        ]
                      : [
                          "w-[10%]", // Bank Code
                          "w-[12%]", // Branch
                          "w-[28%]", // Narration
                          "w-[8%]",  // Debit (narrow)
                          "w-[8%]",  // Credit (narrow)
                          "w-[16%]", // Voucher No
                          "w-[14%]", // Subledger No
                        ];
                    colWidth = widths[idx] || "w-auto";
                  } else if (isAI) {
                    // AI table: support either 4 columns (default) or 5 columns (when Debit+Credit provided)
                    const widths = [
                      "w-[10%]",
                      "w-[16%]",
                      "w-[42%]",
                      "w-[17%]",
                      "w-[15%]",
                    ];
                    colWidth = widths[idx] || "w-auto";
                  } else {
                    // Bank manual table: more space for Narration, tighter Debit/Credit
                    const widths = hasFileColumn
                      ? [
                          "w-[12%]", // Bank Code
                          "w-[56%]", // Narration
                          "w-[11%]", // Debit (narrow)
                          "w-[14%]", // Credit (narrow)
                          "w-[7%]",  // File
                        ]
                      : [
                          "w-[12%]", // Bank Code
                          "w-[60%]", // Narration
                          "w-[11%]", // Debit (narrow)
                          "w-[14%]", // Credit (narrow)
                        ];
                    colWidth = widths[idx] || "w-auto";
                  }

                  const isMoneyHeader =
                    isManual && typeof c === "string" && (c.toLowerCase().includes("debit") || c.toLowerCase().includes("credit"));
                  const alignClass = isMoneyHeader ? "text-center" : "text-left";

                  return (
                    <th
                      key={idx}
                      className={`${colWidth} px-1.5 py-2 text-[9px] font-black text-white uppercase border-b border-white/10 ${alignClass} truncate`}
                    >
                      {c}
                    </th>
                  );
                });
              })()}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {isRaw ? (
              // Render raw object columns for AI arrays exactly as received from API
              (rows || []).map((row, index) => {
                const id = row.id || row.coreid || row.bankid || row.qrid || `ai-raw-${index}`;
                const rowBg = index % 2 === 0 ? "bg-white" : theme.stripe;
                  return (
                  <tr key={id} className={`group ${rowBg}`}>
                    <td className={`py-2 align-top border-r border-gray-100`}>
                      <div className="flex flex-col items-center gap-1">
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all border-slate-300 bg-white`}>
                        </div>
                        <span className="text-[8px] font-bold text-slate-300">{index + 1}</span>
                      </div>
                    </td>
                    {/* Render each key/value from the object */}
                    {(Object.keys(row) || []).map((key, kidx) => {
                      let value = row[key];
                      if (value === null || value === undefined) value = "-";
                      // format ISO dates to date-only for readability
                      if (typeof value === 'string' && (key.toLowerCase().includes('date') || value.includes('T'))) {
                        value = value.toString().split('T')[0];
                      } else if (typeof value === 'object') {
                        try { value = JSON.stringify(value); } catch(e) { value = String(value); }
                      }

                      return (
                        <td key={kidx} className={`px-1.5 py-2 align-top border-l border-gray-50/50 text-[10px] font-medium text-slate-700 truncate`}>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-black leading-none truncate text-slate-700">{value}</span>
                            <span className="text-[8px] text-slate-400 font-bold tabular-nums">{key}</span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              rows.map((row, index) => {
                const isSelected = selectedIds.includes(row.id);
                const rowBg = index % 2 === 0 ? "bg-white" : theme.stripe;
                const activeBg = isSelected ? theme.bg : rowBg;

                return (
                  <tr
                    key={row.id}
                    onClick={() => onToggleSelect && onToggleSelect(row.original)}
                    className={`group cursor-pointer transition-all duration-150 ${activeBg} hover:brightness-95`}
                  >
                    <td className={`py-2 align-top border-r ${isSelected ? theme.border : 'border-gray-100'} transition-colors`}>
                      <div className="flex flex-col items-center gap-1">
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? `${theme.checkbox} border-transparent shadow-sm` : "border-slate-300 bg-white"
                        }`}>
                          {isSelected && <Check className="w-2 h-2 text-white stroke-[4px]" />}
                        </div>
                        <span className="text-[8px] font-bold text-slate-300">{index + 1}</span>
                      </div>
                    </td>

                    {/* Optional RecommendationID column */}
                    {isAI && row.original?.RecommendationID !== undefined && (
                      <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                        <div className="flex flex-col">
                          <span className={`text-[9px] font-black leading-none truncate ${isSelected ? theme.primary : "text-slate-700"}`}>
                            {row.original.RecommendationID}
                          </span>
                          <span className="text-[8px] text-slate-400 font-bold tabular-nums">
                            {row.original.date && row.original.date !== "-" ? row.original.date : (row.original.date?.slice(2) || '-')}
                          </span>
                        </div>
                      </td>
                    )}
                    <td className="px-1.5 py-2 align-top">
                      <div className="flex flex-col">
                          <span className={`text-[9px] font-black leading-none truncate ${isSelected ? theme.primary : "text-slate-700"}`}>
                           {row.col1}
                          </span>
                          {/* If no RecommendationID was present, still render date under the first column */}
                          {!(isAI && row.original?.RecommendationID !== undefined) && (
                            <span className="text-[8px] text-slate-400 font-bold tabular-nums">
                             {row.original.date && row.original.date !== "-" ? row.original.date : (row.original.date?.slice(2) || '-')}
                            </span>
                          )}
                      </div>
                    </td>

                    {isCore ? (
                      <>
                        <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                          {renderTextCell(row.col2, isSelected)}
                        </td>
                        <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                          {renderTextCell(row.col3, isSelected)}
                        </td>
                        <td className="px-1 py-1.5 text-[10px] font-bold text-slate-500 tabular-nums align-top border-l border-gray-50/50 truncate text-center">
                          {row.col4}
                        </td>
                        <td className={`px-1 py-1.5 text-[10px] font-black text-center tabular-nums align-top border-l border-gray-50/50 truncate ${isSelected ? theme.primary : "text-slate-800"}`}>
                          {row.col5}
                        </td>
                        <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                          {renderTextCell(row.original?.voucherno ?? "-", isSelected)}
                        </td>
                        <td className="px-1.5 py-2 align-top border-l border-gray-50/50 text-[9px] font-bold text-slate-400 truncate">
                          {row.original?.subledgerno ?? "-"}
                        </td>
                        {hasFileColumn && (
                          <td className="px-1.5 py-2 align-top border-l border-gray-50/50 text-center">
                            {renderFileCell(row.original?.source_file_path)}
                          </td>
                        )}
                      </>
                    ) : (
                      <>
                        <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                          {renderTextCell(row.col2, isSelected)}
                        </td>
                        {/* For AI table, col3 is Narration (text), for Bank table col3 is Debit (number) */}
                        {isAI ? (
                          // AI layout: col2 = Bank/Acc, col3 = Narration (text), col4 = Debit, col5 = Credit (optional)
                          <>
                            <td className="px-1.5 py-2 align-top border-l border-gray-50/50">
                              {renderTextCell(row.col3, isSelected)}
                            </td>
                            <td className={`px-1.5 py-2 text-[10px] font-black text-right tabular-nums align-top border-l border-gray-50/50 whitespace-nowrap ${isSelected ? theme.primary : "text-slate-800"}`}>
                              {row.col4}
                            </td>
                            {row.col5 !== undefined && (
                              <td className={`px-1.5 py-2 text-[10px] font-black text-right tabular-nums align-top border-l border-gray-50/50 whitespace-nowrap ${isSelected ? theme.primary : "text-slate-800"}`}>
                                {row.col5}
                              </td>
                            )}
                          </>
                        ) : (
                          <>
                            <td className="px-1 py-1.5 text-[10px] font-bold text-slate-500 tabular-nums align-top border-l border-gray-50/50 truncate text-center">
                              {row.col3}
                            </td>
                            <td
                              className={`px-1 py-1.5 text-[10px] font-black tabular-nums align-top border-l border-gray-50/50 truncate text-center ${
                                isSelected ? theme.primary : "text-slate-800"
                              }`}
                            >
                              {row.col4}
                            </td>
                            {hasFileColumn && (
                              <td className="px-1.5 py-2 align-top border-l border-gray-50/50 text-center">
                                {renderFileCell(row.original?.source_file_path)}
                              </td>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}