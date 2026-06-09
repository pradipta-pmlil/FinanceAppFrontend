import { useEffect, useState } from "react";
import { fetchReconList } from "../../api/reconApproval";

const getYesterdayDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const getDateOffsetFromYesterday = (daysFromYesterday) => {
  const d = new Date();
  d.setDate(d.getDate() - 1 - daysFromYesterday);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const getMonthStart = (monthOffset = 0) => {
  const d = new Date();
  d.setMonth(d.getMonth() - monthOffset, 1);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "00"),
    "01",
  ].join("-");
};

const getMonthEnd = (monthOffset = 0) => {
  const d = new Date();
  d.setMonth(d.getMonth() - monthOffset + 1, 0);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const QUICK_DATES = [
  {
    label: "Yesterday",
    getRange: () => ({
      start: getYesterdayDateString(),
      end: getYesterdayDateString(),
    }),
    color: "violet",
  },
  {
    label: "Last 3 Days",
    getRange: () => ({
      start: getDateOffsetFromYesterday(2),
      end: getYesterdayDateString(),
    }),
    color: "blue",
  },
  {
    label: "Last Week",
    getRange: () => ({
      start: getDateOffsetFromYesterday(6),
      end: getYesterdayDateString(),
    }),
    color: "cyan",
  },
  {
    label: "Last 2 Weeks",
    getRange: () => ({
      start: getDateOffsetFromYesterday(13),
      end: getYesterdayDateString(),
    }),
    color: "teal",
  },
  {
    label: "This Month",
    getRange: () => ({
      start: getMonthStart(0),
      end: getYesterdayDateString(),
    }),
    color: "amber",
  },
  {
    label: "Last Month",
    getRange: () => ({ start: getMonthStart(1), end: getMonthEnd(1) }),
    color: "orange",
  },
];

const PILL_COLORS = {
  violet: {
    inactive:
      "bg-violet-50 border-violet-200 text-violet-600 hover:bg-violet-100 hover:border-violet-300",
    active: "bg-violet-600 border-violet-600 text-white shadow-sm",
  },
  blue: {
    inactive:
      "bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100 hover:border-blue-300",
    active: "bg-blue-600 border-blue-600 text-white shadow-sm",
  },
  cyan: {
    inactive:
      "bg-cyan-50 border-cyan-200 text-cyan-600 hover:bg-cyan-100 hover:border-cyan-300",
    active: "bg-cyan-500 border-cyan-500 text-white shadow-sm",
  },
  teal: {
    inactive:
      "bg-teal-50 border-teal-200 text-teal-600 hover:bg-teal-100 hover:border-teal-300",
    active: "bg-teal-500 border-teal-500 text-white shadow-sm",
  },
  amber: {
    inactive:
      "bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100 hover:border-amber-300",
    active: "bg-amber-500 border-amber-500 text-white shadow-sm",
  },
  orange: {
    inactive:
      "bg-orange-50 border-orange-200 text-orange-600 hover:bg-orange-100 hover:border-orange-300",
    active: "bg-orange-500 border-orange-500 text-white shadow-sm",
  },
};

export default function FilterCard({
  bankCode,
  setBankCode,
  start,
  setStart,
  end,
  setEnd,
  banks = [],
  banksLoading = false,
  accountNo,
  setAccountNo,
  accountOptions = [],
  accountsLoading = false,
  orientation = "vertical",
}) {
  const [draftPendingCount, setDraftPendingCount] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadDraftCount() {
      try {
        const res = await fetchReconList("Draft");
        if (!mounted) return;
        const count = Array.isArray(res?.data?.data) ? res.data.data.length : 0;
        setDraftPendingCount(count);
      } catch {
        if (mounted) setDraftPendingCount(0);
      }
    }
    loadDraftCount();
    return () => {
      mounted = false;
    };
  }, []);

  const bankOptions = Array.isArray(banks)
    ? banks
        .filter((b) => b?.bankcode || b?.code)
        .map((b) => ({
          code: b.bankcode || b.code,
          label: `${b.bankname || b.name || "Unnamed Bank"} (${b.bankcode || b.code})`,
        }))
    : [];

  const showAccounts = typeof setAccountNo === "function";
  const accountList = Array.isArray(accountOptions)
    ? Array.from(
        new Map(
          accountOptions
            .map(
              (item) =>
                item?.bankaccountno || item?.accountno || item?.account_number,
            )
            .filter(Boolean)
            .map((value) => [String(value), String(value)]),
        ).entries(),
      ).map(([value, label]) => ({ value, label }))
    : [];

  const handleQuickDate = ({ start: s, end: e }) => {
    setStart(s);
    setEnd(e);
  };
  const isActiveQuick = (getRange) => {
    const { start: s, end: e } = getRange();
    return s === start && e === end;
  };
  const handleGoToBankReport = () => {
    window.location.href = "/reports?tab=bank&bank_code=QRNCHL&recon_value=0";
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-3 h-full">
      <div className="flex flex-wrap items-end gap-2">
        {/* ── Filters group ── */}
        <div className="flex flex-col">
          {/* "Filters" title */}
          <div className="flex items-center justify-center pb-5 gap-1 mb-1.5 w-full">
            <div className="p-0.5 bg-indigo-50 rounded">
              <svg
                className="w-3 h-3 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
            </div>
            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
              Filters
            </span>
          </div>

          {/* Inputs row */}
          <div className="flex flex-wrap items-end gap-2">
            {/* Bank Code */}
            <div className="flex flex-col gap-1 w-[200px]">
              <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Bank Code
              </label>
              <div className="relative">
                <select
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  disabled={banksLoading && bankOptions.length === 0}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 p-1.5 pr-6 outline-none transition-all appearance-none disabled:opacity-50"
                >
                  <option value="all">All Banks</option>
                  {banksLoading && bankOptions.length === 0 && (
                    <option value="loading" disabled>
                      Loading banks...
                    </option>
                  )}
                  {!banksLoading && bankOptions.length === 0 && (
                    <option value="none" disabled>
                      No banks available
                    </option>
                  )}
                  {bankOptions.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.label}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Account No */}
            {showAccounts && (
              <div className="flex flex-col gap-1 w-[200px]">
                <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Account No.
                </label>
                <div className="relative">
                  <select
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    disabled={bankCode === "all" || accountsLoading}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 p-1.5 pr-6 outline-none transition-all appearance-none disabled:opacity-50"
                  >
                    <option value="all">All Accounts</option>
                    {accountsLoading && accountList.length === 0 && (
                      <option value="loading" disabled>
                        Loading...
                      </option>
                    )}
                    {!accountsLoading && accountList.length === 0 && (
                      <option value="none" disabled>
                        No accounts
                      </option>
                    )}
                    {accountList.map((account) => (
                      <option key={account.value} value={account.value}>
                        {account.label}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                    <svg
                      className="h-3 w-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            )}

            {/* Start Date */}
            <div className="flex flex-col gap-1 w-[130px]">
              <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                Start Date
              </label>
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 p-1.5 outline-none transition-all"
              />
            </div>

            {/* End Date */}
            <div className="flex flex-col gap-1 w-[130px]">
              <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                End Date
              </label>
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 p-1.5 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="hidden sm:block h-7 w-px bg-slate-200 self-end mb-[5px]" />

        {/* Quick section + QR section */}
        <div className="flex items-end gap-3 self-end pb-[3px]">
          {/* ── Quick dates ── */}
          <div className="flex flex-col items-center gap-0.5">
            <div className="mb-1 flex w-full items-center justify-center gap-1">
              <div className="rounded bg-indigo-50 p-0.5">
                <svg
                  className="h-3 w-3 text-indigo-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                Quick
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-1.5 gap-y-1">
              {QUICK_DATES.map(({ label, getRange, color }) => {
                const active = isActiveQuick(getRange);
                const styles = PILL_COLORS[color];
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleQuickDate(getRange())}
                    className={`h-[22px] px-2 text-[10px] font-semibold rounded-full border transition-all whitespace-nowrap ${active ? styles.active : styles.inactive}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Separator ── */}
          <div className="hidden sm:flex flex-col items-center self-stretch gap-1">
            <div className="h-full w-px bg-slate-200" />
          </div>

          {/* ── QR columns wrapper ── */}
          <div className="flex flex-col gap-0.5">
            <div className="mb-1 flex w-full items-center justify-center gap-1">
              <div className="rounded bg-indigo-50 p-0.5">
                <svg
                  className="h-3 w-3 text-indigo-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 2l2.2 4.9L19 9l-3.6 3.3.9 5L12 15l-4.3 2.3.9-5L5 9l4.8-2.1L12 2z"
                  />
                </svg>
              </div>
              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider pr-32">
                QR
              </span>
            </div>
            <div className="flex items-start gap-3">
              {/* QR Bank column */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider mb-1 text-center">
                  Bank
                </span>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={handleGoToBankReport}
                    title="View NCHL (QRNCHL) Unreconciled in Bank Reports"
                    className="h-[22px] px-2.5 text-[10px] font-semibold rounded-full border border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-400 transition-all whitespace-nowrap flex items-center gap-1"
                  >
                    <svg
                      className="w-2.5 h-2.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 6l12 12M18 6L6 18"
                      />
                    </svg>
                    Unreconciled
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href =
                        "/reports?tab=bank&bank_code=QRNCHL&recon_value=1";
                    }}
                    title="View NCHL (QRNCHL) Reconciled in Bank Reports"
                    className="h-[22px] px-2.5 text-[10px] font-semibold rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-400 transition-all whitespace-nowrap flex items-center gap-1"
                  >
                    <svg
                      className="w-2.5 h-2.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Reconciled
                  </button>
                </div>
              </div>

              <div className="hidden sm:block h-full w-px bg-slate-200 self-stretch" />

              {/* QR Core column */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider mb-1 text-center">
                  Core
                </span>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href =
                        "/reports?tab=core&bank_code=QRNCHL&recon_value=0";
                    }}
                    title="View NCHL (QRNCHL) Unreconciled in Core Reports"
                    className="h-[22px] px-2.5 text-[10px] font-semibold rounded-full border border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-400 transition-all whitespace-nowrap flex items-center gap-1"
                  >
                    <svg
                      className="w-2.5 h-2.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 6l12 12M18 6L6 18"
                      />
                    </svg>
                    Unreconciled
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href =
                        "/reports?tab=core&bank_code=QRNCHL&recon_value=1";
                    }}
                    title="View NCHL (QRNCHL) Reconciled in Core Reports"
                    className="h-[22px] px-2.5 text-[10px] font-semibold rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-400 transition-all whitespace-nowrap flex items-center gap-1"
                  >
                    <svg
                      className="w-2.5 h-2.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Reconciled
                  </button>
                </div>
              </div>

              <div className="hidden sm:flex flex-col items-center self-stretch gap-1">
                <div className="h-full w-px bg-slate-200" />
              </div>

              {/* Approval shortcut column */}
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider pb-1 mb-1 w-full text-center">
                  Approval
                </span>
                <div className="flex flex-col gap-1.5">
                  {/* Combined Draft + Pending pill */}
                  <a
                    href="/recon-approval?tab=Draft"
                    title="Go to Draft Approvals"
                    className="h-[24px] px-3 text-[10px] font-semibold rounded-full border border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100 hover:border-violet-400 transition-all whitespace-nowrap inline-flex items-center gap-2 w-fit"
                  >
                    <svg
                      className="w-2.5 h-2.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>

                    <span>Draft</span>

                    <span className="w-px h-3 bg-violet-300" />

                    <span className="font-bold">
                      {draftPendingCount === null
                        ? "... "
                        : `${draftPendingCount}`}
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
