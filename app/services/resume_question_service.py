import json
import random
import re

from app.services.llm_provider import LLMProvider

# Domain keyword mappings for field detection and offline skill extraction
DOMAIN_KEYWORDS: dict[str, list[str]] = {
    "MBA / Management": [
        "mba", "master of business administration", "pgdm", "business strategy",
        "strategic management", "operations management", "stakeholder management",
        "p&l", "business development", "consulting", "product management",
    ],
    "BBA / Business Administration": [
        "bba", "bachelor of business administration", "bbm", "business administration",
        "organizational behavior", "business communication", "entrepreneurship",
        "market analysis", "operations", "project coordination",
    ],
    "Finance & Accounting": [
        "b.com", "m.com", "chartered accountant", "cfa", "cpa", "financial modeling",
        "financial analysis", "accounting", "tally", "balance sheet", "auditing",
        "taxation", "gst", "valuation", "corporate finance", "investment banking",
        "risk management", "excel", "bloomberg", "mutual funds",
    ],
    "Marketing & Sales": [
        "marketing", "digital marketing", "seo", "sem", "social media marketing",
        "brand management", "market research", "lead generation", "b2b sales",
        "crm", "salesforce", "hubspot", "google analytics", "campaign management",
        "content strategy", "copywriting", "customer acquisition",
    ],
    "Human Resources (HR)": [
        "human resources", "hr", "talent acquisition", "recruitment", "payroll",
        "hris", "employee engagement", "performance appraisal", "onboarding",
        "labor law", "training and development", "compensation",
    ],
    "Operations & Supply Chain": [
        "supply chain", "logistics", "procurement", "inventory management",
        "six sigma", "lean", "vendor management", "warehouse", "erp", "sap",
        "quality assurance", "process improvement",
    ],
    "MCA / Computer Applications": [
        "mca", "master of computer applications", "software development",
        "full stack", "web development", "database management",
    ],
    "BCA / Computer Applications": [
        "bca", "bachelor of computer applications", "computer applications",
        "programming", "web design", "database",
    ],
    "B.Tech / Engineering": [
        "b.tech", "b.e.", "m.tech", "bachelor of technology", "bachelor of engineering",
        "autocad", "solidworks", "matlab", "plc", "vlsi", "embedded systems",
        "thermodynamics", "structural analysis", "mechanical", "civil", "electrical",
        "electronics", "iot", "robotics",
    ],
    "Data & Analytics": [
        "data science", "data analytics", "data analyst", "machine learning",
        "deep learning", "power bi", "tableau", "statistics", "pandas", "numpy",
        "business intelligence", "etl",
    ],
    "Healthcare & Life Sciences": [
        "mbbs", "b.pharm", "m.pharm", "nursing", "clinical", "healthcare",
        "pharmacology", "patient care", "medical coding", "biotechnology",
    ],
    "Law & Compliance": [
        "llb", "llm", "corporate law", "legal research", "contract drafting",
        "litigation", "compliance", "intellectual property", "arbitration",
    ],
    "Design & Media": [
        "ui/ux", "user experience", "user interface", "figma", "adobe",
        "photoshop", "illustrator", "graphic design", "product design",
        "wireframing", "prototyping",
    ],
}

TECH_SKILLS = [
    "React", "Next.js", "Node.js", "Express", "JavaScript", "TypeScript",
    "Python", "FastAPI", "Django", "Flask", "Java", "Spring Boot",
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "Docker", "AWS",
    "Firebase", "Git", "GitHub", "HTML", "CSS", "Tailwind CSS",
    "Bootstrap", "Flutter", "React Native", "Angular", "C", "C++",
    "REST API", "SQL", "Power BI", "Tableau", "Machine Learning",
    "Data Structures", "Algorithms",
]

