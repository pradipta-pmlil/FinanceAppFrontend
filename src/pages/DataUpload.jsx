import { useState, useCallback, useEffect, useRef } from "react";
import { Button } from "../components/Ui/Button";
import {
  Upload,
  X,
  FileText,
  CheckCircle,
  Loader2,
  Database,
  Info,
  ShieldCheck,
  ChevronDown,
  RefreshCcw,
  ChevronsUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import api from "../api/axiosInstance";
import { fetchDashboardReconDateSummary } from "../api/dashboard";
import {
  BuildingLibraryIcon,
  BanknotesIcon,
  DevicePhoneMobileIcon,
  CreditCardIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import MainLayout from "../components/Layout/MainLayout";

const transactionTypes = [
  { label: "bank", values: "bank", icon: BuildingLibraryIcon },
  { label: "core", values: "core", icon: BanknotesIcon },
  { label: "fonepay", values: "fone_pay", icon: DevicePhoneMobileIcon },
  { label: "nepalpay", values: "nepal_pay", icon: CreditCardIcon },
  { label: "khalti", values: "khalti", icon: WalletIcon },
];

const fmtDate = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "2-digit",
  });
};

const fmtInt = (value) =>
  value == null
    ? "-"
    : Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 });

const varianceBadge = (delta) => {
  if (delta == null) return "bg-slate-100 text-slate-500";
  if (delta === 0) return "bg-emerald-50 text-emerald-600";
  if (Math.abs(delta) <= 25) return "bg-amber-50 text-amber-600";
  return "bg-rose-50 text-rose-600";
};

