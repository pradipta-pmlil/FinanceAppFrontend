import SectionTitle from "./SectionTitle";
import { Sparkles, Box, RotateCcw } from "lucide-react";

export default function ManualReconHeader({
  isAIView,
  is3DView,
  loading,
  onToggleAI,
  onToggle3D,
  onRefresh,
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6">
      <SectionTitle
        title="Manual Reconciliation"
        subtitle="Match and verify bank & core system transactions"
      />

      <div className="flex items-center gap-3">
        <button
          onClick={onToggleAI}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all shadow-sm border ${
            isAIView
              ? "bg-purple-600 text-white border-purple-600"
              : "bg-white text-gray-500 border-gray-200 hover:text-purple-600 hover:border-purple-200"
          }`}
        >
          <Sparkles className={`w-3.5 h-3.5 ${isAIView ? "animate-pulse" : ""}`} />
          {isAIView ? "Close AI" : "AI Recomm."}
        </button>

        <button
          onClick={onToggle3D}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all shadow-sm border ${
            is3DView
              ? "bg-indigo-600 text-white border-indigo-600"
              : "bg-white text-gray-500 border-gray-200 hover:text-indigo-600 hover:border-indigo-200"
          }`}
        >
          <Box className={`w-3.5 h-3.5 ${is3DView ? "animate-pulse" : ""}`} />
          {is3DView ? "Close 3D View" : "3D View"}
        </button>

        <button
          onClick={onRefresh}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Data
        </button>
      </div>
    </div>
  );
}