NON_TECH_SKILLS = [
    "Financial Modeling", "Financial Analysis", "Accounting", "Tally", "Excel",
    "Taxation", "GST", "Auditing", "Valuation", "Risk Management",
    "Marketing", "Digital Marketing", "SEO", "Brand Management", "Market Research",
    "Sales", "Business Development", "CRM", "Salesforce", "Google Analytics",
    "Human Resources", "Talent Acquisition", "Recruitment", "Payroll", "HRIS",
    "Operations", "Supply Chain", "Logistics", "Procurement", "Six Sigma",
    "Project Management", "Strategic Management", "Consulting", "Business Analytics",
    "AutoCAD", "SolidWorks", "MATLAB", "Embedded Systems", "IoT", "VLSI",
    "Figma", "UI/UX", "Adobe Photoshop", "Legal Research", "Contract Drafting",
    "Clinical Research", "Patient Care", "Public Speaking", "Negotiation",
]

TECH_FALLBACK_QUESTIONS: dict[str, list[str]] = {
    "React": [
        "Explain the difference between class components and functional components in React.",
        "What are React Hooks? Explain useState, useEffect, and custom hooks.",
        "How does the Virtual DOM work in React, and how does it optimize performance?",
        "Explain React Context API and when you would use Redux or Zustand instead.",
        "What is the difference between controlled and uncontrolled components in React?",
        "Explain React.memo and useMemo. When should you use them?",
    ],
    "Next.js": [
        "Explain the difference between Server-Side Rendering (SSR) and Static Site Generation (SSG) in Next.js.",
        "What are Next.js Server Components and Client Components, and how do they differ?",
        "Explain routing in Next.js (App Router vs Pages Router).",
        "How does Incremental Static Regeneration (ISR) work in Next.js?",
    ],
    "Node.js": [
        "Explain the event loop in Node.js and how it handles asynchronous I/O operations.",
        "What is the difference between setImmediate(), setTimeout(), and process.nextTick()?",
        "How do streams work in Node.js, and what are their benefits over buffered operations?",
        "Explain error handling patterns in Node.js (callbacks, promises, async/await).",
    ],
    "JavaScript": [
        "Explain closures in JavaScript and provide a practical use case.",
        "What is prototype inheritance in JavaScript and how does it work?",
        "Explain the difference between let, const, and var, and the concept of hoisting.",
        "Explain Promises and how async/await simplifies asynchronous code in JavaScript.",
    ],
    "TypeScript": [
        "Explain the difference between interface and type in TypeScript.",
        "What are generics in TypeScript and how do you write a generic function?",
        "Explain utility types in TypeScript such as Partial, Omit, Pick, and Readonly.",
    ],
    "Python": [
        "Explain the difference between list and tuple in Python.",
        "What is a decorator in Python and how do you write one?",
        "Explain generators and the yield keyword in Python.",
        "What is the GIL (Global Interpreter Lock) in Python and how does it affect concurrency?",
    ],
    "FastAPI": [
        "What are path parameters and query parameters in FastAPI, and how do they differ?",
        "Explain dependency injection in FastAPI and why it is useful.",
        "How does FastAPI leverage Pydantic for request validation and serialization?",
    ],
    "Java": [
        "Explain the principles of Object-Oriented Programming (OOP) in Java.",
        "What is the difference between an abstract class and an interface in Java?",
        "Explain the Java Garbage Collection mechanism and how it works.",
        "What is the difference between HashMap and ConcurrentHashMap in Java?",
    ],
    "SQL": [
        "Explain the difference between INNER JOIN, LEFT JOIN, and RIGHT JOIN in SQL.",
        "Explain database normalization (1NF, 2NF, 3NF) and when denormalization makes sense.",
        "What are indexes in SQL databases and how do they impact read vs. write performance?",
        "Explain ACID properties and transaction isolation levels.",
    ],
    "MySQL": [
        "Explain the difference between InnoDB and MyISAM storage engines in MySQL.",
        "How do you optimize slow queries in MySQL? What tools would you use?",
        "Explain foreign keys, cascade deletes, and database constraints in MySQL.",
    ],
    "PostgreSQL": [
        "What are B-Tree indexes in PostgreSQL and how do they improve query speed?",
        "Explain transactions, ACID properties, and MVCC in PostgreSQL.",
    ],
    "MongoDB": [
        "Explain the difference between SQL and NoSQL databases, specifically using MongoDB.",
        "Explain aggregation pipelines in MongoDB and provide a practical use case.",
    ],
    "Docker": [
        "What is the difference between a Docker image and a Docker container?",
        "Explain Docker volumes and why they are used for persistent data.",
    ],
    "AWS": [
        "Explain the difference between Amazon EC2, AWS Lambda, and ECS.",
        "Explain IAM policies, roles, and users in AWS.",
    ],
}