export default function DataUpload() {
  const fileInputRef = useRef(null);

  const [fileType, setFileType] = useState("");
  const [files, setFiles] = useState([]);
  const [status, setStatus] = useState("idle");
  const [openType, setOpenType] = useState(false);
  const [result, setResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [reconSummary, setReconSummary] = useState([]);
  const [reconSummaryLoading, setReconSummaryLoading] = useState(false);
  const [reconSummaryError, setReconSummaryError] = useState(null);
  const [fetchFromSort, setFetchFromSort] = useState(null); // null | 'asc' | 'desc'

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  useEffect(() => {
    let timeoutId;
    if (status === "done") {
      timeoutId = setTimeout(() => {
        setFiles([]);
        setFileType("");
        setStatus("idle");
        setResult(null);
      }, 4000);
    }
    return () => clearTimeout(timeoutId);
  }, [status]);

  const loadReconSummary = useCallback(async () => {
    try {
      setReconSummaryLoading(true);
      setReconSummaryError(null);
      const data = await fetchDashboardReconDateSummary();
      setReconSummary(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("DATA UPLOAD recon summary error", err);
      setReconSummary([]);
      setReconSummaryError("Failed to load recon coverage snapshot");
    } finally {
      setReconSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReconSummary();
  }, [loadReconSummary]);

  const handleFileSelect = (e) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    if (selectedFiles.length === 0) return;

    setFiles((prev) => [
      ...prev,
      ...selectedFiles.map((file, idx) => ({
        file,
        id: `file-${Date.now()}-${idx}`,
        name: file.name,
        size: formatFileSize(file.size),
      })),
    ]);
    e.target.value = "";
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    setFiles((prev) => [
      ...prev,
      ...droppedFiles.map((file, idx) => ({
        file,
        id: `file-${Date.now()}-${idx}`,
        name: file.name,
        size: formatFileSize(file.size),
      })),
    ]);
  }, []);

  const removeFile = (id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpload = async () => {
    if (!fileType || files.length === 0) {
      alert("Select transaction type and files");
      return;
    }

    try {
      setStatus("uploading");
      setResult(null);

      const formData = new FormData();
      const selectedType = transactionTypes.find((t) => t.label === fileType);
      formData.append("file_type", selectedType.values);
      files.forEach((f) => {
        if (f?.file instanceof File) formData.append("files", f.file);
      });

      const uploadRes = await api.post("/upload-files/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setStatus("processing");
      const processRes = await api.post("/process-files/", {
        file_type: selectedType.values,
      });

      setResult({ upload: uploadRes.data, process: processRes.data });
      setStatus("done");
    } catch (err) {
      console.error("UPLOAD ERROR:", err.response?.data || err);
      setStatus("error");
      alert("Upload failed. Check console.");
    }
  };

  const handleFetchFromSort = () => {
    setFetchFromSort((prev) => {
      if (prev === null) return "asc";
      if (prev === "asc") return "desc";
      return null;
    });
  };

  // API rows get key 1, Manual rows get key 0
  const fetchFromSortKey = (row) => (row?.nchlbankid != null ? 1 : 0);

  const sortedReconSummary =
    fetchFromSort === null
      ? reconSummary
      : [...reconSummary].sort((a, b) => {
          const diff = fetchFromSortKey(a) - fetchFromSortKey(b);
          // asc  → Manual (0) first, API (1) last  → natural diff
          // desc → API (1) first, Manual (0) last  → negate diff
          return fetchFromSort === "asc" ? diff : -diff;
        });

  function Spinner() {
    return (
      <div className="flex flex-col items-center justify-center py-1 gap-1">
        <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
        <span className="text-indigo-600 text-[10px] font-black uppercase tracking-widest animate-pulse">
          Processing...
        </span>
      </div>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in max-w-5xl mx-auto p-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200/60 pb-4">
          <div className="space-y-0.5">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Data Upload
            </h1>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">
              Import Ledger & Transaction Files
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: SOURCE & UPLOAD */}
          <div className="lg:col-span-7 space-y-4 max-w-2xl">
            <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm p-5 space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                1. Select Source
              </label>
              <div className="relative">
                <button
                  onClick={() => setOpenType(!openType)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-slate-50/50 border-2 border-slate-100 rounded-xl hover:border-indigo-500/50 transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    {fileType ? (
                      <div className="p-1.5 bg-indigo-50 rounded-lg">
                        {(() => {
                          const Icon = transactionTypes.find(
                            (t) => t.label === fileType,
                          ).icon;
                          return <Icon className="w-4 h-4 text-indigo-600" />;
                        })()}
                      </div>
                    ) : (
                      <div className="p-1.5 bg-slate-100 rounded-lg">
                        <Database className="w-4 h-4 text-slate-400" />
                      </div>
                    )}
                    <span
                      className={cn(
                        "font-bold text-sm",
                        !fileType ? "text-slate-400" : "text-slate-700",
                      )}
                    >
                      {fileType ? (
                        <span className="capitalize">{fileType}</span>
                      ) : (
                        "Choose transaction type..."
                      )}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 text-slate-400 transition-transform",
                      openType && "rotate-180",
                    )}
                  />
                </button>

                {openType && (
                  <div className="absolute z-30 top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 p-1">
                    {transactionTypes.map((t) => (
                      <button
                        key={t.label}
                        onClick={() => {
                          setFileType(t.label);
                          setOpenType(false);
                        }}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-all w-full text-left",
                          fileType === t.label
                            ? "bg-indigo-50 text-indigo-600"
                            : "text-slate-600 hover:bg-slate-50",
                        )}
                      >
                        <t.icon
                          className={cn(
                            "w-4 h-4",
                            fileType === t.label
                              ? "text-indigo-600"
                              : "text-slate-400",
                          )}
                        />
                        <span className="capitalize">{t.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm p-5 space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                2. Upload Files
              </label>

              <div
                className={cn(
                  "relative group flex flex-col items-center justify-center w-full h-32 rounded-2xl border-2 border-dashed transition-all duration-300",
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/30"
                    : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50",
                )}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className="flex flex-col items-center justify-center p-4 text-center">
                  <Upload
                    className={cn(
                      "w-5 h-5 mb-2 transition-colors",
                      isDragging
                        ? "text-indigo-600"
                        : "text-slate-400 group-hover:text-indigo-600",
                    )}
                  />
                  <h3 className="text-xs font-black text-slate-800 tracking-tight">
                    Drop files or{" "}
                    <span
                      className="text-indigo-600 cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      browse
                    </span>
                  </h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    CSV, XLSX (Max 50MB)
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileSelect}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
              </div>

              {files.length > 0 && (
                <div className="animate-in slide-in-from-top-2 pt-1 max-h-40 overflow-y-auto scrollbar-hide">
                  <div className="grid grid-cols-1 gap-2">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="p-2 bg-slate-50/50 border border-slate-100 rounded-xl flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-slate-700 truncate">
                              {file.name}
                            </p>
                            <p className="text-[8px] font-black text-slate-400 uppercase">
                              {file.size}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFile(file.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: STATUS, NOTE, RESULTS */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-lg p-5 space-y-4">
              <div className="space-y-2">
                <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                  System Status
                </h2>
                {status === "done" && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex items-center gap-2 text-emerald-700">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="font-black text-[10px] uppercase tracking-widest">
                      Complete
                    </span>
                  </div>
                )}
              </div>

              {status !== "done" && (
                <div
                  className={cn(
                    "rounded-xl p-4 border-2 border-dashed flex items-center justify-center h-20 transition-all",
                    status === "idle"
                      ? "bg-slate-50 border-slate-100 text-slate-400"
                      : status === "uploading" || status === "processing"
                        ? "bg-indigo-50 border-indigo-100 text-indigo-600"
                        : "bg-rose-50 border-rose-100 text-rose-600",
                  )}
                >
                  {status === "idle" && (
                    <span className="text-[10px] font-black uppercase tracking-widest text-center">
                      Ready to Sync
                    </span>
                  )}
                  {(status === "uploading" || status === "processing") && (
                    <Spinner />
                  )}
                  {status === "error" && (
                    <span className="text-[10px] font-black uppercase tracking-widest">
                      Error
                    </span>
                  )}
                </div>
              )}

              <Button
                className={cn(
                  "w-full py-4 text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-md border-none transition-all",
                  status === "done"
                    ? "bg-emerald-500 text-white"
                    : "bg-indigo-600 text-white hover:bg-indigo-700",
                )}
                disabled={
                  !fileType ||
                  files.length === 0 ||
                  status === "processing" ||
                  status === "uploading"
                }
                onClick={handleUpload}
              >
                {status === "processing" || status === "uploading"
                  ? "Syncing..."
                  : "Upload & Process"}
              </Button>
            </div>

            <div
              className="bg-white rounded-[1.5rem] border border-slate-100 shadow-sm p-5 h-[130px]"
              aria-label="Upload file format notes"
            >
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 mb-3">
                Note
              </h2>
              <div className="flex gap-3">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-600 leading-snug">
                  Use column headers that match your source. All date values
                  must use the format yyyy/mm/dd.
                </p>
              </div>
            </div>

            {status === "done" && result?.process?.data && (
              <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-xl overflow-hidden">
                <div className="p-3 bg-slate-900 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <h3 className="font-black text-white text-[9px] uppercase tracking-[0.2em]">
                    Summary: {fileType}
                  </h3>
                </div>
                <div className="p-4 space-y-2">
                  {[
                    {
                      label: "Files",
                      val: result.process.data.total_files,
                      icon: FileText,
                      text: "text-blue-600",
                    },
                    {
                      label: "Entries",
                      val: result.process.data.rows_saved,
                      icon: Database,
                      text: "text-pink-600",
                    },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-xl border border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <item.icon className={cn("w-3 h-3", item.text)} />
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-xs font-black text-slate-700">
                        {item.val}
                      </span>
                    </div>
                  ))}

                  <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                    <p className="text-[10px] font-bold text-slate-600 leading-tight italic">
                      {result.process.data.message || result.process.message}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RECON DATE SUMMARY (FULL TABLE) */}
        <div className="bg-white rounded-[1.5rem] border border-slate-100 shadow-lg p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Recon Date Summary
              </p>
              <h3 className="text-xl font-black text-slate-900">
                Bank vs Core Coverage
              </h3>
              <p className="text-sm text-slate-500">
                Showing the full window and transaction counts returning from
                the API.
              </p>
            </div>
            <button
              type="button"
              onClick={loadReconSummary}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-4 py-2 text-[11px] font-semibold text-slate-500 hover:border-slate-400 hover:text-slate-700 transition-colors"
            >
              <RefreshCcw
                className={`w-3.5 h-3.5 ${reconSummaryLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {reconSummaryError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-600">
              {reconSummaryError}
            </div>
          )}

          <div className="border border-slate-100 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-widest text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Bank</th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Core Window
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Bank Window
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Core Txn
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Bank Txn
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Variance
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      <button
                        onClick={handleFetchFromSort}
                        className="inline-flex items-center gap-1.5 hover:text-slate-700 transition-colors"
                      >
                        Fetch From
                        <ChevronsUpDown
                          className={cn(
                            "w-3.5 h-3.5 transition-colors",
                            fetchFromSort !== null
                              ? "text-indigo-500"
                              : "text-slate-400",
                          )}
                        />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {reconSummaryLoading &&
                    Array.from({ length: 5 }).map((_, idx) => (
                      <tr
                        key={`full-skel-${idx}`}
                        className="animate-pulse border-b border-slate-100"
                      >
                        {Array.from({ length: 7 }).map((_, colIdx) => (
                          <td key={`cell-${colIdx}`} className="px-4 py-4">
                            <div className="h-4 rounded bg-slate-200/80" />
                          </td>
                        ))}
                      </tr>
                    ))}

                  {!reconSummaryLoading && reconSummary.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-6 text-center text-sm text-slate-400"
                      >
                        No recon coverage data available.
                      </td>
                    </tr>
                  )}

                  {!reconSummaryLoading &&
                    sortedReconSummary.map((row, idx) => {
                      const delta =
                        row?.TotalBankTransactions != null &&
                        row?.TotalCoreTransactions != null
                          ? row.TotalBankTransactions -
                            row.TotalCoreTransactions
                          : null;

                      return (
                        <tr key={idx} className="border-b border-slate-100">
                          <td className="px-4 py-4">
                            <p className="text-sm font-black text-slate-800">
                              {row?.BankCode || "-"}
                            </p>
                            <p className="text-[11px] text-slate-400 uppercase tracking-wide">
                              Latest core date: {fmtDate(row?.MaxCoreDate)}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {fmtDate(row?.MinCoreDate)}
                              <span className="text-slate-400 mx-1">–</span>
                              {fmtDate(row?.MaxCoreDate)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Core coverage window
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {fmtDate(row?.MinBankDate)}
                              <span className="text-slate-400 mx-1">–</span>
                              {fmtDate(row?.MaxBankDate)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Bank coverage window
                            </p>
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                            {fmtInt(row?.TotalCoreTransactions)}
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                            {fmtInt(row?.TotalBankTransactions)}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <span
                              className={`inline-flex items-center justify-center rounded-full px-4 py-1.5 text-[11px] font-semibold ${varianceBadge(
                                delta,
                              )}`}
                            >
                              {delta == null
                                ? "—"
                                : delta > 0
                                  ? `+${fmtInt(delta)}`
                                  : fmtInt(delta)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            {row?.nchlbankid != null ? (
                              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-600">
                                API
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-500">
                                Manual
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
