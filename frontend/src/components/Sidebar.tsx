import { Link, useLocation } from "react-router-dom";
import { Icon } from "@iconify/react";
import { APP_NAME } from "../constants/brand";

export default function Sidebar() {
  const location = useLocation();

  const isLinkActive = (path: string) => {
    if (path === "/mock-interview") {
      return location.pathname.startsWith("/mock-interview");
    }
    return location.pathname === path;
  };

  const navLinks = [
    { label: "Dashboard", path: "/dashboard", icon: "solar:widget-5-bold-duotone" },
    { label: "Resume Intelligence", path: "/upload", icon: "solar:document-text-bold-duotone" },
    { label: "Practice Workspace", path: "/workspace", icon: "solar:code-square-bold-duotone" },
    { label: "Mock Interview", path: "/mock-interview", icon: "solar:stars-bold-duotone" },
  ];

  return (
    <aside className="w-64 min-h-screen bg-surface border-r border-border p-6 flex flex-col justify-between font-sans">
      <div className="space-y-8">
        {/* Brand area */}
        <Link to="/dashboard" className="flex items-center px-2 group">
          <div className="flex flex-col text-left">
            <span className="font-sans text-base font-bold tracking-tight text-ink-primary leading-none">
              {APP_NAME}
            </span>
            <span className="font-sans text-[11px] text-ink-muted mt-0.5">
              Candidate Suite
            </span>
          </div>
        </Link>

        {/* Navigation links */}
        <nav className="flex flex-col space-y-1">
          {navLinks.map((item) => {
            const active = isLinkActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded text-xs font-semibold uppercase tracking-wider transition-colors ${
                  active
                    ? "bg-primary-light text-primary font-bold border border-primary-border"
                    : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
                }`}
              >
                <Icon icon={item.icon} className={`w-4 h-4 ${active ? "text-primary" : "text-ink-muted"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-border text-xs font-sans text-ink-muted text-center">
        Version 2.4
      </div>
    </aside>
  );
}
