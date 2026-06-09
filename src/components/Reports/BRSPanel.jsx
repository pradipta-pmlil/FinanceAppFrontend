import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Hash,
  Loader2,
  RefreshCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const formatAmount = (value) => {
  if (value === null || value === undefined || value === "") return "\u2014";
  const number = Number(value);
  if (!Number.isFinite(number)) return "\u2014";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number);
};

const formatText = (value) => {
  if (value === null || value === undefined) return "\u2014";
  const str = String(value).trim();
  return str.length ? str : "\u2014";
};

const SectionBlock = ({
  id,
  title,
  tag,
  rows = [],
  accent = "text-slate-600",
  collapsed = false,
  onToggle,
  sectionRef,
}) => {
  const totalDebit = rows.reduce((sum, row) => sum + (row.debit || 0), 0);
  const totalCredit = rows.reduce((sum, row) => sum + (row.credit || 0), 0);

  return (
    <section
      ref={sectionRef}
      id={id}
      className="border border-slate-200 rounded-2xl bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Hash className="h-3 w-3" />
            {tag}
          </p>
          <p className="text-lg font-black text-slate-900">{title}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`text-right ${accent}`}>
            <p className="text-[11px] font-black uppercase tracking-widest">
              Total Credit
            </p>
            <p className="text-xl font-black">{formatAmount(totalCredit)}</p>
            <p className="text-[10px] font-black uppercase tracking-widest mt-1 text-slate-400">
              Total Debit
            </p>
            <p className="text-sm font-black text-slate-700">
              {formatAmount(totalDebit)}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 hover:border-slate-300"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-4 w-4" />
                Expand
              </>
            ) : (
              <>
                <ChevronUp className="h-4 w-4" />
                Collapse
              </>
            )}
          </button>
        </div>
      </div>

      {collapsed ? (
        <div className="px-5 py-6 text-center text-xs font-black uppercase tracking-widest text-slate-300">
          Section collapsed
        </div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-8 text-center text-xs font-black uppercase tracking-widest text-slate-300">
          No unreconciled entries
        </div>
      ) : (
        <div className="px-3 py-3 space-y-4 sm:px-4">
          <div className="hidden md:block overflow-x-auto">
            <table
              className="text-left text-xs border-collapse"
              style={{ width: "max-content", minWidth: "100%" }}
            >
              <thead className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-2 py-2 text-left align-bottom">Date</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left align-bottom">Branch</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left align-bottom">Bank Code</th>
                  <th className="whitespace-nowrap px-2 py-2 text-left align-bottom">Voucher No</th>
                  <th className="min-w-[10rem] max-w-[20rem] px-2 py-2 text-left align-bottom leading-tight">
                    Remarks
                  </th>
                  <th className="whitespace-nowrap px-2 py-2 text-right align-bottom">Debit</th>
                  <th className="whitespace-nowrap px-2 py-2 text-right align-bottom">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, index) => (
                  <tr key={`${title}-${index}`} className="text-slate-600">
                    <td className="whitespace-nowrap px-2 py-1.5 align-top text-[11px] font-semibold">
                      {formatText(row.date)}
                    </td>
                    <td className="max-w-[7rem] px-2 py-1.5 align-top">
                      <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-600">
                        <span className="truncate">{formatText(row.branch)}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 align-top">
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-indigo-700">
                        {formatText(row.bankCode)}
                      </span>
                    </td>
                    <td className="max-w-[6.5rem] break-words px-2 py-1.5 align-top text-[11px] font-semibold">
                      {formatText(row.voucher)}
                    </td>
                    <td className="min-w-[10rem] max-w-[20rem] break-words px-2 py-1.5 align-top text-[11px] leading-snug text-slate-600">
                      {formatText(row.remarks)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 align-top text-right text-[11px] font-bold tabular-nums text-slate-700">
                      {formatAmount(row.debit)}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 align-top text-right text-[11px] font-bold tabular-nums text-slate-900">
                      {formatAmount(row.credit)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 text-slate-900">
                  <td
                    colSpan={5}
                    className="px-2 py-3 text-right text-[10px] font-black uppercase tracking-widest"
                  >
                    Section Total
                  </td>
                  <td className="whitespace-nowrap px-2 py-3 text-right text-xs font-black tabular-nums">
                    {formatAmount(totalDebit)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3 text-right text-xs font-black tabular-nums">
                    {formatAmount(totalCredit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {rows.map((row, index) => (
              <div
                key={`${title}-card-${index}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-slate-400">
                  <span>{formatText(row.date)}</span>
                  <span className="text-slate-500">
                    {formatText(row.bankCode)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-slate-400 uppercase tracking-widest text-[10px]">
                      Branch
                    </p>
                    <p className="font-semibold text-slate-700">
                      {formatText(row.branch)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-widest text-[10px]">
                      Voucher
                    </p>
                    <p className="font-semibold text-slate-700">
                      {formatText(row.voucher)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-widest text-[10px]">
                      Debit
                    </p>
                    <p className="font-black text-rose-600">
                      {formatAmount(row.debit)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 uppercase tracking-widest text-[10px]">
                      Credit
                    </p>
                    <p className="font-black text-emerald-600">
                      {formatAmount(row.credit)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  {formatText(row.remarks)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

// ── Only change: accept esExcess and esShort props ──────────────────────────
export default function BRSPanel({
  loading,
  data = {},
  endBalances = {},
  error = "",
  onRetry,
  esExcess = 0,
  esShort = 0,
}) {
  const sections = [
    {
      key: "bankCredit",
      title: "A. Bank credit (Unreconciled)",
      tag: "#Bank Credit",
      accent: "text-emerald-600",
    },
    {
      key: "bankDebit",
      title: "B. Bank debit (Unreconciled)",
      tag: "#Bank Debit",
      accent: "text-indigo-600",
    },
    {
      key: "coreCredit",
      title: "C. Core credit (Unreconciled)",
      tag: "#Core Credit",
      accent: "text-sky-600",
    },
    {
      key: "coreDebit",
      title: "D. Core debit (Unreconciled)",
      tag: "#Core Debit",
      accent: "text-rose-600",
    },
  ];
  const sectionRefs = useRef({});
  const [collapsedSections, setCollapsedSections] = useState({});

  const getRows = (key) => (Array.isArray(data[key]) ? data[key] : []);
  const sumAmount = (rows, field) =>
    rows.reduce((sum, row) => sum + (row[field] || 0), 0);

  const summaryTotals = useMemo(() => {
    const bankCreditRows = getRows("bankCredit");
    const bankDebitRows = getRows("bankDebit");
    const coreCreditRows = getRows("coreCredit");
    const coreDebitRows = getRows("coreDebit");

    const totals = {
      bankCredit: sumAmount(bankCreditRows, "credit"),
      bankDebit: sumAmount(bankDebitRows, "debit"),
      coreCredit: sumAmount(coreCreditRows, "credit"),
      coreDebit: sumAmount(coreDebitRows, "debit"),
    };
    totals.grandCredit = totals.bankCredit + totals.coreCredit;
    totals.grandDebit = totals.bankDebit + totals.coreDebit;
    totals.net = totals.grandCredit - totals.grandDebit;
    return totals;
  }, [data]);

  const endBankBalance = Number(endBalances?.bankBalance || 0);
  const endCoreBalance = Number(endBalances?.coreBalance || 0);
  const formulaOne =
    endCoreBalance +
    summaryTotals.bankCredit -
    summaryTotals.bankDebit +
    summaryTotals.coreCredit -
    summaryTotals.coreDebit;
  const formulaTwo =
    endBankBalance -
    (endCoreBalance +
      summaryTotals.bankCredit -
      summaryTotals.bankDebit +
      summaryTotals.coreCredit -
      summaryTotals.coreDebit);

  const summaryCards = [
    {
      label: "Core balance on End Date",
      value: endCoreBalance,
      accent: "text-slate-700",
      badge: "I",
    },
    {
      label: "Bank balance on End Date",
      value: endBankBalance,
      accent: "text-slate-700",
      badge: "II",
    },
    {
      label: "Bank Credit",
      value: summaryTotals.bankCredit,
      accent: "text-emerald-600",
      badge: "A",
    },
    {
      label: "Bank Debit",
      value: summaryTotals.bankDebit,
      accent: "text-indigo-600",
      badge: "B",
    },
    {
      label: "Core Credit",
      value: summaryTotals.coreCredit,
      accent: "text-sky-600",
      badge: "C",
    },
    {
      label: "Core Debit",
      value: summaryTotals.coreDebit,
      accent: "text-rose-600",
      badge: "D",
    },
    {
      label: "",
      value: formulaOne,
      accent: formulaOne >= 0 ? "text-emerald-600" : "text-rose-600",
      badge: "I+A-B+C-D",
    },
    {
      label: "",
      value: formulaTwo,
      accent: formulaTwo >= 0 ? "text-emerald-600" : "text-rose-600",
      badge: "II-(I+A-B+C-D)",
    },
  ];

  const scrollToSection = (key) => {
    const node = sectionRefs.current[key];
    if (node?.scrollIntoView) {
      node.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const toggleSection = (key) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // ── Only change: append Excess and Short cards after the two balance cards ─
  const endDateCards = [
    ...summaryCards.slice(0, 2),
    {
      label: "Excess",
      value: esExcess,
      accent: "text-emerald-600",
      badge: "ES-Excess",
    },
    {
      label: "Short",
      value: esShort,
      accent: "text-rose-600",
      badge: "ES-Short",
    },
  ];
  const remainingCards = summaryCards.slice(2);

  return (
    <div className="relative flex-1 overflow-y-auto px-8 py-6 space-y-6 bg-[#F8FAFC]">
      <div className="flex flex-wrap gap-4">
        {endDateCards.map((card) => (
          <div
            key={card.badge}
            className="min-w-[200px] max-w-[280px] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
              {card.badge}
            </p>
            <p className="mt-2 text-xs font-black uppercase tracking-widest text-slate-500">
              {card.label}
            </p>
            <p className={`text-xl font-black ${card.accent}`}>
              {formatAmount(card.value)}
            </p>
            {card.helper && (
              <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {card.helper}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-nowrap gap-4 overflow-x-auto scrollbar-hide">
        {remainingCards.map((card) => (
          <div
            key={card.label || card.badge}
            className="min-w-[200px] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
          >
            <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
              {card.badge}
            </p>
            <p className="mt-2 text-xs font-black uppercase tracking-widest text-slate-500">
              {card.label}
            </p>
            <p className={`text-xl font-black ${card.accent}`}>
              {formatAmount(card.value)}
            </p>
            {card.helper && (
              <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                {card.helper}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        {sections.map((section) => (
          <button
            key={section.key}
            type="button"
            onClick={() => scrollToSection(section.key)}
            className="flex items-center gap-2 rounded-full border border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900"
          >
            {section.tag}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-700">
          <AlertTriangle className="h-5 w-5" />
          <p className="flex-1 font-semibold">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="flex items-center gap-2 rounded-full border border-amber-300 px-4 py-2 text-[11px] font-black uppercase tracking-widest text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <RefreshCcw className="h-4 w-4" />
              Retry
            </button>
          )}
        </div>
      )}

      {sections.map((section) => (
        <SectionBlock
          key={section.key}
          id={`section-${section.key}`}
          title={section.title}
          tag={section.tag}
          rows={getRows(section.key)}
          accent={section.accent}
          collapsed={Boolean(collapsedSections[section.key])}
          onToggle={() => toggleSection(section.key)}
          sectionRef={(node) => {
            if (node) {
              sectionRefs.current[section.key] = node;
            }
          }}
        />
      ))}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        </div>
      )}
    </div>
  );
}
