import { useState, useMemo, useCallback } from "react";

const DEFAULT_DATE_START = "2000-01-01";
const DEFAULT_DATE_END = "2028-01-01";
const DEFAULT_AI_START = "2025-01-01";

const getToday = () => {
  const now = new Date();
  return now.toISOString().slice(0, 10);
};

export default function useManualReconFilters() {
  const [bankA, setBankA] = useState("");
  const [searchA, setSearchA] = useState("");
  const [startA, setStartA] = useState(DEFAULT_DATE_START);
  const [endA, setEndA] = useState(DEFAULT_DATE_END);

  const [bankC, setBankC] = useState("");
  const [searchC, setSearchC] = useState("");
  const [startC, setStartC] = useState(DEFAULT_DATE_START);
  const [endC, setEndC] = useState(DEFAULT_DATE_END);

  const [bankB, setBankB] = useState("");
  const [searchB, setSearchB] = useState("");
  const [startB, setStartB] = useState(DEFAULT_DATE_START);
  const [endB, setEndB] = useState(DEFAULT_DATE_END);
    const [showEsOnly, setShowEsOnly] = useState(false);


  const [isAIView, setIsAIView] = useState(false);
  const [is3DView, setIs3DView] = useState(false);

  const [aiBatchNo, setAiBatchNo] = useState("");
  const [aiStart, setAiStart] = useState(DEFAULT_AI_START);
  const [aiEnd, setAiEnd] = useState(() => getToday());
  const [aiConf, setAiConf] = useState(0);

  const [selectedBankRows, setSelectedBankRows] = useState([]);
  const [selectedCoreRows, setSelectedCoreRows] = useState([]);
  const [selectedQrRows, setSelectedQrRows] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [remarks, setRemarks] = useState("");

  const applySearchFilter = useCallback((records, searchText, selectedBank) => {
    if (!records) return [];
    let filtered = records;

    if (selectedBank && selectedBank !== "all") {
      filtered = filtered.filter((r) =>
        r.bankcode === selectedBank || r.BankCode === selectedBank || r.Bankcode === selectedBank
      );
    }

    if (searchText) {
      const query = searchText.toLowerCase();
      filtered = filtered.filter((r) =>
        (r.bankcode || r.BankCode || r.Bankcode || "").toLowerCase().includes(query) ||
        (r.narrationremarks || r.Description || r.description || r.narration || "").toLowerCase().includes(query) ||
        (r.branchname || r.BranchName || "").toLowerCase().includes(query)
      );
    }

    return filtered;
  }, []);

  const parseAmount = useCallback((value) => {
    if (value === null || value === undefined) return 0;
    const sanitized = typeof value === "string" ? value.replace(/,/g, "") : value;
    const num = parseFloat(sanitized);
    return Number.isFinite(num) ? num : 0;
  }, []);

  const calculateTotal = useCallback(
    (rows, isCore = false) => {
      if (!Array.isArray(rows) || rows.length === 0) return 0;

      const normalized = rows.map((row) => {
        const src = row?.original ?? row ?? {};
        const rawDebit = src.debit ?? src.Debit ?? src.DrAmount ?? src.dramount;
        const rawCredit = src.credit ?? src.Credit ?? src.CrAmount ?? src.cramount;

        return {
          debit: parseAmount(rawDebit),
          credit: parseAmount(rawCredit),
        };
      });

      const hasMixedSelection =
        normalized.length >= 2 &&
        normalized.some(({ debit }) => debit > 0) &&
        normalized.some(({ credit }) => credit > 0);

      if (isCore) {
        return normalized.reduce((acc, { debit, credit }) => {
          if (hasMixedSelection) {
            return acc + debit - credit;
          }
          return acc + (credit > 0 ? credit : debit);
        }, 0);
      }

      return normalized.reduce((acc, { debit, credit }) => {
        if (hasMixedSelection) {
          return acc + debit - credit;
        }
        return acc + debit + credit;
      }, 0);
    },
    [parseAmount]
  );

  const bankTotal = useMemo(() => calculateTotal(selectedBankRows, false), [selectedBankRows, calculateTotal]);
  const coreTotal = useMemo(() => calculateTotal(selectedCoreRows, true), [selectedCoreRows, calculateTotal]);
  const qrTotal = useMemo(() => calculateTotal(selectedQrRows, false), [selectedQrRows, calculateTotal]);

  const difference = useMemo(() => {
    const diff = bankTotal - coreTotal;
    return Math.round((diff + Number.EPSILON) * 100) / 100;
  }, [bankTotal, coreTotal]);

  const handleClearAll = useCallback(() => {
    setSelectedBankRows([]);
    setSelectedCoreRows([]);
    setSelectedQrRows([]);
  }, []);

  const bankFilters = {
    bank: bankA,
    setBank: setBankA,
    search: searchA,
    setSearch: setSearchA,
    start: startA,
    setStart: setStartA,
    end: endA,
    setEnd: setEndA,
  };

  const coreFilters = {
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
  };

  const reportFilters = {
    bank: bankC,
    setBank: setBankC,
    search: searchC,
    setSearch: setSearchC,
    start: startC,
    setStart: setStartC,
    end: endC,
    setEnd: setEndC,
  };

  const aiFilters = {
    batchNo: aiBatchNo,
    setBatchNo: setAiBatchNo,
    start: aiStart,
    setStart: setAiStart,
    end: aiEnd,
    setEnd: setAiEnd,
    confidence: aiConf,
    setConfidence: setAiConf,
  };

  const selectionState = {
    selectedBankRows,
    setSelectedBankRows,
    selectedCoreRows,
    setSelectedCoreRows,
    selectedQrRows,
    setSelectedQrRows,
  };

  const modalState = {
    isModalOpen,
    setIsModalOpen,
    remarks,
    setRemarks,
  };

  const viewState = {
    isAIView,
    setIsAIView,
    is3DView,
    setIs3DView,
  };

  return {
    bankFilters,
    coreFilters,
    reportFilters,
    aiFilters,
    selectionState,
    modalState,
    viewState,
    totals: {
      bankTotal,
      coreTotal,
      qrTotal,
      difference,
    },
    helpers: {
      applySearchFilter,
      calculateTotal,
      handleClearAll,
    },
  };
}
