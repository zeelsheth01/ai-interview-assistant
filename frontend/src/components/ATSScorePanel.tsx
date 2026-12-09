import { Icon } from "@iconify/react";

export interface ATSBreakdownItem {
  category: string;
  score: number;
  max: number;
  status: "good" | "improve";
}

export interface ATSRecommendation {
  priority: "High" | "Medium" | "Low";
  impact: string;
  title: string;
  detail: string;
}

export interface ATSReport {
  file_name: string;
  field: string;
  ats_score: number;
  target_score: number;
  points_to_90: number;
  grade: string;
  word_count: number;
  skills_found: string[];
  missing_keywords: string[];
  breakdown: ATSBreakdownItem[];
  recommendations: ATSRecommendation[];
  ai_rewrite_tips: string[];
}

interface ATSScorePanelProps {
  report: ATSReport | null;
  loading: boolean;
  error: string | null;
  hasFile: boolean;
  canDeleteSaved?: boolean;
  onDeleteSaved?: () => void;
  targetRole: string;
  onTargetRoleChange: (val: string) => void;
  onAnalyze: () => void;
}

export default function ATSScorePanel({
  report,
  loading,
  error,
  hasFile,
  canDeleteSaved = false,
  onDeleteSaved,
  targetRole,
  onTargetRoleChange,
  onAnalyze,
}: ATSScorePanelProps) {
  const score = report?.ats_score ?? 0;
  const scoreColor =
    score >= 90
      ? "text-success"
      : score >= 75
      ? "text-primary"
      : score >= 55
      ? "text-warning"
      : "text-error";

  const strokeColor =
    score >= 90
      ? "#059669"
      : score >= 75
      ? "#2563EB"
      : score >= 55
      ? "#D97706"
      : "#DC2626";

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <section
      aria-label="ATS Score and 90+ Optimization Recommendations"
      className="card-swiss bg-surface p-6 sm:p-8 shadow-card space-y-6 text-left"
    >
      {/* Header & Target Role Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-border">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-sans font-semibold text-primary">
            <Icon icon="solar:target-bold-duotone" className="w-4 h-4" />
            <span>ATS Resume Score &amp; 90+ Optimizer</span>
          </div>
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-ink-primary">
            ATS Compatibility Check
          </h2>
          <p className="text-xs text-ink-secondary">
            Measure how well Applicant Tracking Systems parse your resume and get exact steps to score above 90.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <input
            type="text"
            value={targetRole}
            onChange={(e) => onTargetRoleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hasFile && !loading) {
                e.preventDefault();
                onAnalyze();
              }
            }}
            placeholder="Target role (optional, e.g. MBA Marketing, React Dev)"
            className="input-field !min-h-[40px] !py-1.5 text-xs sm:w-64"
          />
          <button
            type="button"
            onClick={onAnalyze}
            disabled={!hasFile || loading}
            className="btn-secondary text-xs !min-h-[40px] !px-4 shrink-0"
          >
            <Icon
              icon="solar:refresh-bold-duotone"
              className={`w-3.5 h-3.5 text-primary ${loading ? "animate-spin" : ""}`}
            />
            <span>{loading ? "Scoring..." : report ? "Recalculate ATS" : "Check ATS Score"}</span>
          </button>
          {canDeleteSaved && onDeleteSaved && (
            <button
              type="button"
              onClick={onDeleteSaved}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-error/25 bg-error-light/60 hover:bg-error-light text-xs font-semibold text-error transition-colors shrink-0"
              title="Delete saved resume and clear ATS score"
            >
              <Icon icon="solar:close-circle-bold-duotone" className="w-3.5 h-3.5" />
              <span>Delete Resume</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded bg-error-light border border-error/20 flex items-center gap-2.5 text-xs text-error font-medium">
          <Icon icon="solar:danger-circle-bold-duotone" className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center space-y-3">
          <Icon icon="solar:refresh-bold-duotone" className="w-7 h-7 animate-spin text-primary mx-auto" />
          <p className="text-xs text-ink-secondary">
            Evaluating ATS parseability, keywords, impact metrics, and section structure...
          </p>
        </div>
      ) : !report ? (
        <div className="py-10 px-4 rounded-xl border border-dashed border-border bg-surface-subtle text-center space-y-2">
          <Icon icon="solar:document-text-bold-duotone" className="w-7 h-7 text-ink-muted mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">
            Select a PDF resume above to see your ATS Score
          </p>
          <p className="text-xs text-ink-secondary max-w-md mx-auto">
            Your ATS score out of 100 and specific recommendations to reach 90+ will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Summary: Score Gauge + 5-Pillar Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Score Gauge Card */}
            <div className="lg:col-span-4 p-5 rounded-xl bg-surface-subtle border border-border flex flex-col items-center text-center space-y-3">
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="9"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-3xl font-bold tabular-nums leading-none ${scoreColor}`}>
                    {score}
                  </span>
                  <span className="text-[11px] text-ink-muted mt-0.5">/ 100</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className={`text-xs font-bold ${scoreColor}`}>{report.grade}</p>
                <p className="text-[11px] text-ink-secondary truncate max-w-[220px]">
                  {report.file_name} &bull; {report.word_count} words
                </p>
                {report.field && (
                  <span className="inline-block text-[11px] px-2 py-0.5 rounded-full bg-surface border border-border text-ink-secondary">
                    {report.field}
                  </span>
                )}
              </div>

              {/* 90+ Target Banner */}
              <div
                className={`w-full p-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 ${
                  report.points_to_90 === 0
                    ? "bg-success-light border-success/30 text-success"
                    : "bg-primary-light border-primary-border text-primary"
                }`}
              >
                <Icon
                  icon={
                    report.points_to_90 === 0
                      ? "solar:cup-star-bold-duotone"
                      : "solar:target-bold-duotone"
                  }
                  className="w-4 h-4 shrink-0"
                />
                <span>
                  {report.points_to_90 === 0
                    ? "90+ ATS Target Achieved!"
                    : `+${report.points_to_90} pts needed for 90+ ATS`}
                </span>
              </div>
            </div>

            {/* 5-Pillar Breakdown */}
            <div className="lg:col-span-8 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Score Breakdown (5 ATS Pillars)
              </h3>
              <div className="space-y-3">
                {report.breakdown.map((item) => {
                  const pct = Math.round((item.score / item.max) * 100);
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink-primary flex items-center gap-1.5">
                          <Icon
                            icon={
                              item.status === "good"
                                ? "solar:check-circle-bold-duotone"
                                : "solar:danger-triangle-bold-duotone"
                            }
                            className={`w-3.5 h-3.5 ${
                              item.status === "good" ? "text-success" : "text-warning"
                            }`}
                          />
                          <span>{item.category}</span>
                        </span>
                        <span className="font-mono font-semibold text-ink-primary tabular-nums">
                          {item.score}/{item.max}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.status === "good" ? "bg-success" : "bg-primary"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Keywords Found vs Missing */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-surface-subtle border border-border space-y-1.5">
                  <span className="text-[11px] font-semibold text-success block">
                    Matched Skills ({report.skills_found.length})
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {report.skills_found.length > 0 ? (
                      report.skills_found.slice(0, 8).map((s) => (
                        <span
                          key={s}
                          className="text-[11px] px-2 py-0.5 rounded bg-surface border border-border text-ink-primary"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-ink-muted">No standard keywords detected yet</span>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-surface-subtle border border-border space-y-1.5">
                  <span className="text-[11px] font-semibold text-warning block">
                    Suggested Keywords to Add
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {report.missing_keywords.length > 0 ? (
                      report.missing_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-[11px] px-2 py-0.5 rounded bg-warning-light border border-warning/25 text-warning font-medium"
                        >
                          + {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-success">Strong keyword coverage!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recommendations to Reach Above 90 */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                <Icon icon="solar:stars-bold-duotone" className="w-4 h-4 text-primary" />
                <span>Recommended Changes to Score Above 90 ATS</span>
              </h3>
              <span className="text-xs text-ink-muted tabular-nums">
                {report.recommendations.length} action item(s)
              </span>
            </div>

            {report.recommendations.length === 0 ? (
              <div className="p-4 rounded-lg bg-success-light border border-success/25 text-xs text-success font-medium">
                Your resume covers all core ATS benchmarks cleanly! Review the tailored polish tips below to keep it sharp.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.recommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-border bg-surface-subtle space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          rec.priority === "High"
                            ? "bg-error-light text-error"
                            : rec.priority === "Medium"
                            ? "bg-warning-light text-warning"
                            : "bg-primary-light text-primary"
                        }`}
                      >
                        {rec.priority} Priority
                      </span>
                      <span className="text-[11px] font-bold text-success bg-success-light px-2 py-0.5 rounded-full tabular-nums">
                        {rec.impact}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-ink-primary">{rec.title}</h4>
                    <p className="text-xs text-ink-secondary leading-relaxed">{rec.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Tailored Rewrite Tips */}
          {report.ai_rewrite_tips.length > 0 && (
            <div className="p-4 rounded-xl bg-primary-light/50 border border-primary-border space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-primary">
                <Icon icon="solar:lightbulb-bolt-bold-duotone" className="w-4 h-4" />
                <span>Tailored Bullet &amp; Optimization Tips</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ink-primary list-disc list-inside leading-relaxed">
                {report.ai_rewrite_tips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