DOMAIN_FALLBACK_QUESTIONS: dict[str, list[str]] = {
    "MBA / Management": [
        "Walk me through a strategic business problem from your resume or coursework and how you structured your analysis.",
        "How do you prioritize competing initiatives when budget, timeline, and team capacity are constrained?",
        "Explain how you use SWOT, Porter's Five Forces, or unit economics to evaluate a new market opportunity.",
        "Describe a time you influenced stakeholders without formal authority to reach a business decision.",
        "How do you define and track KPIs when launching a new product or operational initiative?",
        "Tell me about a time a project or business plan underperformed. How did you diagnose the root cause and pivot?",
    ],
    "BBA / Business Administration": [
        "What motivated you to pursue Business Administration, and which specialization or internship shaped your career goal most?",
        "Walk through a group project or campus/internship initiative you led. How did you divide tasks and resolve disagreements?",
        "Explain the difference between revenue growth and profitability, and how a small business balances both.",
        "How do you prepare an executive summary or presentation for senior leadership?",
        "Describe a business process you analyzed or improved and the measurable impact it created.",
        "How would you evaluate whether a company should expand into a new customer segment?",
    ],
    "Finance & Accounting": [
        "Walk me through how the three financial statements (Income Statement, Balance Sheet, Cash Flow Statement) link together.",
        "Explain the difference between working capital, operating cash flow, and net profit.",
        "How do you evaluate a company's financial health using liquidity, solvency, and profitability ratios?",
        "Explain DCF (Discounted Cash Flow) valuation and the key assumptions that drive sensitivity.",
        "What is the difference between accrual accounting and cash accounting, and why does it matter?",
        "Describe a financial model, budget variance analysis, or audit task you completed in Excel or Tally.",
    ],
    "Marketing & Sales": [
        "Walk me through a marketing campaign or sales outreach initiative from your resume and how you measured ROI.",
        "How do you segment an audience and craft positioning for B2B vs. B2C customers?",
        "Explain key digital marketing metrics such as CAC, LTV, CTR, conversion rate, and ROAS.",
        "How would you diagnose a drop in organic traffic or conversion rate on a landing page?",
        "Describe how you handle customer objections during a sales cycle while maintaining trust.",
        "How do you conduct competitive and market research before launching a new product?",
    ],
    "Human Resources (HR)": [
        "Walk me through the end-to-end recruitment lifecycle and how you reduce time-to-hire without sacrificing quality.",
        "How do you design structured behavioral interviews to minimize hiring bias?",
        "Describe how you would handle an interpersonal conflict between two high-performing team members.",
        "What metrics do you track to measure employee engagement, retention, and onboarding effectiveness?",
        "How do you approach compensation benchmarking and performance appraisal cycles fairly?",
        "Explain how HR partners with business leaders to support organizational change.",
    ],
    "Operations & Supply Chain": [
        "Explain how you identify and eliminate bottlenecks in an end-to-end operational or supply chain workflow.",
        "How do you balance inventory carrying costs against the risk of stockouts?",
        "Describe how Lean or Six Sigma principles (e.g., DMAIC) can reduce defects or turnaround time.",
        "How do you evaluate vendor reliability, SLAs, and contingency plans during supply disruptions?",
        "Walk through an operational metric dashboard or process improvement mentioned on your resume.",
    ],
    "B.Tech / Engineering": [
        "Walk me through your flagship engineering project from your resume: problem statement, design constraints, and trade-offs.",
        "How did you validate, test, or benchmark your engineering solution against real-world operating conditions?",
        "Describe a difficult technical or design failure you encountered and how you systematically debugged it.",
        "How do safety factors, cost constraints, and manufacturability/scalability shape your engineering decisions?",
        "Explain how you collaborate across multidisciplinary teams when integrating hardware, software, or field requirements.",
    ],
    "Data & Analytics": [
        "Walk through a data analysis project on your resume from raw messy data to actionable business insights.",
        "How do you handle missing values, outliers, and skewed distributions before building a model or dashboard?",
        "How do you choose the right metrics and visualizations in Power BI, Tableau, or Python for non-technical stakeholders?",
        "Explain the difference between correlation and causation with a practical business example.",
    ],
    "Healthcare & Life Sciences": [
        "Walk through your clinical, laboratory, or healthcare internship experience and the protocols you followed.",
        "How do you maintain accuracy, documentation compliance, and patient confidentiality under high workload?",
        "Describe a situation where attention to detail prevented an error in patient care or lab workflow.",
    ],
    "Law & Compliance": [
        "Walk through a legal research memo, contract review, or compliance matter from your resume.",
        "How do you identify key risk clauses (indemnity, liability, termination, IP) when reviewing a commercial agreement?",
        "Explain how you communicate complex regulatory requirements clearly to business stakeholders.",
    ],
    "Design & Media": [
        "Walk me through a design project from your portfolio or resume: user research, wireframes, iterations, and final outcome.",
        "How do you balance user usability, accessibility standards, and stakeholder business goals?",
        "Tell me about a time user testing contradicted your initial design assumption and how you adapted.",
    ],
}

