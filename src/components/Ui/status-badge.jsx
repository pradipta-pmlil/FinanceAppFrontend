export function StatusBadge({ status }) {
  const colors = {
    approved: "bg-green-100 text-green-800",
    pending: "bg-yellow-100 text-yellow-800",
    draft: "bg-gray-100 text-gray-800",
  };
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${colors[status] || "bg-gray-200"}`}>
      {status}
    </span>
  );
}
