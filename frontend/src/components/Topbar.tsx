import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";

export default function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const userEmail = localStorage.getItem("userEmail") || "candidate@interviewassistant.io";

  const getPageTitle = () => {
    switch (location.pathname) {
      case "/dashboard":
        return "Interview Preparation Workspace";
      case "/upload":
        return "Resume Intelligence Engine";
      case "/workspace":
        return "Targeted Practice Chamber";
      case "/mock-interview":
        return "AI Mock Interview Practice";
      default:
        if (location.pathname.startsWith("/mock-interview/session/")) {
          return "Live Interview Chamber";
        }
        if (location.pathname.startsWith("/mock-interview/report/")) {
          return "Performance Intelligence Report";
        }
        return "Dashboard";
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="flex justify-between items-center mb-8 pb-4 border-b border-border font-sans">
      <div className="text-left">
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-ink-primary tracking-tight">
          {getPageTitle()}
        </h2>
        <p className="font-sans text-xs text-ink-secondary mt-0.5">
          Grounded technical challenges &bull; STAR delivery analysis
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* User Badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded border border-border bg-surface text-xs font-sans">
          <div className="w-5 h-5 rounded bg-primary-light text-primary flex items-center justify-center text-[10px] font-bold">
            <Icon icon="solar:user-rounded-bold-duotone" className="w-3 h-3" />
          </div>
          <span className="text-ink-primary max-w-[130px] truncate">
            {userEmail}
          </span>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="p-2 text-ink-secondary hover:text-error hover:bg-error-light border border-transparent hover:border-error/20 rounded transition-colors"
          title="Sign Out"
        >
          <Icon icon="solar:logout-2-bold-duotone" className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
