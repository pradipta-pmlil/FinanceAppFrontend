import { CheckCircle2, AlertCircle } from "lucide-react";

export default function ManualReconStatusAlerts({ success, isLoading, error }) {
  return (
    <>
      {success && (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-600 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-bold text-sm tracking-tight">Reconciliation successful! Data has been updated.</span>
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-600">
          <AlertCircle className="w-5 h-5" />
          <span className="font-bold text-sm tracking-tight">{error}</span>
        </div>
      )}
    </>
  );
}
