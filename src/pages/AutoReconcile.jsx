import { useState, useEffect } from "react";
import { Button } from "../components/Ui/Button";
import { 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  ShieldCheck,
  CalendarDays,
  RotateCcw,
  Sparkles,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import api from "../api/axiosClient";
import MainLayout from "../components/Layout/MainLayout";

const DEFAULT_START_DATE = "2025-07-17";

export default function AutoReconciliation() {
  // STATE
  const [startDate, setStartDate] = useState(DEFAULT_START_DATE);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("idle"); // idle, processing, success, error
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // --- AUTO RESET LOGIC ---
  useEffect(() => {
    let timeoutId;
    if (status === "success") {
      timeoutId = setTimeout(() => {
        handleReset();
      }, 4000); 
    }
    return () => clearTimeout(timeoutId);
  }, [status]);

  const handleReset = () => {
    setStartDate(DEFAULT_START_DATE);
    setEndDate(new Date().toISOString().split("T")[0]);
    setSuccessMsg("");
    setErrorMsg("");
    setStatus("idle");
    setLoading(false);
  };

  const handleAutoRecon = async () => {
    setSuccessMsg("");
    setErrorMsg("");

    if (!startDate || !endDate) {
      setErrorMsg("Please select both start and end date.");
      setStatus("error");
      return;
    }

    try {
      setLoading(true);
      setStatus("processing");
      
      const res = await api.post("/auto-recon/", {
        start_date: startDate,
        end_date: endDate,
      });

      if (res.data?.data?.recon_status === "SUCCESS") {
        setSuccessMsg(res.data.message || "Reconciliation process completed successfully!");
        setStatus("success");
      } else {
        setErrorMsg(res.data?.message || "Reconciliation failed.");
        setStatus("error");
      }
    } catch (err) {
      console.error("AUTO RECON ERROR:", err);
      setErrorMsg(err.response?.data?.message || "Internal server error occurred.");
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="max-w-6xl mx-auto space-y-4 animate-in fade-in duration-700 p-4">
        
        {/* HEADER SECTION - Compacted */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-indigo-50 rounded-xl shadow-sm border border-indigo-100">
                 <Zap className="w-5 h-5 text-indigo-600" />
               </div>
               <div>
                 <h1 className="text-2xl font-black text-slate-900 tracking-tight">Auto Reconciliation</h1>
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">Automated Engine • v2.4</p>
               </div>
            </div>
          </div>
          
          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-[0.15em] text-slate-500 hover:text-indigo-600 transition-all bg-slate-100/80 hover:bg-white rounded-full border border-slate-200 shadow-sm"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Engine
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* MAIN FORM AREA */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-100 shadow-sm rounded-[2rem] p-8">
              
              <div className="flex items-center gap-3 mb-6">
                <div className="h-6 w-1 bg-indigo-600 rounded-full" />
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-3">
                  <CalendarDays className="w-5 h-5 text-indigo-600" />
                  Configure Period
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="group space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-focus-within:text-indigo-600 transition-colors ml-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    disabled={loading}
                    className="w-full bg-slate-50/50 border-2 border-slate-100 rounded-xl px-4 py-3 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all disabled:opacity-50 font-bold text-sm text-slate-700"
                  />
                </div>

                <div className="group space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-focus-within:text-indigo-600 transition-colors ml-1">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    disabled={loading}
                    className="w-full bg-slate-50/50 border-2 border-slate-100 rounded-xl px-4 py-3 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all disabled:opacity-50 font-bold text-sm text-slate-700"
                  />
                </div>
              </div>

              {/* MESSAGE AREA - Compacted */}
              <div className="mt-6">
                {status === "success" && (
                  <div className="flex items-center gap-4 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-700 animate-in zoom-in-95">
                    <div className="p-2 bg-emerald-500 rounded-lg text-white">
                        <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-black text-xs uppercase tracking-tight">Success</p>
                      <p className="text-[11px] font-medium opacity-80">{successMsg}</p>
                    </div>
                  </div>
                )}

                {status === "error" && (
                  <div className="flex items-center gap-4 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 animate-in slide-in-from-top-4">
                    <div className="p-2 bg-rose-500 rounded-lg text-white">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                    </div>
                    <div>
                      <p className="font-black text-xs uppercase tracking-tight">Error</p>
                      <p className="text-[11px] font-medium opacity-80">{errorMsg}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ACTION SIDEBAR - COMPACTED TO SHOW GUIDELINES */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-100 shadow-lg rounded-[2rem] p-5 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-50 rounded-full blur-3xl opacity-50" />
              
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4 ml-1">Process Monitor</h3>

              <div className={cn(
                "w-full py-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all duration-500",
                status === "processing" ? "bg-indigo-50 border-indigo-200 text-indigo-600" : 
                status === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-600" :
                "bg-slate-50 border-slate-200 text-slate-400"
              )}>
                {status === "processing" ? (
                  <>
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                    <span className="font-black uppercase tracking-widest text-[9px] animate-pulse">Running Engine...</span>
                  </>
                ) : status === "success" ? (
                  <>
                    <ShieldCheck className="w-8 h-8 text-emerald-500" />
                    <span className="font-black uppercase tracking-widest text-[9px]">System Balanced</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-8 h-8 opacity-20" />
                    <span className="font-black uppercase tracking-widest text-[9px]">Awaiting Instructions</span>
                  </>
                )}
              </div>

              {/* BRANDED GRADIENT BUTTON - Reduced Padding */}
              <Button
                onClick={handleAutoRecon}
                disabled={loading || !startDate}
                className={cn(
                  "w-full mt-4 py-4 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all active:scale-95 shadow-lg border-none",
                  status === "success" 
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-emerald-200" 
                    : "bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-indigo-200"
                )}
              >
                {loading ? (
                   <span className="flex items-center gap-2">
                     <Loader2 className="w-3 h-3 animate-spin" />
                     Initializing...
                   </span>
                ) : status === "success" ? (
                   "Execute New Batch"
                ) : (
                  <span className="flex items-center gap-2">
                    Start Auto Recon <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </Button>
            </div>

            {/* HELP PANEL - Now clearly visible */}
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl">
              <h4 className="text-[9px] font-black text-indigo-400 uppercase tracking-[0.25em] mb-4">Guidelines</h4>
              <div className="space-y-4">
                <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase">Verify all source data uploads before starting.</p>
                </div>
                <div className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase">The engine uses 1:1 UUID matching protocols.</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </MainLayout>
  );
}