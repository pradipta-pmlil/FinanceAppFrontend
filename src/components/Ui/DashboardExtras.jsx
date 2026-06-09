import React from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from "recharts";

/* ================= BANK LEDGER MOVEMENT ================= */
export function BankLedgerMovementChart() {
  const data = [
    { month: "Jan", value: 400 },
    { month: "Feb", value: 600 },
    { month: "Mar", value: 800 },
    { month: "Apr", value: 500 },
    { month: "May", value: 700 },
  ];

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Bank Ledger Movement</h3>
      <div className="w-full h-64">
        <ResponsiveContainer>
          <LineChart data={data}>
            <defs>
              <linearGradient id="gradient1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} dot={{ r:5 }} activeDot={{ r:7 }} fill="url(#gradient1)" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ================= CASH FLOW ================= */
export function CashFlowChart() {
  const data = [
    { month: "Jan", inflow: 1200 },
    { month: "Feb", inflow: 900 },
    { month: "Mar", inflow: 1400 },
    { month: "Apr", inflow: 1000 },
  ];

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Cash Flow</h3>
      <div className="w-full h-64">
        <ResponsiveContainer>
          <BarChart data={data}>
            <defs>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ec4899" stopOpacity={0.8}/>
                <stop offset="100%" stopColor="#f472b6" stopOpacity={0.3}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="inflow" fill="url(#barGradient)" radius={[8,8,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ================= MONTHLY BALANCE ================= */
export function MonthlyBalanceChart() {
  const data = [
    { month: "Jan", balance: 2000 },
    { month: "Feb", balance: 2600 },
    { month: "Mar", balance: 3000 },
    { month: "Apr", balance: 2800 },
  ];

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Monthly Balance</h3>
      <div className="w-full h-64">
        <ResponsiveContainer>
          <LineChart data={data}>
            <defs>
              <linearGradient id="gradient2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3}/>
                <stop offset="100%" stopColor="#22c55e" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="balance" stroke="#22c55e" strokeWidth={3} dot={{ r:5 }} activeDot={{ r:7 }} fill="url(#gradient2)" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ================= BANK DIFFERENCES TABLE ================= */
export function BankDifferencesTable() {
  const rows = [
    { date:"2025-10-01", desc:"Cheque Clearance", amount:-12500, status:"Pending" },
    { date:"2025-10-03", desc:"Bank Charges", amount:-1200, status:"Review" },
    { date:"2025-10-05", desc:"Deposit", amount:5000, status:"Completed" },
  ];

  const statusClasses = {
    Pending: "bg-red-100 text-red-600",
    Review: "bg-yellow-100 text-yellow-700",
    Completed: "bg-green-100 text-green-600"
  };

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Bank Differences</h3>
      <div className="overflow-x-auto rounded-lg shadow-lg">
        <table className="w-full border border-gray-200">
          <thead className="bg-gray-50 text-gray-700 text-sm">
            <tr>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Description</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {rows.map((row,i) => (
              <tr key={i} className="border-t hover:bg-gray-50 transition">
                <td className="p-3">{row.date}</td>
                <td className="p-3">{row.desc}</td>
                <td className="p-3 text-right">{row.amount.toLocaleString()}</td>
                <td className="p-3 text-center">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusClasses[row.status]}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
