import json
import re

from app.services.llm_provider import LLMProvider

# Curated skill-grounded executable coding problems for offline / instant fallback
SKILL_CODING_PROBLEMS: list[dict] = [
    {
        "match_skills": ["react", "javascript", "typescript", "frontend", "html", "css"],
        "slug": "deduplicate-skill-tags",
        "title": "Resume Skill Tag Deduplicator",
        "difficulty": "Easy",
        "topics": ["Array", "Hash Table", "String"],
        "acceptance": "71.4%",
        "description": (
            "Your resume parser extracts raw skill tags that may contain duplicates with inconsistent casing "
            "and extra whitespace (e.g., `\" React \"`, `\"react\"`, `\"SQL\"`).\n\n"
            "Given an array of strings `tags`, return a new array containing unique tags normalized with `.trim()` "
            "preserving the **first-seen** casing and original order."
        ),
        "examples": [
            {
                "input": 'tags = [" React ", "Python", "react", "SQL", " python "]',
                "output": '["React", "Python", "SQL"]',
                "explanation": '"react" and " python " are duplicates of earlier tags after trimming and lowercasing.',
            }
        ],
        "constraints": ["0 <= tags.length <= 10^4", "1 <= tags[i].length <= 100"],
        "hints": [
            "Maintain a Set of lowercase trimmed tags you have already seen.",
            "Append the trimmed original string only when its lowercase version is not yet in the Set.",
        ],
        "editorial": {
            "approach": "Iterate through tags once, trim each string, check seen.has(trimmed.toLowerCase()), and preserve first occurrence.",
            "timeComplexity": "O(n * m)",
            "spaceComplexity": "O(n * m)",
        },
        "functionName": "deduplicateTags",
        "paramNames": ["tags"],
        "starterCode": {
            "javascript": 'function deduplicateTags(tags) {\n  const seen = new Set();\n  const result = [];\n  for (const raw of tags) {\n    const clean = raw.trim();\n    const key = clean.toLowerCase();\n    if (clean && !seen.has(key)) {\n      seen.add(key);\n      result.push(clean);\n    }\n  }\n  return result;\n}\n',
            "python": 'class Solution:\n    def deduplicateTags(self, tags: list[str]) -> list[str]:\n        seen = set()\n        result = []\n        for raw in tags:\n            clean = raw.strip()\n            key = clean.lower()\n            if clean and key not in seen:\n                seen.add(key)\n                result.append(clean)\n        return result\n',
            "typescript": 'function deduplicateTags(tags: string[]): string[] {\n  const seen = new Set<string>();\n  const result: string[] = [];\n  for (const raw of tags) {\n    const clean = raw.trim();\n    const key = clean.toLowerCase();\n    if (clean && !seen.has(key)) {\n      seen.add(key);\n      result.push(clean);\n    }\n  }\n  return result;\n}\n',
            "java": 'class Solution {\n    public List<String> deduplicateTags(String[] tags) {\n        Set<String> seen = new HashSet<>();\n        List<String> res = new ArrayList<>();\n        for (String raw : tags) {\n            String clean = raw.trim();\n            String key = clean.toLowerCase();\n            if (!clean.isEmpty() && seen.add(key)) res.add(clean);\n        }\n        return res;\n    }\n}\n',
            "cpp": 'class Solution {\npublic:\n    vector<string> deduplicateTags(vector<string>& tags) {\n        return {};\n    }\n};\n',
        },
        "sampleTestCases": [
            {"args": [[" React ", "Python", "react", "SQL", " python "]], "expected": ["React", "Python", "SQL"]},
            {"args": [["Node.js", "node.js", "Docker"]], "expected": ["Node.js", "Docker"]},
        ],
        "hiddenTestCases": [
            {"args": [[" React ", "Python", "react", "SQL", " python "]], "expected": ["React", "Python", "SQL"]},
            {"args": [["Node.js", "node.js", "Docker"]], "expected": ["Node.js", "Docker"]},
            {"args": [["", "   ", "Go"]], "expected": ["Go"]},
            {"args": [[]], "expected": []},
        ],
    },
    {
        "match_skills": ["fastapi", "node.js", "express", "rest api", "backend", "api", "python"],
        "slug": "api-rate-limiter-window",
        "title": "Sliding Window API Rate Limiter",
        "difficulty": "Medium",
        "topics": ["Queue", "Sliding Window", "System Design"],
        "acceptance": "52.8%",
        "description": (
            "You are building a rate limiter for a backend API endpoint. Given an array of non-decreasing integer "
            "timestamps `timestamps` (in seconds), an integer `windowSize`, and an integer `limit`, determine for each "
            "request whether it is allowed (`true`) or rate-limited (`false`).\n\n"
            "A request at time `t` is allowed if the number of **allowed** requests in the inclusive interval "
            "`[t - windowSize + 1, t]` (before adding `t`) is strictly less than `limit`."
        ),
        "examples": [
            {
                "input": "timestamps = [1, 2, 3, 4, 10], windowSize = 5, limit = 2",
                "output": "[true, true, false, false, true]",
                "explanation": "At t=1 and t=2 requests pass. At t=3 and t=4, 2 requests are already in [t-4, t]. At t=10, window is [6, 10] which is empty.",
            }
        ],
        "constraints": ["0 <= timestamps.length <= 10^4", "1 <= windowSize, limit <= 10^4", "timestamps is sorted non-decreasingly"],
        "hints": [
            "Keep a queue/array of timestamps of accepted requests only.",
            "Before checking the limit at timestamp t, evict accepted timestamps older than t - windowSize + 1.",
        ],
        "editorial": {
            "approach": "Use a sliding window pointer/queue of allowed timestamps. Evict elements < t - windowSize + 1, then check queue length < limit.",
            "timeComplexity": "O(n)",
            "spaceComplexity": "O(limit)",
        },
        "functionName": "rateLimit",
        "paramNames": ["timestamps", "windowSize", "limit"],
        "starterCode": {
            "javascript": "function rateLimit(timestamps, windowSize, limit) {\n  // Write your solution here\n  return [];\n}\n",
            "python": "class Solution:\n    def rateLimit(self, timestamps: list[int], windowSize: int, limit: int) -> list[bool]:\n        return []\n",
            "typescript": "function rateLimit(timestamps: number[], windowSize: number, limit: number): boolean[] {\n  return [];\n}\n",
            "java": "class Solution {\n    public boolean[] rateLimit(int[] timestamps, int windowSize, int limit) {\n        return new boolean[]{};\n    }\n}\n",
            "cpp": "class Solution {\npublic:\n    vector<bool> rateLimit(vector<int>& timestamps, int windowSize, int limit) {\n        return {};\n    }\n};\n",
        },
        "sampleTestCases": [
            {"args": [[1, 2, 3, 4, 10], 5, 2], "expected": [True, True, False, False, True]},
            {"args": [[1, 1, 1], 1, 2], "expected": [True, True, False]},
        ],
        "hiddenTestCases": [
            {"args": [[1, 2, 3, 4, 10], 5, 2], "expected": [True, True, False, False, True]},
            {"args": [[1, 1, 1], 1, 2], "expected": [True, True, False]},
            {"args": [[], 5, 3], "expected": []},
            {"args": [[1, 5, 6, 10], 5, 1], "expected": [True, False, True, False]},
        ],
    },
    {
        "match_skills": ["mysql", "postgresql", "sql", "mongodb", "database", "redis"],
        "slug": "query-cache-lru-hits",
        "title": "Database Query Cache Simulator (LRU)",
        "difficulty": "Medium",
        "topics": ["Hash Table", "Cache Design", "Database"],
        "acceptance": "48.1%",
        "description": (
            "To reduce load on a primary SQL database, you place an in-memory **LRU (Least Recently Used)** cache "
            "with maximum `capacity` in front of it.\n\n"
            "Given `capacity` and an integer array `queryIds` representing incoming query IDs in order, return the "
            "total number of **cache hits** (queries already present in the cache when requested). Accessing a cached "
            "ID refreshes it as most recently used; missing IDs are inserted and evict the least recently used ID if full."
        ),
        "examples": [
            {
                "input": "capacity = 2, queryIds = [1, 2, 1, 2, 3, 2]",
                "output": "3",
                "explanation": "Cache hits occur on the second 1, second 2, and final 2 (3 total hits).",
            }
        ],
        "constraints": ["0 <= capacity <= 1000", "0 <= queryIds.length <= 10^4"],
        "hints": [
            "In JavaScript, Map preserves insertion order; deleting and re-inserting refreshes recency in O(1).",
            "In Python, collections.OrderedDict supports move_to_end() and popitem(last=False) in O(1).",
        ],
        "editorial": {
            "approach": "Use an ordered map (Map in JS / OrderedDict in Python). On hit, refresh position and increment hits. On miss, insert and evict oldest if size > capacity.",
            "timeComplexity": "O(n)",
            "spaceComplexity": "O(capacity)",
        },
        "functionName": "countCacheHits",
        "paramNames": ["capacity", "queryIds"],
        "starterCode": {
            "javascript": "function countCacheHits(capacity, queryIds) {\n  // Write your solution here\n  return 0;\n}\n",
            "python": "class Solution:\n    def countCacheHits(self, capacity: int, queryIds: list[int]) -> int:\n        return 0\n",
            "typescript": "function countCacheHits(capacity: number, queryIds: number[]): number {\n  return 0;\n}\n",
            "java": "class Solution {\n    public int countCacheHits(int capacity, int[] queryIds) {\n        return 0;\n    }\n}\n",
            "cpp": "class Solution {\npublic:\n    int countCacheHits(int capacity, vector<int>& queryIds) {\n        return 0;\n    }\n};\n",
        },
        "sampleTestCases": [
            {"args": [2, [1, 2, 1, 2, 3, 2]], "expected": 3},
            {"args": [1, [1, 1, 2, 2]], "expected": 2},
        ],
        "hiddenTestCases": [
            {"args": [2, [1, 2, 1, 2, 3, 2]], "expected": 3},
            {"args": [1, [1, 1, 2, 2]], "expected": 2},
            {"args": [0, [1, 2, 3]], "expected": 0},
            {"args": [3, [1, 2, 3, 4, 1, 2]], "expected": 0},
        ],
    },
    {
        "match_skills": ["mysql", "postgresql", "sql", "database"],
        "slug": "foreign-key-dependency-order",
        "title": "Database Migration Dependency Order",
        "difficulty": "Medium",
        "topics": ["Graph", "Topological Sort", "Database"],
        "acceptance": "55.3%",
        "description": (
            "When creating relational tables with foreign key constraints in SQL, referenced parent tables must be "
            "created before child tables.\n\n"
            "Given `n` tables labeled `0` to `n - 1` and a list `deps` where `[child, parent]` means `child` has a "
            "foreign key referencing `parent`, return `true` if a valid migration order exists (no cyclic foreign keys), "
            "or `false` if there is a circular dependency."
        ),
        "examples": [
            {
                "input": "n = 3, deps = [[1, 0], [2, 1]]",
                "output": "true",
                "explanation": "Tables can be migrated in order 0 -> 1 -> 2.",
            },
            {
                "input": "n = 2, deps = [[0, 1], [1, 0]]",
                "output": "false",
                "explanation": "Circular foreign key reference between table 0 and table 1.",
            },
        ],
        "constraints": ["1 <= n <= 2000", "0 <= deps.length <= 5000"],
        "hints": [
            "Model tables as nodes and foreign-key dependencies as directed edges parent -> child.",
            "Use Kahn's algorithm (BFS with in-degrees) or DFS 3-color cycle detection.",
        ],
        "editorial": {
            "approach": "Build an adjacency list parent -> child and track in-degrees. Repeatedly pop 0-in-degree nodes; if all n nodes are visited, no cycle exists.",
            "timeComplexity": "O(V + E)",
            "spaceComplexity": "O(V + E)",
        },
        "functionName": "canMigrateTables",
        "paramNames": ["n", "deps"],
        "starterCode": {
            "javascript": "function canMigrateTables(n, deps) {\n  // Write your solution here\n  return false;\n}\n",
            "python": "class Solution:\n    def canMigrateTables(self, n: int, deps: list[list[int]]) -> bool:\n        return False\n",
            "typescript": "function canMigrateTables(n: number, deps: number[][]): boolean {\n  return false;\n}\n",
            "java": "class Solution {\n    public boolean canMigrateTables(int n, int[][] deps) {\n        return false;\n    }\n}\n",
            "cpp": "class Solution {\npublic:\n    bool canMigrateTables(int n, vector<vector<int>>& deps) {\n        return false;\n    }\n};\n",
        },
        "sampleTestCases": [
            {"args": [3, [[1, 0], [2, 1]]], "expected": True},
            {"args": [2, [[0, 1], [1, 0]]], "expected": False},
        ],
        "hiddenTestCases": [
            {"args": [3, [[1, 0], [2, 1]]], "expected": True},
            {"args": [2, [[0, 1], [1, 0]]], "expected": False},
            {"args": [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], "expected": True},
            {"args": [1, []], "expected": True},
        ],
    },
    {
        "match_skills": ["docker", "aws", "git", "devops", "python", "java", "node.js"],
        "slug": "log-error-spike-window",
        "title": "Production Log Error Spike Detector",
        "difficulty": "Easy",
        "topics": ["Array", "Sliding Window"],
        "acceptance": "64.0%",
        "description": (
            "Your production monitoring pipeline records error counts per minute in an integer array `errors`.\n\n"
            "Given `errors` and an integer `k`, find the **maximum total errors** observed in any contiguous window "
            "of `k` minutes. Return `0` if `errors.length < k`."
        ),
        "examples": [
            {
                "input": "errors = [2, 1, 5, 1, 3, 2], k = 3",
                "output": "9",
                "explanation": "Subarray [5, 1, 3] has the highest sum = 9.",
            }
        ],
        "constraints": ["0 <= errors.length <= 10^5", "1 <= k <= 10^5"],
        "hints": ["Compute the sum of the first k elements, then slide the window by adding errors[i] and subtracting errors[i - k]."],
        "editorial": {
            "approach": "Fixed-size sliding window in O(n) time and O(1) space.",
            "timeComplexity": "O(n)",
            "spaceComplexity": "O(1)",
        },
        "functionName": "maxErrorSpike",
        "paramNames": ["errors", "k"],
        "starterCode": {
            "javascript": "function maxErrorSpike(errors, k) {\n  // Write your solution here\n  return 0;\n}\n",
            "python": "class Solution:\n    def maxErrorSpike(self, errors: list[int], k: int) -> int:\n        return 0\n",
            "typescript": "function maxErrorSpike(errors: number[], k: number): number {\n  return 0;\n}\n",
            "java": "class Solution {\n    public int maxErrorSpike(int[] errors, int k) {\n        return 0;\n    }\n}\n",
            "cpp": "class Solution {\npublic:\n    int maxErrorSpike(vector<int>& errors, int k) {\n        return 0;\n    }\n};\n",
        },
        "sampleTestCases": [
            {"args": [[2, 1, 5, 1, 3, 2], 3], "expected": 9},
            {"args": [[2, 3, 4, 1, 5], 2], "expected": 7},
        ],
        "hiddenTestCases": [
            {"args": [[2, 1, 5, 1, 3, 2], 3], "expected": 9},
            {"args": [[2, 3, 4, 1, 5], 2], "expected": 7},
            {"args": [[1, 2], 5], "expected": 0},
        ],
    },
]


