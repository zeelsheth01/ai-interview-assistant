import api from "../api/api";
import type { EditorLanguage, ProblemTestCase } from "../data/leetcodeProblems";

export interface CaseRunResult {
  case: number;
  passed: boolean;
  actual: unknown;
  expected: unknown;
  stdout: string;
  runtime_ms: number;
  error: string | null;
}

export interface ExecutionSummary {
  status: "Accepted" | "Wrong Answer" | "Runtime Error" | "Compile Error" | "Time Limit Exceeded";
  runtime_ms: number;
  results: CaseRunResult[];
  error: string | null;
  evaluatedByAI?: boolean;
  aiFeedback?: string;
}

function normalizeForCompare(value: unknown, unordered: boolean): unknown {
  if (Array.isArray(value)) {
    const mapped = value.map((item) => normalizeForCompare(item, unordered));
    if (unordered) {
      return [...mapped].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    }
    return mapped;
  }
  return value;
}

function deepEqual(actual: unknown, expected: unknown, unordered: boolean): boolean {
  if (unordered && Array.isArray(actual) && Array.isArray(expected)) {
    return (
      JSON.stringify(normalizeForCompare(actual, true)) ===
      JSON.stringify(normalizeForCompare(expected, true))
    );
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function runJavaScriptLocally(
  code: string,
  functionName: string,
  testCases: ProblemTestCase[],
  unordered: boolean,
): ExecutionSummary {
  let userFn: ((...args: unknown[]) => unknown) | null = null;
  try {
    const factory = new Function(
      `${code}\nreturn typeof ${functionName} === "function" ? ${functionName} : null;`,
    );
    userFn = factory() as ((...args: unknown[]) => unknown) | null;
  } catch (err) {
    return {
      status: "Compile Error",
      runtime_ms: 0,
      results: [],
      error: err instanceof Error ? err.stack || err.message : String(err),
    };
  }

  if (typeof userFn !== "function") {
    return {
      status: "Runtime Error",
      runtime_ms: 0,
      results: [],
      error: `Function '${functionName}' was not found. Keep the starter function signature.`,
    };
  }

  const results: CaseRunResult[] = [];
  let allPassed = true;
  let totalMs = 0;

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      logs.push(args.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
    };

    const t0 = performance.now();
    try {
      const clonedArgs = JSON.parse(JSON.stringify(tc.args)) as unknown[];
      const actual = userFn(...clonedArgs);
      const ms = performance.now() - t0;
      totalMs += ms;
      console.log = origLog;
      const passed = deepEqual(actual, tc.expected, unordered);
      if (!passed) allPassed = false;
      results.push({
        case: i + 1,
        passed,
        actual,
        expected: tc.expected,
        stdout: logs.join("\n"),
        runtime_ms: Number(ms.toFixed(2)),
        error: null,
      });
    } catch (err) {
      const ms = performance.now() - t0;
      totalMs += ms;
      console.log = origLog;
      allPassed = false;
      results.push({
        case: i + 1,
        passed: false,
        actual: null,
        expected: tc.expected,
        stdout: logs.join("\n"),
        runtime_ms: Number(ms.toFixed(2)),
        error: err instanceof Error ? err.stack || err.message : String(err),
      });
    }
  }

  return {
    status: allPassed ? "Accepted" : "Wrong Answer",
    runtime_ms: Number(totalMs.toFixed(2)),
    results,
    error: null,
  };
}

export async function executeProblemCode(params: {
  language: EditorLanguage;
  code: string;
  problemTitle: string;
  functionName: string;
  testCases: ProblemTestCase[];
  unordered?: boolean;
}): Promise<ExecutionSummary> {
  const { language, code, problemTitle, functionName, testCases, unordered = false } = params;

  if (language === "javascript") {
    return runJavaScriptLocally(code, functionName, testCases, unordered);
  }

  if (language === "python") {
    const res = await api.post<ExecutionSummary>("/workspace/execute", {
      language: "python",
      code,
      function_name: functionName,
      test_cases: testCases,
      unordered,
    });
    return res.data;
  }

  // For TypeScript / Java / C++: evaluate via AI Judge
  const prompt = `You are a strict LeetCode online judge.
Evaluate the following ${language} solution for "${problemTitle}" against these test cases:
${JSON.stringify(testCases)}

Code:
\`\`\`${language}
${code}
\`\`\`

Return ONLY valid JSON:
{
  "status": "Accepted" | "Wrong Answer" | "Compile Error",
  "feedback": "Concise explanation of correctness, any failing test case, and time/space complexity."
}`;

  try {
    const res = await api.post<{ reply: string }>("/ai/chat", { message: prompt });
    const raw = res.data.reply || "";
    const match = raw.match(/\{[\s\S]*\}/);
    let status: ExecutionSummary["status"] = "Wrong Answer";
    let feedback = raw;
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as { status?: string; feedback?: string };
        if (parsed.status === "Accepted" || parsed.status === "Wrong Answer" || parsed.status === "Compile Error") {
          status = parsed.status;
        }
        if (parsed.feedback) feedback = parsed.feedback;
      } catch {
        // use raw reply
      }
    }
    return {
      status,
      runtime_ms: 0,
      results: testCases.map((tc, idx) => ({
        case: idx + 1,
        passed: status === "Accepted",
        actual: status === "Accepted" ? tc.expected : "See AI Judge feedback",
        expected: tc.expected,
        stdout: "",
        runtime_ms: 0,
        error: null,
      })),
      error: null,
      evaluatedByAI: true,
      aiFeedback: feedback,
    };
  } catch {
    return {
      status: "Runtime Error",
      runtime_ms: 0,
      results: [],
      error: `Direct local execution is supported for JavaScript and Python 3. Start the backend with an AI key to judge ${language}.`,
    };
  }
}

