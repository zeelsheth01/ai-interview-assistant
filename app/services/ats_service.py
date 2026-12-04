import json
import re

from app.services.llm_provider import LLMProvider
from app.services.resume_question_service import detect_resume_field, extract_skills

ACTION_VERBS = {
    "built", "developed", "designed", "implemented", "architected", "led", "managed",
    "optimized", "improved", "reduced", "increased", "launched", "created", "automated",
    "analyzed", "streamlined", "delivered", "spearheaded", "collaborated", "executed",
    "engineered", "deployed", "scaled", "resolved", "coordinated", "generated",
}

FIELD_RECOMMENDED_KEYWORDS: dict[str, list[str]] = {
    "MBA / Management": ["KPI", "ROI", "Stakeholder Management", "P&L", "Strategy", "Cross-functional", "Go-to-Market"],
    "BBA / Business Administration": ["Market Research", "Operations", "Excel", "Project Management", "Business Analysis", "Presentation"],
    "Finance & Accounting": ["Financial Modeling", "Valuation", "DCF", "Variance Analysis", "Excel", "Balance Sheet", "Auditing", "Forecasting"],
    "Marketing & Sales": ["SEO", "Campaign Management", "ROI", "Conversion Rate", "CRM", "Lead Generation", "Google Analytics", "CAC"],
    "Human Resources (HR)": ["Talent Acquisition", "Onboarding", "HRIS", "Employee Engagement", "Performance Appraisal", "Payroll"],
    "Operations & Supply Chain": ["Supply Chain", "Lean", "Six Sigma", "Inventory Management", "Procurement", "SLA", "Process Improvement"],
    "B.Tech / Engineering": ["CAD", "Testing", "Validation", "Root Cause Analysis", "System Design", "Optimization", "Documentation"],
    "Software & IT": ["Git", "REST API", "SQL", "Testing", "CI/CD", "System Design", "Docker", "Cloud"],
    "MCA / Computer Applications": ["SQL", "REST API", "Git", "Data Structures", "Testing", "System Design", "Cloud"],
    "BCA / Computer Applications": ["SQL", "Git", "REST API", "Data Structures", "HTML", "CSS", "JavaScript"],
    "Data & Analytics": ["SQL", "Python", "Power BI", "Tableau", "Statistics", "ETL", "Data Visualization"],
}


def _extract_json(raw: str) -> dict | None:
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


