import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import UploadDropzone from "../components/UploadDropzone";
import ATSScorePanel, { type ATSReport } from "../components/ATSScorePanel";
import api from "../api/api";

function getFileKey(file: File): string {
  return `${file.name}__${file.size}__${file.lastModified}`;
}

export default function Upload() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [numQuestions, setNumQuestions] = useState(10);
  const [customCountMode, setCustomCountMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live ATS Score & 90+ Recommendations per attached PDF (never stale/auto-loaded)
  const [targetRole, setTargetRole] = useState("");
  const [atsLoading, setAtsLoading] = useState(false);
  const [atsError, setAtsError] = useState<string | null>(null);
  const [atsReportsByKey, setAtsReportsByKey] = useState<Record<string, ATSReport>>({});
  const [selectedAtsKey, setSelectedAtsKey] = useState<string | null>(null);

  const navigate = useNavigate();

  const processingSteps = [
    {
      num: "01",
      title: files.length > 1 ? `Uploading ${files.length} resumes` : "Uploading your document",
      detail: "Transferring binary PDF payload(s) to FastAPI document service.",
    },
    {
      num: "02",
      title: "Extracting text across all PDFs",
      detail: "Executing PyMuPDF and OCR to parse projects, experience, and coursework.",
    },
    {
      num: "03",
      title: "Identifying combined domains & skills",
      detail: "Mapping competencies across every uploaded resume (BBA, MBA, BCA, MCA, B.Tech, Finance, Tech, etc.).",
    },
    {
      num: "04",
      title: "Synthesizing unified questions",
      detail: "Generating balanced interview questions grounded across all attached resumes.",
    },
  ];

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (loading) {
      interval = setInterval(() => {
        setActiveStep((prev) => {
          if (prev < processingSteps.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 2600);
    } else {
      setActiveStep(0);
    }

    return () => clearInterval(interval);
  }, [loading, processingSteps.length]);

  useEffect(() => {
    localStorage.removeItem("cachedAtsReport");
  }, []);

  const scoreSingleFile = async (targetFile: File, roleOverride?: string): Promise<ATSReport> => {
    const formData = new FormData();
    formData.append("file", targetFile, targetFile.name);
    formData.append("target_role", (roleOverride ?? targetRole).trim());
    const res = await api.post<ATSReport>("/resume/ats-score", formData);
    return res.data;
  };

  const runAtsForFiles = async (targetFiles: File[], roleOverride?: string) => {
    if (targetFiles.length === 0) return;
    setAtsLoading(true);
    setAtsError(null);
    try {
      const entries = await Promise.all(
        targetFiles.map(async (f) => {
          const report = await scoreSingleFile(f, roleOverride);
          return [getFileKey(f), report] as const;
        })
      );
      setAtsReportsByKey((prev) => {
        const next = { ...prev };
        for (const [k, rep] of entries) {
          next[k] = rep;
        }
        return next;
      });
    } catch (err: unknown) {
      console.error("ATS SCORE ERROR:", err);
      const errObj =
        typeof err === "object" && err !== null
          ? (err as { response?: { status?: number; data?: { detail?: string } } })
          : {};
      const apiTarget = api.defaults.baseURL || "http://localhost:8000";
      if (!errObj.response) {
        setAtsError(
          `Cannot reach backend server (${apiTarget}). Start uvicorn (uvicorn app.main:app --reload) and try again.`
        );
      } else if (errObj.response.status === 405 || errObj.response.status === 404) {
        setAtsError(
          `Backend at ${apiTarget} does not have POST /resume/ats-score yet (HTTP ${errObj.response.status}). Redeploy your Render/hosted backend from main or run local uvicorn.`
        );
      } else {
        const statusText = errObj.response.status ? ` (HTTP ${errObj.response.status})` : "";
        setAtsError(
          (errObj.response.data?.detail || "Could not calculate ATS score.") + statusText
        );
      }
    } finally {
      setAtsLoading(false);
    }
  };

  const handleFilesChange = (nextFiles: File[]) => {
    setFiles(nextFiles);
    setErrorMessage(null);

    if (nextFiles.length === 0) {
      setAtsError(null);
      setAtsReportsByKey({});
      setSelectedAtsKey(null);
      localStorage.removeItem("cachedAtsReport");
      return;
    }

    const nextKeys = new Set(nextFiles.map(getFileKey));
    const filesToScore = nextFiles.filter((f) => !atsReportsByKey[getFileKey(f)]);

    setAtsReportsByKey((prev) => {
      const pruned: Record<string, ATSReport> = {};
      for (const f of nextFiles) {
        const k = getFileKey(f);
        if (prev[k]) {
          pruned[k] = prev[k];
        }
      }
      return pruned;
    });

    const activeKeyStillPresent = selectedAtsKey && nextKeys.has(selectedAtsKey);
    const defaultKey = activeKeyStillPresent
      ? selectedAtsKey
      : getFileKey(nextFiles[nextFiles.length - 1]);
    setSelectedAtsKey(defaultKey);

    if (filesToScore.length > 0) {
      void runAtsForFiles(filesToScore);
    }
  };

  const activeFile =
    files.find((f) => getFileKey(f) === selectedAtsKey) || files[0] || null;
  const activeAtsReport =
    activeFile ? atsReportsByKey[getFileKey(activeFile)] || null : null;

  const handleUpload = async () => {
    if (files.length === 0) {
      setErrorMessage("Please select at least one valid PDF resume to proceed.");
      return;
    }

    setErrorMessage(null);

    try {
      setLoading(true);
      setActiveStep(0);

      const safeCount = Math.max(1, Math.min(200, Number(numQuestions) || 10));
      let payloadData: {
        resume_id?: number;
        field?: string;
        questions?: string[];
        skills?: string[];
        resumes?: Array<{ file_name: string; field?: string; skills?: string[] }>;
      };

      if (files.length === 1) {
        const formData = new FormData();
        formData.append("file", files[0], files[0].name);
        const res = await api.post(`/resume/upload?num_questions=${safeCount}`, formData);
        payloadData = res.data;
      } else {
        const formData = new FormData();
        for (const f of files) {
          formData.append("files", f, f.name);
        }
        try {
          const res = await api.post(`/resume/upload-multiple?num_questions=${safeCount}`, formData);
          payloadData = res.data;
        } catch (multiErr: unknown) {
          const status =
            typeof multiErr === "object" && multiErr !== null && "response" in multiErr
              ? (multiErr as { response?: { status?: number } }).response?.status
              : undefined;

          // Fallback: if backend is an older build lacking /resume/upload-multiple (404/405),
          // upload each resume individually to /resume/upload and merge results client-side.
          if (status === 404 || status === 405) {
            const perFileCount = Math.max(2, Math.ceil(safeCount / files.length));
            const mergedQuestions: string[] = [];
            const seenQ = new Set<string>();
            const mergedSkills: string[] = [];
            const seenSkill = new Set<string>();
            const fieldsList: string[] = [];
            const resumesMeta: Array<{ file_name: string; field?: string; skills?: string[] }> = [];
            let lastResumeId: number | undefined;

            for (const f of files) {
              const singleFd = new FormData();
              singleFd.append("file", f, f.name);
              const singleRes = await api.post(`/resume/upload?num_questions=${perFileCount}`, singleFd);
              const d = singleRes.data || {};
              if (d.resume_id) lastResumeId = d.resume_id;
              if (typeof d.field === "string" && d.field.trim() && !fieldsList.includes(d.field.trim())) {
                fieldsList.push(d.field.trim());
              }
              if (Array.isArray(d.skills)) {
                for (const s of d.skills) {
                  const key = String(s).trim().toLowerCase();
                  if (key && !seenSkill.has(key)) {
                    seenSkill.add(key);
                    mergedSkills.push(String(s).trim());
                  }
                }
              }
              if (Array.isArray(d.questions)) {
                for (const q of d.questions) {
                  const norm = String(q).trim().toLowerCase();
                  if (norm && !seenQ.has(norm)) {
                    seenQ.add(norm);
                    mergedQuestions.push(String(q).trim());
                  }
                }
              }
              resumesMeta.push({
                file_name: f.name,
                field: d.field || "",
                skills: Array.isArray(d.skills) ? d.skills.slice(0, 12) : [],
              });
            }

            payloadData = {
              resume_id: lastResumeId,
              field: fieldsList.join(" + "),
              questions: mergedQuestions.slice(0, safeCount),
              skills: mergedSkills.slice(0, 30),
              resumes: resumesMeta,
            };
          } else {
            throw multiErr;
          }
        }
      }

      console.log("UPLOAD SUCCESS:", payloadData);

      setActiveStep(3);
      await new Promise((resolve) => setTimeout(resolve, 800));

      if (payloadData.resume_id) {
        localStorage.setItem("latestResumeId", String(payloadData.resume_id));
      }
      if (payloadData.field) {
        localStorage.setItem("cachedField", payloadData.field);
      }
      if (Array.isArray(payloadData.resumes)) {
        localStorage.setItem("cachedResumes", JSON.stringify(payloadData.resumes));
      } else {
        localStorage.removeItem("cachedResumes");
      }

      navigate("/dashboard", {
        state: {
          resumeId: payloadData.resume_id,
          field: payloadData.field,
          questions: payloadData.questions,
          skills: payloadData.skills,
          resumes: payloadData.resumes || [],
        },
      });
    } catch (err: unknown) {
      console.log("UPLOAD ERROR:", err);
      const detail =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined;
      setErrorMessage(
        detail ||
          "Resume analysis failed. Please verify the PDF format and network connectivity."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* Editorial Page Header */}
      <div className="space-y-3 text-left border-b border-border pb-6">
        <span className="editorial-meta text-primary block">
          DOCUMENT INGESTION &bull; MULTI-RESUME OCR ANALYSIS
        </span>
        <h1 className="font-editorial text-3xl sm:text-4xl text-ink-primary font-semibold leading-tight">
          Understand your experience.
        </h1>
        <p className="font-sans text-sm sm:text-base text-ink-secondary max-w-3xl">
          Upload one or multiple resumes (e.g., specialist CVs for different roles) to scan all files, merge skills, check ATS scores, and generate unified interview questions.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!loading ? (
          /* Main Ingestion Form State */
          <motion.div
            key="upload-form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* Error Notification */}
            {errorMessage && (
              <div className="p-4 rounded bg-error-light border border-error/20 flex items-start gap-3 text-xs text-error font-medium">
                <Icon icon="solar:danger-circle-bold-duotone" className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Upload Card */}
            <div className="card-swiss bg-surface p-6 sm:p-10 shadow-card space-y-8">
              {/* Multi-PDF Dropzone interaction */}
              <UploadDropzone
                selectedFiles={files}
                onFiles={handleFilesChange}
              />

              {/* Configuration Controls Grid */}
              <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                {/* Number of Questions */}
                <div className="space-y-2">
                  <label className="block text-xs font-sans font-semibold text-ink-secondary">
                    Initial Questions Batch
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[10, 15, 25, 40].map((preset) => {
                      const active = !customCountMode && numQuestions === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setCustomCountMode(false);
                            setNumQuestions(preset);
                          }}
                          className={`px-3 py-2 rounded border text-xs font-sans font-semibold transition-colors ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setCustomCountMode(true)}
                      className={`px-3 py-2 rounded border text-xs font-sans font-semibold transition-colors ${
                        customCountMode
                          ? "bg-primary text-white border-primary"
                          : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                  {customCountMode && (
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={numQuestions}
                      onChange={(e) => setNumQuestions(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
                      placeholder="Enter number of questions (e.g. 50)"
                      className="input-field !min-h-[40px] text-xs mt-2"
                    />
                  )}
                  <p className="text-[11px] text-ink-muted">
                    You can generate unlimited additional questions on your Dashboard after upload.
                  </p>
                </div>

                {/* Processing Mode Notice */}
                <div className="p-4 rounded bg-surface-subtle border border-border space-y-1">
                  <div className="flex items-center gap-2 text-xs font-sans font-semibold text-primary">
                    <Icon icon="solar:cpu-bolt-bold-duotone" className="w-3.5 h-3.5 text-accent" />
                    <span>Multi-Resume &amp; All-Field Scan</span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-snug">
                    Upload multiple resumes together—the AI scans every document (BBA, MBA, BCA, MCA, B.Tech, Finance, Marketing, HR, Tech, etc.) and synthesizes questions covering all of them.
                  </p>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4 flex flex-col sm:flex-row justify-between items-center gap-4 border-t border-border">
                <span className="font-mono text-xs text-ink-secondary">
                  {files.length === 0
                    ? "Awaiting PDF resume attachment"
                    : files.length === 1
                    ? `1 document selected: ${files[0].name}`
                    : `${files.length} resumes selected (${files.map((f) => f.name).join(", ")})`}
                </span>

                <button
                  onClick={handleUpload}
                  disabled={files.length === 0 || loading}
                  className="btn-primary w-full sm:w-auto"
                >
                  <span>
                    {files.length > 1
                      ? `Analyze All ${files.length} Resumes`
                      : "Start Interview Assessment"}
                  </span>
                  <Icon icon="solar:arrow-right-bold-duotone" className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Per-Resume Switcher Tabs when Multiple PDFs are attached */}
            {files.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink-secondary mr-1">
                  Inspect ATS Report:
                </span>
                {files.map((f, idx) => {
                  const key = getFileKey(f);
                  const rep = atsReportsByKey[key];
                  const isActiveTab = activeFile && getFileKey(activeFile) === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedAtsKey(key)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        isActiveTab
                          ? "bg-primary text-white border-primary"
                          : "bg-surface text-ink-primary border-border hover:border-primary"
                      }`}
                    >
                      <span>#{idx + 1} {f.name}</span>
                      {rep && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                            isActiveTab
                              ? "bg-white/20 text-white"
                              : "bg-primary-light text-primary"
                          }`}
                        >
                          {rep.ats_score}/100
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* ATS Score & 90+ Improvement Recommendations */}
            <ATSScorePanel
              report={activeAtsReport}
              loading={atsLoading}
              error={atsError}
              hasFile={files.length > 0}
              targetRole={targetRole}
              onTargetRoleChange={setTargetRole}
              onAnalyze={() => {
                if (activeFile) {
                  void runAtsForFiles([activeFile]);
                }
              }}
            />

            {/* Assessment Expectations Note */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                <span className="editorial-meta text-primary block">ACCURACY</span>
                <h4 className="font-sans text-xs font-bold text-ink-primary">Multi-Resume Grounded</h4>
                <p className="text-xs text-ink-secondary">
                  Extracts and merges skills, projects, and domains from every uploaded resume automatically.
                </p>
              </div>
              <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                <span className="editorial-meta text-primary block">STANDARDS</span>
                <h4 className="font-sans text-xs font-bold text-ink-primary">STAR Evaluation</h4>
                <p className="text-[11px] text-ink-secondary">
                  Situation, Task, Action, Result structured prompts to hone conversational answers.
                </p>
              </div>
              <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                <span className="editorial-meta text-primary block">OFFLINE ENGINE</span>
                <h4 className="font-sans text-xs font-bold text-ink-primary">Fault Tolerant Fallback</h4>
                <p className="text-[11px] text-ink-secondary">
                  Balanced fallback synthesis ensures questions cover all attached resumes seamlessly.
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Processing State (Analysis Progress) */
          <motion.div
            key="loading-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card-swiss bg-surface p-8 sm:p-12 shadow-card space-y-8"
          >
            <div className="text-center max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 rounded bg-primary-light text-primary mx-auto flex items-center justify-center border border-primary-border">
                <Icon icon="solar:refresh-bold-duotone" className="w-6 h-6 animate-spin text-primary" />
              </div>
              <h2 className="font-editorial text-2xl font-bold text-ink-primary">
                Analyzing Candidate Profile
              </h2>
              <p className="text-xs text-ink-secondary">
                Inspecting {files.length > 1 ? `${files.length} PDF resumes` : "document payload"}:{" "}
                <strong className="text-ink-primary font-mono">
                  {files.map((f) => f.name).join(", ")}
                </strong>
              </p>
            </div>

            {/* Step-by-Step Progress Timeline */}
            <div className="max-w-xl mx-auto space-y-3">
              {processingSteps.map((step, index) => {
                const isFinished = index < activeStep;
                const isCurrent = index === activeStep;

                return (
                  <div
                    key={step.num}
                    className={`p-4 rounded border transition-colors flex items-start gap-4 ${
                      isCurrent
                        ? "bg-primary-light/40 border-primary"
                        : isFinished
                        ? "bg-surface border-border-subtle text-ink-secondary"
                        : "bg-surface-subtle border-border opacity-50"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isFinished ? (
                        <Icon icon="solar:check-circle-bold-duotone" className="w-4 h-4 text-primary" />
                      ) : isCurrent ? (
                        <span className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin inline-block" />
                      ) : (
                        <span className="font-mono text-xs text-ink-muted">{step.num}</span>
                      )}
                    </div>

                    <div className="space-y-0.5 text-left">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink-primary">
                          {step.title}
                        </span>
                        {isCurrent && (
                          <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded bg-primary text-white">
                            RUNNING
                          </span>
                        )}
                      </div>
                      <p className="font-sans text-[11px] text-ink-secondary">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center text-[11px] font-mono text-ink-muted">
              FastAPI Processing Pipeline &bull; Do not refresh the page
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
