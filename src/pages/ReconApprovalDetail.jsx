import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import MainLayout from "../components/Layout/MainLayout";
import SelectableTable from "../components/Recon/SelectableTable";
import axiosInstance from "../api/axiosInstance";
import { fetchReconDetail } from "../api/reconApproval";
import {
  ArrowLeft,
  CheckCircle,
  Building2,
  CreditCard,
  User,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { getUserRole } from "../utils/auth";

function getApprovalBankInstitutionMismatch(bankRecords, coreRecords) {
  const distinctOrdered = (records) => {
    const seen = new Set();
    const out = [];
    for (const r of records || []) {
      const code = (r.bankcode || "").trim();
      if (code && !seen.has(code)) {
        seen.add(code);
        out.push(code);
      }
    }
    return out;
  };
  const bankCodes = distinctOrdered(bankRecords);
  const coreCodes = distinctOrdered(coreRecords);
  if (!bankCodes.length || !coreCodes.length) return null;
  const hasOverlap = bankCodes.some((c) => coreCodes.includes(c));
  if (hasOverlap) return null;
  return { bankSideCode: bankCodes[0], coreSideCode: coreCodes[0] };
}

export default function ReconApprovalDetail() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const userRole = getUserRole();

  const passedRow = location.state?.rowData || {};

  const [data, setData] = useState(null);
  const [balanceSummary, setBalanceSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedBankRows, setSelectedBankRows] = useState([]);
  const [selectedCoreRows, setSelectedCoreRows] = useState([]);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [modalAction, setModalAction] = useState("APPROVE");

  const approvalBankMismatch = useMemo(
    () =>
      getApprovalBankInstitutionMismatch(data?.bankRecords, data?.coreRecords),
    [data],
  );

  // Derived: is there an amount difference?
  const amountDiff = useMemo(() => {
    if (!balanceSummary) return null;
    const crDr = balanceSummary.cr_vs_dr_diff ?? 0;
    const drCr = balanceSummary.dr_vs_cr_diff ?? 0;
    if (crDr !== 0 || drCr !== 0) {
      return { cr_vs_dr_diff: crDr, dr_vs_cr_diff: drCr };
    }
    return null;
  }, [balanceSummary]);

  useEffect(() => {
    async function loadDetail() {
      try {
        setLoading(true);

        const [res, balanceRes] = await Promise.all([
          fetchReconDetail(batchId),
          axiosInstance.get(`/recon-detail-balance?batch_id=${batchId}`),
        ]);

        const apiData = res.data.data || {};
        const apiBalance = balanceRes.data.data || {};

        setBalanceSummary(apiBalance);

        setData({
          reconbatchno: batchId,
          bankRecords: apiData.bank || [],
          coreRecords: apiData.core || [],
          createdby: apiBalance.created_by || passedRow.createdby || "-",
          createddate: apiBalance.created_date || passedRow.createddate || "-",
          approvedby: apiBalance.approved_by || passedRow.approvedby || "-",
          approvalstatus:
            apiBalance.approved_status || passedRow.approvalstatus || "-",
          remarks: apiBalance.forward_remarks || "-",
        });
      } catch (err) {
        console.error("DETAIL LOAD ERROR:", err);
      } finally {
        setLoading(false);
      }
    }

    if (batchId) loadDetail();
  }, [batchId, passedRow]);

  async function executeDelete() {
    try {
      setIsConfirmOpen(false);
      setLoading(true);
      await axiosInstance.delete("/recon-approve/", {
        data: { batch_id: batchId },
      });
      alert("Batch Deleted Successfully");
      navigate("/recon-approval");
    } catch (err) {
      console.error("Delete failed:", err.response || err);
      alert("Delete failed");
    } finally {
      setLoading(false);
    }
  }

  async function executeApproval(rectificationOption) {
    try {
      setIsConfirmOpen(false);
      setLoading(true);
      const payload = {
        batch_id: batchId,
        bank_transactionid: selectedBankRows[0]?.transactionid || null,
        core_transactionid: selectedCoreRows[0]?.transactionid || null,
      };
      if (rectificationOption !== "omit") {
        payload.create_rectification_entry_on_core = rectificationOption;
      }
      await axiosInstance.post("/recon-approve/", payload);
      alert("Reconciliation Approved Successfully");
      navigate("/recon-approval");
    } catch (err) {
      console.error("Approval failed:", err.response || err);
      alert("Approval failed");
    } finally {
      setLoading(false);
    }
  }

  const openConfirmModal = (action) => {
    setModalAction(action);
    setIsConfirmOpen(true);
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-screen bg-[#fafbff] p-4 md:p-8 flex items-center justify-center">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm py-32 px-20 flex flex-col items-center gap-4">
            <div className="relative">
              <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
              <div className="absolute inset-0 bg-indigo-500/10 blur-xl rounded-full"></div>
            </div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] animate-pulse">
              Processing...
            </p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!data || !balanceSummary) return null;

  const isApproved = data.approvalstatus === "Approved";
  const isDraft = data.approvalstatus === "Forwarded";

  const mismatchWarningCopy =
    approvalBankMismatch &&
    `Maker have selected two different Bank [${approvalBankMismatch.bankSideCode}, ${approvalBankMismatch.coreSideCode}] for Reconciliation. Approval of this Reconciliation can create a Rectification Voucher in Core Insurance Software.`;

  return (
    <MainLayout>
      <div className="min-h-screen bg-[#fafbff] p-4 md:p-8">
        <div className="max-w-[1600px] mx-auto space-y-8">
          {/* --- HEADER --- */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
            <div className="flex items-center gap-5">
              <button
                onClick={() => navigate("/recon-approval")}
                className="p-4 bg-white border border-slate-200 rounded-[1.5rem] shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group"
              >
                <ArrowLeft className="w-6 h-6 text-slate-400 group-hover:text-indigo-600" />
              </button>
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                  Recon Detail
                </h1>
                <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-widest flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${isApproved ? "bg-emerald-500" : "bg-amber-500"} animate-pulse`}
                  ></span>
                  Status: {data.approvalstatus}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="px-6 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                  <User className="w-4 h-4 text-slate-400" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-wider">
                    Created By
                  </p>
                  <p className="text-xs font-bold text-slate-700">
                    {data.createdby}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* --- MISMATCH BANNER --- */}
          {mismatchWarningCopy && (
            <div className="rounded-[1.5rem] border border-amber-200 bg-amber-50 px-6 py-4 text-sm font-semibold text-amber-950 leading-relaxed shadow-sm">
              {mismatchWarningCopy}
            </div>
          )}

          {/* --- RECORDS GRID --- */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden flex flex-col h-full">
              <div className="p-8 border-b border-slate-50 flex items-center gap-4 bg-slate-50/50">
                <div className="p-3 bg-indigo-100 rounded-xl text-indigo-600">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-slate-800 tracking-tight">
                  Bank Records
                </h3>
              </div>
              <div className="p-2 flex-grow overflow-x-auto">
                <SelectableTable
                  columns={[
                    "Bank Code",
                    "Date",
                    "Description",
                    "Debit",
                    "Credit",
                  ]}
                  rows={data.bankRecords}
                  rowKey="transactionid"
                  selectedRows={selectedBankRows}
                  onSelect={setSelectedBankRows}
                  renderRow={(r) => (
                    <>
                      <td className="px-4 py-4 text-sm font-medium text-slate-600">
                        {r.bankcode || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {r.transactiondate?.split("T")[0] || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 min-w-[300px] leading-relaxed">
                        {r.description || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-red-500 bg-red-50/50 rounded-lg whitespace-nowrap">
                        {r.debitamount ?? "-"}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-emerald-600 bg-emerald-50/50 rounded-lg whitespace-nowrap">
                        {r.creditamount ?? "-"}
                      </td>
                    </>
                  )}
                />
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden flex flex-col h-full">
              <div className="p-8 border-b border-slate-50 flex items-center gap-4 bg-slate-50/50">
                <div className="p-3 bg-teal-100 rounded-xl text-teal-600">
                  <CreditCard className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black text-slate-800 tracking-tight">
                  Core Records
                </h3>
              </div>
              <div className="p-2 flex-grow overflow-x-auto">
                <SelectableTable
                  columns={[
                    "Bank Code",
                    "Date",
                    "Branch",
                    "Subledger",
                    "Voucher",
                    "Debit",
                    "Credit",
                  ]}
                  rows={data.coreRecords}
                  rowKey="transactionid"
                  selectedRows={selectedCoreRows}
                  onSelect={setSelectedCoreRows}
                  renderRow={(r) => (
                    <>
                      <td className="px-4 py-4 text-sm font-medium text-slate-600">
                        {r.bankcode || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {r.transactiondate?.split("T")[0] || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {r.branchname || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 whitespace-nowrap">
                        {r.subledgerno || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500 font-mono whitespace-nowrap">
                        {r.voucherno || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-red-500 bg-red-50/50 rounded-lg whitespace-nowrap">
                        {r.debitamount ?? "-"}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold text-emerald-600 bg-emerald-50/50 rounded-lg whitespace-nowrap">
                        {r.creditamount ?? "-"}
                      </td>
                    </>
                  )}
                />
              </div>
            </div>
          </div>

          {/* --- BALANCE SUMMARY --- */}
          <div className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Bank Credit
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Bank Debit
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Core DR
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Core CR
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Net Difference
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap min-w-[280px]">
                      Remarks
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Forwarded By
                    </th>
                    <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-6 py-5 font-bold text-emerald-600">
                      {balanceSummary.bank_credit_sum?.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 font-bold text-red-500">
                      {balanceSummary.bank_debit_sum?.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 font-bold text-red-500">
                      {balanceSummary.core_dr_amount_sum?.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 font-bold text-emerald-600">
                      {balanceSummary.core_cr_amount_sum?.toLocaleString()}
                    </td>
                    <td
                      className={`px-6 py-5 font-black ${balanceSummary.cr_vs_dr_diff !== 0 ? "text-orange-500" : "text-emerald-600"}`}
                    >
                      {balanceSummary.cr_vs_dr_diff?.toLocaleString()}
                    </td>
                    <td className="px-6 py-5 font-bold text-slate-600 min-w-[280px]">
                      {balanceSummary.forward_remarks || "-"}
                    </td>
                    <td className="px-6 py-5 font-bold text-slate-700">
                      {balanceSummary.approved_by || "-"}
                    </td>
                    <td className="px-6 py-5">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isApproved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                      >
                        {balanceSummary.approved_status}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* --- ACTION BUTTONS --- */}

          <div className="flex items-center justify-end gap-4 pt-4 pb-12">
            <button
              onClick={() => navigate("/recon-approval")}
              className="px-8 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-black uppercase tracking-[0.15em] text-slate-500 hover:text-slate-700 hover:border-slate-300 transition-all shadow-sm active:scale-95"
            >
              Cancel
            </button>

            {isDraft && (
              <button
                onClick={() => openConfirmModal("DELETE")}
                className="flex items-center gap-2 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-[0.15em] text-white bg-red-500 hover:bg-red-600 shadow-xl shadow-red-200 transition-all active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            )}

            {/* ✅ Only Checker and Admin can see the Approve button */}
            {(userRole === "Checker" || userRole === "Admin") && (
              <button
                disabled={isApproved}
                onClick={() => openConfirmModal("APPROVE")}
                className={`flex items-center gap-2 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-[0.15em] text-white shadow-xl transition-all active:scale-95 ${
                  isApproved
                    ? "bg-slate-300 shadow-none"
                    : approvalBankMismatch
                      ? "bg-amber-600 hover:bg-amber-700 shadow-amber-200"
                      : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                }`}
              >
                {isApproved ? (
                  <>
                    <CheckCircle className="w-4 h-4" /> Already Approved
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" /> Approve Recon
                  </>
                )}
              </button>
            )}
          </div>

          {/* ============================================================
              CONFIRMATION MODAL
              - DELETE: 2 buttons (Yes Delete / No Go Back)
              - APPROVE, bank codes MATCH: 2 buttons (Yes Approve Now / No Go Back)
              - APPROVE, bank codes MISMATCH: 3 buttons (No Rectify / With Rectify / No Go Back)
              - Amount diff always shown as an info strip when present
          ============================================================ */}
          {isConfirmOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden">
                {/* Modal header */}
                <div className="p-8 text-center">
                  <div
                    className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${modalAction === "DELETE" ? "bg-red-50" : "bg-amber-50"}`}
                  >
                    <AlertCircle
                      className={`w-10 h-10 ${modalAction === "DELETE" ? "text-red-500" : "text-amber-500"}`}
                    />
                  </div>
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">
                    {modalAction === "DELETE"
                      ? "Delete Batch?"
                      : "Are you sure?"}
                  </h3>

                  {modalAction === "DELETE" ? (
                    <p className="text-slate-500 font-medium leading-relaxed">
                      This will permanently remove this draft batch. This action
                      cannot be undone.
                    </p>
                  ) : (
                    <div className="text-left space-y-3">
                      {/* Bank code mismatch warning */}
                      {approvalBankMismatch && (
                        <div className="rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3">
                          <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-1">
                            Bank Code Mismatch
                          </p>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-amber-900">
                              Bank side
                            </span>
                            <span className="text-sm font-black text-amber-700 bg-amber-100 px-3 py-0.5 rounded-xl">
                              {approvalBankMismatch.bankSideCode}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-sm font-bold text-amber-900">
                              Core side
                            </span>
                            <span className="text-sm font-black text-amber-700 bg-amber-100 px-3 py-0.5 rounded-xl">
                              {approvalBankMismatch.coreSideCode}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Amount difference info */}
                      {amountDiff && (
                        <div className="rounded-2xl bg-orange-50 border border-orange-100 px-4 py-3">
                          <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-1">
                            Amount Difference
                          </p>
                          {amountDiff.cr_vs_dr_diff !== 0 && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-orange-900">
                                CR vs DR diff
                              </span>
                              <span className="text-sm font-black text-orange-700 bg-orange-100 px-3 py-0.5 rounded-xl">
                                {amountDiff.cr_vs_dr_diff.toLocaleString()}
                              </span>
                            </div>
                          )}
                          {amountDiff.dr_vs_cr_diff !== 0 && (
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-sm font-bold text-orange-900">
                                DR vs CR diff
                              </span>
                              <span className="text-sm font-black text-orange-700 bg-orange-100 px-3 py-0.5 rounded-xl">
                                {amountDiff.dr_vs_cr_diff.toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <p className="text-slate-500 font-medium leading-relaxed text-center text-sm">
                        You are about to authorize this reconciliation. This
                        action cannot be undone once confirmed.
                      </p>
                    </div>
                  )}
                </div>

                {/* Modal action buttons */}
                <div className="bg-slate-50 p-6 flex flex-col gap-3">
                  {modalAction === "DELETE" ? (
                    <>
                      <button
                        onClick={executeDelete}
                        className="w-full py-4 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg transition-all active:scale-95 bg-red-500 hover:bg-red-600 shadow-red-200"
                      >
                        Yes, Delete Batch
                      </button>
                      <button
                        onClick={() => setIsConfirmOpen(false)}
                        className="w-full py-4 bg-white border border-slate-200 text-slate-400 rounded-2xl text-xs font-black uppercase tracking-widest hover:text-slate-600 transition-all active:scale-95"
                      >
                        No, Go Back
                      </button>
                    </>
                  ) : approvalBankMismatch ? (
                    // ── BANK CODE MISMATCH → 3 approve options ──
                    <>
                      <button
                        onClick={() => executeApproval(false)}
                        className="w-full py-4 text-white rounded-2xl text-sm font-semibold shadow-lg transition-all active:scale-95 bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                      >
                        Yes, approve without rectification entry on Core
                      </button>
                      <button
                        onClick={() => executeApproval(true)}
                        className="w-full py-4 rounded-2xl text-sm font-semibold shadow-lg transition-all active:scale-95 bg-white border-2 border-amber-400 text-amber-950 hover:bg-amber-50"
                      >
                        Yes, approve now with rectification entry on Core
                      </button>
                      <button
                        onClick={() => setIsConfirmOpen(false)}
                        className="w-full py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-semibold hover:text-slate-700 hover:border-slate-300 transition-all active:scale-95"
                      >
                        No, go back
                      </button>
                    </>
                  ) : (
                    // ── BANK CODES MATCH → 2 options ──
                    <>
                      <button
                        onClick={() => executeApproval("omit")}
                        className="w-full py-4 text-white rounded-2xl text-sm font-semibold shadow-lg transition-all active:scale-95 bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                      >
                        Yes, approve now
                      </button>
                      <button
                        onClick={() => setIsConfirmOpen(false)}
                        className="w-full py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-semibold hover:text-slate-700 hover:border-slate-300 transition-all active:scale-95"
                      >
                        No, go back
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
