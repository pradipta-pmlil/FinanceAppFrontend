import { Loader2 } from "lucide-react";

export default function ManualReconModal({
  open,
  isAIView,
  bankTotal,
  coreTotal,
  qrTotal,
  difference,
  bankInstitutionMismatch,
  remarks,
  onClose,
  onChangeRemarks,
  onSubmit,
  submitting,
  fmt,
}) {
  if (!open) return null;

  const rectificationWarning =
    bankInstitutionMismatch &&
    `You have selected two different Bank [${bankInstitutionMismatch.bankSideCode}, ${bankInstitutionMismatch.coreSideCode}] for Reconciliation, your action can create Rectification Voucher in Core Insurance Software`;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-[480px] overflow-hidden transform animate-in zoom-in-95 duration-200">
        <div className="p-10">
          <h3
            className={`text-2xl font-black mb-2 tracking-tight ${bankInstitutionMismatch ? "text-amber-600" : "text-gray-900"}`}
          >
            {bankInstitutionMismatch ? "Warning" : "Confirm Action"}
          </h3>
          <p className="text-gray-500 mb-8 text-sm font-medium leading-relaxed">
            Provide a closing remark to complete this manual match.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 block mb-1">
                Bank Total
              </span>
              <span className="text-sm font-black text-gray-700">
                {fmt(bankTotal)}
              </span>
            </div>
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
              <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 block mb-1">
                Core Total
              </span>
              <span className="text-sm font-black text-gray-700">
                {fmt(coreTotal)}
              </span>
            </div>

            {isAIView && (
              <div className="col-span-2 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <span className="text-[9px] font-black uppercase tracking-widest text-gray-400 block mb-1">
                  QR Total
                </span>
                <span className="text-sm font-black text-gray-700">
                  {fmt(qrTotal)}
                </span>
              </div>
            )}

            <div
              className={`col-span-2 p-4 rounded-2xl border ${
                bankInstitutionMismatch
                  ? "bg-amber-50/90 border-amber-200"
                  : "bg-indigo-50/50 border-indigo-100"
              }`}
            >
              <div className="flex justify-between items-center gap-3">
                <span
                  className={`text-[9px] font-black uppercase tracking-widest ${bankInstitutionMismatch ? "text-amber-700" : "text-indigo-400"}`}
                >
                  Differences
                </span>
                <span
                  className={`text-lg font-black shrink-0 ${Math.abs(difference) === 0 ? "text-emerald-500" : "text-rose-500"}`}
                >
                  {difference.toFixed(2)}
                </span>
              </div>
              {rectificationWarning && (
                <p className="text-xs font-bold text-amber-900 leading-relaxed mt-3">
                  {rectificationWarning}
                </p>
              )}
            </div>
          </div>

          <div className="mb-8">
            <label className="block text-[10px] font-black uppercase tracking-[0.1em] text-gray-400 mb-2 ml-1">
              Internal Remarks
            </label>
            <input
              type="text"
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:bg-white focus:border-indigo-500 transition-all"
              placeholder="e.g., Verified by department"
              value={remarks}
              onChange={(e) => onChangeRemarks(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              disabled={submitting}
              className="flex-1 text-gray-400 font-bold text-xs uppercase tracking-widest hover:text-gray-600 py-4 transition"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              disabled={submitting}
              className={`flex-[2] text-white font-black text-xs uppercase tracking-widest py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 ${
                bankInstitutionMismatch
                  ? "bg-amber-600 hover:bg-amber-700 shadow-amber-100"
                  : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100"
              }`}
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Confirm Reconciliation"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
