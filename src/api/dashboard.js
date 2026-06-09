import api from "./axios";

const DASHBOARD_SUMMARY_DEFAULTS = {
  bank_code: "all",
  start_date: "2020-10-10",
  end_date: "2026-10-1",
};

const DASHBOARD_BAR_DEFAULTS = {
  bank_code: "all",
  start_date: "2000-01-01",
  end_date: "2027-01-01",
};

const DASHBOARD_RECON_DEFAULTS = {
  start_date: "2020-10-01",
  end_date: "2026-10-2",
};

const DASHBOARD_CORE_AGING_DEFAULTS = {
  age: 1,
};

const DASHBOARD_BANK_AGING_DEFAULTS = {
  age: 1,
};

const DASHBOARD_RECON_DATE_SUMMARY_DEFAULTS = {};

// Fetch the big JSON you shared for the table with overridable params.
export async function fetchDashboardSummary(params = {}) {
  const res = await api.get("/dashboard-summary", {
    params: { ...DASHBOARD_SUMMARY_DEFAULTS, ...params },
  });

  return res.data.data;
}

// Progress bar API supports filters for dynamic dashboard usage.
export async function fetchDashboardBars(params = {}) {
  const res = await api.get("/dashboard-bars", {
    params: { ...DASHBOARD_BAR_DEFAULTS, ...params },
  });

  return res.data.data;
}

// Recon flag summary for a specific bank with customizable filters.
export async function fetchDashboardRecon(params = {}) {
  const res = await api.get("/dashboard-recon", {
    params: { ...DASHBOARD_RECON_DEFAULTS, ...params },
  });

  return res.data.data;
}

// Unreconciled core aging detail with default age filter of 1 day.
export async function fetchDashboardCoreAging(params = {}) {
  const res = await api.get("/dashboard-core-aging", {
    params: { ...DASHBOARD_CORE_AGING_DEFAULTS, ...params },
  });

  return res.data.data;
}

export async function fetchDashboardBankAging(params = {}) {
  const res = await api.get("/dashboard-bank-aging", {
    params: { ...DASHBOARD_BANK_AGING_DEFAULTS, ...params },
  });

  return res.data.data;
}

export async function fetchDashboardReconDateSummary(params = {}) {
  const res = await api.get("/dashboard-recon-date-summary", {
    params: { ...DASHBOARD_RECON_DATE_SUMMARY_DEFAULTS, ...params },
  });

  return res.data.data;
}
export async function fetchBranchReconStatus(params = {}) {
  const res = await api.get("/recon-by-branch", {
    params,
  });

  return res.data;
}
const DASHBOARD_QR_DEFAULTS = {
  start_date: "2020-10-01",
  end_date: "2026-10-02",
};

export async function fetchQrStoreLabelRecon(params = {}) {
  const res = await api.get("/recon-by-qr-store", {   // ← change this endpoint to whatever your backend uses
    params: { ...DASHBOARD_QR_DEFAULTS, ...params },
  });

  return res.data;
}