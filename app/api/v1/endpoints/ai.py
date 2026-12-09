import re
from fastapi import APIRouter
from app.models.schemas import ChatRequest
from app.services.interview_service import InterviewService

router = APIRouter()

STOP_WORDS = {
    "what", "when", "where", "which", "with", "would", "could", "should", "there",
    "their", "about", "explain", "describe", "between", "using", "your", "this",
    "that", "from", "have", "into", "they", "them", "these", "those", "candidate",
    "question", "answer", "how", "why", "can", "you", "the", "and", "for", "are",
    "work", "works", "role", "risk", "risks", "impact", "benefit", "benefits",
}


def _evaluate_answer_locally(question: str, answer: str, field: str = "General") -> str:
    clean_answer = answer.strip()
    words = re.findall(r"\b[\w']+\b", clean_answer)
    word_count = len(words)
    ans_lower = clean_answer.lower()

    q_terms = []
    for raw_t in re.findall(r"[a-zA-Z0-9_+#.-]{3,}", question.lower()):
        cleaned_t = raw_t.strip(".,!?;:")
        if len(cleaned_t) >= 3 and cleaned_t not in STOP_WORDS and cleaned_t not in q_terms:
            q_terms.append(cleaned_t)
    matched_terms = [t for t in q_terms if t in ans_lower]
    missing_terms = [t for t in q_terms if t not in ans_lower][:4]

    has_example = bool(re.search(r"\b(for example|e\.g\.|such as|like |in my project|for instance|when i)\b", ans_lower))
    has_tradeoff = bool(re.search(r"\b(however|although|trade-?off|downside|risk|careful|overhead|limit|performance|consistency|unless|instead)\b", ans_lower))
    has_metric = bool(re.search(r"(\b\d+(?:\.\d+)?\s*%|\b\d+x\b|\b\d+\s*(?:ms|s|users|rows|requests|seconds|hours)\b)", ans_lower))

    score = 4
    if word_count >= 25:
        score += 1
    if word_count >= 45:
        score += 1
    if matched_terms:
        score += min(2, max(1, len(matched_terms)))
    if has_example or has_tradeoff:
        score += 1
    if has_metric:
        score += 1
    score = max(3, min(9, score))

    strengths: list[str] = []
    if matched_terms:
        strengths.append(f"Directly addressed core question concepts ({', '.join(matched_terms[:4])}).")
    if word_count >= 35:
        strengths.append(f"Concise and readable length ({word_count} words) with clear terminology.")
    else:
        strengths.append("Clear direct explanation of the fundamental concept.")
    if has_example:
        strengths.append("Included concrete supporting examples to ground your explanation.")

    improvements: list[str] = []
    if not has_tradeoff:
        improvements.append(
            "Mention a real-world trade-off or caveat (e.g., unintended side effects, locking/performance cost, or edge cases)."
        )
    if not has_example:
        improvements.append(
            "Add one brief concrete example from a project you built or a realistic production scenario."
        )
    if not has_metric:
        improvements.append(
            "Where relevant, tie the choice to measurable impact (e.g., query latency, data integrity, or user impact)."
        )
    if missing_terms:
        improvements.append(f"Consider explicitly touching on: {', '.join(missing_terms)}.")

    closing = (
        f"In production ({field}), I choose this approach intentionally after weighing data safety, maintainability, "
        "and edge-case behavior rather than applying it by default."
    )

    return (
        f"1. Score: {score}/10\n"
        f"2. What Worked Well:\n- " + "\n- ".join(strengths) + "\n"
        f"3. Missing Details to Reach 9–10/10:\n- " + "\n- ".join(improvements[:3]) + "\n"
        f"4. Stronger Closing Line:\n\"{closing}\""
    )


def _build_contextual_fallback(message: str) -> str:
    eval_match = re.search(
        r'Question:\s*"([^"]+)"[\s\S]*?Candidate Answer:\s*"([\s\S]*?)"(?:\n\nRespond with|$)',
        message,
    )
    field_match = re.search(r"Candidate Field:\s*(.+)", message)
    field = field_match.group(1).strip() if field_match else "General"

    if eval_match:
        return _evaluate_answer_locally(
            question=eval_match.group(1),
            answer=eval_match.group(2),
            field=field,
        )

    msg_lower = message.lower().strip()
    if re.match(r"^(hi+|hello+|hey+|good\s+(morning|afternoon|evening)|greetings)[\s!.,?]*$", msg_lower):
        return (
            "Hi! I'm your Interview Coach. Share your draft answer for any syllabus question, "
            "ask me to explain a technical or business concept, or click 'Score my answer depth' or 'Model STAR Answer' below to get started."
        )
    if any(k in msg_lower for k in ("star", "model answer", "90-second")):
        return (
            "**STAR Interview Framework (60–90s Guide):**\n"
            "- **Situation (15%):** Set the concise context—project, team size, and core problem.\n"
            "- **Task (15%):** Define your exact responsibility or metric target.\n"
            "- **Action (50%):** Walk through the technical/business steps *you* executed and why you picked that approach over alternatives.\n"
            "- **Result (20%):** Share concrete impact (latency reduced, bugs cut, revenue/conversion improved, or key lesson learned)."
        )
    if any(k in msg_lower for k in ("sql", "database", "mysql", "postgres", "foreign key", "query", "index")):
        return (
            "1. Core Answer Structure: Define the database mechanism clearly, explain how it protects data integrity or query speed, "
            "and contrast two options (e.g., ON DELETE CASCADE vs ON DELETE RESTRICT, or B-Tree index write cost vs read speed).\n"
            "2. Real Example: Mention an actual schema table relationship or slow query you fixed.\n"
            "3. Senior Takeaway: Highlight safety in production (backups, soft deletes, indexing foreign keys)."
        )
    if any(k in msg_lower for k in ("react", "node", "api", "python", "system", "architecture", "frontend", "backend")):
        return (
            "1. Direct Definition: State what it does and why teams use it in one sentence.\n"
            "2. How It Works + Trade-off: Explain the internal mechanism briefly and one common pitfall to avoid.\n"
            "3. Project Proof: Connect it to a specific feature, bug fix, or latency improvement from your resume."
        )
    return (
        "Structure your answer using STAR (Situation -> Task -> Action -> Result): keep context under 20% of your answer, "
        "spend 60% on the exact technical or business decisions YOU took, and finish with a measurable result or lesson learned."
    )


@router.post("/chat")
def chat(data: ChatRequest):
    try:
        service = InterviewService()
        result = service.process_chat(data.message)
        if result and isinstance(result.get("reply"), str) and result["reply"].strip():
            return result
    except Exception as e:
        print("Chat LLM Error:", e)

    return {"reply": _build_contextual_fallback(data.message)}
