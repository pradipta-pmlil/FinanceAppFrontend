export default function MetricCard({ title, value, icon }) {
  return (
    <div className="bg-white shadow-md rounded-xl p-6 hover:shadow-xl transition">
      <div className="flex items-center justify-between">
        <h4 className="text-gray-600 font-medium">{title}</h4>
        <span className="text-indigo-500">{icon}</span>
      </div>

      <p className="mt-4 text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
