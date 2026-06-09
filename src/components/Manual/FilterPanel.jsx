import React from "react";
import { Filter, Search, Calendar, ChevronDown } from "lucide-react";

export default function FilterPanel({
  title,
  bank,
  setBank,
  banks,
  search,
  setSearch,
  start,
  setStart,
  end,
  setEnd,
  onApply,
  extraAction,
}) {
  return (
    <div className="bg-white rounded-[2rem] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-gray-100/50 flex-1 transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)] group">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-indigo-50 rounded-2xl group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-500">
            <Filter className="w-6 h-6 text-indigo-500 group-hover:text-white transition-colors" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-indigo-950 tracking-tight leading-none">
              {title}
            </h3>
            <p className="text-[10px] font-black text-indigo-300 uppercase tracking-[0.2em] mt-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
              Configuration
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* ROW 1: BANK & SEARCH */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* SELECT BANK */}
          <div className="space-y-3">
            <label className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.15em] ml-1">
              Select Institution
            </label>
            <div className="relative">
              <select
                value={bank || ""}
                onChange={(e) => setBank(e.target.value)}
                className="w-full bg-indigo-50/30 border-2 border-transparent rounded-2xl px-5 py-4 text-indigo-900 font-bold focus:bg-white focus:border-indigo-100 focus:ring-4 focus:ring-indigo-500/5 transition-all appearance-none cursor-pointer text-sm"
              >
                <option value="">All Banks</option>
                {banks?.map((b) => (
                  <option key={b.bankcode} value={b.bankcode}>
                    {b.bankname} ({b.bankcode})
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-5 flex items-center pointer-events-none">
                <ChevronDown className="h-4 w-4 text-indigo-400" />
              </div>
            </div>
          </div>

          {/* SEARCH */}
          <div className="space-y-3">
            <label className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.15em] ml-1">
              Quick Discovery
            </label>
            <div className="relative group/search">
              <span className="absolute inset-y-0 left-5 flex items-center">
                <Search className="h-5 w-5 text-indigo-300 group-focus-within/search:text-indigo-500 transition-colors" />
              </span>
              <input
                type="text"
                placeholder="Reference or ID..."
                value={search || ""}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-indigo-50/30 border-2 border-transparent rounded-2xl pl-14 pr-5 py-4 text-indigo-900 font-bold placeholder:text-indigo-200 focus:bg-white focus:border-indigo-100 focus:ring-4 focus:ring-indigo-500/5 transition-all text-sm"
              />
            </div>
          </div>
        </div>

        {/* ROW 2: DATES + ES PILL */}
        <div className="flex items-end gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1">
            {/* FROM DATE */}
            <div className="space-y-3">
              <label className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
                <Calendar className="w-3 h-3" /> Start Period
              </label>
              <input
                type="date"
                value={start || ""}
                onChange={(e) => setStart(e.target.value)}
                className="w-full bg-indigo-50/30 border-2 border-transparent rounded-2xl px-5 py-4 text-indigo-900 font-bold focus:bg-white focus:border-indigo-100 focus:ring-4 focus:ring-indigo-500/5 transition-all text-sm"
              />
            </div>

            {/* TO DATE */}
            <div className="space-y-3">
              <label className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.15em] ml-1 flex items-center gap-2">
                <Calendar className="w-3 h-3" /> End Period
              </label>
              <input
                type="date"
                value={end || ""}
                onChange={(e) => setEnd(e.target.value)}
                className="w-full bg-indigo-50/30 border-2 border-transparent rounded-2xl px-5 py-4 text-indigo-900 font-bold focus:bg-white focus:border-indigo-100 focus:ring-4 focus:ring-indigo-500/5 transition-all text-sm"
              />
            </div>
          </div>

          {/* ES PILL — only appears on Core filter */}
          {extraAction && <div className="pb-1 shrink-0">{extraAction}</div>}
        </div>

        <div className="flex flex-col gap-3 mt-4">
          <button
            onClick={onApply}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white py-5 rounded-[1.25rem] font-black text-xs tracking-[0.2em] transition-all shadow-xl shadow-indigo-200 hover:shadow-2xl hover:shadow-indigo-300 active:scale-[0.98] uppercase relative overflow-hidden"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Apply Filters
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
