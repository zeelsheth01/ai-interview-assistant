import { useEffect, useMemo, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { Icon } from "@iconify/react";
import api from "../api/api";
import VoiceInterviewModal from "../components/VoiceInterviewModal";
import CodeEditorPane from "../components/workspace/CodeEditorPane";
import TestConsolePane from "../components/workspace/TestConsolePane";
import ProblemListDrawer from "../components/workspace/ProblemListDrawer";
import {
  LEETCODE_PROBLEMS,
  LANGUAGE_LABELS,
  wrapResumeQuestionAsProblem,
  type CodingProblem,
  type EditorLanguage,
  type ProblemTestCase,
} from "../data/leetcodeProblems";
import {
  evaluateCaseProblem,
  executeProblemCode,
  type ExecutionSummary,
} from "../utils/codeRunner";

interface SubmissionRecord {
  id: string;
  problemId: number;
  language: EditorLanguage;
  status: ExecutionSummary["status"];
  runtimeMs: number;
  passedCount: number;
  totalCount: number;
  code: string;
  timestamp: string;
}

const STORAGE_CODE_PREFIX = "leetcode_code_v2";
const STORAGE_SOLVED_KEY = "leetcode_solved_ids_v1";
const STORAGE_SUBMISSIONS_KEY = "leetcode_submissions_v1";
const STORAGE_RESUME_PROBLEMS_KEY = "workspace_resume_problems_v1";

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-surface-subtle border border-border font-mono text-[12px] text-ink-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function InterviewWorkspace() {
  const location = useLocation();

  const resumeId = location.state?.resumeId || localStorage.getItem("latestResumeId");
  const resumeField = location.state?.field || localStorage.getItem("cachedField") || "";

  const cachedQuestions: string[] = useMemo(() => {
    const fromState = location.state?.questions;
    if (fromState && fromState.length > 0) return fromState;
    try {
      const raw = localStorage.getItem("cachedQuestions");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, [location.state?.questions]);

  const cachedSkills: string[] = useMemo(() => {
    try {
      const raw = localStorage.getItem("cachedSkills");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, []);

  // Build initial resume-grounded LeetCode problems immediately from cached resume questions + stored coding problems
  const [generatedResumeCoding, setGeneratedResumeCoding] = useState<CodingProblem[]>(() => {
    try {
      const raw = localStorage.getItem(`${STORAGE_RESUME_PROBLEMS_KEY}_${resumeId || "anon"}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const wrappedResumeCases = useMemo<CodingProblem[]>(
    () =>
      cachedQuestions.map((q, idx) =>
        wrapResumeQuestionAsProblem(idx, q, cachedSkills, resumeField),
      ),
    [cachedQuestions, cachedSkills, resumeField],
  );

  // Combined resume problems: executable resume-grounded coding problems + wrapped resume questions
  const resumeProblems = useMemo<CodingProblem[]>(() => {
    const seen = new Set<string>();
    const combined: CodingProblem[] = [];
    for (const p of [...generatedResumeCoding, ...wrappedResumeCases]) {
      const key = p.title.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(p);
      }
    }
    return combined;
  }, [generatedResumeCoding, wrappedResumeCases]);

  const allAvailableProblems = useMemo<CodingProblem[]>(
    () => (resumeProblems.length > 0 ? [...resumeProblems, ...LEETCODE_PROBLEMS] : LEETCODE_PROBLEMS),
    [resumeProblems],
  );

  const initialProblem = useMemo<CodingProblem>(() => {
    const activeQ: string | undefined = location.state?.activeQuestion;
    if (activeQ && cachedQuestions.length > 0) {
      const qIdx = cachedQuestions.indexOf(activeQ);
      if (qIdx !== -1 && wrappedResumeCases[qIdx]) {
        return wrappedResumeCases[qIdx];
      }
    }
    return resumeProblems[0] || LEETCODE_PROBLEMS[0];
  }, [location.state?.activeQuestion, cachedQuestions, wrappedResumeCases, resumeProblems]);

  const [activeProblemId, setActiveProblemId] = useState<number>(initialProblem.id);
  const activeProblem: CodingProblem = useMemo(
    () => allAvailableProblems.find((p) => p.id === activeProblemId) || initialProblem,
    [allAvailableProblems, activeProblemId, initialProblem],
  );

  const [language, setLanguage] = useState<EditorLanguage>("javascript");
  const [code, setCode] = useState<string>(() => {
    const saved = localStorage.getItem(`${STORAGE_CODE_PREFIX}_${initialProblem.id}_javascript`);
    return saved ?? initialProblem.starterCode.javascript;
  });
  const [leftTab, setLeftTab] = useState<"description" | "editorial" | "submissions" | "ai">("description");
  const [consoleTab, setConsoleTab] = useState<"testcase" | "result">("testcase");
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [testCases, setTestCases] = useState<ProblemTestCase[]>(initialProblem.sampleTestCases);
  const [running, setRunning] = useState(false);
  const [generatingResumeProblems, setGeneratingResumeProblems] = useState(false);
  const [executionResult, setExecutionResult] = useState<ExecutionSummary | null>(null);
  const [aiReview, setAiReview] = useState<string>("");
  const [aiReviewLoading, setAiReviewLoading] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  const [solvedIds, setSolvedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SOLVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SUBMISSIONS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Stopwatch timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  // Fetch resume-grounded LeetCode coding problems on mount if user has a resume and hasn't generated them yet
  useEffect(() => {
    const hasResumeContext = Boolean(resumeId) || cachedQuestions.length > 0 || cachedSkills.length > 0;
    if (!hasResumeContext || generatedResumeCoding.length > 0) return;

    let cancelled = false;
    const loadResumeCodingProblems = async () => {
      setGeneratingResumeProblems(true);
      try {
        const res = await api.post<{ problems?: CodingProblem[] }>("/workspace/resume-problems", {
          resume_id: resumeId ? Number(resumeId) : null,
          questions: cachedQuestions,
          skills: cachedSkills,
          field: resumeField,
          count: 5,
          existing_titles: [],
        });
        if (!cancelled && Array.isArray(res.data.problems) && res.data.problems.length > 0) {
          setGeneratedResumeCoding(res.data.problems);
          localStorage.setItem(
            `${STORAGE_RESUME_PROBLEMS_KEY}_${resumeId || "anon"}`,
            JSON.stringify(res.data.problems),
          );
          // Switch to the first generated coding problem if user didn't navigate to a specific question
          if (!location.state?.activeQuestion) {
            const first = res.data.problems[0];
            setActiveProblemId(first.id);
            const saved = localStorage.getItem(`${STORAGE_CODE_PREFIX}_${first.id}_javascript`);
            setCode(saved ?? first.starterCode.javascript);
            setTestCases(first.sampleTestCases);
          }
        }
      } catch {
        // Fallback silently to wrappedResumeCases already visible
      } finally {
        if (!cancelled) setGeneratingResumeProblems(false);
      }
    };

    void loadResumeCodingProblems();
    return () => {
      cancelled = true;
    };
  }, [resumeId, cachedQuestions, cachedSkills, resumeField, generatedResumeCoding.length, location.state?.activeQuestion]);

  // Stopwatch tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const loadProblemState = (problem: CodingProblem, lang: EditorLanguage) => {
    const saved = localStorage.getItem(`${STORAGE_CODE_PREFIX}_${problem.id}_${lang}`);
    setCode(saved ?? problem.starterCode[lang]);
    setTestCases(
      problem.sampleTestCases.map((tc) => ({
        ...tc,
        args: JSON.parse(JSON.stringify(tc.args)),
      })),
    );
    setExecutionResult(null);
    setConsoleTab("testcase");
    setOpenHints({});
    setAiReview("");
  };

  const handleSelectProblem = (problem: CodingProblem) => {
    setActiveProblemId(problem.id);
    loadProblemState(problem, language);
  };

  const handleGenerateMoreResumeProblems = async () => {
    if (generatingResumeProblems) return;
    setGeneratingResumeProblems(true);
    try {
      const res = await api.post<{ problems?: CodingProblem[] }>("/workspace/resume-problems", {
        resume_id: resumeId ? Number(resumeId) : null,
        questions: cachedQuestions,
        skills: cachedSkills,
        field: resumeField,
        count: 5,
        existing_titles: resumeProblems.map((p) => p.title),
      });
      const incoming = Array.isArray(res.data.problems) ? res.data.problems : [];
      if (incoming.length > 0) {
        const merged = [...generatedResumeCoding, ...incoming];
        setGeneratedResumeCoding(merged);
        localStorage.setItem(
          `${STORAGE_RESUME_PROBLEMS_KEY}_${resumeId || "anon"}`,
          JSON.stringify(merged),
        );
        handleSelectProblem(incoming[0]);
      }
    } finally {
      setGeneratingResumeProblems(false);
    }
  };

  const handleLanguageChange = (nextLang: EditorLanguage) => {
    localStorage.setItem(`${STORAGE_CODE_PREFIX}_${activeProblem.id}_${language}`, code);
    setLanguage(nextLang);
    const saved = localStorage.getItem(`${STORAGE_CODE_PREFIX}_${activeProblem.id}_${nextLang}`);
    setCode(saved ?? activeProblem.starterCode[nextLang]);
  };

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    localStorage.setItem(`${STORAGE_CODE_PREFIX}_${activeProblem.id}_${language}`, nextCode);
  };

  const handleResetCode = () => {
    const starter = activeProblem.starterCode[language];
    setCode(starter);
    localStorage.setItem(`${STORAGE_CODE_PREFIX}_${activeProblem.id}_${language}`, starter);
  };

  const currentNavigationList = resumeProblems.length > 0 && resumeProblems.some((p) => p.id === activeProblem.id)
    ? resumeProblems
    : LEETCODE_PROBLEMS;
  const problemIdx = currentNavigationList.findIndex((p) => p.id === activeProblem.id);

  const handlePrevProblem = () => {
    if (problemIdx > 0) handleSelectProblem(currentNavigationList[problemIdx - 1]);
  };

  const handleNextProblem = () => {
    if (problemIdx < currentNavigationList.length - 1) {
      handleSelectProblem(currentNavigationList[problemIdx + 1]);
    }
  };

  const handleRandomProblem = () => {
    const others = currentNavigationList.filter((p) => p.id !== activeProblem.id);
    if (others.length > 0) {
      handleSelectProblem(others[Math.floor(Math.random() * others.length)]);
    }
  };

  const handleRunCode = async () => {
    if (running) return;
    setRunning(true);
    setConsoleCollapsed(false);
    setConsoleTab("result");
    try {
      const result =
        activeProblem.kind === "case"
          ? await evaluateCaseProblem({
              problemTitle: activeProblem.title,
              description: activeProblem.description,
              answer: code,
              testCases,
            })
          : await executeProblemCode({
              language,
              code,
              problemTitle: activeProblem.title,
              functionName: activeProblem.functionName,
              testCases,
              unordered: activeProblem.unordered,
            });
      setExecutionResult(result);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (running) return;
    setRunning(true);
    setConsoleCollapsed(false);
    setConsoleTab("result");
    try {
      const suite = activeProblem.hiddenTestCases;
      const result =
        activeProblem.kind === "case"
          ? await evaluateCaseProblem({
              problemTitle: activeProblem.title,
              description: activeProblem.description,
              answer: code,
              testCases: suite,
            })
          : await executeProblemCode({
              language,
              code,
              problemTitle: activeProblem.title,
              functionName: activeProblem.functionName,
              testCases: suite,
              unordered: activeProblem.unordered,
            });
      setExecutionResult(result);

      const passedCount = result.results.filter((r) => r.passed).length;
      const record: SubmissionRecord = {
        id: `${Date.now()}`,
        problemId: activeProblem.id,
        language,
        status: result.status,
        runtimeMs: result.runtime_ms,
        passedCount,
        totalCount: suite.length,
        code,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      const nextSubmissions = [record, ...submissions].slice(0, 50);
      setSubmissions(nextSubmissions);
      localStorage.setItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(nextSubmissions));

      if (result.status === "Accepted" && !solvedIds.includes(activeProblem.id)) {
        const nextSolved = [...solvedIds, activeProblem.id];
        setSolvedIds(nextSolved);
        localStorage.setItem(STORAGE_SOLVED_KEY, JSON.stringify(nextSolved));
      }
    } finally {
      setRunning(false);
    }
  };

  const handleAskAIReview = async (customPrompt?: string) => {
    setLeftTab("ai");
    setAiReviewLoading(true);
    try {
      const prompt =
        customPrompt ||
        (activeProblem.kind === "case"
          ? `Review my interview answer for "${activeProblem.title}".\n\nQuestion:\n${activeProblem.description}\n\nCandidate Answer:\n${code}\n\nGive concise feedback on strengths, missing points, and a 60-second model answer.`
          : `Review my ${LANGUAGE_LABELS[language]} solution for "${activeProblem.title}".\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`\n\nPlease evaluate:\n1. Correctness & edge cases\n2. Time & Space complexity\n3. Cleaner or optimal improvements.`);
      const res = await api.post<{ reply: string }>("/ai/chat", { message: prompt });
      setAiReview(res.data.reply || "AI review completed.");
    } catch {
      setAiReview("Could not connect to AI Coach right now. Check your backend server and API key.");
    } finally {
      setAiReviewLoading(false);
    }
  };

  const problemSubmissions = submissions.filter((s) => s.problemId === activeProblem.id);
  const isSolved = solvedIds.includes(activeProblem.id);
  const hasResume = Boolean(resumeId) || cachedQuestions.length > 0 || cachedSkills.length > 0;
  const formatClock = (secs: number) =>
    `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-3 font-sans text-ink-primary">
      {/* Prompt to upload resume if none on file */}
      {!hasResume && (
        <div className="bg-surface border border-primary-border rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink-secondary">
            Upload your resume to generate LeetCode-style problems tailored directly to your skills, degree, and projects.
          </span>
          <Link
            to="/upload"
            className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
          >
            <Icon icon="solar:document-text-bold-duotone" className="w-3.5 h-3.5" />
            <span>Upload Resume</span>
          </Link>
        </div>
      )}

      {/* LeetCode-style Top Bar */}
      <div className="bg-surface border border-border rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Problem List + Prev/Next/Shuffle */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-surface-subtle border border-border hover:border-border-strong text-xs font-semibold text-ink-primary transition-colors"
          >
            <Icon icon="solar:list-bold-duotone" className="w-3.5 h-3.5 text-primary" />
            <span>Problem List</span>
            {resumeProblems.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-primary-light text-primary font-semibold">
                Resume
              </span>
            )}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevProblem}
              disabled={problemIdx <= 0}
              title="Previous Problem"
              className="p-1.5 rounded border border-border bg-surface-subtle hover:border-border-strong disabled:opacity-40 text-ink-primary"
            >
              <Icon icon="solar:alt-arrow-left-bold-duotone" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextProblem}
              disabled={problemIdx >= currentNavigationList.length - 1}
              title="Next Problem"
              className="p-1.5 rounded border border-border bg-surface-subtle hover:border-border-strong disabled:opacity-40 text-ink-primary"
            >
              <Icon icon="solar:alt-arrow-right-bold-duotone" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRandomProblem}
              title="Pick Random Problem"
              className="p-1.5 rounded border border-border bg-surface-subtle hover:border-border-strong text-ink-secondary hover:text-ink-primary"
            >
              <Icon icon="solar:shuffle-bold-duotone" className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Run & Submit */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRunCode}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-surface-subtle border border-border hover:border-border-strong text-xs font-semibold text-ink-primary disabled:opacity-50 transition-colors"
          >
            {running ? (
              <Icon icon="solar:refresh-bold-duotone" className="w-3.5 h-3.5 animate-spin text-primary" />
            ) : (
              <Icon icon="solar:play-circle-bold-duotone" className="w-3.5 h-3.5 text-ink-primary" />
            )}
            <span>Run</span>
          </button>

          <button
            type="button"
            onClick={handleSubmitCode}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-primary hover:bg-primary-hover text-white text-xs font-bold disabled:opacity-50 transition-colors"
          >
            <Icon icon="solar:upload-minimalistic-bold-duotone" className="w-3.5 h-3.5" />
            <span>Submit</span>
          </button>
        </div>

        {/* Right: Generate More Resume Problems + Stopwatch */}
        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          {hasResume && (
            <button
              type="button"
              onClick={handleGenerateMoreResumeProblems}
              disabled={generatingResumeProblems}
              title="Generate fresh LeetCode problems from your uploaded resume"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-primary-light text-primary border border-primary-border text-xs font-semibold hover:bg-primary hover:text-white transition-colors disabled:opacity-50"
            >
              {generatingResumeProblems ? (
                <Icon icon="solar:refresh-bold-duotone" className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Icon icon="solar:add-circle-bold-duotone" className="w-3.5 h-3.5" />
              )}
              <span>More Resume Problems</span>
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-subtle border border-border text-xs font-mono tabular-nums">
            <Icon icon="solar:clock-circle-bold-duotone" className="w-3.5 h-3.5 text-ink-muted" />
            <span>{formatClock(timerSeconds)}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? "Pause timer" : "Start timer"}
              className="text-ink-secondary hover:text-primary ml-1"
            >
              {timerRunning ? <Icon icon="solar:pause-circle-bold-duotone" className="w-3 h-3" /> : <Icon icon="solar:play-circle-bold-duotone" className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              aria-label="Reset timer"
              className="text-ink-muted hover:text-ink-primary"
            >
              <Icon icon="solar:restart-bold-duotone" className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main LeetCode Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:h-[calc(100vh-13.5rem)] lg:min-h-[580px]">
        {/* LEFT PANE: Problem Description / Editorial / Submissions / AI Coach */}
        <div className="lg:col-span-5 min-w-0 flex flex-col bg-surface border border-border rounded-lg overflow-hidden h-[480px] lg:h-full">
          {/* Left Tabs */}
          <div className="px-2 py-1.5 border-b border-border bg-surface-subtle flex items-center gap-1 overflow-x-auto hide-scrollbar shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab("description")}
              className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                leftTab === "description"
                  ? "bg-surface text-ink-primary border border-border"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Icon icon="solar:document-text-bold-duotone" className="w-3.5 h-3.5 text-primary" />
              <span>Description</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab("editorial")}
              className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                leftTab === "editorial"
                  ? "bg-surface text-ink-primary border border-border"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Icon icon="solar:book-2-bold-duotone" className="w-3.5 h-3.5 text-accent" />
              <span>Editorial</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab("submissions")}
              className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                leftTab === "submissions"
                  ? "bg-surface text-ink-primary border border-border"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Icon icon="solar:history-bold-duotone" className="w-3.5 h-3.5 text-ink-muted" />
              <span>Submissions</span>
              {problemSubmissions.length > 0 && (
                <span className="text-[10px] px-1.5 rounded-full bg-surface-muted text-ink-secondary tabular-nums">
                  {problemSubmissions.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLeftTab("ai")}
              className={`px-2.5 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                leftTab === "ai"
                  ? "bg-surface text-ink-primary border border-border"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Icon icon="solar:stars-bold-duotone" className="w-3.5 h-3.5 text-primary" />
              <span>AI Coach</span>
            </button>
          </div>

          {/* Left Pane Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5 text-left scrollbar-editorial">
            {leftTab === "description" && (
              <>
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h1 className="text-lg sm:text-xl font-bold text-ink-primary">
                      {activeProblem.title}
                    </h1>
                    {isSolved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-success shrink-0 mt-0.5">
                        <Icon icon="solar:check-circle-bold-duotone" className="w-4 h-4" />
                        <span>Solved</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-subtle border border-border ${
                        activeProblem.difficulty === "Easy"
                          ? "text-success"
                          : activeProblem.difficulty === "Medium"
                          ? "text-warning"
                          : "text-error"
                      }`}
                    >
                      {activeProblem.difficulty}
                    </span>
                    {activeProblem.topics.map((topic) => (
                      <span
                        key={topic}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-surface-subtle border border-border text-ink-secondary"
                      >
                        {topic}
                      </span>
                    ))}
                    <span className="text-[11px] text-ink-muted ml-auto tabular-nums">
                      {activeProblem.acceptance}
                    </span>
                  </div>
                </div>

                <div className="text-xs sm:text-sm text-ink-primary leading-relaxed whitespace-pre-line">
                  {renderInlineCode(activeProblem.description)}
                </div>

                <div className="space-y-3">
                  {activeProblem.examples.map((ex, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <p className="text-xs font-bold text-ink-primary">Example {idx + 1}:</p>
                      <div className="pl-3.5 border-l-2 border-border-strong space-y-1 font-mono text-xs text-ink-secondary">
                        <div>
                          <strong className="text-ink-primary font-sans">Input: </strong>
                          <span>{ex.input}</span>
                        </div>
                        <div>
                          <strong className="text-ink-primary font-sans">Output: </strong>
                          <span>{ex.output}</span>
                        </div>
                        {ex.explanation && (
                          <div className="font-sans text-ink-secondary">
                            <strong className="text-ink-primary">Explanation: </strong>
                            <span>{ex.explanation}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink-primary">
                    {activeProblem.kind === "case" ? "Evaluation Rubric:" : "Constraints:"}
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-ink-secondary">
                    {activeProblem.constraints.map((c, idx) => (
                      <li key={idx}>
                        <code className="px-1.5 py-0.5 rounded bg-surface-subtle border border-border font-mono text-[11px] text-ink-primary">
                          {c}
                        </code>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeProblem.hints.length > 0 && (
                  <div className="pt-2 border-t border-border space-y-2">
                    {activeProblem.hints.map((hint, idx) => {
                      const expanded = Boolean(openHints[idx]);
                      return (
                        <div key={idx} className="rounded border border-border bg-surface-subtle overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                            className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-ink-primary hover:bg-surface-muted transition-colors"
                          >
                            <span className="flex items-center gap-1.5">
                              <Icon icon="solar:lightbulb-bolt-bold-duotone" className="w-3.5 h-3.5 text-warning" />
                              <span>Hint {idx + 1}</span>
                            </span>
                            {expanded ? <Icon icon="solar:alt-arrow-up-bold-duotone" className="w-3.5 h-3.5" /> : <Icon icon="solar:alt-arrow-down-bold-duotone" className="w-3.5 h-3.5" />}
                          </button>
                          {expanded && (
                            <div className="px-3 pb-3 pt-1 text-xs text-ink-secondary leading-relaxed">
                              {hint}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {leftTab === "editorial" && (
              <div className="space-y-4">
                <div className="p-4 rounded border border-border bg-surface-subtle space-y-2">
                  <h3 className="text-sm font-bold text-ink-primary">Recommended Approach</h3>
                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {activeProblem.editorial.approach}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded border border-border bg-surface-subtle">
                    <span className="text-[11px] text-ink-muted block">
                      {activeProblem.kind === "case" ? "Target Pacing" : "Time Complexity"}
                    </span>
                    <span className="font-mono text-sm font-bold text-primary">
                      {activeProblem.editorial.timeComplexity}
                    </span>
                  </div>
                  <div className="p-3 rounded border border-border bg-surface-subtle">
                    <span className="text-[11px] text-ink-muted block">
                      {activeProblem.kind === "case" ? "Framework" : "Space Complexity"}
                    </span>
                    <span className="font-mono text-sm font-bold text-accent">
                      {activeProblem.editorial.spaceComplexity}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleAskAIReview(
                      activeProblem.kind === "case"
                        ? `Give me a concise 90-second model answer and key talking points for: "${activeProblem.description}"`
                        : `Explain the optimal approach and dry run an example for "${activeProblem.title}" in ${LANGUAGE_LABELS[language]}.`,
                    )
                  }
                  className="btn-secondary w-full text-xs !min-h-[40px]"
                >
                  <Icon icon="solar:stars-bold-duotone" className="w-3.5 h-3.5 text-primary" />
                  <span>Ask AI for Step-by-Step Walkthrough</span>
                </button>
              </div>
            )}

            {leftTab === "submissions" && (
              <div className="space-y-3">
                {problemSubmissions.length === 0 ? (
                  <div className="py-12 text-center text-xs text-ink-muted space-y-2">
                    <Icon icon="solar:history-bold-duotone" className="w-6 h-6 mx-auto text-ink-faint" />
                    <p>No submissions yet for {activeProblem.title}.</p>
                    <p>Click Submit to record your solution status and runtime.</p>
                  </div>
                ) : (
                  problemSubmissions.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setLanguage(sub.language);
                        setCode(sub.code);
                      }}
                      className="w-full p-3 rounded border border-border bg-surface-subtle hover:border-border-strong text-left flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-0.5">
                        <p
                          className={`text-xs font-bold ${
                            sub.status === "Accepted" ? "text-success" : "text-error"
                          }`}
                        >
                          {sub.status} ({sub.passedCount}/{sub.totalCount})
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {activeProblem.kind === "case" ? "Written Response" : LANGUAGE_LABELS[sub.language]} &bull; {sub.timestamp}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-ink-secondary tabular-nums">
                        {sub.runtimeMs} ms
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {leftTab === "ai" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink-primary">AI Code &amp; Answer Review</h3>
                    <p className="text-xs text-ink-secondary">
                      Get complexity analysis, edge-case feedback, and improvements.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAskAIReview()}
                    disabled={aiReviewLoading}
                    className="btn-primary text-xs !min-h-[36px] !px-3.5"
                  >
                    {aiReviewLoading ? (
                      <>
                        <Icon icon="solar:refresh-bold-duotone" className="w-3.5 h-3.5 animate-spin" />
                        <span>Reviewing...</span>
                      </>
                    ) : (
                      <>
                        <Icon icon="solar:stars-bold-duotone" className="w-3.5 h-3.5" />
                        <span>Review My Solution</span>
                      </>
                    )}
                  </button>
                </div>

                {aiReviewLoading ? (
                  <div className="py-12 text-center space-y-2 text-xs text-ink-secondary">
                    <Icon icon="solar:refresh-bold-duotone" className="w-6 h-6 animate-spin text-primary mx-auto" />
                    <p>Analyzing your solution...</p>
                  </div>
                ) : aiReview ? (
                  <div className="p-4 rounded border border-border bg-surface-subtle text-xs sm:text-sm text-ink-primary leading-relaxed whitespace-pre-wrap break-words">
                    {aiReview}
                  </div>
                ) : (
                  <div className="p-6 rounded border border-dashed border-border text-center text-xs text-ink-muted">
                    Click <strong>Review My Solution</strong> to get instant AI feedback on what you wrote in the editor.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Code/Response Editor + Bottom Testcase/Result Console */}
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-3 h-full min-h-[540px] lg:min-h-0">
          <div className="flex-1 min-h-[280px] lg:min-h-0">
            <CodeEditorPane
              kind={activeProblem.kind || "coding"}
              language={language}
              code={code}
              onLanguageChange={handleLanguageChange}
              onCodeChange={handleCodeChange}
              onResetCode={handleResetCode}
              onRunShortcut={handleRunCode}
              onSubmitShortcut={handleSubmitCode}
              onVoicePractice={() => setVoiceActive(true)}
            />
          </div>

          <TestConsolePane
            kind={activeProblem.kind || "coding"}
            paramNames={activeProblem.paramNames}
            testCases={testCases}
            onTestCasesChange={setTestCases}
            activeTab={consoleTab}
            onTabChange={setConsoleTab}
            running={running}
            executionResult={executionResult}
            collapsed={consoleCollapsed}
            onToggleCollapse={() => setConsoleCollapsed((c) => !c)}
          />
        </div>
      </div>

      {/* Problem List Slide-over Drawer */}
      <ProblemListDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        resumeProblems={resumeProblems}
        dsaProblems={LEETCODE_PROBLEMS}
        activeProblemId={activeProblem.id}
        solvedIds={solvedIds}
        onSelectProblem={handleSelectProblem}
        onGenerateMoreResumeProblems={handleGenerateMoreResumeProblems}
        generatingResumeProblems={generatingResumeProblems}
        hasResume={hasResume}
      />

      {/* Voice Interview Modal (usable on case/resume problems) */}
      {voiceActive && (
        <VoiceInterviewModal
          questionText={activeProblem.description}
          onClose={() => setVoiceActive(false)}
          onComplete={(transcript) => {
            setVoiceActive(false);
            handleCodeChange(transcript);
            void handleRunCode();
          }}
        />
      )}
    </div>
  );
}
