import { useState, useCallback, useEffect } from "react";
import { fetchBanks } from "../api/banks";
import { fetchUnReconciledList } from "../api/manualRecon";
import api from "../api/axios";

export default function useManualReconData() {
  const [banks, setBanks] = useState([]);
  const [bankRecords, setBankRecords] = useState([]);
  const [coreRecords, setCoreRecords] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [aiAlignedData, setAiAlignedData] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const loadBanks = useCallback(async () => {
    try {
      const data = await fetchBanks();
      setBanks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load banks", err);
    }
  }, []);

  const normalizeUnreconciledRows = useCallback((payload, key) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
    if (Array.isArray(payload?.data)) return payload.data;
    return [];
  }, []);

  const loadUnreconciled = useCallback(
    async ({ scope = "both", bankParams, coreParams, onResetSelections } = {}) => {
      try {
        setLoading(true);
        setError(null);
        if (onResetSelections) {
          onResetSelections();
        }

        let bankPayload = null;
        let corePayload = null;

        if (scope === "both" || scope === "bank") {
          bankPayload = await fetchUnReconciledList(bankParams);
          setBankRecords(normalizeUnreconciledRows(bankPayload, "bank"));
        }

        if (scope === "both" || scope === "core") {
          corePayload = await fetchUnReconciledList(coreParams);
          setCoreRecords(normalizeUnreconciledRows(corePayload, "core"));
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load unreconciled records");
      } finally {
        setLoading(false);
      }
    },
    [normalizeUnreconciledRows]
  );

  const loadReportData = useCallback(async ({ bankCode = "all", startDate, endDate } = {}) => {
    try {
      const res = await api.get(`/bank-txn-detail`, {
        params: {
          recon_value: -1,
          bank_code: bankCode || "all",
          start_date: startDate,
          end_date: endDate,
        },
      });
      setReportData(res?.data?.data || []);
    } catch (err) {
      console.error("3D View Data Fetch Error", err);
    }
  }, []);

  const loadAIData = useCallback(
    async ({ batchNo, startDate, endDate, confidence = 0, onResetSelections } = {}) => {
      try {
        setLoading(true);
        setError(null);
        setAiAlignedData([]);
        if (onResetSelections) {
          onResetSelections();
        }

        const confValue = Number(confidence);
        const confFilter = Number.isFinite(confValue) ? confValue : 0;

        const res = await api.get(`/ai-batch-txn-detail/`, {
          params: {
            batch_no: batchNo,
            start_date: startDate,
            end_date: endDate,
            conf_filter: confFilter,
          },
        });

        const body = res?.data;
        const dataContainer = body?.data ?? body;

        const coreList = dataContainer?.ai_recommend_1 ?? dataContainer?.ai_recommendation_1 ?? [];
        const bankList = dataContainer?.ai_recommend_2 ?? [];
        const qrList = dataContainer?.ai_recommend_3 ?? [];

        const normalizedCore = Array.isArray(coreList) ? coreList : [];
        const normalizedBank = Array.isArray(bankList) ? bankList : [];
        const normalizedQr = Array.isArray(qrList) ? qrList : [];

        const allRecommendationIDs = new Set();
        normalizedCore.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (id) allRecommendationIDs.add(String(id));
        });
        normalizedBank.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (id) allRecommendationIDs.add(String(id));
        });
        normalizedQr.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (id) allRecommendationIDs.add(String(id));
        });

        const coreMap = new Map();
        const bankMap = new Map();
        const qrMap = new Map();

        normalizedCore.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (id) coreMap.set(String(id), item);
        });

        normalizedBank.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (!id) return;
          const key = String(id);
          if (!bankMap.has(key)) bankMap.set(key, []);
          bankMap.get(key).push(item);
        });

        normalizedQr.forEach((item) => {
          const id = item.RecommendationID ?? item.RecommendationId ?? item.recommendation_id;
          if (!id) return;
          const key = String(id);
          if (!qrMap.has(key)) qrMap.set(key, []);
          qrMap.get(key).push(item);
        });

        const aligned = Array.from(allRecommendationIDs).map((recId) => ({
          RecommendationID: recId,
          core: coreMap.get(recId) || null,
          bank: bankMap.get(recId) || [],
          qr: qrMap.get(recId) || [],
        }));

        setAiAlignedData(aligned);
      } catch (err) {
        console.error("AI Recommendation Fetch Error", err);
        if (err.response?.status === 401) {
          setError("Session expired. Please login again.");
        } else {
          setError(err?.response?.data?.message || err?.response?.data?.detail || "Failed to fetch AI recommendations.");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(false), 4000);
    return () => clearTimeout(timer);
  }, [success]);

  return {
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
  };
}