GENERAL_INTERVIEW_QUESTIONS = [
    "Walk me through your resume and highlight the accomplishment you are most proud of.",
    "Describe a challenging project or internship from your resume, the obstacle you faced, and the measurable result.",
    "Tell me about a time you had to learn a completely new tool, concept, or domain skill under a tight deadline.",
    "Describe a situation where you received constructive criticism and how you acted on it.",
    "How do you organize your work and manage deadlines when handling multiple concurrent deliverables?",
    "Tell me about a disagreement within a team and how you helped reach a productive resolution.",
    "What specific strengths from your academic background and experience make you a strong fit for this role?",
    "Describe a mistake or setback in a project and what process you changed afterward.",
]


def _normalize_question(text: str) -> str:
    return re.sub(r"\W+", " ", text.lower()).strip()


def _clean_question_line(line: str) -> str:
    cleaned = line.strip()
    cleaned = re.sub(r"^[\-\*\u2022]+\s*", "", cleaned)
    cleaned = re.sub(r"^\d+[\.\)\:]\s*", "", cleaned)
    cleaned = cleaned.strip().strip('"').strip("'")
    return cleaned.strip()


def detect_resume_field(resume_text: str) -> str:
    lowered = resume_text.lower()
    best_field = "General / Multi-Disciplinary"
    best_hits = 0

    for field, keywords in DOMAIN_KEYWORDS.items():
        hits = 0
        for kw in keywords:
            pattern = r"\b" + re.escape(kw.lower()) + r"\b"
            if re.search(pattern, lowered):
                hits += 1
        if hits > best_hits:
            best_hits = hits
            best_field = field

    if best_hits == 0:
        # Check common short tech cues
        for tech in ["react", "python", "java", "javascript", "sql", "html", "node.js"]:
            if re.search(r"\b" + re.escape(tech) + r"\b", lowered):
                return "Software & IT"
    return best_field


def extract_skills(resume_text: str) -> list[str]:
    lowered = resume_text.lower()
    found: list[str] = []
    seen_lower: set[str] = set()

    for skill in TECH_SKILLS + NON_TECH_SKILLS:
        # Handle C++ and C# safely alongside word boundaries
        if any(ch in skill for ch in "+#."):
            matched = skill.lower() in lowered
        else:
            matched = bool(re.search(r"\b" + re.escape(skill.lower()) + r"\b", lowered))
        if matched and skill.lower() not in seen_lower:
            seen_lower.add(skill.lower())
            found.append(skill)

    return found