def analyze_resume_ats(resume_text: str, file_name: str = "resume.pdf", target_role: str = "") -> dict:
    clean_text = resume_text.strip()
    lowered = clean_text.lower()
    words = re.findall(r"\b[\w']+\b", clean_text)
    word_count = len(words)

    field = detect_resume_field(clean_text) if clean_text else "General / Multi-Disciplinary"
    skills_found = extract_skills(clean_text) if clean_text else []

    # 1. Contact & Parseability (max 20)
    has_email = bool(re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", clean_text))
    has_phone = bool(re.search(r"(\+?\d[\d\s\-()]{7,}\d)", clean_text))
    has_linkedin = "linkedin.com" in lowered
    has_portfolio = bool(re.search(r"(github\.com|portfolio|behance|kaggle|gitlab|https?://)", lowered))
    has_link = has_linkedin or has_portfolio

    char_count = len(clean_text)
    if char_count >= 1400:
        parse_pts = 5
    elif char_count >= 700:
        parse_pts = 4
    elif char_count >= 250:
        parse_pts = 3
    elif char_count > 50:
        parse_pts = 1
    else:
        parse_pts = 0

    contact_score = (
        (5 if has_email else 0)
        + (4 if has_phone else 0)
        + (3 if has_linkedin else 0)
        + (3 if has_portfolio else 0)
        + parse_pts
    )

    # 2. Section Completeness & Career Timeline (max 20)
    has_summary = bool(re.search(r"\b(summary|objective|profile|about me)\b", lowered))
    has_experience = bool(re.search(r"\b(experience|employment|internship|internships|work history)\b", lowered))
    has_projects = bool(re.search(r"\b(projects|project|academic projects|key projects)\b", lowered))
    has_education = bool(re.search(r"\b(education|academic|university|college|b\.tech|bba|mba|bca|mca|bachelor|master)\b", lowered))
    has_skills_sec = bool(re.search(r"\b(skills|technical skills|core competencies|expertise|tools)\b", lowered))
    has_dates = len(re.findall(r"\b(?:20\d{2}|19\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b", lowered)) >= 2

    section_score = (
        (3 if has_summary else 0)
        + (4 if has_experience else 0)
        + (4 if has_projects else 0)
        + (3 if has_education else 0)
        + (3 if has_skills_sec else 0)
        + (3 if has_dates else 0)
    )

    # 3. Keywords & Domain Fit (max 20) - continuous scale so resumes don't tie easily
    target_tokens = [t.strip().lower() for t in re.split(r"[\s,/|]+", target_role) if len(t.strip()) >= 2]
    target_matches = sum(1 for tok in target_tokens if tok in lowered) if target_tokens else 0

    skill_count = len(skills_found)
    skill_breadth_pts = min(12, round(skill_count * 0.75))

    recommended_pool = FIELD_RECOMMENDED_KEYWORDS.get(
        field, ["Project Management", "Communication", "Analytical Thinking", "Leadership", "Problem Solving"]
    )
    pool_hits = sum(1 for kw in recommended_pool if kw.lower() in lowered)
    domain_fit_pts = min(5, pool_hits)

    if target_tokens:
        ratio = target_matches / len(target_tokens)
        role_pts = round(ratio * 8)
        keyword_score = min(20, round(skill_breadth_pts * 0.75) + min(3, domain_fit_pts) + role_pts)
    else:
        bonus_depth = 3 if skill_count >= 16 else (2 if skill_count >= 11 else (1 if skill_count >= 6 else 0))
        keyword_score = min(20, skill_breadth_pts + domain_fit_pts + bonus_depth)

    # 4. Quantified Impact & Action Verbs (max 20)
    metrics_matches = re.findall(
        r"(\b\d+(?:\.\d+)?\s*%|\$\s*\d+|₹\s*\d+|\b\d+(?:\.\d+)?\s*(?:x|ms|s|hrs|hours|users|clients|projects|k|m|lakhs|crores)\b)",
        lowered,
    )
    metric_count = len(metrics_matches)
    verb_hits = sum(1 for v in ACTION_VERBS if re.search(r"\b" + v + r"\b", lowered))

    impact_score = min(12, round(metric_count * 2.5)) + min(8, verb_hits)

    # 5. Length, Conciseness & Formatting (max 20)
    bullet_lines = len(
        re.findall(r"(?m)^\s*(?:[\-\*\u2022\u25cf\u25aa\u25e6\u2023\uf0b7\uf0a7]|\d+\.)", clean_text)
    )
    if 420 <= word_count <= 720:
        length_score = 10
    elif 300 <= word_count < 420 or 720 < word_count <= 900:
        length_score = 8
    elif 180 <= word_count < 300 or 900 < word_count <= 1200:
        length_score = 5
    elif word_count > 50:
        length_score = 2
    else:
        length_score = 0

    bullet_pts = min(6, (bullet_lines + 1) // 2) if bullet_lines > 0 else 0
    first_person_hits = len(re.findall(r"\b(?:i|me|my|myself)\b", lowered))
    tone_pts = 4 if (word_count >= 150 and first_person_hits == 0) else (2 if first_person_hits <= 2 else 0)

    formatting_score = min(20, length_score + bullet_pts + tone_pts)

    total_score = max(0, min(100, contact_score + section_score + keyword_score + impact_score + formatting_score))
    points_to_90 = max(0, 90 - total_score)

    if total_score >= 90:
        grade = "Excellent — ATS Ready (90+)"
    elif total_score >= 75:
        grade = "Strong — Close to 90+"
    elif total_score >= 55:
        grade = "Moderate — Needs Optimization"
    else:
        grade = "Low — Needs Major Improvements"

    # Missing keywords tailored to field
    found_lower = {s.lower() for s in skills_found}
    missing_keywords = [kw for kw in recommended_pool if kw.lower() not in found_lower and kw.lower() not in lowered][:6]
    if target_tokens:
        for tok in target_tokens:
            if tok not in lowered and tok.title() not in missing_keywords:
                missing_keywords.insert(0, tok.upper() if len(tok) <= 4 else tok.title())
        missing_keywords = missing_keywords[:6]

    # Actionable recommendations to reach > 90
    recommendations: list[dict] = []

    if metric_count < 4:
        gain = min(12 - min(12, metric_count * 3), 9)
        recommendations.append({
            "priority": "High",
            "impact": f"+{max(4, gain)} pts",
            "title": "Add quantified metrics and measurable results",
            "detail": (
                f"Detected only {metric_count} quantified metric(s). Add numbers, percentages, time saved, "
                "revenue/traffic growth, or user scale to at least 4 bullet points (e.g., 'Reduced API latency by 35%' or 'Managed ₹5L campaign with 2.4x ROAS')."
            ),
        })

    if verb_hits < 6:
        recommendations.append({
            "priority": "High",
            "impact": "+4 pts",
            "title": "Start bullet points with strong action verbs",
            "detail": (
                "Begin every experience and project bullet with crisp action verbs like Built, Architected, Led, "
                "Optimized, Automated, Reduced, or Increased instead of passive phrases like 'Responsible for' or 'Worked on'."
            ),
        })

    if missing_keywords:
        recommendations.append({
            "priority": "High",
            "impact": "+6 pts",
            "title": f"Include missing high-value keywords for {target_role or field}",
            "detail": (
                f"Naturally weave relevant keywords you actually know into your Skills and Project bullets: "
                f"{', '.join(missing_keywords)}."
            ),
        })

    missing_sections = []
    if not has_summary:
        missing_sections.append("Professional Summary (2–3 lines)")
    if not has_experience:
        missing_sections.append("Experience / Internships")
    if not has_projects:
        missing_sections.append("Projects")
    if not has_skills_sec:
        missing_sections.append("Skills")
    if not has_education:
        missing_sections.append("Education")

    if missing_sections:
        recommendations.append({
            "priority": "Medium",
            "impact": f"+{min(10, len(missing_sections) * 3)} pts",
            "title": "Use standard ATS section headings",
            "detail": (
                f"Add clear standard headings for: {', '.join(missing_sections)}. "
                "ATS parsers look for exact standard labels like 'Experience', 'Projects', 'Skills', and 'Education'."
            ),
        })

    missing_contact = []
    if not has_email:
        missing_contact.append("Email address")
    if not has_phone:
        missing_contact.append("Phone number")
    if not has_link:
        missing_contact.append("LinkedIn / GitHub / Portfolio URL")
    if missing_contact:
        recommendations.append({
            "priority": "Medium",
            "impact": f"+{min(8, len(missing_contact) * 3)} pts",
            "title": "Complete your contact header",
            "detail": f"Include your {', '.join(missing_contact)} in plain selectable text at the top (avoid placing contact info inside images).",
        })

    if word_count < 300:
        recommendations.append({
            "priority": "Medium",
            "impact": "+6 pts",
            "title": "Expand project & internship depth (target 350–700 words)",
            "detail": f"Your resume currently has {word_count} words, which looks sparse to ATS keyword rankers. Add 2–3 concrete bullets per project explaining what you built, tools used, and results.",
        })
    elif word_count > 950:
        recommendations.append({
            "priority": "Low",
            "impact": "+4 pts",
            "title": "Tighten resume length (target 1 page / 400–800 words)",
            "detail": f"Your resume has {word_count} words. Trim repetitive phrasing so key skills and top achievements stand out in the first half of page 1.",
        })

    if bullet_lines < 4:
        recommendations.append({
            "priority": "Low",
            "impact": "+4 pts",
            "title": "Format achievements as scannable bullet points",
            "detail": "Replace dense paragraph blocks with concise single-sentence bullet points using standard dot bullets (• or -).",
        })

    # Optional AI tailored rewrite tips (graceful fallback if LLM is offline)
    ai_rewrite_tips: list[str] = []
    if clean_text:
        try:
            prompt = f"""You are an ATS (Applicant Tracking System) resume optimization expert.
Resume Field: {field}
Target Role: {target_role or field}
Current Rule-Based ATS Score: {total_score}/100
Detected Skills: {', '.join(skills_found[:12])}

Provide 3 hyper-specific, actionable edits (including 1-2 example rewritten bullet points based on the candidate's actual projects/experience) to push this resume above 90 ATS score.
Return ONLY valid JSON:
{{
  "tips": ["Tip 1...", "Tip 2...", "Tip 3..."]
}}

Resume Text:
{clean_text[:6000]}
"""
            raw = LLMProvider.generate(prompt)
            parsed = _extract_json(raw)
            if parsed and isinstance(parsed.get("tips"), list):
                ai_rewrite_tips = [str(t).strip() for t in parsed["tips"] if str(t).strip()][:4]
        except Exception:
            ai_rewrite_tips = []

    if not ai_rewrite_tips:
        ai_rewrite_tips = [
            f"Tailor your top 2-line Summary specifically to {target_role or field} and mirror exact role keywords.",
            "Rewrite weak bullets using the XYZ formula: 'Accomplished [X] as measured by [Y], by doing [Z]'.",
            "Keep a single-column layout without tables, icons, or text boxes so ATS parsers read 100% of your text.",
        ]

    breakdown = [
        {
            "category": "Contact & Parseability",
            "score": contact_score,
            "max": 20,
            "status": "good" if contact_score >= 16 else "improve",
        },
        {
            "category": "Section Completeness",
            "score": section_score,
            "max": 20,
            "status": "good" if section_score >= 16 else "improve",
        },
        {
            "category": "Keywords & Domain Fit",
            "score": keyword_score,
            "max": 20,
            "status": "good" if keyword_score >= 16 else "improve",
        },
        {
            "category": "Quantified Impact & Verbs",
            "score": impact_score,
            "max": 20,
            "status": "good" if impact_score >= 15 else "improve",
        },
        {
            "category": "Length & Formatting",
            "score": formatting_score,
            "max": 20,
            "status": "good" if formatting_score >= 16 else "improve",
        },
    ]

    return {
        "file_name": file_name,
        "field": field,
        "ats_score": total_score,
        "target_score": 90,
        "points_to_90": points_to_90,
        "grade": grade,
        "word_count": word_count,
        "skills_found": skills_found[:20],
        "missing_keywords": missing_keywords,
        "breakdown": breakdown,
        "recommendations": recommendations,
        "ai_rewrite_tips": ai_rewrite_tips,
    }
