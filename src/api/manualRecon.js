import api from "./axios";

// Fetch unreconciled list (Manual mode)
export async function fetchUnReconciledList(params = {}) {
  const queryParams = Object.entries(params).reduce((acc, [key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      acc[key] = value;
    }
    return acc;
  }, {});

  const response = await api.get("/unrecon-list/", {
    params: queryParams,
  });

  return response.data.data;
}

// Fetch AI batch transaction details (AI mode)
export async function fetchAIBatchTransactionDetail(params) {
  const response = await api.get("/ai-batch-txn-detail/", {
    params: {
      batch_no: params.batch_no || "",
      start_date: params.start_date,
      end_date: params.end_date,
      conf_filter: params.conf_filter || 0,
    },
  });

  return response.data.data;
}

export async function deleteAIRecommendations(recommendationIds = []) {
  const ids = Array.isArray(recommendationIds)
    ? recommendationIds.filter((id) => id !== undefined && id !== null)
    : [recommendationIds].filter((id) => id !== undefined && id !== null);

  if (!ids.length) {
    throw new Error("No recommendation IDs provided for deletion");
  }

  const response = await api.delete("/ai-batch-txn-detail/", {
    data: { recommendation_ids: ids },
  });

  return response.data;
}

// Submit reconciliation (SAME API used by both Manual and AI modes)
export async function submitReconciliation(payload) {
  console.log("=== RECONCILIATION SUBMISSION ===");
  console.log("Outgoing Payload:", JSON.stringify(payload, null, 2));
  
  try {
    const response = await api.post("/mannual-recon/", payload);
    
    console.log("=== SERVER RESPONSE ===");
    console.log("Response:", JSON.stringify(response.data, null, 2));
    console.log("=== SUBMISSION COMPLETE ===");
    
    return response.data;
  } catch (error) {
    console.error("=== SUBMISSION ERROR ===");
    console.error("Error Details:", error.response?.data || error.message);
    console.error("Full Error:", error);
    console.error("=== ERROR END ===");
    throw error;
  }
}

// Validate reconciliation payload
export function validateReconciliationPayload(payload) {
  const errors = [];

  // Requirement: At least one core transaction required
  if (!payload.core_ids || payload.core_ids.length === 0) {
    errors.push("At least one Core transaction is required");
  }

  // Requirement: Cannot select Bank + Core + QR at the same time
  const hasBank = payload.bank_ids && payload.bank_ids.length > 0;
  const hasCore = payload.core_ids && payload.core_ids.length > 0;
  const hasQR = payload.qr_ids && payload.qr_ids.length > 0;

  const selectionCount = [hasBank, hasCore, hasQR].filter(Boolean).length;

  if (selectionCount > 2) {
    errors.push("Cannot select Bank, Core, and QR transactions at the same time");
  }

  // Valid combinations: Core only, Bank+Core, Core+QR
  if (hasBank && hasQR && hasCore) {
    errors.push("Invalid selection: Only allowed combinations are Core, Bank+Core, or Core+QR");
  }

  if (hasBank && hasQR && !hasCore) {
    errors.push("Invalid selection: Cannot select Bank+QR without Core");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Build reconciliation payload from AI recommendations
export function buildReconciliationPayloadFromAI(selectedRows, aiData) {
  const payload = {
    bank_ids: [],
    core_ids: [],
    qr_ids: [],
    remarks: "",
  };

  // Extract unique recommendation IDs from selected rows
  const selectedRecommendationIDs = new Set(
    selectedRows.map((row) => row.RecommendationID).filter(Boolean)
  );

  // Process Core transactions (ai_recommend_1)
  if (aiData.ai_recommend_1) {
    aiData.ai_recommend_1.forEach((row) => {
      if (selectedRecommendationIDs.has(row.RecommendationID)) {
        // Use coreid field from AI data
        const id = row.coreid || row.id || row.transaction_id || row.TransactionID;
        if (id && !payload.core_ids.includes(id)) {
          // Convert to number if possible
          payload.core_ids.push(typeof id === 'string' ? parseInt(id, 10) : id);
        }
      }
    });
  }

  // Process Bank transactions (ai_recommend_2)
  if (aiData.ai_recommend_2) {
    aiData.ai_recommend_2.forEach((row) => {
      if (selectedRecommendationIDs.has(row.RecommendationID)) {
        // Use bankid field from AI data
        const id = row.bankid || row.id || row.transaction_id || row.TransactionID;
        if (id && !payload.bank_ids.includes(id)) {
          // Convert to number if possible
          payload.bank_ids.push(typeof id === 'string' ? parseInt(id, 10) : id);
        }
      }
    });
  }

  // Process QR transactions (ai_recommend_3) - currently empty in sample
  if (aiData.ai_recommend_3) {
    aiData.ai_recommend_3.forEach((row) => {
      if (selectedRecommendationIDs.has(row.RecommendationID)) {
        // Use qrid or similar field from AI data
        const id = row.qrid || row.id || row.transaction_id || row.TransactionID;
        if (id && !payload.qr_ids.includes(id)) {
          // Convert to number if possible
          payload.qr_ids.push(typeof id === 'string' ? parseInt(id, 10) : id);
        }
      }
    });
  }

  return payload;
}

// Helper function to extract transaction ID with fallbacks
export function extractTransactionId(row, sourceType) {
  let id;

  if (sourceType === "Core") {
    id = row.coreid || row.id || row.transaction_id || row.TransactionID;
  } else if (sourceType === "Bank") {
    id = row.bankid || row.id || row.transaction_id || row.TransactionID;
  } else if (sourceType === "QR") {
    id = row.qrid || row.id || row.transaction_id || row.TransactionID;
  } else {
    // Generic fallback
    id = row.coreid || row.bankid || row.qrid || row.id || row.transaction_id || row.TransactionID;
  }

  // Convert to number if it's a numeric string
  if (typeof id === 'string' && /^\d+$/.test(id)) {
    return parseInt(id, 10);
  }

  return id;
}

// Get all rows that share the same RecommendationID across all tables
export function getRowsByRecommendationID(recommendationID, aiData) {
  const rows = {
    core: [],
    bank: [],
    qr: [],
  };

  // Get Core rows
  if (aiData.ai_recommend_1) {
    rows.core = aiData.ai_recommend_1.filter(
      (row) => row.RecommendationID === recommendationID
    );
  }

  // Get Bank rows
  if (aiData.ai_recommend_2) {
    rows.bank = aiData.ai_recommend_2.filter(
      (row) => row.RecommendationID === recommendationID
    );
  }

  // Get QR rows
  if (aiData.ai_recommend_3) {
    rows.qr = aiData.ai_recommend_3.filter(
      (row) => row.RecommendationID === recommendationID
    );
  }

  return rows;
}

// Check if a row is a placeholder (non-interactive)
export function isPlaceholderRow(row) {
  // Placeholders typically don't have real transaction IDs
  // Adjust this logic based on your actual placeholder identification
  return (
    !row.coreid &&
    !row.bankid &&
    !row.qrid &&
    row.isPlaceholder === true
  );
}