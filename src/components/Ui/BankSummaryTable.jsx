import React from "react";

export default function BankSummaryTable() {
  const rows = [
    {
      bank: "CZBIL",
      totalCore: 25,
      reconCore: 20,
      unrecon: 5,
      rate: "80.00%",
      coreTotal: 2347214.25,
      reconAmt: 1974183.25,
      unreconAmt: 373031.0,
      totalBank: 32,
    },
    {
      bank: "EBL",
      totalCore: 45,
      reconCore: 29,
      unrecon: 16,
      rate: "64.44%",
      coreTotal: 16465981.28,
      reconAmt: 13328433.6,
      unreconAmt: 3137384.68,
      totalBank: 82,
    },
  ];

  return (
    <div className="bg-white border rounded-lg shadow-sm">
      {/* HEADER */}
      <div className="px-4 py-3 border-b bg-gray-100">
        <h2 className="text-lg font-semibold text-gray-700">
          Bank-wise Reconciliation Summary
        </h2>
      </div>

      {/* TABLE */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b text-gray-600">
              <th className="p-3 text-left">#</th>
              <th className="p-3 text-left">Bank</th>
              <th className="p-3 text-right">Total Trn Core</th>
              <th className="p-3 text-right">Recon Count Core</th>
              <th className="p-3 text-right">Unrecon Count</th>
              <th className="p-3 text-right">Recon Rate</th>
              <th className="p-3 text-right">Core Total</th>
              <th className="p-3 text-right">Recon Amt Core</th>
              <th className="p-3 text-right">Unrecon Amt Core</th>
              <th className="p-3 text-right">Total Trn Bank</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b hover:bg-gray-50 transition">
                <td className="p-3">{index + 1}</td>
                <td className="p-3 font-medium">{row.bank}</td>
                <td className="p-3 text-right">
                  {row.totalCore.toLocaleString()}
                </td>
                <td className="p-3 text-right">
                  {row.reconCore.toLocaleString()}
                </td>
                <td className="p-3 text-right">
                  {row.unrecon.toLocaleString()}
                </td>
                <td className="p-3 text-right">{row.rate}</td>
                <td className="p-3 text-right">
                  {row.coreTotal.toLocaleString("en-US")}
                </td>
                <td className="p-3 text-right">
                  {row.reconAmt.toLocaleString("en-US")}
                </td>
                <td className="p-3 text-right">
                  {row.unreconAmt.toLocaleString("en-US")}
                </td>
                <td className="p-3 text-right">
                  {row.totalBank.toLocaleString()}
                </td>
              </tr>
            ))}

            {/* GRAND TOTAL */}
            <tr className="bg-gray-100 font-semibold">
              <td className="p-3" colSpan={2}>
                Grand Total
              </td>
              <td className="p-3 text-right">2986</td>
              <td className="p-3 text-right">1404</td>
              <td className="p-3 text-right">1582</td>
              <td className="p-3 text-right">47.02%</td>
              <td className="p-3 text-right">49,952,687.12</td>
              <td className="p-3 text-right">30,314,085.77</td>
              <td className="p-3 text-right">19,638,602.35</td>
              <td className="p-3 text-right">915</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
