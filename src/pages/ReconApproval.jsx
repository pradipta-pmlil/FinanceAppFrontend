import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../components/Layout/MainLayout";
import StatusTabs from "../components/Recon/StatusTabs";
import ReconTable from "../components/Recon/ReconTable";
import {
  ClipboardCheck,
  RotateCcw,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { fetchReconList } from "../api/reconApproval";

export default function ReconApproval() {
  const [filter, setFilter] = useState("Draft");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    dateFrom: "",
    dateTo: "",
    approvedBy: "",
    bankCode: "",
    remarks: "",
  });
  // Separate "applied" filters so search only runs on button click
  const [appliedFilters, setAppliedFilters] = useState({ ...filters });

  async function loadReconList() {
    try {
      setLoading(true);
      const res = await fetchReconList(filter);
      setRows(res.data.data || []);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login");
      } else {
        alert("Failed to load recon list");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReconList();
  }, [filter]);

  async function handleRowClick(row) {
    navigate(`/recon-approval/${row.reconbatchno}`, {
      state: { rowData: row },
    });
  }

  function handleApplyFilters() {
    setAppliedFilters({ ...filters });
  }

  function handleResetFilters() {
    const empty = {
      dateFrom: "",
      dateTo: "",
      approvedBy: "",
      bankCode: "",
      remarks: "",
    };
    setFilters(empty);
    setAppliedFilters(empty);
  }

  // Count active filters for badge
  const activeFilterCount =
    Object.values(appliedFilters).filter(Boolean).length;

  // ✅ Correct field names from ReconTable.jsx:
  //    r.approvedby, r.bankcode, r.forwardremarks, r.createddate
  const filtered = rows.filter((r) => {
    const rowDate = r.createddate ? r.createddate.split(" ")[0] : "";
    if (appliedFilters.dateFrom && rowDate < appliedFilters.dateFrom)
      return false;
    if (appliedFilters.dateTo && rowDate > appliedFilters.dateTo) return false;
    if (
      appliedFilters.approvedBy &&
      !r.approvedby
        ?.toLowerCase()
        .includes(appliedFilters.approvedBy.toLowerCase())
    )
      return false;
    if (
      appliedFilters.bankCode &&
      !r.bankcode?.toLowerCase().includes(appliedFilters.bankCode.toLowerCase())
    )
      return false;
    if (
      appliedFilters.remarks &&
      !r.forwardremarks
        ?.toLowerCase()
        .includes(appliedFilters.remarks.toLowerCase())
    )
      return false;
    return true;
  });

  return (
    <MainLayout>
      <div className="min-h-screen bg-[#fafbff] p-4 md:p-8">
        <div className="max-w-[1600px] mx-auto space-y-6">
          {/* --- HEADER --- */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-indigo-600 rounded-[1.5rem] shadow-xl shadow-indigo-200">
                <ClipboardCheck className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                  Reconciliation Approval
                </h1>
                <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Authorization Queue
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadReconList}
                className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black uppercase tracking-[0.15em] text-slate-500 hover:text-indigo-600 hover:border-indigo-100 transition-all shadow-sm active:scale-95"
              >
                <RotateCcw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* --- TABS BAR + FILTER TOGGLE --- */}
          <div className="bg-white p-2 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="w-full md:w-auto">
              <StatusTabs value={filter} onChange={setFilter} />
            </div>

            <div className="flex items-center gap-4 pr-4">
              {/* Filter toggle button */}
              <button
                onClick={() => setShowFilters((p) => !p)}
                className={`relative flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-[0.15em] transition-all border shadow-sm active:scale-95
                  ${
                    showFilters
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-indigo-200"
                      : "bg-white text-slate-500 border-slate-200 hover:text-indigo-600 hover:border-indigo-100"
                  }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-indigo-600 text-white rounded-full text-[10px] font-black flex items-center justify-center border-2 border-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="h-8 w-[1px] bg-slate-100 hidden lg:block" />
              <div className="text-right hidden lg:block">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                  Active Filter
                </p>
                <p className="text-lg font-black text-indigo-600">{filter}</p>
              </div>
            </div>
          </div>

          {/* --- COLLAPSIBLE SEARCH PANEL --- */}
          {showFilters && (
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.03)] p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Date From */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Date From
                  </label>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, dateFrom: e.target.value }))
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>

                {/* Date To */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Date To
                  </label>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, dateTo: e.target.value }))
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>

                {/* Bank Code */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Bank Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BNK001"
                    value={filters.bankCode}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, bankCode: e.target.value }))
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>

                {/* Approved By */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Forwarded By
                  </label>
                  <input
                    type="text"
                    placeholder="Approver name…"
                    value={filters.approvedBy}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, approvedBy: e.target.value }))
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>

                {/* Approve Remarks */}
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Forwarded Remarks
                  </label>
                  <input
                    type="text"
                    placeholder="Search within remarks…"
                    value={filters.remarks}
                    onChange={(e) =>
                      setFilters((p) => ({ ...p, remarks: e.target.value }))
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between mt-5 pt-5 border-t border-slate-100">
                {/* Active filter chips */}
                <div className="flex flex-wrap gap-2">
                  {Object.entries(appliedFilters).map(([key, val]) => {
                    if (!val) return null;
                    const labels = {
                      dateFrom: "From",
                      dateTo: "To",
                      approvedBy: "Forwarded By",
                      bankCode: "Bank Code",
                      remarks: "Forwarded Remarks",
                    };
                    return (
                      <span
                        key={key}
                        className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-full text-[11px] font-black"
                      >
                        {labels[key]}: {val}
                        <button
                          onClick={() => {
                            const updated = { ...appliedFilters, [key]: "" };
                            setFilters(updated);
                            setAppliedFilters(updated);
                          }}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 ml-auto">
                  <button
                    onClick={handleResetFilters}
                    className="px-5 py-2.5 rounded-2xl border border-slate-200 text-xs font-black uppercase tracking-[0.15em] text-slate-500 hover:text-red-500 hover:border-red-200 transition-all"
                  >
                    Reset
                  </button>
                  <button
                    onClick={handleApplyFilters}
                    className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.15em] hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200 active:scale-95"
                  >
                    <Search className="w-4 h-4" />
                    Search
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* --- CONTENT --- */}
          <div className="relative">
            {loading ? (
              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm py-32 flex justify-center">
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                  <p className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] animate-pulse">
                    Fetching records...
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden">
                {filtered.length === 0 ? (
                  <div className="py-32 text-center">
                    <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Search className="w-8 h-8 text-slate-200" />
                    </div>
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">
                      No Items Found
                    </h3>
                    <p className="text-slate-400 font-bold text-sm mt-1">
                      No records match the current filters.
                    </p>
                  </div>
                ) : (
                  <ReconTable
                    rows={filtered}
                    onRowClick={handleRowClick}
                    filter={filter}
                  />
                )}
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex justify-center pb-10">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
              Authorized Personnel Access Only
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
