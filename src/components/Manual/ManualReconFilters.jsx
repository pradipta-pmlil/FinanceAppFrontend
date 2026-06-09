import FilterPanel from "./FilterPanel";
import { Sparkles } from "lucide-react";

export default function ManualReconFilters({
  isAIView,
  is3DView,
  banks,
  bankFilters,
  coreFilters,
  reportFilters,
  aiFilters,
  onBankApply,
  onCoreApply,
  onReportApply,
  onFetchAI,
}) {
  const gridClasses = isAIView
    ? "xl:grid-cols-1"
    : is3DView
      ? "xl:grid-cols-3"
      : "xl:grid-cols-2";

  return (
    <div
      className={`grid grid-cols-1 ${gridClasses} gap-6 transition-all duration-500`}
    >
      {!isAIView && (
        <div className="bg-white p-1 rounded-2xl shadow-sm border border-gray-100 min-h-[200px]">
          <FilterPanel
            title="Bank Filters"
            bank={bankFilters.bank}
            setBank={bankFilters.setBank}
            banks={banks}
            search={bankFilters.search}
            setSearch={bankFilters.setSearch}
            start={bankFilters.start}
            setStart={bankFilters.setStart}
            end={bankFilters.end}
            setEnd={bankFilters.setEnd}
            onApply={onBankApply}
          />
        </div>
      )}

      {is3DView && (
        <div className="bg-slate-50 p-1 rounded-2xl shadow-inner border-2 border-dashed border-indigo-200 animate-in zoom-in-95 duration-300 min-h-[200px]">
          <FilterPanel
            title="3D Bank Filters"
            bank={reportFilters.bank}
            setBank={reportFilters.setBank}
            banks={banks}
            search={reportFilters.search}
            setSearch={reportFilters.setSearch}
            start={reportFilters.start}
            setStart={reportFilters.setStart}
            end={reportFilters.end}
            setEnd={reportFilters.setEnd}
            onApply={onReportApply}
          />
        </div>
      )}

      {isAIView && (
        <div className="flex items-center justify-between gap-4 bg-purple-50/90 backdrop-blur-sm p-2 rounded-full border border-purple-200 shadow-md w-full mb-4 animate-in zoom-in-95 duration-300">
          <div className="flex items-center gap-2.5 px-5 py-2.5 bg-purple-100 rounded-full border border-purple-200 shrink-0">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <h3 className="font-bold text-xs text-purple-900 uppercase tracking-wide whitespace-nowrap">
              AI Filters
            </h3>
          </div>

          <div className="flex flex-1 items-center bg-white rounded-full border border-purple-200 px-5 py-2.5 shadow-sm">
            <label className="text-[11px] font-bold uppercase text-purple-400 mr-3 whitespace-nowrap">
              Batch
            </label>
            <input
              type="text"
              className="w-full text-xs font-semibold text-purple-800 placeholder-purple-300 focus:outline-none bg-transparent"
              placeholder="Search Batch No..."
              value={aiFilters.batchNo}
              onChange={(e) => aiFilters.setBatchNo(e.target.value)}
            />
          </div>

          <div className="flex flex-1 items-center bg-white rounded-full border border-purple-200 px-5 py-2.5 shadow-sm gap-4">
            <div className="flex flex-1 items-center justify-center">
              <label className="text-[11px] font-bold uppercase text-purple-400 mr-2">
                Start
              </label>
              <input
                type="date"
                className="text-xs font-semibold text-purple-800 focus:outline-none bg-transparent w-full"
                value={aiFilters.start}
                onChange={(e) => aiFilters.setStart(e.target.value)}
              />
            </div>
            <div className="w-px h-5 bg-purple-200 shrink-0"></div>
            <div className="flex flex-1 items-center justify-center">
              <label className="text-[11px] font-bold uppercase text-purple-400 mr-2">
                End
              </label>
              <input
                type="date"
                className="text-xs font-semibold text-purple-800 focus:outline-none bg-transparent w-full"
                value={aiFilters.end}
                onChange={(e) => aiFilters.setEnd(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-1 items-center bg-white rounded-full border border-purple-200 px-5 py-2.5 shadow-sm">
            <label className="text-[11px] font-bold uppercase text-purple-400 mr-3">
              Conf
            </label>
            <select
              className="w-full text-xs font-semibold text-purple-800 focus:outline-none bg-transparent cursor-pointer"
              value={aiFilters.confidence}
              onChange={(e) => aiFilters.setConfidence(Number(e.target.value))}
            >
              <option value={0}>All Confidence Levels</option>
              <option value={1}>0% - 50%</option>
              <option value={2}>50% - 70%</option>
              <option value={3}>&gt;70%</option>
            </select>
          </div>

          <button
            onClick={onFetchAI}
            className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full text-xs font-bold uppercase tracking-widest transition-colors shadow-md shadow-purple-200 whitespace-nowrap active:scale-95 shrink-0"
          >
            Fetch AI Data
          </button>
        </div>
      )}

      {!isAIView && (
        <div className="bg-white p-1 rounded-2xl shadow-sm border border-gray-100 min-h-[200px]">
          <FilterPanel
            title="Core Filters"
            bank={coreFilters.bank}
            setBank={coreFilters.setBank}
            banks={banks}
            search={coreFilters.search}
            setSearch={coreFilters.setSearch}
            start={coreFilters.start}
            setStart={coreFilters.setStart}
            end={coreFilters.end}
            setEnd={coreFilters.setEnd}
            onApply={onCoreApply}
            extraAction={
              <button
                type="button"
                onClick={() => coreFilters.setShowEsOnly((prev) => !prev)}
                title={
                  coreFilters.showEsOnly
                    ? "Showing Excess/Short vouchers only"
                    : "Show Excess/Short vouchers only"
                }
                className={`
      inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold
      transition-all duration-150 whitespace-nowrap w-fit
      ${
        coreFilters.showEsOnly
          ? "bg-amber-400 border-amber-400 text-white shadow-sm shadow-amber-200"
          : "bg-gray-50 border-gray-200 text-gray-400 hover:border-amber-300 hover:text-amber-600"
      }
    `}
              >
                <span className="text-[10px] font-black tracking-tight">
                  ES
                </span>
                {coreFilters.showEsOnly
                  ? "Excess/Short excluded"
                  : "Excess/Short"}
                {coreFilters.showEsOnly && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white opacity-80" />
                )}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
