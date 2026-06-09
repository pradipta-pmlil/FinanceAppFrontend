import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#6366f1", "#10b981", "#8b5cf6", "#14b8a6", "#a78bfa"];

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return 0;
  if (typeof value === "number") return value;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const fmtNum = (n) =>
  toNumber(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

const fmtAmt = (n) =>
  toNumber(n).toLocaleString(undefined, { maximumFractionDigits: 2 });

const formatPercent = (num) => {
  if (!Number.isFinite(num)) return "0.00";
  return num.toFixed(2);
};

const CustomTooltip = ({ active, payload, chartData }) => {
  if (!active || !payload || !payload.length) return null;
  const d = chartData[payload[0].name];
  if (!d) return null;

  return (
    <div
      className="bg-white border rounded-lg shadow-lg px-3 py-2 text-xs"
      style={{ borderColor: d.color }}
    >
      <p className="font-semibold text-slate-700 mb-1">{d.label}</p>
      <p className="text-slate-500">
        Transactions: <b className="text-slate-700">{fmtNum(d.txn)}</b>
      </p>
      <p className="text-slate-500">
        Reconciled: <b style={{ color: d.color }}>{fmtNum(d.recon)}</b>
      </p>
      <p className="text-slate-500">
        Amount: <b className="text-slate-700">{fmtAmt(d.amount)}</b>
      </p>
      <p className="text-slate-500">
        Success Rate: <b style={{ color: d.color }}>{formatPercent(d.rate)}%</b>
      </p>
    </div>
  );
};

export default function ReconFlagChart({ data = [] }) {
  const rows = Array.isArray(data) ? data : [];

  const totalReconciled = rows.reduce(
    (sum, r) => sum + toNumber(r.reconciled_in_flag),
    0,
  );

  const chartData = rows.map((r, i) => {
    const txn = toNumber(r.transaction_count);
    const reconciled = toNumber(r.reconciled_in_flag);

    return {
      label: r.flag_description,
      txn,
      recon: reconciled,
      amount: toNumber(r.total_amount),
      rate: totalReconciled > 0 ? (reconciled / totalReconciled) * 100 : 0,
      color: COLORS[i % COLORS.length],
    };
  });

  const chartDataByIndex = Object.fromEntries(chartData.map((d, i) => [i, d]));

  const pieData = chartData.map((d, i) => ({
    name: i,
    value: d.recon,
  }));

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
        Reconciliation Flag Distribution
      </h3>

      {/* Pie Chart */}
      <div className="h-[220px] mb-5">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              outerRadius={95}
              innerRadius={40}
              paddingAngle={2}
              dataKey="value"
            >
              {pieData.map((_, i) => (
                <Cell
                  key={i}
                  fill={chartData[i].color}
                  stroke="white"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip chartData={chartDataByIndex} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider pb-2 pr-2 w-[38%]">
                Flag
              </th>
              <th className="text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider pb-2 px-1 w-[14%]">
                Txn
              </th>
              <th className="text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider pb-2 px-1 w-[15%]">
                Reconciled
              </th>
              <th className="text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider pb-2 px-1 w-[20%]">
                Amount
              </th>
              <th className="text-left text-[10px] font-semibold text-slate-400 uppercase tracking-wider pb-2 pl-1 w-[13%]">
                Success %
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {chartData.map((d, i) => (
              <tr key={i} className="hover:bg-slate-50 transition-colors">
                {/* Flag label with color dot */}
                <td className="py-2 pr-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="truncate text-slate-700 font-medium leading-tight">
                      {d.label}
                    </span>
                  </div>
                </td>
                {/* Txn */}
                <td className="py-2 px-1 text-left tabular-nums text-slate-600">
                  {fmtNum(d.txn)}
                </td>
                {/* Reconciled */}
                <td
                  className="py-2 px-1 text-left tabular-nums font-medium"
                  style={{ color: d.color }}
                >
                  {fmtNum(d.recon)}
                </td>
                {/* Amount */}
                <td className="py-2 px-1 text-left tabular-nums text-slate-600">
                  {fmtAmt(d.amount)}
                </td>
                {/* Success % */}
                <td className="py-2 pl-1 text-left tabular-nums">
                  <span
                    className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold"
                    style={{
                      color: d.color,
                      backgroundColor: `${d.color}15`,
                    }}
                  >
                    {formatPercent(d.rate)}%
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
