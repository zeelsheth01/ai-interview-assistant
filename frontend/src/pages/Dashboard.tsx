import { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Icon } from "@iconify/react";
import AIChat from "../components/AIChat";
import VoiceInterviewModal, { type SpeechMetrics } from "../components/VoiceInterviewModal";
import api from "../api/api";

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  // Retrieve resume state from route or localStorage
  const resumeId = location.state?.resumeId || localStorage.getItem("latestResumeId");
  const initialField = location.state?.field;
  const initialQuestions = location.state?.questions;
  const initialSkills = location.state?.skills;

  const [resumeField, setResumeField] = useState<string>(() => {
    if (initialField) return initialField;
    return localStorage.getItem("cachedField") || "";
  });

  const [questions, setQuestions] = useState<string[]>(() => {
    if (initialQuestions && initialQuestions.length > 0) return initialQuestions;
    const cached = localStorage.getItem("cachedQuestions");
    return cached ? JSON.parse(cached) : [];
  });

  const [skills, setSkills] = useState<string[]>(() => {
    if (initialSkills && initialSkills.length > 0) return initialSkills;
    const cached = localStorage.getItem("cachedSkills");
    return cached ? JSON.parse(cached) : [];
  });

  const [activeQuestion, setActiveQuestion] = useState<string>("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingMore, setGeneratingMore] = useState(false);
  const [moreCount, setMoreCount] = useState(10);
  const [focusTopic, setFocusTopic] = useState("");
  const [generationNotice, setGenerationNotice] = useState("");
  const [voiceQuestion, setVoiceQuestion] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [answerDraft, setAnswerDraft] = useState<{
    question: string;
    transcript: string;
    metrics: SpeechMetrics;
  } | null>(null);

  const userEmail = localStorage.getItem("userEmail") || "candidate@assessment.io";
  const userName = localStorage.getItem("userName") || userEmail.split("@")[0];

  // Fetch questions if resumeId is provided
  useEffect(() => {
    if (!resumeId) return;

    localStorage.setItem("latestResumeId", String(resumeId));

    // If we already have initial questions, cache them and select first
    if (initialQuestions && initialQuestions.length > 0) {
      localStorage.setItem("cachedQuestions", JSON.stringify(initialQuestions));
      if (initialSkills) {
        localStorage.setItem("cachedSkills", JSON.stringify(initialSkills));
      }
      if (initialField) {
        localStorage.setItem("cachedField", initialField);
      }
      setActiveQuestion(initialQuestions[0]);
      return;
    }

    const fetchQuestions = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/resume/${resumeId}`);
        const fetchedQuestions = res.data.questions || [];
        const fetchedSkills = res.data.skills || [];
        const fetchedField = res.data.field || "";

        setQuestions(fetchedQuestions);
        setSkills(fetchedSkills);
        setResumeField(fetchedField);
        localStorage.setItem("cachedQuestions", JSON.stringify(fetchedQuestions));
        localStorage.setItem("cachedSkills", JSON.stringify(fetchedSkills));
        if (fetchedField) {
          localStorage.setItem("cachedField", fetchedField);
        }

        if (fetchedQuestions.length > 0) {
          setActiveQuestion(fetchedQuestions[0]);
        }
      } catch (err) {
        console.log("FETCH QUESTION ERROR:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [resumeId, initialField, initialQuestions, initialSkills]);

  // Set default active question
  useEffect(() => {
    if (questions.length > 0 && !activeQuestion) {
      setActiveQuestion(questions[0]);
    }
  }, [questions, activeQuestion]);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const handleGenerateMore = async () => {
    if (!resumeId || generatingMore) return;
    const countToRequest = Math.max(1, Math.min(100, Number(moreCount) || 10));
    setGeneratingMore(true);
    setGenerationNotice("");
    try {
      const res = await api.post(`/resume/${resumeId}/generate-more`, {
        count: countToRequest,
        focus: focusTopic.trim() || undefined,
      });
      const updatedQuestions: string[] = res.data.questions || [];
      const updatedSkills: string[] = res.data.skills || skills;
      const updatedField: string = res.data.field || resumeField;
      const addedCount: number = (res.data.new_questions || []).length;

      setQuestions(updatedQuestions);
      setSkills(updatedSkills);
      if (updatedField) {
        setResumeField(updatedField);
        localStorage.setItem("cachedField", updatedField);
      }
      localStorage.setItem("cachedQuestions", JSON.stringify(updatedQuestions));
      localStorage.setItem("cachedSkills", JSON.stringify(updatedSkills));

      setGenerationNotice(
        `Added ${addedCount} new ${focusTopic.trim() ? `"${focusTopic.trim()}" ` : ""}questions (Total: ${updatedQuestions.length}).`
      );
    } catch (err) {
      console.error("GENERATE MORE ERROR:", err);
      setGenerationNotice("Could not generate additional questions right now. Please try again.");
    } finally {
      setGeneratingMore(false);
    }
  };

  const getTagsForQuestion = (q: string) => {
    const qLower = q.toLowerCase();
    const tags: Array<{ label: string; category: string }> = [];

    if (
      qLower.includes("react") ||
      qLower.includes("frontend") ||
      qLower.includes("css") ||
      qLower.includes("javascript") ||
      qLower.includes("component") ||
      qLower.includes("dom") ||
      qLower.includes("html")
    ) {
      tags.push({ label: "Frontend", category: "Frontend" });
    }
    if (
      qLower.includes("sql") ||
      qLower.includes("postgres") ||
      qLower.includes("database") ||
      qLower.includes("query") ||
      qLower.includes("mongo") ||
      qLower.includes("prisma")
    ) {
      tags.push({ label: "Database", category: "Database" });
    }
    if (
      qLower.includes("system") ||
      qLower.includes("architecture") ||
      qLower.includes("scale") ||
      qLower.includes("microservices") ||
      qLower.includes("distributed")
    ) {
      tags.push({ label: "System Design", category: "System Design" });
    }
    if (
      qLower.includes("python") ||
      qLower.includes("django") ||
      qLower.includes("fastapi") ||
      qLower.includes("node") ||
      qLower.includes("backend") ||
      qLower.includes("api")
    ) {
      tags.push({ label: "Backend", category: "Backend" });
    }
    if (
      qLower.includes("docker") ||
      qLower.includes("aws") ||
      qLower.includes("git") ||
      qLower.includes("ci/cd") ||
      qLower.includes("cloud")
    ) {
      tags.push({ label: "DevOps", category: "DevOps" });
    }
    if (
      qLower.includes("finance") ||
      qLower.includes("financial") ||
      qLower.includes("accounting") ||
      qLower.includes("balance sheet") ||
      qLower.includes("valuation") ||
      qLower.includes("dcf") ||
      qLower.includes("tally") ||
      qLower.includes("profit") ||
      qLower.includes("budget") ||
      qLower.includes("audit")
    ) {
      tags.push({ label: "Finance", category: "Finance" });
    }
    if (
      qLower.includes("marketing") ||
      qLower.includes("seo") ||
      qLower.includes("brand") ||
      qLower.includes("campaign") ||
      qLower.includes("sales") ||
      qLower.includes("crm") ||
      qLower.includes("customer") ||
      qLower.includes("roas")
    ) {
      tags.push({ label: "Marketing & Sales", category: "Marketing & Sales" });
    }
    if (
      qLower.includes("hr") ||
      qLower.includes("recruitment") ||
      qLower.includes("hiring") ||
      qLower.includes("onboarding") ||
      qLower.includes("employee") ||
      qLower.includes("stakeholder") ||
      qLower.includes("team") ||
      qLower.includes("conflict") ||
      qLower.includes("star")
    ) {
      tags.push({ label: "HR & Behavioral", category: "HR & Behavioral" });
    }
    if (
      qLower.includes("strategy") ||
      qLower.includes("business") ||
      qLower.includes("mba") ||
      qLower.includes("bba") ||
      qLower.includes("operations") ||
      qLower.includes("supply chain") ||
      qLower.includes("kpi") ||
      qLower.includes("swot") ||
      qLower.includes("market")
    ) {
      tags.push({ label: "Business & Strategy", category: "Business & Strategy" });
    }
    if (
      qLower.includes("analytics") ||
      qLower.includes("power bi") ||
      qLower.includes("tableau") ||
      qLower.includes("machine learning") ||
      qLower.includes("excel") ||
      qLower.includes("statistics")
    ) {
      tags.push({ label: "Data & Analytics", category: "Data & Analytics" });
    }
    if (tags.length === 0) {
      tags.push({ label: "Core Domain", category: "Core Domain" });
    }
    return tags;
  };

  const getDifficulty = (q: string, idx: number) => {
    const qLower = q.toLowerCase();
    if (
      qLower.includes("architecture") ||
      qLower.includes("distributed") ||
      qLower.includes("concurrency") ||
      qLower.includes("scale")
    ) {
      return { label: "Senior / Principal", level: "Senior" };
    }
    if (idx % 2 === 0) {
      return { label: "Mid Level", level: "Mid" };
    }
    return { label: "Foundational", level: "Junior" };
  };

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchesSearch = q.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
      if (selectedCategory === "All") return true;

      const tags = getTagsForQuestion(q);
      return tags.some((t) => t.category === selectedCategory);
    });
  }, [questions, searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const found = new Set<string>();
    questions.forEach((q) => {
      getTagsForQuestion(q).forEach((t) => found.add(t.category));
    });
    return ["All", ...Array.from(found)];
  }, [questions]);

  return (
    <div className="space-y-8 font-sans">
      
      {/* Editorial Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-border">
        <div className="space-y-2 text-left">
          <div className="inline-flex items-center gap-2 text-xs font-sans font-medium text-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span>Candidate Preparation Suite &bull; {userName}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl text-ink-primary font-semibold leading-tight">
            Your interview preparation.
          </h1>
          <p className="font-sans text-xs sm:text-sm text-ink-secondary max-w-xl">
            Unlimited interview questions tailored to your uploaded resume, degree, and field{resumeField ? ` (${resumeField})` : ""}.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/upload"
            className="btn-secondary text-xs !min-h-[40px] !px-3"
          >
            <Icon icon="solar:document-text-bold-duotone" className="w-3.5 h-3.5" />
            <span>Re-analyze Resume</span>
          </Link>
          <Link
            to="/mock-interview"
            className="btn-primary text-xs !min-h-[40px] !px-3 shadow-subtle flex items-center gap-1.5"
          >
            <Icon icon="solar:stars-bold-duotone" className="w-3.5 h-3.5 text-white" />
            <span>Mock Interview Chamber</span>
            <Icon icon="solar:arrow-right-up-bold-duotone" className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/workspace"
            className="btn-secondary text-xs !min-h-[40px] !px-3"
          >
            <Icon icon="solar:code-square-bold-duotone" className="w-3.5 h-3.5" />
            <span>Practice Workspace</span>
          </Link>
        </div>
      </div>

      {/* Candidate Profile & Status Ribbon (Tabular Numerals) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card-swiss bg-surface p-4 sm:p-5 space-y-1">
          <span className="editorial-meta text-ink-muted block">ANALYSIS STATUS</span>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span className="font-sans text-sm font-bold text-ink-primary">
              {questions.length > 0 ? "Profile Synced" : "Pending Ingestion"}
            </span>
          </div>
          <span className="font-mono text-[10px] text-ink-muted block">
            {resumeId ? `Session ID: #${resumeId}` : "No resume on file"}
          </span>
        </div>

        <div className="card-swiss bg-surface p-4 sm:p-5 space-y-1">
          <span className="editorial-meta text-ink-muted block">SYLLABUS VOLUME</span>
          <span className="font-sans text-2xl font-bold text-ink-primary tabular-nums block">
            {questions.length}
          </span>
          <span className="font-sans text-xs text-ink-secondary block">
            Tailored challenges
          </span>
        </div>

        <div className="card-swiss bg-surface p-4 sm:p-5 space-y-1">
          <span className="editorial-meta text-ink-muted block">DETECTED FIELD</span>
          <span className="font-sans text-sm sm:text-base font-bold text-ink-primary block truncate">
            {resumeField || (questions.length > 0 ? "Multi-Disciplinary" : "Pending")}
          </span>
          <span className="font-sans text-xs text-ink-secondary block truncate">
            {skills.length > 0 ? `${skills.length} skills extracted` : "Any degree or role"}
          </span>
        </div>

        <div className="card-swiss bg-surface p-4 sm:p-5 space-y-1">
          <span className="editorial-meta text-ink-muted block">ESTIMATED PREP</span>
          <span className="font-sans text-2xl font-bold text-accent tabular-nums block">
            {Math.max(15, questions.length * 3)}m
          </span>
          <span className="font-sans text-xs text-ink-secondary block">
            Target review duration
          </span>
        </div>
      </div>

      {/* Recommended Spotlight Question Card (If questions exist) */}
      {questions.length > 0 && (
        <div className="card-swiss bg-surface-subtle p-6 border-l-4 border-l-primary space-y-3 text-left shadow-subtle">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-primary-light text-primary font-bold border border-primary-border">
              HIGH PRIORITY &bull; RECOMMENDED FIRST PRACTICE
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              Grounded in Declared Architecture
            </span>
          </div>

          <p className="font-sans text-lg sm:text-xl text-ink-primary font-medium leading-snug">
            “{questions[0]}”
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {getTagsForQuestion(questions[0]).map((t, idx) => (
                <span
                  key={idx}
                  className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface border border-border text-ink-secondary"
                >
                  {t.label}
                </span>
              ))}
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface border border-border text-accent font-semibold">
                High Signal
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceQuestion(questions[0])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface text-xs font-semibold text-ink-primary hover:border-primary transition-colors"
              >
                <Icon icon="solar:microphone-3-bold-duotone" className="w-3.5 h-3.5 text-accent" />
                <span>Practice Verbally</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveQuestion(questions[0]);
                  navigate("/workspace", { state: { activeQuestion: questions[0] } });
                }}
                className="btn-primary text-xs !min-h-[34px] !px-3"
              >
                <span>Open in Workspace</span>
                <Icon icon="solar:arrow-right-up-bold-duotone" className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlimited Question Generator Controls */}
      {resumeId && (
        <div className="card-swiss bg-surface p-4 sm:p-5 border border-border space-y-3 text-left">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="editorial-meta text-primary block">UNLIMITED QUESTION GENERATOR</span>
              <p className="text-xs text-ink-secondary">
                Generate as many fresh, non-duplicate questions as you want from your uploaded resume across any topic.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={focusTopic}
                onChange={(e) => setFocusTopic(e.target.value)}
                placeholder="Optional focus (e.g. Case Studies, Finance, HR, React)"
                className="input-field !min-h-[38px] !py-1.5 text-xs w-full sm:w-64"
              />
              <select
                value={moreCount}
                onChange={(e) => setMoreCount(Number(e.target.value))}
                aria-label="Number of additional questions"
                className="input-field !min-h-[38px] !py-1.5 text-xs w-28 cursor-pointer"
              >
                <option value={5}>+5 Qs</option>
                <option value={10}>+10 Qs</option>
                <option value={20}>+20 Qs</option>
                <option value={30}>+30 Qs</option>
                <option value={50}>+50 Qs</option>
              </select>
              <button
                type="button"
                onClick={handleGenerateMore}
                disabled={generatingMore}
                className="btn-primary text-xs !min-h-[38px] !px-4 shrink-0"
              >
                {generatingMore ? (
                  <>
                    <Icon icon="solar:refresh-bold-duotone" className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Icon icon="solar:add-circle-bold-duotone" className="w-3.5 h-3.5" />
                    <span>Generate More</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {generationNotice && (
            <p className="text-xs text-primary font-medium">{generationNotice}</p>
          )}
        </div>
      )}

      {/* Main 12-Column Split: Syllabus & Search (7 Cols) vs Live AI Coach (5 Cols) */}
      <div className="lg:hidden flex justify-end">
        <button
          type="button"
          onClick={() => document.getElementById("ai-coach-panel")?.scrollIntoView({ behavior: "smooth" })}
          className="btn-secondary text-xs !min-h-[38px] !px-3.5"
        >
          <Icon icon="solar:chat-round-dots-bold-duotone" className="w-3.5 h-3.5 text-primary" />
          <span>Jump to AI Coach</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        
        {/* Left Column: Question Matrix (7 Cols) */}
        <div className="lg:col-span-7 min-w-0 space-y-5">
          
          {/* Search & Category Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Icon icon="solar:magnifer-bold-duotone" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                <input
                  type="text"
                  placeholder="Filter questions by keyword or technology..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field !min-h-[40px] pl-9 text-xs"
                />
              </div>

              <div className="text-right shrink-0">
                <span className="font-sans text-xs text-ink-secondary">
                  Showing {filteredQuestions.length} of {questions.length}
                </span>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded text-xs font-sans font-medium shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? "bg-primary text-white font-semibold"
                      : "bg-surface border border-border text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Question List View */}
          {loading ? (
            <div className="card-swiss bg-surface p-12 text-center space-y-3">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
              <span className="font-mono text-xs text-ink-secondary">
                Loading tailored interview syllabus...
              </span>
            </div>
          ) : filteredQuestions.length > 0 ? (
            <div className="space-y-3">
              {filteredQuestions.map((q, idx) => {
                const isActive = activeQuestion === q;
                const tags = getTagsForQuestion(q);
                const diff = getDifficulty(q, idx);

                return (
                  <div
                    key={idx}
                    onClick={() => setActiveQuestion(q)}
                    className={`card-swiss p-5 cursor-pointer text-left transition-all ${
                      isActive
                        ? "border-primary ring-1 ring-primary bg-surface shadow-card"
                        : "bg-surface hover:bg-surface-subtle"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-sans text-[11px] font-semibold px-2 py-0.5 rounded ${
                              isActive
                                ? "bg-primary text-white"
                                : "bg-surface-subtle border border-border text-ink-secondary"
                            }`}
                          >
                            Q{idx + 1}
                          </span>
                          <span className="font-sans text-[11px] text-ink-muted">
                            {diff.label}
                          </span>
                        </div>

                        <p
                          className={`font-sans text-sm sm:text-base leading-snug ${
                            isActive ? "text-ink-primary font-bold" : "text-ink-primary"
                          }`}
                        >
                          {q}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {tags.map((t, tIdx) => (
                            <span
                              key={tIdx}
                              className="font-mono text-[9px] px-2 py-0.5 rounded bg-surface-subtle border border-border text-ink-secondary"
                            >
                              {t.label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Right Action Icons */}
                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopy(q, idx);
                          }}
                          className="p-1.5 rounded hover:bg-surface-subtle border border-transparent hover:border-border text-ink-secondary hover:text-ink-primary transition-colors"
                          title="Copy Question"
                        >
                          {copiedIndex === idx ? (
                            <Icon icon="solar:check-circle-bold-duotone" className="w-3.5 h-3.5 text-primary" />
                          ) : (
                            <Icon icon="solar:copy-bold-duotone" className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVoiceQuestion(q);
                          }}
                          className="p-1.5 rounded hover:bg-surface-subtle border border-transparent hover:border-border text-ink-secondary hover:text-primary transition-colors"
                          title="Practice verbally"
                        >
                          <Icon icon="solar:microphone-3-bold-duotone" className="w-3.5 h-3.5 text-accent" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveQuestion(q);
                            navigate("/workspace", { state: { activeQuestion: q } });
                          }}
                          className="p-1.5 rounded hover:bg-surface-subtle border border-transparent hover:border-border text-ink-secondary hover:text-ink-primary transition-colors"
                          title="Launch in Workspace"
                        >
                          <Icon icon="solar:arrow-right-up-bold-duotone" className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card-swiss bg-surface p-12 text-center space-y-4 border border-dashed border-border">
              <div className="w-10 h-10 rounded bg-surface-subtle text-ink-muted mx-auto flex items-center justify-center">
                <Icon icon="solar:question-circle-bold-duotone" className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-editorial text-lg font-bold text-ink-primary">
                  {searchQuery ? "No matching questions" : "No interview syllabus generated yet"}
                </h3>
                <p className="text-xs text-ink-secondary max-w-sm mx-auto">
                  {searchQuery
                    ? "Try adjusting your search criteria or category filter."
                    : "Upload an engineering resume to extract your tech stack and generate high-signal questions."}
                </p>
              </div>
              {!searchQuery && (
                <Link to="/upload" className="btn-primary text-xs !min-h-[38px] inline-flex">
                  <span>Upload Resume Now</span>
                  <Icon icon="solar:arrow-right-bold-duotone" className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          )}

        </div>

        {/* Right Column: AI Interview Coach Workspace (5 Cols) */}
        <div
          id="ai-coach-panel"
          className="lg:col-span-5 min-w-0 w-full h-[500px] sm:h-[580px] lg:h-[calc(100vh-8rem)] lg:max-h-[720px] lg:min-h-[520px] lg:sticky lg:top-24"
        >
          <AIChat activeQuestionText={activeQuestion} answerDraft={answerDraft} />
        </div>

      </div>

      {/* Voice Interview Modal */}
      {voiceQuestion && (
        <VoiceInterviewModal
          questionText={voiceQuestion}
          onClose={() => setVoiceQuestion(null)}
          onComplete={(transcript, metrics) => {
            setActiveQuestion(voiceQuestion);
            setAnswerDraft({ question: voiceQuestion, transcript, metrics });
            setVoiceQuestion(null);
            if (window.innerWidth < 1024) {
              setTimeout(() => {
                document.getElementById("ai-coach-panel")?.scrollIntoView({ behavior: "smooth" });
              }, 100);
            }
          }}
        />
      )}

    </div>
  );
}
