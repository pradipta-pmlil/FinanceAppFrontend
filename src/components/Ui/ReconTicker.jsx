// src/components/Ui/ReconTicker.jsx
import { useMemo } from "react";

const colorClass = (rate) => {
  const v = Number(rate);
  if (v >= 95) return "text-emerald-600";
  if (v >= 85) return "text-amber-500";
  return "text-rose-500";
};

export default function ReconTicker({ summaryData }) {
  const items = useMemo(() => {
    const rows = summaryData?.comparison_data || [];
    return rows.map((row) => ({
      code: row.bankcode || row.bank || "—",
      bankRate: Number(row.reconciliation_rate_bank || 0).toFixed(1),
      coreRate: Number(row.reconciliation_rate_core || 0).toFixed(1),
    }));
  }, [summaryData]);

  if (!items.length) return null;

  const itemsHTML = items.map((item, i) => (
    <span
      key={i}
      className="inline-flex items-center gap-1.5 px-5 border-r border-slate-200 dark:border-slate-700"
    >
      <span className="font-semibold text-slate-700 text-[11px] tracking-wide">
        {item.code}
      </span>
      <span className="text-[10px] text-slate-400">B</span>
      <span
        className={`text-[11px] font-semibold tabular-nums ${colorClass(item.bankRate)}`}
      >
        {item.bankRate}%
      </span>
      <span className="text-slate-300 mx-1">·</span>
      <span className="text-[10px] text-slate-400">C</span>
      <span
        className={`text-[11px] font-semibold tabular-nums ${colorClass(item.coreRate)}`}
      >
        {item.coreRate}%
      </span>
    </span>
  ));

  return (
    <div className="flex items-stretch w-full overflow-hidden bg-slate-50 border-b border-slate-200 text-[11px]">
      <div className="flex-shrink-0 px-3 flex items-center text-[10px] font-semibold uppercase tracking-widest text-slate-400 border-r border-slate-200">
        Recon Live
      </div>
      <div
        className="flex-1 overflow-hidden py-1.5"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 4%, black 96%, transparent)",
        }}
      >
        <div
          className="flex w-max whitespace-nowrap"
          style={{
            animation: "ticker-scroll 120s linear infinite",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.animationPlayState = "paused")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.animationPlayState = "running")
          }
        >
          {itemsHTML}
          {itemsHTML} {/* duplicate for seamless loop */}
        </div>
      </div>
      <style>{`
        @keyframes ticker-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
