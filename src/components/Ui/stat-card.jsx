export function StatCard({ title, value, change, changeType, icon: Icon }) {
  return (
    <div className="bg-card p-4 rounded shadow flex items-center gap-2">
      {Icon && <Icon className="w-5 h-5" />}
      <div>
        <p className="text-sm text-muted">{title}</p>
        <p className="font-bold">{value}</p>
        <p className="text-xs">{change}</p>
      </div>
    </div>
  );
}
