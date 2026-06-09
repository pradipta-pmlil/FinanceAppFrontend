import api from "./axios";

const BALANCE_ENDPOINT = "/daily-report-balance/";
const ACCOUNT_MAPPING_ENDPOINT = "/bank-account-mapping";
const CORE_BALANCE_SINGLE_ENDPOINT = "/integration/core-balance-single/";  // ← add this

export async function fetchBankAccountMapping(bankCode) {
  if (!bankCode || bankCode === "all") {
    return [];
  }
  const res = await api.get(ACCOUNT_MAPPING_ENDPOINT, {
    params: { bank_code: bankCode },
  });
  return res?.data?.data || [];
}

export async function fetchBankBalances(params = {}) {
  const res = await api.get(BALANCE_ENDPOINT, { params });
  return res?.data?.data || [];
}

export async function createBankBalance(payload, params = {}) {
  const res = await api.post(BALANCE_ENDPOINT, payload, { params });
  return res?.data;
}

export async function fetchCoreBalanceSingle({ fromDate, toDate, ledgerNo }) {
  const res = await api.post(CORE_BALANCE_SINGLE_ENDPOINT, {
    fromDate,
    toDate,
    ledgerNo: String(ledgerNo),
  });
  return res?.data;
}