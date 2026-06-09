import { useEffect, useMemo, useCallback, useRef } from "react";
import MainLayout from "../components/Layout/MainLayout";
import useManualReconFilters from "../hooks/useManualReconFilters";
import useManualReconData from "../hooks/useManualReconData";
import useManualReconActions from "../hooks/useManualReconActions";
import ManualReconHeader from "../components/Manual/ManualReconHeader";
import ManualReconFilters from "../components/Manual/ManualReconFilters";
import ManualReconSummaryBar from "../components/Manual/ManualReconSummaryBar";
import ManualReconStatusAlerts from "../components/Manual/ManualReconStatusAlerts";
import ManualReconTables from "../components/Manual/ManualReconTables";
import ManualReconModal from "../components/Manual/ManualReconModal";
import { extractIdForPayload } from "../lib/manualReconUtils";

export default function ManualRecon() {
  const {
    bankFilters,
    coreFilters,
    reportFilters,
    aiFilters,
    selectionState,
    modalState,
    viewState,
    totals,
    helpers,
  } = useManualReconFilters();

  const {
    banks,
    bankRecords,
    coreRecords,
    reportData,
    aiAlignedData,
    loading,
    error,
    success,
    submitting,
    rejecting,
    setSuccess,
    setSubmitting,
    setRejecting,
    setAiAlignedData,
    loadBanks,
    loadUnreconciled,
    loadReportData,
    loadAIData,
  } = useManualReconData();

  const {
    bank: bankA,
    setBank: setBankA,
    search: searchA,
    setSearch: setSearchA,
    start: startA,
    setStart: setStartA,
    end: endA,
    setEnd: setEndA,
  } = bankFilters;

  const {
    bank: bankB,
    setBank: setBankB,
    search: searchB,
    setSearch: setSearchB,
    start: startB,
    setStart: setStartB,
    end: endB,
    setEnd: setEndB,
    showEsOnly,
    setShowEsOnly,
  } = coreFilters;

  const {
    bank: bankC,
    setBank: setBankC,
    search: searchC,
    setSearch: setSearchC,
    start: startC,
    setStart: setStartC,
    end: endC,
    setEnd: setEndC,
  } = reportFilters;

  const {
    batchNo: aiBatchNo,
    setBatchNo: setAiBatchNo,
    start: aiStart,
    setStart: setAiStart,
    end: aiEnd,
    setEnd: setAiEnd,
    confidence: aiConf,
    setConfidence: setAiConf,
  } = aiFilters;

  const {
    selectedBankRows,
    setSelectedBankRows,
    selectedCoreRows,
    setSelectedCoreRows,
    selectedQrRows,
    setSelectedQrRows,
  } = selectionState;

  const { isModalOpen, setIsModalOpen, remarks, setRemarks } = modalState;

  const { isAIView, setIsAIView, is3DView, setIs3DView } = viewState;

  const { bankTotal, coreTotal, qrTotal, difference } = totals;

  const { applySearchFilter, calculateTotal, handleClearAll } = helpers;

  const bankInstitutionMismatch = useMemo(() => {
    if (isAIView) return null;

    const normalizeInstitution = (v) => {
      const s = v != null ? String(v).trim() : "";
      if (!s || s === "all") return null;
      return s;
    };

    const filterLeft = normalizeInstitution(bankA);
    const filterRight = normalizeInstitution(bankB);
    const filterMismatch =
      filterLeft && filterRight && filterLeft !== filterRight
        ? { bankSideCode: filterLeft, coreSideCode: filterRight }
        : null;

    const bankCodeFromSelectedRow = (row) => {
      const o = row?.original ?? row ?? {};
      const code = String(o.bankcode ?? o.BankCode ?? o.Bankcode ?? "").trim();
      if (!code || code === "-") return "";
      return code;
    };

    const orderedDistinctCodes = (rows) => {
      const seen = new Set();
      const out = [];
      for (const r of rows || []) {
        const c = bankCodeFromSelectedRow(r);
        if (c && !seen.has(c)) {
          seen.add(c);
          out.push(c);
        }
      }
      return out;
    };

    const selBankCodes = orderedDistinctCodes(selectedBankRows);
    const selCoreCodes = orderedDistinctCodes(selectedCoreRows);
    let selectionMismatch = null;
    if (selBankCodes.length && selCoreCodes.length) {
      const overlap = selBankCodes.some((c) => selCoreCodes.includes(c));
      if (!overlap) {
        selectionMismatch = {
          bankSideCode: selBankCodes[0],
          coreSideCode: selCoreCodes[0],
        };
      }
    }

    return filterMismatch || selectionMismatch;
  }, [isAIView, bankA, bankB, selectedBankRows, selectedCoreRows]);

  const formatDateShort = useCallback((dateString) => {
    if (!dateString || dateString === "-") return "-";
    try {
      const date = new Date(dateString);
      if (Number.isNaN(date.getTime())) return "-";
      const year = date.getFullYear().toString().slice(-2);
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    } catch (e) {
      return "-";
    }
  }, []);

  const filteredBankRecords = useMemo(
    () => applySearchFilter(bankRecords, searchA, bankA),
    [applySearchFilter, bankRecords, searchA, bankA],
  );
  const filteredCoreRecords = useMemo(() => {
    const base = applySearchFilter(coreRecords, searchB, bankB);
    if (!showEsOnly) return base;

    return base.filter((row) => {
      // Check both the display row and the original object for voucher number
      const raw = row?.original ?? row ?? {};
      const voucherNo = String(
        raw.VoucherNo ?? raw.voucherno ?? raw.voucher_no ?? raw.Voucherno ?? "",
      )
        .trim()
        .toUpperCase();
      return !voucherNo.startsWith("ES");
    });
  }, [applySearchFilter, coreRecords, searchB, bankB, showEsOnly]);
  const filteredReportData = useMemo(
    () => applySearchFilter(reportData, searchC, bankC),
    [applySearchFilter, reportData, searchC, bankC],
  );

  const buildUnreconParams = useCallback(
    (type) => {
      const start = type === "core" ? startB : startA;
      const end = type === "core" ? endB : endA;
      const bankCode = type === "core" ? bankB : bankA;

      const params = {
        filter: type,
        start_date: start,
        end_date: end,
      };

      if (bankCode && bankCode !== "all") {
        params.bank_code = bankCode;
      }

      return params;
    },
    [bankA, bankB, startA, endA, startB, endB],
  );

  const initialLoadRef = useRef(false);
  useEffect(() => {
    if (initialLoadRef.current) return;
    initialLoadRef.current = true;

    loadBanks();
    loadUnreconciled({
      scope: "both",
      bankParams: buildUnreconParams("bank"),
      coreParams: buildUnreconParams("core"),
      onResetSelections: handleClearAll,
    });
  }, [buildUnreconParams, handleClearAll, loadBanks, loadUnreconciled]);

  useEffect(() => {
    if (!is3DView) return;
    loadReportData({
      bankCode: bankC || "all",
      startDate: startC,
      endDate: endC,
    });
  }, [bankC, startC, endC, is3DView, loadReportData]);

  const handleRefreshData = useCallback(() => {
    loadUnreconciled({
      scope: "both",
      bankParams: buildUnreconParams("bank"),
      coreParams: buildUnreconParams("core"),
      onResetSelections: handleClearAll,
    });

    if (is3DView) {
      loadReportData({
        bankCode: bankC || "all",
        startDate: startC,
        endDate: endC,
      });
    }

    if (isAIView) {
      loadAIData({
        batchNo: aiBatchNo,
        startDate: aiStart,
        endDate: aiEnd,
        confidence: aiConf,
        onResetSelections: handleClearAll,
      });
    }
  }, [
    aiBatchNo,
    aiConf,
    aiEnd,
    aiStart,
    bankC,
    buildUnreconParams,
    handleClearAll,
    is3DView,
    isAIView,
    loadAIData,
    loadReportData,
    loadUnreconciled,
    startC,
    endC,
  ]);

  const handleBankFiltersApply = useCallback(() => {
    loadUnreconciled({
      scope: "bank",
      bankParams: buildUnreconParams("bank"),
      onResetSelections: handleClearAll,
    });
  }, [buildUnreconParams, handleClearAll, loadUnreconciled]);

  const handleCoreFiltersApply = useCallback(() => {
    setShowEsOnly(false);
    loadUnreconciled({
      scope: "core",
      coreParams: buildUnreconParams("core"),
      onResetSelections: handleClearAll,
    });
  }, [buildUnreconParams, handleClearAll, loadUnreconciled, setShowEsOnly]);

  const handleReportFiltersApply = useCallback(() => {
    loadReportData({
      bankCode: bankC || "all",
      startDate: startC,
      endDate: endC,
    });
  }, [bankC, endC, loadReportData, startC]);

  const handleFetchAIData = useCallback(() => {
    loadAIData({
      batchNo: aiBatchNo,
      startDate: aiStart,
      endDate: aiEnd,
      confidence: aiConf,
      onResetSelections: handleClearAll,
    });
  }, [aiBatchNo, aiConf, aiEnd, aiStart, handleClearAll, loadAIData]);

  // --- Build AI table rows (keeps the same shapes Records/AIRecordsTable expect) ---
  const { aiCoreRows, aiBankRows, aiQrRows } = useMemo(() => {
    const coreRows = aiAlignedData.flatMap((aligned) => {
      const maxRows = Math.max(1, aligned.bank.length, aligned.qr.length);
      const rows = [];
      for (let i = 0; i < maxRows; i++) {
        if (i === 0 && aligned.core) {
          const r = aligned.core;
          rows.push({
            id: `${aligned.RecommendationID}-core-${i}`,
            col1: aligned.RecommendationID,
            col2: r.Bankcode ?? r.bankcode ?? "-",
            col3:
              r.NarrationRemarks ??
              r.narrationremarks ??
              r.Description ??
              r.description ??
              "-",
            col4: r.BranchName ?? r.branchname ?? "-",
            col5: r.DrAmount ?? r.dramount ?? r.debit ?? 0,
            col6: Number(r.CrAmount ?? r.cramount ?? r.credit ?? 0).toFixed(2),
            original: {
              ...r,
              coreid: r.coreid || r.id || r.transaction_id || r.TransactionID,
              id:
                r.id ??
                r.transaction_id ??
                r.TransactionID ??
                `${aligned.RecommendationID}-core-${i}`,
              RecommendationID: aligned.RecommendationID,
              date: formatDateShort(
                r.TransactionDate ?? r.transactiondate ?? r.date ?? "-",
              ),
              subledgerno: r.SubledgerNo ?? r.subledgerno ?? "-",
            },
          });
        } else {
          rows.push({
            id: `empty-core-${aligned.RecommendationID}-${i}`,
            col1: aligned.RecommendationID,
            col2: "-",
            col3: "-",
            col4: "-",
            col5: "-",
            col6: "-",
            original: {
              RecommendationID: aligned.RecommendationID,
              date: "-",
              __placeholder: true,
            },
          });
        }
      }
      return rows;
    });

    const bankRows = aiAlignedData.flatMap((aligned) => {
      const maxRows = Math.max(1, aligned.bank.length, aligned.qr.length);
      const rows = [];
      for (let i = 0; i < maxRows; i++) {
        if (i < aligned.bank.length) {
          const r = aligned.bank[i];
          rows.push({
            id: `${aligned.RecommendationID}-bank-${i}`,
            col1: aligned.RecommendationID,
            col2: r.Confidence ?? r.confidence ?? r.Conf ?? "-",
            col3: `${r.Bankcode ?? r.bankcode ?? "-"}\n${r.BankAccountno ?? r.bankaccountno ?? "-"}`,
            col4: Number(r.debit ?? r.Debit ?? 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
            }),
            col5: Number(r.credit ?? r.Credit ?? 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
            }),
            original: {
              ...r,
              bankid: r.bankid || r.id || r.transaction_id || r.TransactionID,
              id:
                r.id ??
                r.transaction_id ??
                r.TransactionID ??
                `${aligned.RecommendationID}-bank-${i}`,
              RecommendationID: aligned.RecommendationID,
              date: formatDateShort(
                r.TransactionDate ?? r.transactiondate ?? r.date ?? "-",
              ),
            },
          });
        } else {
          rows.push({
            id: `empty-bank-${aligned.RecommendationID}-${i}`,
            col1: aligned.RecommendationID,
            col2: "-",
            col3: "-",
            col4: "-",
            col5: "-",
            original: {
              RecommendationID: aligned.RecommendationID,
              date: "-",
              __placeholder: true,
            },
          });
        }
      }
      return rows;
    });

    const qrRows = aiAlignedData.flatMap((aligned) => {
      const maxRows = Math.max(1, aligned.bank.length, aligned.qr.length);
      const rows = [];
      for (let i = 0; i < maxRows; i++) {
        if (i < aligned.qr.length) {
          const r = aligned.qr[i];
          rows.push({
            id: `${aligned.RecommendationID}-qr-${i}`,
            col1: aligned.RecommendationID,
            col2: r.Confidence ?? r.confidence ?? r.Conf ?? "-",
            col3: `${r.Bankcode ?? r.bankcode ?? "-"}\n${r.BankAccountno ?? r.bankaccountno ?? "-"}`,
            col4: Number(r.credit ?? r.Credit ?? 0).toFixed(2),
            col5: Number(r.debit ?? r.Debit ?? 0).toFixed(2),
            original: {
              ...r,
              qrid: r.qrid || r.id || r.transaction_id || r.TransactionID,
              id:
                r.id ??
                r.transaction_id ??
                r.TransactionID ??
                `${aligned.RecommendationID}-qr-${i}`,
              RecommendationID: aligned.RecommendationID,
              date: formatDateShort(
                r.TransactionDate ?? r.transactiondate ?? r.date ?? "-",
              ),
            },
          });
        } else {
          rows.push({
            id: `empty-qr-${aligned.RecommendationID}-${i}`,
            col1: aligned.RecommendationID,
            col2: "-",
            col3: "-",
            col4: "-",
            col5: "-",
            original: {
              RecommendationID: aligned.RecommendationID,
              date: "-",
              __placeholder: true,
            },
          });
        }
      }
      return rows;
    });

    return { aiCoreRows: coreRows, aiBankRows: bankRows, aiQrRows: qrRows };
  }, [aiAlignedData]);

  const {
    handleBankSelect,
    handleCoreSelect,
    handleQrSelect,
    handleSubmitRecon,
  } = useManualReconActions({
    aiBankRows,
    aiCoreRows,
    aiQrRows,
    selectionState,
    viewState,
    modalState,
    helpers,
    dataHandlers: {
      loadUnreconciled,
      buildUnreconParams,
      setAiAlignedData,
    },
    statusHandlers: {
      setSuccess,
      setSubmitting,
      setRejecting,
    },
  });

  const toggle3D = () => {
    setIs3DView(!is3DView);
    if (isAIView) setIsAIView(false);
  };

  const toggleAI = () => {
    setIsAIView(!isAIView);
    if (is3DView) setIs3DView(false);
  };

  // number formatting
  const fmt = (n) =>
    Number(n || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <MainLayout>
      <div className="h-[calc(100vh-80px)] overflow-y-auto">
        <div className="max-w-[1800px] mx-auto px-6 py-6 space-y-6">
          {/* HEADER */}
          <ManualReconHeader
            isAIView={isAIView}
            is3DView={is3DView}
            loading={loading}
            onToggleAI={toggleAI}
            onToggle3D={toggle3D}
            onRefresh={handleRefreshData}
          />

          {/* FILTER PANELS */}
          <ManualReconFilters
            isAIView={isAIView}
            is3DView={is3DView}
            banks={banks}
            bankFilters={bankFilters}
            coreFilters={coreFilters}
            reportFilters={reportFilters}
            aiFilters={aiFilters}
            onBankApply={handleBankFiltersApply}
            onCoreApply={handleCoreFiltersApply}
            onReportApply={handleReportFiltersApply}
            onFetchAI={handleFetchAIData}
          />

          <ManualReconSummaryBar
            isAIView={isAIView}
            bankTotal={bankTotal}
            coreTotal={coreTotal}
            qrTotal={qrTotal}
            difference={difference}
            bankInstitutionMismatch={bankInstitutionMismatch}
            loading={loading}
            selectedCoreCount={selectedCoreRows.length}
            onClearAll={handleClearAll}
            onOpenModal={() => setIsModalOpen(true)}
          />

          <ManualReconStatusAlerts
            success={success}
            isLoading={loading}
            error={error}
          />

          <ManualReconTables
            isAIView={isAIView}
            is3DView={is3DView}
            aiAlignedData={aiAlignedData}
            aiBankRows={aiBankRows}
            aiCoreRows={aiCoreRows}
            aiQrRows={aiQrRows}
            filteredBankRecords={filteredBankRecords}
            filteredCoreRecords={filteredCoreRecords}
            filteredReportData={filteredReportData}
            totals={totals}
            selectionState={selectionState}
            handlers={{ handleBankSelect, handleCoreSelect, handleQrSelect }}
            calculateTotal={calculateTotal}
            fmt={fmt}
            extractIdForPayload={extractIdForPayload}
          />

          <ManualReconModal
            open={isModalOpen}
            isAIView={isAIView}
            bankTotal={bankTotal}
            coreTotal={coreTotal}
            qrTotal={qrTotal}
            difference={difference}
            bankInstitutionMismatch={bankInstitutionMismatch}
            remarks={remarks}
            onClose={() => setIsModalOpen(false)}
            onChangeRemarks={setRemarks}
            onSubmit={handleSubmitRecon}
            submitting={submitting}
            fmt={fmt}
          />
        </div>
      </div>
    </MainLayout>
  );
}
