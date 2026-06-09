export default function ManualReconSummaryBar({
  isAIView,
  bankTotal,
  coreTotal,
  qrTotal,
  difference,
  bankInstitutionMismatch,
  loading,
  selectedCoreCount,
  onClearAll,
  onOpenModal,
}) {
  if (isAIView) {
    return (
      <div className="sticky top-6 z-[100] transition-all">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] border border-indigo-100 px-6 py-3">
          <div className="grid grid-cols-3 items-center">
            <div />
            <div className="text-center">
              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400">Differences</div>
              <div className={`text-2xl font-black ${Math.abs(difference) === 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {difference.toFixed(2)}
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button onClick={onClearAll} className="text-xs font-bold uppercase text-gray-400 hover:text-gray-600 px-4">
                Clear All
              </button>
              <button
                onClick={onOpenModal}
                disabled={selectedCoreCount === 0 || loading}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white text-xs font-black uppercase px-6 py-3 rounded-xl"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sticky top-6 z-[100] transition-all">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] border border-indigo-100 px-8 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 items-center gap-8">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Selected Bank Total</span>
            <div className="text-2xl font-black text-gray-900 leading-none tracking-tight">
              {Number(bankTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>

          <div
            className={`flex flex-col items-center text-center max-w-lg mx-auto px-3 py-3 rounded-2xl transition-colors ${
              bankInstitutionMismatch ? "bg-amber-50 border-2 border-amber-200 shadow-inner" : ""
            }`}
          >
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">Differences</span>
            {bankInstitutionMismatch ? (
              <>
                <p className="text-xs sm:text-sm font-bold text-amber-800 leading-snug mb-2 px-1">
                  You have selected different Bank [{bankInstitutionMismatch.bankSideCode}, {bankInstitutionMismatch.coreSideCode}]
                </p>
                <p className="text-[10px] font-semibold text-amber-900/80 leading-snug mb-2 px-1">
                  Your action can create a Rectification Voucher in Core Insurance Software.
                </p>
                <div className={`text-xl font-black tracking-tighter ${parseFloat(difference) === 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {difference.toFixed(2)}
                </div>
              </>
            ) : (
              <div className={`text-3xl font-black tracking-tighter ${parseFloat(difference) === 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {difference.toFixed(2)}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Selected Core Total</span>
              <div className="text-2xl font-black text-gray-900 leading-none tracking-tight">
                {Number(coreTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button onClick={onClearAll} className="text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-gray-600 px-4 transition">
                Clear All
              </button>
              <button
                onClick={onOpenModal}
                disabled={selectedCoreCount === 0 || loading}
                className={`text-white text-xs font-black uppercase tracking-widest px-8 py-4 rounded-xl shadow-lg transition-all active:scale-95 disabled:bg-gray-200 disabled:cursor-not-allowed disabled:shadow-none ${
                  bankInstitutionMismatch
                    ? "bg-amber-600 hover:bg-amber-700 shadow-amber-200/80"
                    : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                }`}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
