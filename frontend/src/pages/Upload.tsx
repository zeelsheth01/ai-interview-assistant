import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Icon } from "@iconify/react";
import UploadDropzone from "../components/UploadDropzone";
import ATSScorePanel, { type ATSReport } from "../components/ATSScorePanel";
import api from "../api/api";

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [numQuestions, setNumQuestions] = useState(10);
  const [customCountMode, setCustomCountMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live ATS Score & 90+ Recommendations state (strictly tied to attached PDF, never stale/auto-loaded)
  const [targetRole, setTargetRole] = useState("");
  const [atsLoading, setAtsLoading] = useState(false);
  const [atsError, setAtsError] = useState<string | null>(null);
  const [atsReport, setAtsReport] = useState<ATSReport | null>(null);

  const navigate = useNavigate();

  const processingSteps = [
    {
      num: "01",
      title: "Uploading your document",
      detail: "Transferring binary payload to FastAPI document service.",
    },
    {
      num: "02",
      title: "Extracting resume information",
      detail: "Executing PyMuPDF and OCR to parse text and experience entries.",
    },
    {
      num: "03",
      title: "Identifying domain & skills",
      detail: "Detecting your field (BBA, MBA, BCA, MCA, B.Tech, etc.) and key competencies.",
    },
    {
      num: "04",
      title: "Generating personalized questions",
      detail: "Synthesizing custom interview questions grounded in your resume.",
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
    // Purge any legacy static cachedAtsReport so no score appears when no resume is attached
    localStorage.removeItem("cachedAtsReport");
  }, []);

  const runAtsAnalysis = async (selectedFile: File, roleOverride?: string) => {
    setAtsLoading(true);
    setAtsError(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile, selectedFile.name);
      formData.append("target_role", (roleOverride ?? targetRole).trim());

      const res = await api.post<ATSReport>("/resume/ats-score", formData);
      setAtsReport(res.data);
    } catch (err: unknown) {
      console.error("ATS SCORE ERROR:", err);
      const errObj =
        typeof err === "object" && err !== null
          ? (err as { response?: { status?: number; data?: { detail?: string } } })
          : {};
      if (!errObj.response) {
        const apiTarget = api.defaults.baseURL || "http://localhost:8000";
        setAtsError(
          `Cannot reach backend server (${apiTarget}). Start uvicorn (uvicorn app.main:app --reload) and try again.`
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

  const handleUpload = async () => {
    if (!file) {
      setErrorMessage("Please select a valid PDF resume to proceed.");
      return;
    }

    setErrorMessage(null);

    try {
      setLoading(true);
      setActiveStep(0);

      const formData = new FormData();
      formData.append("file", file, file.name);

      const safeCount = Math.max(1, Math.min(200, Number(numQuestions) || 10));
      const res = await api.post(
        `/resume/upload?num_questions=${safeCount}`,
        formData
      );

      console.log("UPLOAD SUCCESS:", res.data);

      setActiveStep(3);

      await new Promise((resolve) => setTimeout(resolve, 800));

      if (res.data.resume_id) {
        localStorage.setItem("latestResumeId", String(res.data.resume_id));
      }
      if (res.data.field) {
        localStorage.setItem("cachedField", res.data.field);
      }

      navigate("/dashboard", {
        state: {
          resumeId: res.data.resume_id,
          field: res.data.field,
          questions: res.data.questions,
          skills: res.data.skills,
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
          DOCUMENT INGESTION &bull; OCR ANALYSIS
        </span>
        <h1 className="font-editorial text-3xl sm:text-4xl text-ink-primary font-semibold leading-tight">
          Understand your experience.
        </h1>
        <p className="font-sans text-sm sm:text-base text-ink-secondary max-w-2xl">
          Upload your resume to build an interview preparation plan based on your actual skills and projects.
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
              
              {/* Dropzone interaction */}
              <UploadDropzone
                selectedFile={file}
                onFile={(selected) => {
                  setFile(selected);
                  if (selected) {
                    setErrorMessage(null);
                    setAtsReport(null);
                    void runAtsAnalysis(selected);
                  } else {
                    setAtsError(null);
                    setAtsReport(null);
                    localStorage.removeItem("cachedAtsReport");
                  }
                }}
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
                    <span>All-Field Resume Analysis</span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-snug">
                    Works for any background—BBA, MBA, BCA, MCA, B.Tech, Finance, Marketing, HR, Engineering, Healthcare, Law, Design, and more.
                  </p>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4 flex flex-col sm:flex-row justify-between items-center gap-4 border-t border-border">
                <span className="font-mono text-xs text-ink-secondary">
                  {file ? `Document selected: ${file.name}` : "Awaiting PDF resume attachment"}
                </span>

                <button
                  onClick={handleUpload}
                  disabled={!file || loading}
                  className="btn-primary w-full sm:w-auto"
                >
                  <span>Start Interview Assessment</span>
                  <Icon icon="solar:arrow-right-bold-duotone" className="w-4 h-4" />
                </button>
              </div>

            </div>

            {/* ATS Score & 90+ Improvement Recommendations */}
            <ATSScorePanel
              report={file ? atsReport : null}
              loading={atsLoading}
              error={atsError}
              hasFile={Boolean(file)}
              targetRole={targetRole}
              onTargetRoleChange={setTargetRole}
              onAnalyze={() => {
                if (file) {
                  void runAtsAnalysis(file);
                }
              }}
            />

            {/* Assessment Expectations Note */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
              <div className="p-4 rounded border border-border bg-surface-subtle space-y-1">
                <span className="editorial-meta text-primary block">ACCURACY</span>
                <h4 className="font-sans text-xs font-bold text-ink-primary">100% Resume-Grounded</h4>
                <p className="text-xs text-ink-secondary">
                  No generic trivia. Questions probe your claimed degree, projects, internships, and domain skills.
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
                  High-availability caching and curated domain banks ensure unbroken practice.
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
                Inspecting document payload: <strong className="text-ink-primary font-mono">{file?.name}</strong>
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
