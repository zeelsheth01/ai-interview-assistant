import { useState } from "react";
import { Icon } from "@iconify/react";
import type { ProblemTestCase } from "../../data/leetcodeProblems";
import type { ExecutionSummary } from "../../utils/codeRunner";

interface TestConsolePaneProps {
  kind?: "coding" | "case";
  paramNames: string[];
  testCases: ProblemTestCase[];
  onTestCasesChange: (cases: ProblemTestCase[]) => void;
  activeTab: "testcase" | "result";
  onTabChange: (tab: "testcase" | "result") => void;
  running: boolean;
  executionResult: ExecutionSummary | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function TestConsolePane({
  kind = "coding",
  paramNames,
  testCases,
  onTestCasesChange,
  activeTab,
  onTabChange,
  running,
  executionResult,
  collapsed,
  onToggleCollapse,
}: TestConsolePaneProps) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [selectedResultIdx, setSelectedResultIdx] = useState(0);
  const [parseError, setParseError] = useState("");

  const safeCaseIdx = Math.min(selectedCaseIdx, Math.max(0, testCases.length - 1));
  const currentCase = testCases[safeCaseIdx];

  const handleArgChange = (paramIdx: number, rawVal: string) => {
    setParseError("");
    const updated = testCases.map((tc, idx) => {
      if (idx !== safeCaseIdx) return tc;
      const nextArgs = [...tc.args];
      try {
        nextArgs[paramIdx] = JSON.parse(rawVal);
      } catch {
        // Store raw string while user is mid-edit so typing feels fluid
        nextArgs[paramIdx] = rawVal;
        setParseError(`Tip: Enter valid JSON for ${paramNames[paramIdx] || `arg${paramIdx + 1}`} (e.g. [1,2], "abc", 5).`);
      }
      return { ...tc, args: nextArgs };
    });
    onTestCasesChange(updated);
  };

  const handleAddCase = () => {
    if (!testCases.length) return;
    const template = testCases[0];
    const cloned: ProblemTestCase = {
      args: JSON.parse(JSON.stringify(template.args)),
      expected: JSON.parse(JSON.stringify(template.expected)),
    };
    const next = [...testCases, cloned];
    onTestCasesChange(next);
    setSelectedCaseIdx(next.length - 1);
  };

  const handleRemoveCase = (idxToRemove: number) => {
    if (testCases.length <= 1) return;
    const next = testCases.filter((_, idx) => idx !== idxToRemove);
    onTestCasesChange(next);
    setSelectedCaseIdx(Math.max(0, idxToRemove - 1));
  };

