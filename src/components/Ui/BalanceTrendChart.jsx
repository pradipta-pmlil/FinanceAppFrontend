import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const formatNumber = (value) => {
  if (!Number.isFinite(value)) return "0";
  return value.toLocaleString();
};

const formatDate = (value) => {
  if (!value) return "";
  return String(value).slice(0, 10);
};

export default function BalanceTrendChart({
  data = [],
  loading,
  error,
  onRetry,
  bankCode,
  accountNo,
  fillHeight = false,
}) {
  const bankLabel = bankCode && bankCode !== "all" ? bankCode : "All Banks";
  const accountLabel = accountNo && accountNo !== "all" ? accountNo : "All Accounts";
  const bankColor = "#2563eb";
  const bankColorSoft = "#60a5fa";
  const coreColor = "#ea580c";
  const coreColorSoft = "#fb923c";
  const tickStep = 100000;
  const maxValue = Array.isArray(data)
    ? data.reduce(
        (max, row) =>
          Math.max(
            max,
            Number(row?.bankBalance || 0),
            Number(row?.coreBalance || 0)
          ),
        0
      )
    : 0;
  const maxTick = Math.max(tickStep, Math.ceil(maxValue / tickStep) * tickStep);
  const yTicks = Array.from(
    { length: Math.floor(maxTick / tickStep) + 1 },
    (_, index) => index * tickStep
  );

  const tooltipContent = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
    return (
      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg">
        <p className="text-xs font-semibold text-slate-600">Date: {formatDate(label)}</p>
        <div className="mt-1 space-y-1 text-xs">
          {payload.map((entry) => (
            <div key={entry.dataKey} className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="font-medium text-slate-600">
                {entry.name}: {formatNumber(Number(entry.value))}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const shellClass = fillHeight
    ? "h-full min-h-0 flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm p-3"
    : "bg-white border border-slate-200 rounded-2xl shadow-sm p-6";

  const chartBlockClass = fillHeight
    ? "flex-1 w-full min-h-[14rem]"
    : "w-full h-72";

  return (
    <div className={shellClass}>
      <div
        className={`flex flex-col md:flex-row md:items-center md:justify-between gap-2 shrink-0 ${
          fillHeight ? "mb-3" : "mb-4"
        }`}
      >
        <div>
          <h3 className={fillHeight ? "text-base font-bold text-slate-800" : "text-lg font-bold text-slate-800"}>
            Balance Trend
          </h3>
          <p className="text-xs text-slate-500">
            {bankLabel} · {accountLabel} · Bank vs core balances across the selected period.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: bankColor }} />
            Bank Balance
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: coreColor }} />
            Core Balance
          </span>
        </div>
      </div>

      <div className={chartBlockClass}>
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Loading balance trend...
          </div>
        ) : error ? (
          <div className="h-full flex flex-col items-center justify-center text-rose-500 text-sm gap-2">
            <span>{error}</span>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="px-3 py-1.5 rounded-md bg-rose-50 text-rose-600 text-xs font-semibold"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            No balance data for the selected filters.
          </div>
        ) : (
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 10, right: 12, left: 24, bottom: 0 }}>
              <defs>
                <linearGradient id="balanceTrendBankStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={bankColorSoft} />
                  <stop offset="100%" stopColor={bankColor} />
                </linearGradient>
                <linearGradient id="balanceTrendCoreStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={coreColorSoft} />
                  <stop offset="100%" stopColor={coreColor} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fill: "#64748b", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <YAxis
                tickFormatter={formatNumber}
                width={90}
                ticks={yTicks}
                tick={{ fill: "#64748b", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <Tooltip content={tooltipContent} />
              <Line
                type="natural"
                dataKey="bankBalance"
                name="Bank Balance"
                stroke="url(#balanceTrendBankStroke)"
                strokeWidth={2.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls
                dot={false}
                activeDot={{
                  r: 5,
                  strokeWidth: 2,
                  fill: "#ffffff",
                  stroke: bankColor,
                }}
                isAnimationActive
                animationDuration={900}
                animationEasing="ease-out"
              />
              <Line
                type="natural"
                dataKey="coreBalance"
                name="Core Balance"
                stroke="url(#balanceTrendCoreStroke)"
                strokeWidth={2.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                connectNulls
                dot={false}
                activeDot={{
                  r: 5,
                  strokeWidth: 2,
                  fill: "#ffffff",
                  stroke: coreColor,
                }}
                isAnimationActive
                animationDuration={900}
                animationEasing="ease-out"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
