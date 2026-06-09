import AIRecordsTable from "./AIRecordsTable";
import RecordsTable from "./RecordsTable";

export default function ManualReconTables({
  isAIView,
  is3DView,
  aiAlignedData,
  aiBankRows,
  aiCoreRows,
  aiQrRows,
  filteredBankRecords,
  filteredCoreRecords,
  filteredReportData,
  totals,
  selectionState,
  handlers,
  calculateTotal,
  fmt,
  extractIdForPayload,
}) {
  const {
    selectedBankRows,
    setSelectedBankRows,
    selectedCoreRows,
    setSelectedCoreRows,
    selectedQrRows,
    setSelectedQrRows,
  } = selectionState;

  const { handleBankSelect, handleCoreSelect, handleQrSelect } = handlers;
  const { bankTotal, coreTotal, qrTotal } = totals;

  if (isAIView) {
    const totalRecommendations = aiAlignedData.reduce(
      (sum, aligned) => sum + Math.max(1, aligned.bank.length, aligned.qr.length),
      0
    );

    return (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start pb-20 w-full transition-all duration-500">
        <div className="space-y-3">
          {selectedBankRows.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 bg-purple-100/60 rounded-xl border border-purple-200">
              <div>
                <div className="text-[10px] font-black uppercase text-purple-700">Selected Bank Total</div>
                <div className="text-lg font-black text-purple-900">{fmt(bankTotal)}</div>
              </div>
              <div className="text-sm text-gray-600">{selectedBankRows.length} selected</div>
            </div>
          )}

          <div className="bg-purple-50 rounded-3xl border-2 border-dashed border-purple-200 shadow-inner overflow-hidden relative min-h-[500px]">
            <AIRecordsTable
              title="AI — Bank"
              variant="ai"
              count={totalRecommendations}
              selected={selectedBankRows.length}
              total={calculateTotal(aiBankRows, false).toFixed(2)}
              columns={["Conf.", "Bank/Acc", "Debit", "Credit"]}
              selectedIds={selectedBankRows.map((row) => row.id)}
              onToggleSelect={handleBankSelect}
              onClear={() => setSelectedBankRows([])}
              rows={aiBankRows}
            />
          </div>
        </div>

        <div className="space-y-3">
          {selectedCoreRows.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 bg-purple-100/60 rounded-xl border border-purple-200">
              <div>
                <div className="text-[10px] font-black uppercase text-purple-700">Selected Core Total</div>
                <div className="text-lg font-black text-purple-900">{fmt(coreTotal)}</div>
              </div>
              <div className="text-sm text-gray-600">{selectedCoreRows.length} selected</div>
            </div>
          )}

          <div className="bg-purple-50 rounded-3xl border-2 border-dashed border-purple-200 shadow-inner relative min-h-[500px]">
            <AIRecordsTable
              title="AI — Core"
              variant="core"
              count={totalRecommendations}
              selected={selectedCoreRows.length}
              total={calculateTotal(aiCoreRows, true).toFixed(2)}
              columns={["Bank", "Narration", "Branch", "Debit", "Credit"]}
              selectedIds={selectedCoreRows.map((row) => row.id)}
              onToggleSelect={handleCoreSelect}
              onClear={() => setSelectedCoreRows([])}
              rows={aiCoreRows}
            />
          </div>
        </div>

        <div className="space-y-3">
          {selectedQrRows.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 bg-purple-100/60 rounded-xl border border-purple-200">
              <div>
                <div className="text-[10px] font-black uppercase text-purple-700">Selected QR Total</div>
                <div className="text-lg font-black text-purple-900">{fmt(qrTotal)}</div>
              </div>
              <div className="text-sm text-gray-600">{selectedQrRows.length} selected</div>
            </div>
          )}

          <div className="bg-purple-50 rounded-3xl border-2 border-dashed border-purple-200 shadow-inner overflow-hidden relative min-h-[500px]">
            <AIRecordsTable
              title="AI — QR"
              variant="ai"
              count={totalRecommendations}
              selected={selectedQrRows.length}
              total={calculateTotal(aiQrRows, false).toFixed(2)}
              columns={["Conf.", "Bank/Acc", "Credit", "Debit"]}
              selectedIds={selectedQrRows.map((row) => row.id)}
              onToggleSelect={handleQrSelect}
              onClear={() => setSelectedQrRows([])}
              rows={aiQrRows}
            />
          </div>
        </div>
      </div>
    );
  }

  const gridClasses = is3DView ? "xl:grid-cols-3" : "xl:grid-cols-2";
  const bankHasFile = filteredBankRecords?.some((row) => !!row?.source_file_path);
  const coreHasFile = filteredCoreRecords?.some((row) => !!row?.source_file_path);

  return (
    <div className={`grid grid-cols-1 ${gridClasses} gap-3 items-start pb-20 w-full transition-all duration-500`}>
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden relative min-h-[500px]">
        <RecordsTable
          title="Bank Records"
          count={filteredBankRecords.length}
          selected={selectedBankRows.length}
          total={bankTotal.toFixed(2)}
          columns={
            bankHasFile
              ? ["Bank Code", "Narration", "Debit", "Credit", "File"]
              : ["Bank Code", "Narration", "Debit", "Credit"]
          }
          selectedIds={selectedBankRows.map((row) => row.id)}
          onToggleSelect={handleBankSelect}
          onClear={() => setSelectedBankRows([])}
          scrollHeight="60vh"
          rows={filteredBankRecords.map((row) => {
            const normalizedId = extractIdForPayload(row, "bank") ?? row.id;
            return {
              id: normalizedId ?? row.id,
              col1: row.bankcode ?? "-",
              col2: row.description ?? "-",
              col3: row.debit ?? "0.00",
              col4: row.credit ?? "0.00",
              original: { ...row, id: normalizedId ?? row.id, date: row.transactiondate?.split("T")[0] },
            };
          })}
        />
      </div>

      {is3DView && (
        <div className="bg-slate-50 rounded-3xl border-2 border-dashed border-indigo-200 shadow-inner overflow-hidden relative animate-in slide-in-from-bottom-4 duration-500 min-h-[500px]">
          <RecordsTable
            title="3D Bank Records"
            count={filteredReportData.length}
            selected={0}
            total={calculateTotal(filteredReportData).toFixed(2)}
            columns={["Bank Code", "Description", "Debit", "Credit"]}
            selectedIds={[]}
            onToggleSelect={() => {}}
            onClear={() => {}}
            scrollHeight="60vh"
            rows={filteredReportData.map((row, index) => ({
              id: row.id || `3d-${index}`,
              col1: row.BankCode || row.bankcode || "-",
              col2: row.Description || row.bankaccountno || "-",
              col3: row.Debit || "0.00",
              col4: row.Credit || "0.00",
              original: {
                ...row,
                id: row.id || `3d-${index}`,
                date: row.transactiondate || row.TransactionDate || "-",
              },
            }))}
          />
        </div>
      )}

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden relative min-h-[500px]">
        <RecordsTable
          title="Core Records"
          count={filteredCoreRecords.length}
          selected={selectedCoreRows.length}
          total={coreTotal.toFixed(2)}
          columns={
            coreHasFile
              ? ["Bank Code", "Branch", "Narration", "Debit", "Credit", "Voucher No", "Subledger No", "File"]
              : ["Bank Code", "Branch", "Narration", "Debit", "Credit", "Voucher No", "Subledger No"]
          }
          selectedIds={selectedCoreRows.map((row) => row.id)}
          onToggleSelect={handleCoreSelect}
          onClear={() => setSelectedCoreRows([])}
          scrollHeight="60vh"
          rows={filteredCoreRecords.map((row) => {
            const normalizedId = extractIdForPayload(row, "core") ?? row.id;
            return {
              id: normalizedId ?? row.id,
              col1: row.bankcode ?? "-",
              col2: row.branchname ?? "-",
              col3: row.narrationremarks ?? "-",
              col4: row.dramount ?? "0.00",
              col5: row.cramount ?? "0.00",
              original: {
                ...row,
                id: normalizedId ?? row.id,
                date: row.transactiondate?.split("T")[0],
                voucherno: row.voucherno ?? row.VoucherNo ?? row.voucher_no ?? "-",
              },
            };
          })}
        />
      </div>
    </div>
  );
}
