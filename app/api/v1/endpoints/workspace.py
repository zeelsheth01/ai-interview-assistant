import json
import os
import shutil
import subprocess
import sys
import tempfile
import time

from fastapi import APIRouter, HTTPException

from app.db.session import SessionLocal
from app.models.interview_question import InterviewQuestion
from app.models.resume import Resume
from app.models.schemas import WorkspaceExecuteRequest, WorkspaceResumeProblemsRequest
from app.models.skill import Skill
from app.services.resume_question_service import detect_resume_field, extract_skills
from app.services.workspace_problem_service import generate_workspace_resume_problems

router = APIRouter(prefix="/workspace", tags=["workspace"])

_PYTHON_RUNNER = """
import contextlib
import io
import json
import sys
import time
import traceback

with open(sys.argv[1], "r", encoding="utf-8") as f:
    payload = json.load(f)

code = payload["code"]
fn_name = payload["function_name"]
test_cases = payload["test_cases"]
unordered = payload.get("unordered", False)

def normalize(val):
    if isinstance(val, list):
        normed = [normalize(x) for x in val]
        if unordered:
            try:
                return sorted(normed, key=lambda x: json.dumps(x, sort_keys=True))
            except Exception:
                return normed
        return normed
    return val

def values_equal(actual, expected):
    if unordered and isinstance(actual, list) and isinstance(expected, list):
        return normalize(actual) == normalize(expected)
    return actual == expected

namespace = {}
compile_stdout = io.StringIO()
try:
    with contextlib.redirect_stdout(compile_stdout):
        exec(compile(code, "solution.py", "exec"), namespace)
except Exception:
    print(json.dumps({
        "status": "Compile Error",
        "error": traceback.format_exc(),
        "results": [],
    }))
    sys.exit(0)

target_fn = namespace.get(fn_name)
if target_fn is None and "Solution" in namespace and isinstance(namespace["Solution"], type):
    instance = namespace["Solution"]()
    target_fn = getattr(instance, fn_name, None)

if not callable(target_fn):
    print(json.dumps({
        "status": "Runtime Error",
        "error": f"Function '{fn_name}' was not found. Keep the starter function signature.",
        "results": [],
    }))
    sys.exit(0)

results = []
all_passed = True
total_ms = 0.0

for idx, tc in enumerate(test_cases):
    stdout_buf = io.StringIO()
    args = tc["args"]
    expected = tc["expected"]
    t0 = time.perf_counter()
    try:
        import copy
        call_args = copy.deepcopy(args)
        with contextlib.redirect_stdout(stdout_buf):
            actual = target_fn(*call_args)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        total_ms += elapsed_ms
        passed = values_equal(actual, expected)
        if not passed:
            all_passed = False
        results.append({
            "case": idx + 1,
            "passed": passed,
            "actual": actual,
            "expected": expected,
            "stdout": stdout_buf.getvalue(),
            "runtime_ms": round(elapsed_ms, 2),
            "error": None,
        })
    except Exception:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        total_ms += elapsed_ms
        all_passed = False
        results.append({
            "case": idx + 1,
            "passed": False,
            "actual": None,
            "expected": expected,
            "stdout": stdout_buf.getvalue(),
            "runtime_ms": round(elapsed_ms, 2),
            "error": traceback.format_exc(),
        })

print(json.dumps({
    "status": "Accepted" if all_passed else "Wrong Answer",
    "runtime_ms": round(total_ms, 2),
    "results": results,
    "error": None,
}))
"""


def _execute_python(data: WorkspaceExecuteRequest) -> dict:
    with tempfile.TemporaryDirectory() as tmpdir:
        payload_path = os.path.join(tmpdir, "payload.json")
        runner_path = os.path.join(tmpdir, "runner.py")

        with open(payload_path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "code": data.code,
                    "function_name": data.function_name,
                    "test_cases": [tc.model_dump() for tc in data.test_cases],
                    "unordered": data.unordered,
                },
                f,
            )

        with open(runner_path, "w", encoding="utf-8") as f:
            f.write(_PYTHON_RUNNER)

        env = os.environ.copy()
        env["PYTHONDONTWRITEBYTECODE"] = "1"
        t0 = time.perf_counter()
        try:
            proc = subprocess.run(
                [sys.executable, runner_path, payload_path],
                capture_output=True,
                text=True,
                timeout=4,
                env=env,
                cwd=tmpdir,
            )
        except subprocess.TimeoutExpired:
            return {
                "status": "Time Limit Exceeded",
                "runtime_ms": round((time.perf_counter() - t0) * 1000.0, 2),
                "results": [],
                "error": "Execution timed out after 4 seconds. Check for infinite loops.",
            }

        if proc.returncode != 0 and not proc.stdout.strip():
            return {
                "status": "Runtime Error",
                "runtime_ms": round((time.perf_counter() - t0) * 1000.0, 2),
                "results": [],
                "error": proc.stderr.strip() or "Execution failed.",
            }

        try:
            return json.loads(proc.stdout.strip().splitlines()[-1])
        except Exception:
            return {
                "status": "Runtime Error",
                "runtime_ms": round((time.perf_counter() - t0) * 1000.0, 2),
                "results": [],
                "error": proc.stderr.strip() or proc.stdout.strip() or "Could not parse execution output.",
            }


