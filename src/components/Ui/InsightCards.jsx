// src/components/Ui/InsightCards.jsx
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

const toNumber = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  if (typeof v === "number") return v;
  const p = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(p) ? p : 0;
};

const rateColor = (v) => {
  if (v >= 85)
    return {
      text: "text-emerald-600",
      bg: "bg-emerald-50",
      bar: "bg-emerald-500",
    };
  if (v >= 75)
    return { text: "text-amber-500", bg: "bg-amber-50", bar: "bg-amber-400" };
  return { text: "text-rose-500", bg: "bg-rose-50", bar: "bg-rose-500" };
};

function InsightCard({
  label,
  sublabel,
  name,
  rate,
  reconciled,
  total,
  loading,
  onClick,
  clickable,
}) {
  const color = rateColor(rate);
  return (
    <div
      onClick={clickable ? onClick : undefined}
      className={`flex flex-col justify-between bg-white border border-slate-200 rounded-xl shadow-sm p-3 min-w-0 transition-colors
        ${
          clickable
            ? "hover:border-indigo-400 hover:shadow-md hover:bg-indigo-50/30 cursor-pointer active:scale-[0.98]"
            : "hover:border-slate-300"
        }`}
    >
      {/* top label */}
      <div className="flex items-center justify-between gap-1 mb-2">
        <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-400 leading-tight">
          {label}
        </span>
        <span
          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${color.bg} ${color.text} shrink-0`}
        >
          {sublabel}
        </span>
      </div>

      {/* name */}
      <p
        className="text-sm font-bold text-slate-800 truncate mb-1"
        title={name}
      >
        {loading ? (
          <span className="inline-block w-20 h-3 bg-slate-100 rounded animate-pulse" />
        ) : (
          name || "—"
        )}
      </p>

      {/* rate */}
      <div className="flex items-baseline gap-1 mb-1.5">
        <span
          className={`text-xl font-black tabular-nums tracking-tight ${color.text}`}
        >
          {loading ? "…" : rate.toFixed(1)}
        </span>
        <span className="text-xs text-slate-400">%</span>
      </div>

      {/* mini progress bar */}
      <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mb-2">
        <div
          className={`h-full rounded-full ${color.bar} transition-all duration-700`}
          style={{ width: loading ? "0%" : `${Math.min(rate, 100)}%` }}
        />
      </div>

      {/* footer counts */}
      <div className="flex gap-2 border-t border-slate-100 pt-1.5">
        <div className="flex-1 text-center">
          <p className="text-[9px] text-slate-400 uppercase tracking-wide">
            Recon
          </p>
          <p className="text-[11px] font-bold text-slate-700 tabular-nums">
            {loading ? "—" : reconciled.toLocaleString()}
          </p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-[9px] text-slate-400 uppercase tracking-wide">
            Total
          </p>
          <p className="text-[11px] font-bold text-slate-700 tabular-nums">
            {loading ? "—" : total.toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function InsightCards({
  summaryData,
  summaryLoading,
  branchReconData,
  branchLoading,
  // Raw QRNCHL bank transactions from /bank-txn-detail?bank_code=QRNCHL&recon_value=-1
  qrStoreData,
  qrStoreLoading,
}) {
  const navigate = useNavigate();

  const bankCards = useMemo(() => {
    const rows = (summaryData?.comparison_data || [])
      .map((r) => ({
        name: r.bankcode || r.bank || "",
        bankRate: toNumber(r.reconciliation_rate_bank),
        coreRate: toNumber(r.reconciliation_rate_core),
        reconciledBank: toNumber(r.reconciled_count_bank),
        totalBank: toNumber(r.total_transactions_bank),
        reconciledCore: toNumber(r.reconciled_count_core),
        totalCore: toNumber(r.total_transactions_core),
      }))
      .filter((r) => r.name);

    const byBank = [...rows].sort((a, b) => b.bankRate - a.bankRate);
    const byCore = [...rows].sort((a, b) => b.coreRate - a.coreRate);

    return {
      topBank: byBank[0] || null,
      lowestBank: byBank[byBank.length - 1] || null,
      topCore: byCore[0] || null,
      lowestCore: byCore[byCore.length - 1] || null,
    };
  }, [summaryData]);

  const branchCards = useMemo(() => {
    const rows = (branchReconData || [])
      .map((r) => ({
        name: r.branchname || r.branch || r.BranchName || "",
        rate: toNumber(r.Reconciliation_Rate || r.reconciliation_rate),
        reconciled: toNumber(r.Reconciled || r.reconciled),
        total: toNumber(r.Total_Transactions || r.total_transactions),
      }))
      .filter((r) => r.name);

    const sorted = [...rows].sort((a, b) => b.rate - a.rate);
    return {
      top: sorted[0] || null,
      lowest: sorted[sorted.length - 1] || null,
    };
  }, [branchReconData]);

  // Aggregate raw QRNCHL transactions by chequeno (store label)
  // reconvalue === null means unreconciled, non-null means reconciled
  const qrCards = useMemo(() => {
    const rows = Array.isArray(qrStoreData)
      ? qrStoreData
      : qrStoreData?.data || [];

    if (rows.length === 0) return { top: null, lowest: null };

    // Aggregate unreconciled count per store label (chequeno)
    const map = new Map();
    for (const r of rows) {
      const label = String(r?.chequeno || "").trim();
      if (!label) continue;

      let agg = map.get(label);
      if (!agg) {
        agg = { name: label, total: 0 };
        map.set(label, agg);
      }
      agg.total += 1;
    }

    const aggregated = Array.from(map.values());
    if (aggregated.length === 0) return { top: null, lowest: null };

    // Sort by unreconciled count — most unreconciled = needs most attention (shown as "lowest")
    // least unreconciled = doing best (shown as "top")
    const sorted = [...aggregated].sort((a, b) => b.total - a.total);

    // Reuse rate field to show % of total unreconciled share for the progress bar
    const grandTotal = aggregated.reduce((s, a) => s + a.total, 0);

    return {
      top: sorted[aggregated.length - 1] // fewest unreconciled = best performer
        ? {
            ...sorted[aggregated.length - 1],
            rate:
              grandTotal > 0
                ? ((grandTotal - sorted[aggregated.length - 1].total) /
                    grandTotal) *
                  100
                : 0,
            reconciled: 0,
            total: sorted[aggregated.length - 1].total,
          }
        : null,
      lowest: sorted[0] // most unreconciled = worst performer
        ? {
            ...sorted[0],
            rate:
              grandTotal > 0
                ? ((grandTotal - sorted[0].total) / grandTotal) * 100
                : 0,
            reconciled: 0,
            total: sorted[0].total,
          }
        : null,
    };
  }, [qrStoreData]);

  // Build navigation URL for each card
  const buildReportUrl = (tab, bankCode = null, reconValue = 0) => {
    const params = new URLSearchParams({ tab, recon_value: reconValue });
    if (bankCode) params.set("bank_code", bankCode);
    return `/reports?${params.toString()}`;
  };

  const cards = [
    {
      label: "Top Recon Bank",
      sublabel: "Bank",
      data: bankCards.topBank,
      rate: bankCards.topBank?.bankRate ?? 0,
      reconciled: bankCards.topBank?.reconciledBank ?? 0,
      total: bankCards.topBank?.totalBank ?? 0,
      loading: summaryLoading,
      url: bankCards.topBank
        ? buildReportUrl("bank", bankCards.topBank.name, 1)
        : null,
    },
    {
      label: "Lowest Recon Bank",
      sublabel: "Bank",
      data: bankCards.lowestBank,
      rate: bankCards.lowestBank?.bankRate ?? 0,
      reconciled: bankCards.lowestBank?.reconciledBank ?? 0,
      total: bankCards.lowestBank?.totalBank ?? 0,
      loading: summaryLoading,
      url: bankCards.lowestBank
        ? buildReportUrl("bank", bankCards.lowestBank.name, 0)
        : null,
    },
    {
      label: "Top Core Recon",
      sublabel: "Core",
      data: bankCards.topCore,
      rate: bankCards.topCore?.coreRate ?? 0,
      reconciled: bankCards.topCore?.reconciledCore ?? 0,
      total: bankCards.topCore?.totalCore ?? 0,
      loading: summaryLoading,
      url: bankCards.topCore
        ? buildReportUrl("core", bankCards.topCore.name, 1)
        : null,
    },
    {
      label: "Lowest Core Recon",
      sublabel: "Core",
      data: bankCards.lowestCore,
      rate: bankCards.lowestCore?.coreRate ?? 0,
      reconciled: bankCards.lowestCore?.reconciledCore ?? 0,
      total: bankCards.lowestCore?.totalCore ?? 0,
      loading: summaryLoading,
      url: bankCards.lowestCore
        ? buildReportUrl("core", bankCards.lowestCore.name, 0)
        : null,
    },
    {
      label: "Top Branch",
      sublabel: "Branch",
      data: branchCards.top,
      rate: branchCards.top?.rate ?? 0,
      reconciled: branchCards.top?.reconciled ?? 0,
      total: branchCards.top?.total ?? 0,
      loading: branchLoading,
      url: branchCards.top ? buildReportUrl("core", null, 1) : null,
    },
    {
      label: "Lowest Branch",
      sublabel: "Branch",
      data: branchCards.lowest,
      rate: branchCards.lowest?.rate ?? 0,
      reconciled: branchCards.lowest?.reconciled ?? 0,
      total: branchCards.lowest?.total ?? 0,
      loading: branchLoading,
      url: branchCards.lowest ? buildReportUrl("core", null, 0) : null,
    },
    {
      label: "Top QR StoreLabel",
      sublabel: "QR",
      data: qrCards.top,
      rate: qrCards.top?.rate ?? 0,
      reconciled: 0,
      total: qrCards.top?.total ?? 0,
      loading: qrStoreLoading,
      url: qrCards.top ? buildReportUrl("bank", "QRNCHL", 0) : null,
    },
    {
      label: "Low QR storeLabel",
      sublabel: "QR",
      data: qrCards.lowest,
      rate: qrCards.lowest?.rate ?? 0,
      reconciled: 0,
      total: qrCards.lowest?.total ?? 0,
      loading: qrStoreLoading,
      url: qrCards.lowest ? buildReportUrl("bank", "QRNCHL", 0) : null,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      {cards.map((c) => (
        <InsightCard
          key={c.label}
          label={c.label}
          sublabel={c.sublabel}
          name={c.data?.name ?? ""}
          rate={c.rate}
          reconciled={c.reconciled}
          total={c.total}
          loading={c.loading}
          clickable={!c.loading && !!c.data && !!c.url}
          onClick={() => c.url && navigate(c.url)}
        />
      ))}
    </div>
  );
}
