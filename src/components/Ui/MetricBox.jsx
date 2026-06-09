export default function MetricBox({ label, value, color, subtitle }) {
  const numericValue = parseFloat(value);

  return (
    <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-5 flex-1">
      <p className="text-gray-700 text-sm font-medium">{label}</p>

      <h2 className={`text-2xl font-semibold mt-1 ${color}`}>
        {value}
      </h2>
      <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
      <div className="mt-4 flex flex-col gap-1">
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full ${color.replace("text", "bg")}`}
            style={{ width: `${numericValue}%` }}
          ></div>
        </div>
        <p className="text-xs text-gray-600 font-medium">
          {numericValue.toFixed(2)}%
        </p>

      </div>
    </div>
  );
}
