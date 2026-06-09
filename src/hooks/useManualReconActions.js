import { useMemo, useCallback } from "react";
import { submitReconciliation, deleteAIRecommendations } from "../api/manualRecon";
import { extractIdForPayload } from "../lib/manualReconUtils";

export default function useManualReconActions({
  aiBankRows,
  aiCoreRows,
  aiQrRows,
  selectionState,
  viewState,
  modalState,
  helpers,
  dataHandlers,
  statusHandlers,
}) {
  const {
    selectedBankRows,
    setSelectedBankRows,
    selectedCoreRows,
    setSelectedCoreRows,
    selectedQrRows,
    setSelectedQrRows,
  } = selectionState;

  const { isAIView } = viewState;
  const { setIsModalOpen, remarks, setRemarks } = modalState;
  const { handleClearAll } = helpers;
  const { loadUnreconciled, buildUnreconParams, setAiAlignedData } = dataHandlers;
  const { setSuccess, setSubmitting, setRejecting } = statusHandlers;

  const dedupeById = useCallback((arr) => {
    const seen = new Set();
    return arr.filter((item) => {
      if (!item || !item.id) return false;
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, []);

  const isPlaceholderRow = useCallback((row) => {
    return !!(row?.original && row.original.__placeholder === true);
  }, []);

  const getRecIdFromRowOrId = useCallback((rowOrId) => {
    if (!rowOrId) return null;
    if (typeof rowOrId === "string") {
      const parts = rowOrId.split("-");
      if (parts.length > 0) return parts[0];
      return rowOrId;
    }
    const rec =
      rowOrId?.original?.RecommendationID ??
      rowOrId?.RecommendationID ??
      rowOrId?.col1 ??
      rowOrId?.id;
    if (rec === undefined || rec === null) return null;
    if (typeof rec === "string" && rec.includes("-")) return rec.split("-")[0];
    return String(rec);
  }, []);

  const isRecSelected = useCallback(
    (recStr) => {
      if (!recStr) return false;
      return (
        selectedBankRows.some((row) => String(row.original?.RecommendationID) === recStr) ||
        selectedCoreRows.some((row) => String(row.original?.RecommendationID) === recStr) ||
        selectedQrRows.some((row) => String(row.original?.RecommendationID) === recStr)
      );
    },
    [selectedBankRows, selectedCoreRows, selectedQrRows]
  );

  const syncSelectByRecId = useCallback(
    (recId, shouldSelect) => {
      if (!recId) return;
      const recStr = String(recId);

      const bankMatches = aiBankRows.filter(
        (row) => String(row.original?.RecommendationID) === recStr && !isPlaceholderRow(row)
      );
      const coreMatches = aiCoreRows.filter(
        (row) => String(row.original?.RecommendationID) === recStr && !isPlaceholderRow(row)
      );
      const qrMatches = aiQrRows.filter(
        (row) => String(row.original?.RecommendationID) === recStr && !isPlaceholderRow(row)
      );

      if (shouldSelect) {
        setSelectedBankRows((prev) => dedupeById([...prev, ...bankMatches]));
        setSelectedCoreRows((prev) => dedupeById([...prev, ...coreMatches]));
        setSelectedQrRows((prev) => dedupeById([...prev, ...qrMatches]));
        return;
      }

      setSelectedBankRows((prev) => prev.filter((row) => String(row.original?.RecommendationID) !== recStr));
      setSelectedCoreRows((prev) => prev.filter((row) => String(row.original?.RecommendationID) !== recStr));
      setSelectedQrRows((prev) => prev.filter((row) => String(row.original?.RecommendationID) !== recStr));
    },
    [aiBankRows, aiCoreRows, aiQrRows, dedupeById, isPlaceholderRow, setSelectedBankRows, setSelectedCoreRows, setSelectedQrRows]
  );

  const selectedRecommendationIds = useMemo(() => {
    const ids = new Set();
    [...selectedBankRows, ...selectedCoreRows, ...selectedQrRows].forEach((row) => {
      const recId = getRecIdFromRowOrId(row);
      if (recId) ids.add(String(recId));
    });
    return Array.from(ids);
  }, [selectedBankRows, selectedCoreRows, selectedQrRows, getRecIdFromRowOrId]);

  const handleBankSelect = useCallback(
    (row) => {
      if (isAIView) {
        if (isPlaceholderRow(row)) return;

        const recId = getRecIdFromRowOrId(row);
        if (recId) {
          const alreadySelected = isRecSelected(String(recId));
          syncSelectByRecId(recId, !alreadySelected);
          return;
        }
      }

      setSelectedBankRows((prev) => {
        const exists = prev.find((item) => item.id === row.id);
        return exists ? prev.filter((item) => item.id !== row.id) : [...prev, row];
      });
    },
    [getRecIdFromRowOrId, isAIView, isPlaceholderRow, isRecSelected, setSelectedBankRows, syncSelectByRecId]
  );

  const handleCoreSelect = useCallback(
    (row) => {
      if (isAIView) {
        if (isPlaceholderRow(row)) return;

        const recId = getRecIdFromRowOrId(row);
        if (recId) {
          const alreadySelected = isRecSelected(String(recId));
          syncSelectByRecId(recId, !alreadySelected);
          return;
        }
      }

      setSelectedCoreRows((prev) => {
        const exists = prev.find((item) => item.id === row.id);
        return exists ? prev.filter((item) => item.id !== row.id) : [...prev, row];
      });
    },
    [getRecIdFromRowOrId, isAIView, isPlaceholderRow, isRecSelected, setSelectedCoreRows, syncSelectByRecId]
  );

  const handleQrSelect = useCallback(
    (row) => {
      if (isAIView) {
        if (isPlaceholderRow(row)) return;

        const recId = getRecIdFromRowOrId(row);
        if (recId) {
          const alreadySelected = isRecSelected(String(recId));
          syncSelectByRecId(recId, !alreadySelected);
          return;
        }
      }

      setSelectedQrRows((prev) => {
        const exists = prev.find((item) => item.id === row.id);
        return exists ? prev.filter((item) => item.id !== row.id) : [...prev, row];
      });
    },
    [getRecIdFromRowOrId, isAIView, isPlaceholderRow, isRecSelected, setSelectedQrRows, syncSelectByRecId]
  );

  const handleRejectAIRecommendations = useCallback(async () => {
    if (!isAIView) return;
    const recIds = [...selectedRecommendationIds];

    if (recIds.length === 0) {
      alert("Please select at least one AI recommendation to reject.");
      return;
    }

    try {
      setRejecting(true);
      await deleteAIRecommendations(recIds);
      setAiAlignedData((prev) => prev.filter((aligned) => !recIds.includes(String(aligned.RecommendationID))));
      handleClearAll();
    } catch (error) {
      console.error("AI recommendation rejection failed:", error?.response?.data || error);
      alert(error?.response?.data?.message || "Failed to reject the selected recommendations.");
    } finally {
      setRejecting(false);
    }
  }, [handleClearAll, isAIView, selectedRecommendationIds, setAiAlignedData, setRejecting]);

  const handleSubmitRecon = useCallback(async () => {
    if (selectedCoreRows.length === 0) {
      alert("Please select at least one Core record before submitting.");
      return;
    }

    if (selectedBankRows.length > 0 && selectedCoreRows.length > 0 && selectedQrRows.length > 0) {
      alert("Cannot submit selections from Bank, Core and QR at the same time. Choose either Bank + Core, Core + QR, or only Core.");
      return;
    }

    if (!remarks.trim()) {
      alert("Please enter remarks.");
      return;
    }

    const validBankRows = selectedBankRows.filter((row) => !isPlaceholderRow(row));
    const validCoreRows = selectedCoreRows.filter((row) => !isPlaceholderRow(row));
    const validQrRows = selectedQrRows.filter((row) => !isPlaceholderRow(row));

    const bank_ids = validBankRows
      .map((row) => extractIdForPayload(row, "bank"))
      .filter((id) => id !== null && id !== undefined);
    const core_ids = validCoreRows
      .map((row) => extractIdForPayload(row, "core"))
      .filter((id) => id !== null && id !== undefined);
    const qr_ids = validQrRows
      .map((row) => extractIdForPayload(row, "qr"))
      .filter((id) => id !== null && id !== undefined);

    const submittedRecIdSet = new Set();
    if (isAIView) {
      [...validBankRows, ...validCoreRows, ...validQrRows].forEach((row) => {
        const recId = getRecIdFromRowOrId(row);
        if (recId) submittedRecIdSet.add(String(recId));
      });
    }

    const payload = {
      remarks: remarks.trim(),
    };

    if (bank_ids.length > 0) payload.bank_ids = bank_ids;
    if (core_ids.length > 0) payload.core_ids = core_ids;
    if (qr_ids.length > 0) payload.qr_ids = qr_ids;

    try {
      setSubmitting(true);
      await submitReconciliation(payload);

      if (isAIView && submittedRecIdSet.size > 0) {
        setAiAlignedData((prev) =>
          prev.filter((aligned) => !submittedRecIdSet.has(String(aligned.RecommendationID)))
        );
      }

      setSuccess(true);
      setIsModalOpen(false);
      setRemarks("");

      loadUnreconciled({
        scope: "both",
        bankParams: buildUnreconParams("bank"),
        coreParams: buildUnreconParams("core"),
        onResetSelections: handleClearAll,
      });

      handleClearAll();
    } catch (error) {
      console.error("Server Error:", error?.response?.data || error);
      alert("Failed to process reconciliation.");
    } finally {
      setSubmitting(false);
    }
  }, [
    buildUnreconParams,
    getRecIdFromRowOrId,
    handleClearAll,
    isAIView,
    loadUnreconciled,
    remarks,
    selectedBankRows,
    selectedCoreRows,
    selectedQrRows,
    setAiAlignedData,
    setIsModalOpen,
    setRemarks,
    setSubmitting,
    setSuccess,
  ]);

  return {
    handleBankSelect,
    handleCoreSelect,
    handleQrSelect,
    handleRejectAIRecommendations,
    handleSubmitRecon,
  };
}
