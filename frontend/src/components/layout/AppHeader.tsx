import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { APP_NAME } from "../../constants/brand";
import BrandLogo from "../BrandLogo";

export default function AppHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userEmail = localStorage.getItem("userEmail") || "candidate@assessment.io";
  const userName = localStorage.getItem("userName") || userEmail.split("@")[0];

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    localStorage.removeItem("token");
    navigate("/login");
  };

  const navItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: "solar:widget-5-bold-duotone",
    },
    {
      label: "Resume Intelligence",
      path: "/upload",
      icon: "solar:document-text-bold-duotone",
    },
    {
      label: "Practice Workspace",
      path: "/workspace",
      icon: "solar:code-square-bold-duotone",
    },
    {
      label: "Mock Interview",
      path: "/mock-interview",
      icon: "solar:stars-bold-duotone",
    },
  ];

  const isCurrent = (path: string) => {
    if (path === "/mock-interview") {
      return location.pathname.startsWith("/mock-interview");
    }
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-md border-b border-border shadow-subtle">
      {/* Top Utility Bar */}
      <div className="border-b border-border-subtle bg-surface-subtle py-1 px-4 sm:px-8 text-[11px] text-ink-secondary flex justify-between items-center tabular-nums">
        <div className="flex items-center gap-3">
          <span className="font-sans text-[11px] text-accent font-semibold flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent inline-block animate-pulse" />
            Candidate Intelligence Engine
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden md:flex items-center gap-1 text-[11px] text-ink-muted">
            <Icon icon="solar:shield-check-bold-duotone" className="w-3 h-3 text-accent" />
            End-to-End Encrypted Session
          </span>
          <span className="font-sans text-[11px] text-ink-muted">v2.4.0</span>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="w-full px-4 sm:px-8 h-16 flex items-center justify-between">
        {/* Brand Lockup */}
        <div className="flex items-center gap-6">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <BrandLogo size={32} />
            <div className="flex flex-col">
              <span className="font-sans text-base font-bold text-ink-primary tracking-tight leading-none">
                {APP_NAME}
              </span>
              <span className="font-sans text-[11px] text-ink-muted mt-0.5">
                Technical Interview Suite
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-border">
            {navItems.map((item) => {
              const active = isCurrent(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative px-3.5 py-2 text-xs font-semibold rounded transition-colors flex items-center gap-2 ${
                    active
                      ? "text-ink-primary bg-surface-subtle font-bold border border-border"
                      : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
                  }`}
                >
                  <Icon icon={item.icon} className={`w-3.5 h-3.5 ${active ? "text-accent" : "text-ink-muted"}`} />
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-accent" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Session & Account Info */}
        <div className="hidden md:flex items-center gap-4">
          {/* User pill */}
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded border border-border bg-surface-subtle">
            <div className="w-6 h-6 rounded bg-accent-light text-accent flex items-center justify-center text-xs font-bold font-mono">
              <Icon icon="solar:user-rounded-bold-duotone" className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-semibold text-ink-primary leading-tight max-w-[150px] truncate capitalize">
                {userName}
              </span>
              <span className="text-[11px] font-sans text-ink-muted leading-none truncate max-w-[150px]">
                {userEmail}
              </span>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 text-ink-secondary hover:text-error hover:bg-error-light border border-transparent hover:border-error/20 rounded transition-colors flex items-center gap-1.5 text-xs font-medium"
          >
            <Icon icon="solar:logout-2-bold-duotone" className="w-4 h-4" />
            <span className="hidden lg:inline text-xs">Exit</span>
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-ink-secondary hover:text-ink-primary border border-border rounded"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <Icon icon="solar:close-circle-bold-duotone" className="w-5 h-5" /> : <Icon icon="solar:hamburger-menu-bold-duotone" className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3 shadow-lg">
          <div className="flex items-center gap-2.5 p-2 rounded bg-surface-subtle border border-border">
            <div className="w-7 h-7 rounded bg-accent-light text-accent flex items-center justify-center text-xs font-bold">
              <Icon icon="solar:user-rounded-bold-duotone" className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-semibold text-ink-primary">{userName}</span>
              <span className="text-[10px] font-mono text-ink-muted">{userEmail}</span>
            </div>
          </div>

          <div className="space-y-1 pt-1">
            {navItems.map((item) => {
              const active = isCurrent(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded text-xs font-medium transition-colors ${
                    active
                      ? "bg-accent-light text-accent font-semibold border border-accent-border"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon icon={item.icon} className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="pt-2 border-t border-border">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-error bg-error-light border border-error/20 rounded"
            >
              <Icon icon="solar:logout-2-bold-duotone" className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