  const results = executionResult?.results || [];
  const safeResultIdx = Math.min(selectedResultIdx, Math.max(0, results.length - 1));
  const currentResult = results[safeResultIdx];
  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="flex flex-col bg-surface border border-border rounded-lg overflow-hidden shrink-0">
      {/* Console Header Tabs */}
      <div className="px-3 py-2 border-b border-border bg-surface-subtle flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onTabChange("testcase");
              if (collapsed) onToggleCollapse();
            }}
            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
              activeTab === "testcase"
                ? "bg-surface text-ink-primary border border-border"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <Icon icon="solar:check-circle-bold-duotone" className="w-3.5 h-3.5 text-primary" />
            <span>Testcase</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTabChange("result");
              if (collapsed) onToggleCollapse();
            }}
            className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1.5 transition-colors ${
              activeTab === "result"
                ? "bg-surface text-ink-primary border border-border"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            <Icon icon="solar:code-2-bold-duotone" className="w-3.5 h-3.5 text-accent" />
            <span>Test Result</span>
            {executionResult && (
              <span
                className={`w-2 h-2 rounded-full ${
                  executionResult.status === "Accepted" ? "bg-success" : "bg-error"
                }`}
              />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand console" : "Collapse console"}
          className="p-1 rounded text-ink-secondary hover:text-ink-primary hover:bg-surface transition-colors"
        >
          {collapsed ? <Icon icon="solar:alt-arrow-up-bold-duotone" className="w-4 h-4" /> : <Icon icon="solar:alt-arrow-down-bold-duotone" className="w-4 h-4" />}
        </button>
      </div>

      {/* Console Body */}
      {!collapsed && (
        <div className="p-3 sm:p-4 max-h-60 sm:max-h-64 overflow-y-auto scrollbar-editorial space-y-3 text-xs">
          {activeTab === "testcase" ? (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                {testCases.map((_, idx) => (
                  <div key={idx} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedCaseIdx(idx)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                        safeCaseIdx === idx
                          ? "bg-surface-elevated text-ink-primary border border-border-strong"
                          : "bg-surface-subtle text-ink-secondary hover:text-ink-primary border border-border"
                      }`}
                    >
                      Case {idx + 1}
                    </button>
                    {testCases.length > 1 && idx >= 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCase(idx)}
                        aria-label={`Remove case ${idx + 1}`}
                        className="ml-0.5 p-0.5 text-ink-muted hover:text-error"
                      >
                        <Icon icon="solar:close-circle-bold-duotone" className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                {kind === "coding" && (
                  <button
                    type="button"
                    onClick={handleAddCase}
                    title="Add custom test case"
                    className="p-1 rounded bg-surface-subtle border border-border text-ink-secondary hover:text-ink-primary"
                  >
                    <Icon icon="solar:add-circle-bold-duotone" className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {parseError && <p className="text-[11px] text-warning">{parseError}</p>}

              {currentCase && kind === "case" ? (
                <div className="space-y-2">
                  <div className="p-2.5 rounded bg-canvas border border-border space-y-1">
                    <span className="text-[11px] font-sans font-semibold text-ink-muted block">
                      Evaluation Criterion
                    </span>
                    <p className="text-xs font-medium text-ink-primary">{String(currentCase.args[0] ?? "")}</p>
                  </div>
                  <div className="p-2.5 rounded bg-canvas border border-border space-y-1">
                    <span className="text-[11px] font-sans font-semibold text-ink-muted block">
                      Expected Standard
                    </span>
                    <p className="text-xs text-ink-secondary">{String(currentCase.expected ?? "")}</p>
                  </div>
                </div>
              ) : currentCase && (
                <div className="space-y-2.5">
                  {paramNames.map((param, pIdx) => {
                    const val = currentCase.args[pIdx];
                    const serialized = typeof val === "string" && parseError ? val : JSON.stringify(val);
                    return (
                      <div key={param} className="space-y-1">
                        <label className="block text-[11px] font-mono text-ink-muted">
                          {param} =
                        </label>
                        <input
                          type="text"
                          value={serialized ?? ""}
                          onChange={(e) => handleArgChange(pIdx, e.target.value)}
                          className="w-full px-3 py-2 rounded bg-canvas border border-border font-mono text-xs text-ink-primary outline-none focus:border-primary"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : running ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-ink-secondary">
              <Icon icon="solar:refresh-bold-duotone" className="w-5 h-5 animate-spin text-primary" />
              <span>Executing test cases...</span>
            </div>
          ) : !executionResult ? (
            <div className="py-8 text-center text-ink-muted">
              Click <strong className="text-ink-primary">Run</strong> or{" "}
              <strong className="text-primary">Submit</strong> to execute your code against test cases.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Status Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {executionResult.status === "Accepted" ? (
                    <Icon icon="solar:check-circle-bold-duotone" className="w-4 h-4 text-success" />
                  ) : (
                    <Icon icon="solar:close-circle-bold-duotone" className="w-4 h-4 text-error" />
                  )}
                  <span
                    className={`text-sm font-bold ${
                      executionResult.status === "Accepted" ? "text-success" : "text-error"
                    }`}
                  >
                    {executionResult.status}
                  </span>
                  {results.length > 0 && (
                    <span className="text-xs text-ink-secondary tabular-nums">
                      ({passedCount}/{results.length} testcases passed)
                    </span>
                  )}
                </div>

                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                  Runtime: {executionResult.runtime_ms} ms
                </span>
              </div>

              {executionResult.error && (
                <pre className="p-3 rounded bg-error-subtle border border-error/30 text-error font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                  {executionResult.error}
                </pre>
              )}

              {executionResult.aiFeedback && (
                <div className="p-3 rounded bg-surface-subtle border border-border text-xs text-ink-primary leading-relaxed whitespace-pre-wrap">
                  {executionResult.aiFeedback}
                </div>
              )}

              {results.length > 0 && !executionResult.evaluatedByAI && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {results.map((r, idx) => (
                      <button
                        key={r.case}
                        type="button"
                        onClick={() => setSelectedResultIdx(idx)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                          safeResultIdx === idx
                            ? "bg-surface-elevated border-border-strong text-ink-primary"
                            : "bg-surface-subtle border-border text-ink-secondary hover:text-ink-primary"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            r.passed ? "bg-success" : "bg-error"
                          }`}
                        />
                        <span>Case {r.case}</span>
                      </button>
                    ))}
                  </div>

                  {currentResult && (
                    <div className="space-y-2">
                      {currentResult.stdout && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-mono text-ink-muted block">Stdout</span>
                          <pre className="p-2.5 rounded bg-canvas border border-border font-mono text-xs text-ink-secondary overflow-x-auto">
                            {currentResult.stdout}
                          </pre>
                        </div>
                      )}

                      {currentResult.error ? (
                        <pre className="p-2.5 rounded bg-error-subtle border border-error/30 font-mono text-[11px] text-error overflow-x-auto whitespace-pre-wrap">
                          {currentResult.error}
                        </pre>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <span className="text-[11px] font-mono text-ink-muted block">Output</span>
                            <div
                              className={`p-2.5 rounded bg-canvas border font-mono text-xs overflow-x-auto ${
                                currentResult.passed
                                  ? "border-success/40 text-ink-primary"
                                  : "border-error/40 text-error"
                              }`}
                            >
                              {JSON.stringify(currentResult.actual)}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] font-mono text-ink-muted block">Expected</span>
                            <div className="p-2.5 rounded bg-canvas border border-border font-mono text-xs text-ink-primary overflow-x-auto">
                              {JSON.stringify(currentResult.expected)}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
