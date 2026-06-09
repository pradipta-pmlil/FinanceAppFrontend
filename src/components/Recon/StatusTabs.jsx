import React from "react";

export default function StatusTabs({ value, onChange }) {
   const tabs = [
    { label: "All", value: "All" },
    { label: "Drafts", value: "Draft" },  
    { label: "Approved", value: "Approved" },
  ];

  return (
    <div className="flex items-center">
      {/* Container with the subtle off-white tint from your UI */}
      <div className="flex p-1.5 bg-[#F1F5F9] border border-slate-200/60 rounded-full">
        {tabs.map((t) => {
          const isActive = value === t.value;

          return (
            <button
              key={t.label}
              onClick={() => onChange(t.value)}
              className={`
                relative px-10 py-2.5 rounded-full text-[11px] font-black uppercase tracking-[0.15em]
                transition-all duration-300 ease-in-out
                ${
                  isActive
                    ? "text-white shadow-[0_10px_25px_-8px_rgba(79,70,229,0.5)] scale-[1.02]"
                    : "text-slate-500 hover:text-indigo-600 hover:bg-white/50"
                }
              `}
            >
              {/* Deep Indigo/Violet Gradient to match your 'Approvals' tab */}
              {isActive && (
                <div 
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] z-0 animate-in fade-in zoom-in-95 duration-200"
                />
              )}
              
              {/* Text Label */}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}