def _execute_node(data: WorkspaceExecuteRequest) -> dict:
    node_bin = shutil.which("node")
    if not node_bin:
        raise HTTPException(
            status_code=501,
            detail="Node.js is not installed on the server; JavaScript runs directly in the browser.",
        )

    runner_js = r"""
const fs = require("fs");
const payload = JSON.parse(fs.readFileSync(process.argv[2], "utf-8"));
const { code, function_name, test_cases, unordered } = payload;

function normalize(v) {
  if (Array.isArray(v)) {
    const arr = v.map(normalize);
    if (unordered) {
      return [...arr].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    }
    return arr;
  }
  return v;
}

function isEqual(a, b) {
  if (unordered && Array.isArray(a) && Array.isArray(b)) {
    return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

let userFn;
try {
  const factory = new Function(`${code}\nreturn typeof ${function_name} === "function" ? ${function_name} : null;`);
  userFn = factory();
} catch (err) {
  console.log(JSON.stringify({ status: "Compile Error", error: String(err.stack || err), results: [] }));
  process.exit(0);
}

if (typeof userFn !== "function") {
  console.log(JSON.stringify({
    status: "Runtime Error",
    error: `Function '${function_name}' was not found. Keep the starter function signature.`,
    results: [],
  }));
  process.exit(0);
}

const results = [];
let allPassed = true;
let totalMs = 0;

for (let i = 0; i < test_cases.length; i++) {
  const tc = test_cases[i];
  const logs = [];
  const origLog = console.log;
  console.log = (...args) => logs.push(args.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
  const t0 = performance.now();
  try {
    const clonedArgs = JSON.parse(JSON.stringify(tc.args));
    const actual = userFn(...clonedArgs);
    const ms = performance.now() - t0;
    totalMs += ms;
    console.log = origLog;
    const passed = isEqual(actual, tc.expected);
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
      error: String(err.stack || err),
    });
  }
}

console.log(JSON.stringify({
  status: allPassed ? "Accepted" : "Wrong Answer",
  runtime_ms: Number(totalMs.toFixed(2)),
  results,
  error: null,
}));
"""
    with tempfile.TemporaryDirectory() as tmpdir:
        payload_path = os.path.join(tmpdir, "payload.json")
        runner_path = os.path.join(tmpdir, "runner.js")
        with open(payload_path, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "code": data.code,
                    "function_name": data.function_name,
                    "test_cases": [tc.model_dump() for tc in data.test_cases],
                    "unordered": data.unordered,
                },
                f,
            )
        with open(runner_path, "w", encoding="utf-8") as f:
            f.write(runner_js)
        try:
            proc = subprocess.run(
                [node_bin, runner_path, payload_path],
                capture_output=True,
                text=True,
                timeout=4,
                cwd=tmpdir,
            )
        except subprocess.TimeoutExpired:
            return {
                "status": "Time Limit Exceeded",
                "runtime_ms": 4000.0,
                "results": [],
                "error": "Execution timed out after 4 seconds.",
            }
        try:
            return json.loads(proc.stdout.strip().splitlines()[-1])
        except Exception:
            return {
                "status": "Runtime Error",
                "runtime_ms": 0.0,
                "results": [],
                "error": proc.stderr.strip() or proc.stdout.strip() or "Execution failed.",
            }


@router.post("/execute")
def execute_code(data: WorkspaceExecuteRequest) -> dict:
    lang = data.language.strip().lower()
    if lang == "python":
        return _execute_python(data)
    if lang == "javascript":
        return _execute_node(data)
    raise HTTPException(
        status_code=400,
        detail=f"Direct local execution is supported for Python and JavaScript. Use Submit with AI Judge for {data.language}.",
    )


@router.post("/resume-problems")
def get_resume_problems(data: WorkspaceResumeProblemsRequest) -> dict:
    resume_text = ""
    field = data.field
    skills = list(data.skills)
    questions = list(data.questions)

    if data.resume_id is not None:
        db = SessionLocal()
        try:
            resume = db.query(Resume).filter(Resume.id == data.resume_id).first()
            if resume:
                resume_text = resume.extracted_text or ""
                if not questions:
                    q_rows = (
                        db.query(InterviewQuestion)
                        .filter(InterviewQuestion.resume_id == data.resume_id)
                        .order_by(InterviewQuestion.id.asc())
                        .all()
                    )
                    questions = [q.question for q in q_rows if q.question]
                if not skills:
                    s_rows = db.query(Skill).filter(Skill.resume_id == data.resume_id).all()
                    skills = [s.skill_name for s in s_rows if s.skill_name]
                if not field and resume.result_json:
                    try:
                        parsed = json.loads(resume.result_json)
                        if isinstance(parsed, dict) and isinstance(parsed.get("field"), str):
                            field = parsed["field"]
                    except json.JSONDecodeError:
                        pass
        finally:
            db.close()

    if not field and resume_text:
        field = detect_resume_field(resume_text)
    if not skills and resume_text:
        skills = extract_skills(resume_text)

    problems = generate_workspace_resume_problems(
        resume_text=resume_text,
        field=field,
        skills=skills,
        questions=questions,
        count=data.count,
        existing_titles=data.existing_titles,
    )

    return {
        "field": field,
        "skills": skills,
        "problems": problems,
    }