def _extract_json_payload(raw_text: str) -> dict | None:
    text = raw_text.strip()
    # Strip markdown code fences if present
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, re.IGNORECASE)
    if fence_match:
        text = fence_match.group(1).strip()

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            parsed = json.loads(text[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            return None
    return None


def _build_dynamic_resume_questions(
    resume_text: str,
    field: str,
    skills: list[str],
    needed: int,
    seen_norm: set[str],
    focus: str | None = None,
) -> list[str]:
    """Generate fresh, non-repetitive fallback questions grounded in extracted resume context."""
    templates = [
        "Your resume mentions {topic}. Walk through a specific project, internship, or coursework where you applied it and what outcome you achieved.",
        "If you were asked to solve a real-world {field} challenge involving {topic}, how would you plan and execute your approach step by step?",
        "What common mistakes or pitfalls should professionals watch out for when working with {topic} in {field}?",
        "How would you explain the core principles and business/practical impact of {topic} to a non-specialist stakeholder?",
        "Describe a measurable metric or KPI you would use to evaluate success when applying {topic} in a professional setting.",
        "Compare two different approaches or tools related to {topic} that you have used or studied, and explain when you would choose each.",
        "Suppose a deadline is cut in half on a {field} deliverable relying on {topic}. What trade-offs would you make without sacrificing quality?",
        "What recent industry trend or best practice in {topic} would you bring to a team on day one?",
    ]
    focus_templates = [
        "Focusing on {focus}: how does your experience in {topic} prepare you to handle high-pressure real-world scenarios?",
        "Focusing on {focus}: give a structured STAR example from your {field} background demonstrating {topic}.",
    ]

    topics = list(skills) if skills else [field, "your primary project", "your academic specialization", "team collaboration", "problem solving"]
    # Also extract short capitalized phrases or degree cues from resume lines if skills list is small
    if len(topics) < 4:
        for line in resume_text.splitlines():
            clean = line.strip()
            if 4 <= len(clean) <= 50 and any(c.isalpha() for c in clean):
                if clean not in topics:
                    topics.append(clean)
            if len(topics) >= 8:
                break

    generated: list[str] = []
    all_templates = (focus_templates + templates) if focus else templates
    idx = 0
    max_attempts = needed * 6 + 20
    while len(generated) < needed and idx < max_attempts:
        tmpl = all_templates[idx % len(all_templates)]
        topic = topics[(idx // len(all_templates)) % len(topics)]
        q = tmpl.format(topic=topic, field=field, focus=focus or field)
        norm = _normalize_question(q)
        if norm not in seen_norm:
            seen_norm.add(norm)
            generated.append(q)
        idx += 1

    return generated


def get_randomized_fallback_questions(
    skills_list: list[str],
    num_questions: int,
    field: str = "General / Multi-Disciplinary",
    existing_questions: list[str] | None = None,
    resume_text: str = "",
    focus: str | None = None,
) -> list[str]:
    seen_norm = {_normalize_question(q) for q in (existing_questions or []) if q.strip()}
    selected: list[str] = []

    def try_add(q: str) -> bool:
        norm = _normalize_question(q)
        if norm and norm not in seen_norm:
            seen_norm.add(norm)
            selected.append(q)
            return True
        return False

    # 1. Domain-specific pool matching the detected field
    domain_pool = list(DOMAIN_FALLBACK_QUESTIONS.get(field, []))
    random.shuffle(domain_pool)
    for q in domain_pool:
        if len(selected) >= num_questions:
            break
        try_add(q)

    # 2. Tech/skill-specific pools matching extracted skills
    matched_skills = [s for s in skills_list if s in TECH_FALLBACK_QUESTIONS]
    random.shuffle(matched_skills)
    skill_pools = {s: list(TECH_FALLBACK_QUESTIONS[s]) for s in matched_skills}
    for s in skill_pools:
        random.shuffle(skill_pools[s])

    while len(selected) < num_questions and matched_skills:
        to_remove = []
        for s in matched_skills:
            if skill_pools[s]:
                try_add(skill_pools[s].pop(0))
                if len(selected) >= num_questions:
                    break
            else:
                to_remove.append(s)
        for s in to_remove:
            matched_skills.remove(s)

    # 3. General behavioral & resume-grounded pool (only add if still needed)
    if len(selected) < num_questions:
        general_pool = list(GENERAL_INTERVIEW_QUESTIONS)
        random.shuffle(general_pool)
        for q in general_pool:
            if len(selected) >= num_questions:
                break
            try_add(q)

    # 4. Dynamic parameterized questions so unlimited offline generation never gets stuck
    if len(selected) < num_questions:
        dynamic = _build_dynamic_resume_questions(
            resume_text=resume_text,
            field=field,
            skills=skills_list,
            needed=num_questions - len(selected),
            seen_norm=seen_norm,
            focus=focus,
        )
        selected.extend(dynamic)

    random.shuffle(selected)
    return selected[:num_questions]


def generate_resume_questions(
    resume_text: str,
    count: int = 10,
    existing_questions: list[str] | None = None,
    focus: str | None = None,
) -> tuple[str, list[str], list[str]]:
    """
    Generate `count` unique interview questions grounded in `resume_text` for ANY field
    (BBA, MBA, BCA, MCA, B.Tech, Finance, Marketing, HR, Healthcare, Law, Design, etc.).

    Returns: (detected_field, extracted_skills, new_questions)
    """
    detected_field = detect_resume_field(resume_text)
    skills = extract_skills(resume_text)
    seen_norm = {_normalize_question(q) for q in (existing_questions or []) if q.strip()}
    collected: list[str] = []

    # Chunk LLM calls to <= 25 questions per request so unlimited requests stay reliable
    batch_limit = 25
    max_rounds = max(1, (count + batch_limit - 1) // batch_limit + 1)

    for _ in range(max_rounds):
        remaining = count - len(collected)
        if remaining <= 0:
            break
        batch_size = min(remaining, batch_limit)

        avoid_list = (existing_questions or []) + collected
        avoid_block = ""
        if avoid_list:
            # Keep prompt compact by passing up to last 60 questions to avoid repeating
            recent_avoid = avoid_list[-60:]
            avoid_block = (
                "\nDo NOT repeat or closely paraphrase any of these already-generated questions:\n"
                + "\n".join(f"- {q}" for q in recent_avoid)
            )

        focus_block = f"\nFocus area requested by candidate: {focus}\n" if focus else ""

        prompt = f"""You are an expert interviewer across all academic and professional domains (including BBA, MBA, B.Com, BCA, MCA, B.Tech, M.Tech, Finance, Marketing, HR, Operations, Consulting, Data Analytics, Healthcare, Law, Design, Software Engineering, and more).

Analyze the candidate's resume below and generate {batch_size} unique, practical, resume-grounded interview questions tailored specifically to their field, degree, coursework, internships, projects, tools, and work experience.
{focus_block}
Return ONLY valid JSON matching this exact structure (no markdown or extra prose):
{{
  "field": "Detected degree/domain, e.g. MBA (Marketing), BBA (Finance), MCA, B.Tech (Computer Science), etc.",
  "skills": ["Up to 15 relevant domain/technical/soft skills found in the resume"],
  "questions": ["Question 1", "Question 2"]
}}
{avoid_block}

Resume:
{resume_text[:12000]}
"""

        try:
            raw = LLMProvider.generate(prompt)
            payload = _extract_json_payload(raw)

            batch_questions: list[str] = []
            if payload:
                llm_field = payload.get("field")
                if isinstance(llm_field, str) and llm_field.strip():
                    detected_field = llm_field.strip()

                llm_skills = payload.get("skills")
                if isinstance(llm_skills, list):
                    existing_skill_lower = {s.lower() for s in skills}
                    for s in llm_skills:
                        if isinstance(s, str):
                            clean_s = s.strip()
                            if clean_s and clean_s.lower() not in existing_skill_lower:
                                existing_skill_lower.add(clean_s.lower())
                                skills.append(clean_s)

                raw_qs = payload.get("questions")
                if isinstance(raw_qs, list):
                    batch_questions = [str(q) for q in raw_qs if str(q).strip()]
            else:
                # Fallback if model returned plain lines instead of JSON
                batch_questions = [
                    line for line in raw.splitlines()
                    if line.strip() and not line.strip().startswith(("{", "}", "[", "]"))
                ]

            added_in_round = 0
            for raw_q in batch_questions:
                cleaned = _clean_question_line(raw_q)
                if len(cleaned) < 12:
                    continue
                norm = _normalize_question(cleaned)
                if norm not in seen_norm:
                    seen_norm.add(norm)
                    collected.append(cleaned)
                    added_in_round += 1
                    if len(collected) >= count:
                        break

            if added_in_round == 0:
                break
        except Exception as e:
            print("LLM Resume Question Error:", e)
            break

    # Top up cleanly if LLM failed or returned fewer than requested
    if len(collected) < count:
        fallback = get_randomized_fallback_questions(
            skills_list=skills,
            num_questions=count - len(collected),
            field=detected_field,
            existing_questions=(existing_questions or []) + collected,
            resume_text=resume_text,
            focus=focus,
        )
        collected.extend(fallback)

    return detected_field, skills[:25], collected[:count]


def generate_multi_resume_questions(
    resumes_data: list[dict[str, str]],
    count: int = 10,
    existing_questions: list[str] | None = None,
    focus: str | None = None,
) -> tuple[str, list[str], list[str], list[dict], str]:
    """
    Scan, analyze, and generate `count` non-duplicate interview questions drawing
    balanced coverage across ALL uploaded resumes (`[{"file_name": ..., "text": ...}]`).

    Returns:
        (combined_field, merged_skills, questions, resumes_summary, combined_text)
    """
    if not resumes_data:
        return "General / Multi-Disciplinary", [], [], [], ""

    if len(resumes_data) == 1:
        item = resumes_data[0]
        raw_text = item.get("text", "")
        file_name = item.get("file_name", "resume.pdf")
        field, skills, questions = generate_resume_questions(
            resume_text=raw_text,
            count=count,
            existing_questions=existing_questions,
            focus=focus,
        )
        summary = [
            {
                "file_name": file_name,
                "field": field,
                "skills": skills[:15],
                "word_count": len(raw_text.split()),
            }
        ]
        return field, skills, questions, summary, raw_text

    # Analyze each resume independently first so every resume contributes its field & skills
    resumes_summary: list[dict] = []
    combined_fields: list[str] = []
    merged_skills: list[str] = []
    seen_skill_lower: set[str] = set()
    budget_per_resume = max(2200, 14000 // len(resumes_data))

    full_sections: list[str] = []
    prompt_sections: list[str] = []

    for idx, item in enumerate(resumes_data, start=1):
        fname = item.get("file_name", f"resume_{idx}.pdf")
        rtext = (item.get("text") or "").strip()
        rfield = detect_resume_field(rtext) if rtext else "General / Multi-Disciplinary"
        rskills = extract_skills(rtext) if rtext else []

        if rfield not in combined_fields:
            combined_fields.append(rfield)

        for s in rskills:
            if s.lower() not in seen_skill_lower:
                seen_skill_lower.add(s.lower())
                merged_skills.append(s)

        resumes_summary.append(
            {
                "file_name": fname,
                "field": rfield,
                "skills": rskills[:12],
                "word_count": len(rtext.split()),
            }
        )
        full_sections.append(f"=== RESUME {idx}: {fname} ({rfield}) ===\n{rtext}")
        prompt_sections.append(
            f"=== RESUME {idx}: {fname} (Detected Field: {rfield}) ===\n{rtext[:budget_per_resume]}"
        )

    combined_field_label = " + ".join(combined_fields[:3])
    if len(combined_fields) > 3:
        combined_field_label += f" (+{len(combined_fields) - 3} more)"

    combined_full_text = "\n\n".join(full_sections)
    combined_prompt_text = "\n\n".join(prompt_sections)

    seen_norm = {_normalize_question(q) for q in (existing_questions or []) if q.strip()}
    collected: list[str] = []

    batch_limit = 25
    max_rounds = max(1, (count + batch_limit - 1) // batch_limit + 1)
    resume_names_str = ", ".join(s["file_name"] for s in resumes_summary)

    for _ in range(max_rounds):
        remaining = count - len(collected)
        if remaining <= 0:
            break
        batch_size = min(remaining, batch_limit)

        avoid_list = (existing_questions or []) + collected
        avoid_block = ""
        if avoid_list:
            recent_avoid = avoid_list[-60:]
            avoid_block = (
                "\nDo NOT repeat or closely paraphrase any of these already-generated questions:\n"
                + "\n".join(f"- {q}" for q in recent_avoid)
            )

        focus_block = f"\nFocus area requested by candidate: {focus}\n" if focus else ""

        prompt = f"""You are an expert multi-domain interviewer evaluating a candidate who uploaded {len(resumes_data)} resumes ({resume_names_str}).

CRITICAL INSTRUCTION:
Scan and analyze ALL {len(resumes_data)} resumes below equally. Generate {batch_size} unique, practical interview questions that cover projects, roles, tools, achievements, and concepts from EVERY uploaded resume (plus cross-resume connections where relevant).
{focus_block}
Return ONLY valid JSON matching this exact structure (no markdown or extra prose):
{{
  "field": "Combined domains across all uploaded resumes",
  "skills": ["Up to 20 combined relevant skills found across all resumes"],
  "questions": ["Question 1", "Question 2"]
}}
{avoid_block}

Combined Resumes:
{combined_prompt_text}
"""
        try:
            raw = LLMProvider.generate(prompt)
            payload = _extract_json_payload(raw)

            batch_questions: list[str] = []
            if payload:
                llm_skills = payload.get("skills")
                if isinstance(llm_skills, list):
                    for s in llm_skills:
                        if isinstance(s, str):
                            clean_s = s.strip()
                            if clean_s and clean_s.lower() not in seen_skill_lower:
                                seen_skill_lower.add(clean_s.lower())
                                merged_skills.append(clean_s)

                raw_qs = payload.get("questions")
                if isinstance(raw_qs, list):
                    batch_questions = [str(q) for q in raw_qs if str(q).strip()]
            else:
                batch_questions = [
                    line for line in raw.splitlines()
                    if line.strip() and not line.strip().startswith(("{", "}", "[", "]"))
                ]

            added_in_round = 0
            for raw_q in batch_questions:
                cleaned = _clean_question_line(raw_q)
                if len(cleaned) < 12:
                    continue
                norm = _normalize_question(cleaned)
                if norm not in seen_norm:
                    seen_norm.add(norm)
                    collected.append(cleaned)
                    added_in_round += 1
                    if len(collected) >= count:
                        break

            if added_in_round == 0:
                break
        except Exception as e:
            print("LLM Multi-Resume Question Error:", e)
            break

    # Distribute fallback generation round-robin across every resume so each resume gets coverage
    if len(collected) < count:
        needed = count - len(collected)
        per_quota = max(1, (needed + len(resumes_data) - 1) // len(resumes_data))
        for summary, item in zip(resumes_summary, resumes_data):
            if len(collected) >= count:
                break
            take = min(per_quota, count - len(collected))
            fb = get_randomized_fallback_questions(
                skills_list=summary["skills"] or merged_skills,
                num_questions=take,
                field=summary["field"],
                existing_questions=(existing_questions or []) + collected,
                resume_text=item.get("text", ""),
                focus=focus,
            )
            collected.extend(fb)

    if len(collected) < count:
        extra = get_randomized_fallback_questions(
            skills_list=merged_skills,
            num_questions=count - len(collected),
            field=resumes_summary[0]["field"],
            existing_questions=(existing_questions or []) + collected,
            resume_text=combined_full_text,
            focus=focus,
        )
        collected.extend(extra)

    return combined_field_label, merged_skills[:30], collected[:count], resumes_summary, combined_full_text

