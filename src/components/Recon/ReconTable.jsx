import React, { useState } from "react";
function DateCell({ iso }) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return <span className="text-[#4A5568]">{d.toLocaleDateString()}</span>;
}

function DateOnlyCell({ value }) {
  if (!value) return "-";
  if (typeof value === "string") {
    // Handles "YYYY-MM-DD 00:00:00" and ISO strings.
    const datePart = value.split(" ")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart))
      return <span className="text-[#4A5568]">{datePart}</span>;
  }
  const d = new Date(value);
  if (isNaN(d.getTime()))
    return <span className="text-[#4A5568]">{String(value)}</span>;
  return (
    <span className="text-[#4A5568]">{d.toISOString().split("T")[0]}</span>
  );
}

export default function ReconTable({ rows = [], onRowClick, filter = "All" }) {
  const [selectedId, setSelectedId] = useState(null);

  const shortenRemark = (value, maxLen = 12) => {
    if (value === null || value === undefined) return "-";
    const text = String(value);
    if (!text.trim()) return "-";
    return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text;
  };

  function handleSelect(row) {
    setSelectedId((prev) =>
      prev === row.reconbatchno ? null : row.reconbatchno,
    );
    onRowClick(row);
  }

  const getStatusStyle = (status) => {
    const s = status?.toLowerCase();
    if (s === "approved" || s === "admin")
      return "bg-[#E6F6F4] text-[#48BB78] border-[#C6F6D5]";
    if (s === "pending") return "bg-[#FFF9E6] text-[#F6AD55] border-[#FEEBC8]";
    return "bg-[#F7FAFC] text-[#A0AEC0] border-[#E2E8F0]";
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-max text-sm border-collapse">
          <thead>
            <tr className="text-[#718096] font-semibold border-b border-gray-50">
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap">
                SN
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[110px]">
                Bank Cr
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[110px]">
                Bank Dr
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[110px]">
                Core Dr
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[110px]">
                Core Cr
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[160px]">
                Created By
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[130px]">
                Created Date
              </th>
              {filter !== "Draft" && (
                <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[160px]">
                  Forwarded By
                </th>
              )}
              {filter !== "Draft" && (
                <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[130px]">
                  Approved Date
                </th>
              )}
              <th className="px-3 py-5 text-center uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[120px]">
                Status
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[140px]">
                Forwarded Remark
              </th>
              <th className="px-3 py-5 text-left uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[120px]">
                Bank Code
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-50">
            {rows.map((r, i) => {
              const isSelected = selectedId === r.reconbatchno;
              const createdBy =
                r.createdby && r.createdby !== 0 ? r.createdby : "**";
              const approvedBy =
                r.approvedby && r.approvedby !== 0 ? r.approvedby : "**";

              const createdDate = r.createddate || null;
              const approvedDate = r.approvedate || null;

              const bankCr = Number(r.bankcreditsum || 0);
              const bankDr = Number(r.bankdebitsum || 0);
              const coreDr = Number(r.coreamountsum || 0);
              const coreCr = Number(r.corecramountsum || 0);

              return (
                <tr
                  key={r.reconbatchno || i}
                  onClick={() => handleSelect(r)}
                  className={`cursor-pointer transition-colors 
                  ${isSelected ? "bg-[#FDF2F7]" : "hover:bg-gray-50"}
                `}
                >
                  {/* SN */}
                  <td className="px-3 py-5 font-bold text-[#2D3748] whitespace-nowrap">
                    {i + 1}
                  </td>

                  {/* Bank Cr (2) */}
                  <td className="px-3 py-5">
                    <div className="text-[#4A5568] font-medium">
                      {bankCr.toLocaleString()}
                    </div>
                  </td>

                  {/* Bank Dr (3) */}
                  <td className="px-3 py-5">
                    <div className="text-[#4A5568] font-medium">
                      {bankDr.toLocaleString()}
                    </div>
                  </td>

                  {/* Core Dr (4) */}
                  <td className="px-3 py-5">
                    <div className="text-[#4A5568] font-medium">
                      {coreDr.toLocaleString()}
                    </div>
                  </td>

                  {/* Core Cr (5) */}
                  <td className="px-3 py-5">
                    <div className="text-[#4A5568] font-medium">
                      {coreCr.toLocaleString()}
                    </div>
                  </td>

                  {/* Created By */}
                  <td className="px-3 py-5 text-[#4A5568]">{createdBy}</td>

                  {/* Created Date (remove time) */}
                  <td className="px-3 py-5">
                    <DateOnlyCell value={createdDate} />
                  </td>

                  {/* Approved By (All, Approved) */}
                  {filter !== "Draft" && (
                    <td className="px-3 py-5 text-[#A0AEC0]">{approvedBy}</td>
                  )}

                  {/* Approved Date (All, Approved) */}
                  {filter !== "Draft" && (
                    <td className="px-3 py-5">
                      <DateOnlyCell value={approvedDate} />
                    </td>
                  )}

                  {/* Status (10) */}
                  <td className="px-3 py-5 text-center">
                    <span
                      className={`px-4 py-1.5 rounded-full text-[11px] font-bold border transition-all ${getStatusStyle(r.approvalstatus)}`}
                    >
                      {r.approvalstatus || "Pending"}
                    </span>
                  </td>

                  {/* Approved Remark (forwardremarks) */}
                  <td className="px-4 py-5 text-[#4A5568] max-w-[180px] truncate">
                    <span title={r.forwardremarks || ""}>
                      {shortenRemark(r.forwardremarks, 12)}
                    </span>
                  </td>

                  {/* Bank Code (all) */}
                  <td className="px-4 py-5 text-[#4A5568] font-medium whitespace-nowrap">
                    {(() => {
                      const bank = r.bankcode || "-";
                      const core = r.coreBankCode || r.corebankcode || "-";
                      return `[${bank}, ${core}]`;
                    })()}
                  </td>
                </tr>
              );
            })}

            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={filter === "Draft" ? 10 : 12}
                  className="py-20 text-center text-gray-400 italic"
                >
                  No recon records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
