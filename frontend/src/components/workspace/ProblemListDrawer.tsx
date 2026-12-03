import { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import type { CodingProblem, Difficulty } from "../../data/leetcodeProblems";

interface ProblemListDrawerProps {
  open: boolean;
  onClose: () => void;
  resumeProblems: CodingProblem[];
  dsaProblems: CodingProblem[];
  activeProblemId: number;
  solvedIds: number[];
  onSelectProblem: (problem: CodingProblem) => void;
  onGenerateMoreResumeProblems?: () => void;
  generatingResumeProblems?: boolean;
  hasResume?: boolean;
}

export default function ProblemListDrawer({
  open,
  onClose,
  resumeProblems,
  dsaProblems,
  activeProblemId,
  solvedIds,
  onSelectProblem,
  onGenerateMoreResumeProblems,
  generatingResumeProblems = false,
  hasResume = false,
}: ProblemListDrawerProps) {
  const [search, setSearch] = useState("");
  const [diffFilter, setDiffFilter] = useState<"All" | Difficulty>("All");
  const [section, setSection] = useState<"resume" | "dsa">(
    resumeProblems.length > 0 ? "resume" : "dsa",
  );

  const activeList = section === "resume" ? resumeProblems : dsaProblems;

  const filteredProblems = useMemo(() => {
    return activeList.filter((p) => {
      const matchesDiff = diffFilter === "All" || p.difficulty === diffFilter;
      const matchesText =
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.topics.some((t) => t.toLowerCase().includes(search.toLowerCase()));
      return matchesDiff && matchesText;
    });
  }, [activeList, diffFilter, search]);

  if (!open) return null;

  const diffColor = (d: Difficulty) =>
    d === "Easy" ? "text-success" : d === "Medium" ? "text-warning" : "text-error";

  const totalCount = resumeProblems.length + dsaProblems.length;
  const totalSolved = [...resumeProblems, ...dsaProblems].filter((p) => solvedIds.includes(p.id)).length;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="fixed inset-0 bg-ink-primary/40 backdrop-blur-xs" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-md bg-surface border-r border-border h-full flex flex-col shadow-elevated">
        {/* Drawer Header */}
        <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-sans text-sm font-bold text-ink-primary">Problem List</span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-surface-subtle border border-border text-ink-secondary tabular-nums">
              {totalSolved}/{totalCount} Solved
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close problem list"
            className="p-1.5 rounded hover:bg-surface-subtle text-ink-secondary hover:text-ink-primary"
          >
            <Icon icon="solar:close-circle-bold-duotone" className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 pt-3 pb-2 border-b border-border flex gap-2">
          <button
            type="button"
            onClick={() => setSection("resume")}
            className={`flex-1 py-1.5 px-3 rounded text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
              section === "resume"
                ? "bg-primary text-white border-primary"
                : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <Icon icon="solar:document-text-bold-duotone" className="w-3.5 h-3.5" />
            <span>Resume ({resumeProblems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection("dsa")}
            className={`flex-1 py-1.5 px-3 rounded text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
              section === "dsa"
                ? "bg-primary text-white border-primary"
                : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <Icon icon="solar:code-square-bold-duotone" className="w-3.5 h-3.5" />
            <span>DSA Bank ({dsaProblems.length})</span>
          </button>
        </div>

        {/* Search & Difficulty Filter */}
        <div className="p-3 border-b border-border space-y-2.5">
          <div className="relative">
            <Icon icon="solar:magnifer-bold-duotone" className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search problems or resume topics..."
              className="input-field !min-h-[36px] pl-8 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(["All", "Easy", "Medium", "Hard"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiffFilter(d)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                    diffFilter === d
                      ? "bg-surface-elevated border-border-strong text-ink-primary"
                      : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {section === "resume" && hasResume && onGenerateMoreResumeProblems && (
              <button
                type="button"
                onClick={onGenerateMoreResumeProblems}
                disabled={generatingResumeProblems}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary-light text-primary border border-primary-border text-[11px] font-semibold hover:bg-primary hover:text-white transition-colors disabled:opacity-50"
              >
                {generatingResumeProblems ? (
                  <Icon icon="solar:refresh-bold-duotone" className="w-3 h-3 animate-spin" />
                ) : (
                  <Icon icon="solar:add-circle-bold-duotone" className="w-3 h-3" />
                )}
                <span>Generate More</span>
              </button>
            )}
          </div>
        </div>

        {/* Problem List */}
        <div className="flex-1 overflow-y-auto divide-y divide-border-subtle scrollbar-editorial">
          {filteredProblems.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-muted">
              {section === "resume"
                ? "Upload a resume to unlock personalized LeetCode problems tailored to your skills and projects."
                : "No matching problems found."}
            </div>
          ) : (
            filteredProblems.map((problem) => {
              const isSolved = solvedIds.includes(problem.id);
              const isActive = problem.id === activeProblemId;
              return (
                <button
                  key={problem.id}
                  type="button"
                  onClick={() => {
                    onSelectProblem(problem);
                    onClose();
                  }}
                  className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                    isActive ? "bg-primary-light/40" : "hover:bg-surface-subtle"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon icon="solar:check-circle-bold-duotone"
                      className={`w-4 h-4 shrink-0 ${
                        isSolved ? "text-success" : "text-ink-faint"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink-primary truncate">
                        {problem.title}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {problem.kind === "case" ? "Case / Conceptual" : "Coding"} &bull; {problem.topics.join(" · ")}
                      </p>
                    </div>
                  </div>

                  <span className={`text-[11px] font-semibold shrink-0 ${diffColor(problem.difficulty)}`}>
                    {problem.difficulty}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