export async function evaluateCaseProblem(params: {
  problemTitle: string;
  description: string;
  answer: string;
  testCases: ProblemTestCase[];
}): Promise<ExecutionSummary> {
  const { problemTitle, description, answer, testCases } = params;
  const trimmed = answer.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  if (wordCount < 8) {
    return {
      status: "Wrong Answer",
      runtime_ms: 1,
      results: testCases.map((tc, idx) => ({
        case: idx + 1,
        passed: false,
        actual: "Response too short to evaluate",
        expected: tc.expected,
        stdout: "",
        runtime_ms: 1,
        error: null,
      })),
      error: null,
      aiFeedback: "Please write a more complete answer (at least a few sentences) before running or submitting.",
    };
  }

  const prompt = `You are a strict interview evaluator grading a candidate's response for "${problemTitle}".

Question:
${description}

Candidate Answer:
${trimmed}

Evaluate against these ${testCases.length} rubric criteria:
${testCases.map((tc, i) => `Case ${i + 1}: ${String(tc.args[0])} (Expected: ${String(tc.expected)})`).join("\n")}

Return ONLY valid JSON:
{
  "status": "Accepted" | "Wrong Answer",
  "casePassed": [true, false, ...],
  "feedback": "Concise 2-4 sentence feedback covering strengths, missing points, and how to improve."
}`;

  const t0 = performance.now();
  try {
    const res = await api.post<{ reply: string }>("/ai/chat", { message: prompt });
    const ms = Number((performance.now() - t0).toFixed(1));
    const raw = res.data.reply || "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as {
          status?: string;
          casePassed?: boolean[];
          feedback?: string;
        };
        const caseFlags = Array.isArray(parsed.casePassed)
          ? testCases.map((_, i) => Boolean(parsed.casePassed?.[i]))
          : testCases.map(() => parsed.status === "Accepted");
        const allPass = caseFlags.every(Boolean);
        return {
          status: allPass ? "Accepted" : "Wrong Answer",
          runtime_ms: ms,
          results: testCases.map((tc, i) => ({
            case: i + 1,
            passed: caseFlags[i],
            actual: caseFlags[i] ? "Criteria satisfied" : "Needs stronger coverage",
            expected: tc.expected,
            stdout: "",
            runtime_ms: ms,
            error: null,
          })),
          error: null,
          aiFeedback: parsed.feedback || raw,
        };
      } catch {
        // Fallback to returning raw AI feedback
      }
    }
    return {
      status: wordCount >= 25 ? "Accepted" : "Wrong Answer",
      runtime_ms: ms,
      results: testCases.map((tc, i) => ({
        case: i + 1,
        passed: wordCount >= 25,
        actual: "Evaluated by AI Coach",
        expected: tc.expected,
        stdout: "",
        runtime_ms: ms,
        error: null,
      })),
      error: null,
      aiFeedback: raw,
    };
  } catch {
    const ms = Number((performance.now() - t0).toFixed(1));
    const hasStructure = /situation|task|action|result|example|because|trade-?off/i.test(trimmed);
    const hasDepth = wordCount >= 25;
    const flags = testCases.map((_, i) => (i === 0 ? wordCount >= 12 : i === 1 ? hasDepth : hasStructure));
    const allPass = flags.every(Boolean);
    return {
      status: allPass ? "Accepted" : "Wrong Answer",
      runtime_ms: ms,
      results: testCases.map((tc, i) => ({
        case: i + 1,
        passed: flags[i],
        actual: flags[i] ? "Criteria satisfied" : "Add more detail / resume example / STAR structure",
        expected: tc.expected,
        stdout: "",
        runtime_ms: ms,
        error: null,
      })),
      error: null,
      aiFeedback: allPass
        ? "Offline rubric check passed: good length and structured reasoning. Connect the backend AI Coach for deep critique."
        : "Offline rubric check: aim for 25+ words with a clear Situation/Action/Result example from your resume.",
    };
  }
}