def _extract_json_block(raw: str) -> dict | None:
    text = raw.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence:
        text = fence.group(1).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        try:
            parsed = json.loads(text[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            return None
    return None


def _is_technical_profile(field: str, skills: list[str], resume_text: str) -> bool:
    tech_cues = {
        "react", "next.js", "node.js", "express", "javascript", "typescript",
        "python", "fastapi", "django", "flask", "java", "spring boot",
        "postgresql", "mysql", "mongodb", "redis", "docker", "aws",
        "c", "c++", "sql", "bca", "mca", "software", "computer", "developer",
        "full stack", "backend", "frontend", "data structures", "rest api",
    }
    combined = f"{field} {' '.join(skills)} {resume_text[:1500]}".lower()
    return any(cue in combined for cue in tech_cues)


def build_case_problem_from_question(
    idx: int,
    question: str,
    skills: list[str],
    field: str,
) -> dict:
    """Wrap any resume-generated interview question into the LeetCode-style problem schema."""
    short_title = question.strip().rstrip("?.")
    if len(short_title) > 64:
        short_title = short_title[:61].rstrip() + "..."

    q_lower = question.lower()
    difficulty = "Hard" if any(k in q_lower for k in ["architect", "scale", "distributed", "strategy", "valuation"]) else (
        "Medium" if idx % 2 == 1 else "Easy"
    )
    matched_topics = [s for s in skills if s.lower() in q_lower][:3]
    if not matched_topics:
        matched_topics = skills[:2] if skills else ([field] if field else ["Resume Challenge"])

    return {
        "id": 1000 + idx,
        "slug": f"resume-q-{idx + 1}",
        "kind": "case",
        "title": f"{idx + 1}. {short_title}",
        "difficulty": difficulty,
        "topics": matched_topics,
        "acceptance": "Resume-Grounded",
        "description": (
            f"{question}\n\n"
            "Draft a clear, structured, interview-ready response grounded in your actual resume projects, coursework, or experience."
        ),
        "examples": [
            {
                "input": f"Context: {field or 'Candidate Resume'} ({', '.join(matched_topics)})",
                "output": "Structured answer with clear explanation, concrete example from your resume, and measurable impact.",
                "explanation": "Strong answers avoid generic textbook definitions and tie directly to work you have done.",
            }
        ],
        "constraints": [
            "Directly address the core question accurately",
            "Include a real project, internship, or practical example from your resume",
            "Explain trade-offs, edge cases, or measurable outcomes clearly",
        ],
        "hints": [
            "Use the STAR structure (Situation, Task, Action, Result) or Concept -> Real Example -> Trade-offs.",
            "Keep your explanation concise enough to deliver comfortably in 60-90 seconds.",
        ],
        "editorial": {
            "approach": "Open with a crisp 1-sentence direct answer, connect it to a concrete project/experience from your resume, and finish with trade-offs or quantified results.",
            "timeComplexity": "60-90s delivery",
            "spaceComplexity": "STAR / Rubric aligned",
        },
        "functionName": "answer",
        "paramNames": ["rubric_check"],
        "starterCode": {
            "javascript": f"// Question: {question}\n\nSituation / Context:\n\nTask / Goal:\n\nAction / Key Details:\n\nResult / Impact:\n",
            "python": f"# Question: {question}\n\nSituation / Context:\n\nTask / Goal:\n\nAction / Key Details:\n\nResult / Impact:\n",
            "typescript": f"// Question: {question}\n\n",
            "java": f"// Question: {question}\n\n",
            "cpp": f"// Question: {question}\n\n",
        },
        "sampleTestCases": [
            {"args": ["Core Concept Accuracy"], "expected": "Accurate & domain-relevant explanation"},
            {"args": ["Resume Context & Example"], "expected": "Grounded in your project or experience"},
            {"args": ["Clarity & Structure (STAR)"], "expected": "Concise, structured, and actionable"},
        ],
        "hiddenTestCases": [
            {"args": ["Core Concept Accuracy"], "expected": "Accurate & domain-relevant explanation"},
            {"args": ["Resume Context & Example"], "expected": "Grounded in your project or experience"},
            {"args": ["Clarity & Structure (STAR)"], "expected": "Concise, structured, and actionable"},
        ],
    }


def _offline_resume_problems(
    resume_text: str,
    field: str,
    skills: list[str],
    questions: list[str],
    count: int,
    existing_titles: set[str],
) -> list[dict]:
    results: list[dict] = []
    lowered_skills = {s.lower() for s in skills}
    lowered_text = resume_text.lower()
    is_tech = _is_technical_profile(field, skills, resume_text)

    if is_tech:
        # Pick skill-matched executable coding problems first
        scored: list[tuple[int, dict]] = []
        for idx, prob in enumerate(SKILL_CODING_PROBLEMS):
            if prob["title"].lower() in existing_titles:
                continue
            score = sum(
                1
                for m in prob["match_skills"]
                if m in lowered_skills or m in lowered_text
            )
            scored.append((score, {**prob, "id": 500 + idx, "kind": "coding"}))
        scored.sort(key=lambda item: item[0], reverse=True)
        for _, prob in scored:
            if len(results) >= count:
                break
            clean_prob = {k: v for k, v in prob.items() if k != "match_skills"}
            results.append(clean_prob)

    # Fill remaining slots from the candidate's actual resume questions
    for idx, q in enumerate(questions):
        if len(results) >= count:
            break
        wrapped = build_case_problem_from_question(idx, q, skills, field)
        if wrapped["title"].lower() not in existing_titles:
            results.append(wrapped)

    return results[:count]


def generate_workspace_resume_problems(
    resume_text: str,
    field: str,
    skills: list[str],
    questions: list[str],
    count: int = 6,
    existing_titles: list[str] | None = None,
) -> list[dict]:
    existing_set = {t.strip().lower() for t in (existing_titles or []) if t.strip()}
    is_tech = _is_technical_profile(field, skills, resume_text)

    if is_tech:
        prompt = f"""You are creating LeetCode-style coding interview problems tailored specifically to this candidate's uploaded resume.

Candidate Field: {field or 'Software / Technical'}
Candidate Skills: {', '.join(skills) if skills else 'General Programming'}
Sample Resume Questions: {json.dumps(questions[:6])}
Already Used Titles (do NOT repeat): {json.dumps(list(existing_set))}

Generate {count} practical, LeetCode-style coding problems grounded in the candidate's actual skills, projects, and domain.
Every coding problem MUST have deterministic JSON-serializable test cases (`args` as a list of arguments and `expected` as the exact JSON return value) and working starter function signatures in both JavaScript (`function fnName(...)`) and Python (`class Solution:\\n    def fnName(self, ...):`).

Return ONLY valid JSON:
{{
  "problems": [
    {{
      "title": "1. Short Resume-Grounded Problem Title",
      "difficulty": "Easy" | "Medium" | "Hard",
      "topics": ["Topic1", "Topic2"],
      "description": "Clear LeetCode-style problem statement referencing the resume domain.",
      "examples": [{{"input": "param = ...", "output": "...", "explanation": "..."}}],
      "constraints": ["1 <= n <= 10^4"],
      "hints": ["Hint 1", "Hint 2"],
      "editorial": {{
        "approach": "Concise optimal solution explanation.",
        "timeComplexity": "O(n)",
        "spaceComplexity": "O(n)"
      }},
      "functionName": "camelCaseName",
      "paramNames": ["param1"],
      "unordered": false,
      "starterCode": {{
        "javascript": "function camelCaseName(param1) {{\\n  // Write your solution here\\n  return null;\\n}}\\n",
        "python": "class Solution:\\n    def camelCaseName(self, param1):\\n        return None\\n",
        "typescript": "function camelCaseName(param1: any): any {{\\n  return null;\\n}}\\n",
        "java": "class Solution {{\\n    // Implement camelCaseName\\n}}\\n",
        "cpp": "class Solution {{\\npublic:\\n    // Implement camelCaseName\\n}};\\n"
      }},
      "sampleTestCases": [{{"args": [...], "expected": ...}}, {{"args": [...], "expected": ...}}],
      "hiddenTestCases": [{{"args": [...], "expected": ...}}, {{"args": [...], "expected": ...}}, {{"args": [...], "expected": ...}}]
    }}
  ]
}}

Resume Excerpt:
{resume_text[:8000]}
"""
        try:
            raw = LLMProvider.generate(prompt)
            payload = _extract_json_block(raw)
            if payload and isinstance(payload.get("problems"), list):
                valid: list[dict] = []
                for idx, item in enumerate(payload["problems"]):
                    if not isinstance(item, dict):
                        continue
                    title = str(item.get("title", "")).strip()
                    fn_name = str(item.get("functionName", "")).strip()
                    starter = item.get("starterCode")
                    samples = item.get("sampleTestCases")
                    hidden = item.get("hiddenTestCases")
                    if (
                        not title
                        or title.lower() in existing_set
                        or not fn_name
                        or not isinstance(starter, dict)
                        or not starter.get("javascript")
                        or not starter.get("python")
                        or not isinstance(samples, list)
                        or len(samples) == 0
                    ):
                        continue
                    existing_set.add(title.lower())
                    valid.append({
                        "id": 700 + len(existing_set) + idx,
                        "slug": re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-"),
                        "kind": "coding",
                        "title": title,
                        "difficulty": item.get("difficulty") if item.get("difficulty") in ("Easy", "Medium", "Hard") else "Medium",
                        "topics": item.get("topics") if isinstance(item.get("topics"), list) else (skills[:3] or ["Resume"]),
                        "acceptance": "Resume-Grounded",
                        "description": str(item.get("description", "")),
                        "examples": item.get("examples") if isinstance(item.get("examples"), list) else [],
                        "constraints": item.get("constraints") if isinstance(item.get("constraints"), list) else [],
                        "hints": item.get("hints") if isinstance(item.get("hints"), list) else [],
                        "editorial": item.get("editorial") if isinstance(item.get("editorial"), dict) else {
                            "approach": "Analyze constraints and optimize time/space complexity.",
                            "timeComplexity": "O(n)",
                            "spaceComplexity": "O(n)",
                        },
                        "functionName": fn_name,
                        "paramNames": item.get("paramNames") if isinstance(item.get("paramNames"), list) else ["input"],
                        "unordered": bool(item.get("unordered", False)),
                        "starterCode": {
                            "javascript": str(starter.get("javascript", "")),
                            "python": str(starter.get("python", "")),
                            "typescript": str(starter.get("typescript") or starter.get("javascript", "")),
                            "java": str(starter.get("java", "// Implement solution")),
                            "cpp": str(starter.get("cpp", "// Implement solution")),
                        },
                        "sampleTestCases": samples,
                        "hiddenTestCases": hidden if isinstance(hidden, list) and len(hidden) > 0 else samples,
                    })
                if valid:
                    if len(valid) < count:
                        valid.extend(
                            _offline_resume_problems(
                                resume_text, field, skills, questions, count - len(valid), existing_set
                            )
                        )
                    return valid[:count]
        except Exception as e:
            print("LLM Workspace Resume Problem Error:", e)

    return _offline_resume_problems(
        resume_text=resume_text,
        field=field,
        skills=skills,
        questions=questions,
        count=count,
        existing_titles=existing_set,
    )
