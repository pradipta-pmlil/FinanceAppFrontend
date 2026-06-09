import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CheckCircle,
  Upload,
  Zap,
  MousePointer,
  Menu,
  ChartBar,
  Landmark,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { getUserRole } from "../../utils/auth";

const allNavItems = [
  {
    title: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    roles: ["Maker", "Checker", "Admin"],
  },
  {
    title: "Data Upload",
    path: "/data-upload",
    icon: Upload,
    roles: ["Maker", "Checker", "Admin"],
  },
  {
    title: "Auto Reconcile",
    path: "/auto-reconcile",
    icon: Zap,
    roles: ["Checker", "Admin"],
  },
  {
    title: "Manual Recon",
    path: "/manual-recon",
    icon: MousePointer,
    roles: ["Maker", "Checker", "Admin"],
  },
  {
    title: "Approvals",
    path: "/recon-approval",
    icon: CheckCircle,
    roles: ["Maker", "Checker", "Admin"],
  },
  {
    title: "Reports",
    path: "/reports",
    icon: ChartBar,
    roles: ["Maker", "Checker", "Admin"],
  },
  {
    title: "Balance",
    path: "/bank-balance",
    icon: Landmark,
    roles: ["Maker", "Checker", "Admin"],
  },
];

export function AppHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const userRole = getUserRole();

  // Only show nav items the current user's role is allowed to see
  const navItems = allNavItems.filter((item) => item.roles.includes(userRole));

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/20 bg-white/70 backdrop-blur-xl dark:bg-black/70">
      <div className="container flex h-16 max-w-[1600px] mx-auto items-center justify-between px-6">
        {/* LEFT: Branding */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-3 min-w-[150px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-xl"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="text-primary-foreground font-bold text-sm">R</span>
          </div>
          <span className="font-bold text-xl hidden md:block text-foreground tracking-tight">
            ReconSoft
          </span>
        </button>

        {/* CENTER: Navigation */}
        <div className="hidden lg:flex items-center bg-muted/50 p-1 rounded-full border border-border/50">
          <nav className="flex items-center">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300",
                    isActive(item.path)
                      ? "bg-background text-primary shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50",
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.title}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* RIGHT: User Utilities */}
        <div className="flex items-center justify-end min-w-[150px]">
          <button
            onClick={handleLogout}
            className="hidden lg:flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-500 hover:bg-rose-500/10 rounded-full transition-all active:scale-95"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          {/* Mobile Toggle */}
          <button
            className="lg:hidden p-2.5 bg-muted rounded-xl text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-lg animate-in slide-in-from-top-4 duration-300">
          <div className="p-4 space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-lg"
                      : "hover:bg-muted",
                  )
                }
              >
                <item.icon className="w-5 h-5" />
                {item.title}
              </NavLink>
            ))}

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10 mt-4 border border-rose-500/20"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
