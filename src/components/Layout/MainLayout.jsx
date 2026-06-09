import { AppHeader } from "./AppHeader";
import { useState, useEffect } from "react";
import { fetchDashboardSummary } from "../../api/dashboard";
import ReconTicker from "../Ui/ReconTicker";

const getTodayDateString = () => new Date().toISOString().slice(0, 10);

const MainLayout = ({ children }) => {
  const [summaryData, setSummaryData] = useState(null);

  useEffect(() => {
    fetchDashboardSummary({
      bank_code: "all",
      start_date: "2026-02-12",
      end_date: getTodayDateString(),
    })
      .then(setSummaryData)
      .catch(() => setSummaryData(null));
  }, []);

  return (
    <div className="flex min-h-screen flex-col w-full bg-background relative overflow-x-hidden">
      {/* Original Gradient Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="gradient-blob gradient-blob-pink w-[600px] h-[600px] -top-40 -right-40 absolute opacity-40 blur-3xl" />
        <div className="gradient-blob gradient-blob-purple w-[500px] h-[500px] top-1/3 -left-40 absolute opacity-40 blur-3xl" />
        <div className="gradient-blob gradient-blob-blue w-[400px] h-[400px] bottom-0 right-1/4 absolute opacity-40 blur-3xl" />
      </div>

      {/* Scrolling Ticker — above the nav */}
      <div className="relative z-20">
        <ReconTicker summaryData={summaryData} />
      </div>

      {/* Modern Top Header */}
      <AppHeader />

      {/* Main Content Area */}
      <main className="relative z-10 flex min-h-0 w-full flex-1 flex-col">
        <div className="animate-in fade-in slide-in-from-bottom-4 flex min-h-0 flex-1 flex-col duration-700">
          {children}
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground border-t border-border/10">
        &copy; 2026 ReconSoft • Intelligent Financial Matching
      </footer>
    </div>
  );
};

export default MainLayout;
