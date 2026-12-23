import json
import os
import re
import uuid
import fitz
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.interview_question import InterviewQuestion
from app.models.resume import Resume
from app.models.schemas import GenerateMoreQuestionsRequest
from app.models.skill import Skill
from app.models.user import User
from app.services.ats_service import analyze_resume_ats
from app.services.ocr_parser import extract_text_from_image_pdf
from app.services.resume_question_service import (
    detect_resume_field,
    extract_skills,
    generate_multi_resume_questions,
    generate_resume_questions,
)

router = APIRouter()

UPLOAD_DIR = "app/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def extract_resume_text(file_path: str) -> str:
    text = ""
    try:
        doc = fitz.open(file_path)
        for page in doc:
            page_text = page.get_text()
            if page_text:
                text += page_text + "\n"
    except Exception as e:
        print(f"PyMuPDF extraction failed: {e}")

    # OCR fallback for scanned/image-only PDFs
    if len(text.strip()) < 30:
        try:
            ocr_text = extract_text_from_image_pdf(file_path)
            if ocr_text and len(ocr_text.strip()) > len(text.strip()):
                text = ocr_text
        except Exception as e:
            print(f"OCR fallback skipped/failed: {e}")

    return text


@router.post("/resume/ats-score")
async def score_resume_ats(
    file: UploadFile = File(...),
    target_role: str = Form(default=""),
):
    safe_name = os.path.basename(file.filename or "resume.pdf")
    unique_name = f"ats_{uuid.uuid4().hex[:8]}_{safe_name}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    try:
        with open(file_path, "wb") as f:
            f.write(await file.read())

        resume_text = extract_resume_text(file_path)
        return analyze_resume_ats(
            resume_text=resume_text,
            file_name=safe_name,
            target_role=target_role.strip(),
        )
    finally:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass


def _persist_analyzed_resume(
    db: Session,
    file_name: str,
    file_path: str,
    extracted_text: str,
    detected_field: str,
    skills_list: list[str],
    questions_list: list[str],
    resumes_meta: list[dict] | None = None,
) -> Resume:
    user = db.query(User).first()
    if not user:
        user = User(email="test@gmail.com", password=hash_password("password"))
        db.add(user)
        db.commit()
        db.refresh(user)

    result_payload: dict = {
        "field": detected_field,
        "questions": questions_list,
        "skills": skills_list,
    }
    if resumes_meta is not None:
        result_payload["resumes"] = resumes_meta

    resume = Resume(
        file_name=file_name,
        file_path=file_path,
        extracted_text=extracted_text,
        result_json=json.dumps(result_payload),
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)

    for question in questions_list:
        db.add(InterviewQuestion(resume_id=resume.id, question=question))

    for skill in skills_list:
        db.add(Skill(resume_id=resume.id, skill_name=skill, confidence_score=1.0))

    db.commit()
    return resume


@router.post("/resume/upload")
async def upload_resume(
    file: UploadFile = File(...),
    num_questions: int = Query(default=10, ge=1, le=200),
):
    db: Session = SessionLocal()

    try:
        safe_name = os.path.basename(file.filename or "resume.pdf")
        unique_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
        file_path = os.path.join(UPLOAD_DIR, unique_name)

        with open(file_path, "wb") as f:
            f.write(await file.read())

        resume_text = extract_resume_text(file_path)
        detected_field, skills_list, questions_list = generate_resume_questions(
            resume_text=resume_text,
            count=num_questions,
        )
        resumes_meta = [
            {
                "file_name": safe_name,
                "field": detected_field,
                "skills": skills_list[:15],
                "word_count": len(resume_text.split()),
            }
        ]
        resume = _persist_analyzed_resume(
            db=db,
            file_name=safe_name,
            file_path=file_path,
            extracted_text=resume_text,
            detected_field=detected_field,
            skills_list=skills_list,
            questions_list=questions_list,
            resumes_meta=resumes_meta,
        )

        return {
            "msg": "Resume uploaded successfully",
            "resume_id": resume.id,
            "field": detected_field,
            "questions": questions_list,
            "skills": skills_list,
            "resumes": resumes_meta,
        }
    finally:
        db.close()


@router.post("/resume/upload-multiple")
async def upload_multiple_resumes(
    files: list[UploadFile] = File(...),
    num_questions: int = Query(default=10, ge=1, le=200),
):
    if not files:
        raise HTTPException(status_code=400, detail="Please attach at least one PDF resume.")

    db: Session = SessionLocal()
    saved_paths: list[str] = []

    try:
        resumes_data: list[dict[str, str]] = []
        for idx, upload_file in enumerate(files):
            safe_name = os.path.basename(upload_file.filename or f"resume_{idx + 1}.pdf")
            unique_name = f"{uuid.uuid4().hex[:8]}_{safe_name}"
            file_path = os.path.join(UPLOAD_DIR, unique_name)

            with open(file_path, "wb") as f:
                f.write(await upload_file.read())
            saved_paths.append(file_path)

            extracted = extract_resume_text(file_path)
            resumes_data.append({"file_name": safe_name, "text": extracted})

        (
            detected_field,
            skills_list,
            questions_list,
            resumes_meta,
            combined_text,
        ) = generate_multi_resume_questions(
            resumes_data=resumes_data,
            count=num_questions,
        )

        display_name = (
            resumes_data[0]["file_name"]
            if len(resumes_data) == 1
            else f"{len(resumes_data)} resumes: " + ", ".join(r["file_name"] for r in resumes_data[:3])
        )
        resume = _persist_analyzed_resume(
            db=db,
            file_name=display_name,
            file_path=saved_paths[0],
            extracted_text=combined_text,
            detected_field=detected_field,
            skills_list=skills_list,
            questions_list=questions_list,
            resumes_meta=resumes_meta,
        )

        # Clean up secondary temp PDFs beyond primary while keeping combined_text in DB
        for extra_path in saved_paths[1:]:
            if os.path.exists(extra_path):
                try:
                    os.remove(extra_path)
                except OSError:
                    pass

        return {
            "msg": f"Analyzed {len(resumes_data)} resume(s) successfully",
            "resume_id": resume.id,
            "field": detected_field,
            "questions": questions_list,
            "skills": skills_list,
            "resumes": resumes_meta,
        }
    finally:
        db.close()


@router.post("/resume/{resume_id}/generate-more")
async def generate_more_questions(resume_id: int, data: GenerateMoreQuestionsRequest):
    db: Session = SessionLocal()

    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Resume not found.")

        resume_text = resume.extracted_text or ""
        if not resume_text.strip() and resume.file_path and os.path.exists(resume.file_path):
            resume_text = extract_resume_text(resume.file_path)
            resume.extracted_text = resume_text

        existing_rows = (
            db.query(InterviewQuestion)
            .filter(InterviewQuestion.resume_id == resume_id)
            .order_by(InterviewQuestion.id.asc())
            .all()
        )
        existing_questions = [row.question for row in existing_rows if row.question]

        existing_skills_rows = (
            db.query(Skill)
            .filter(Skill.resume_id == resume_id)
            .all()
        )
        existing_skills = [s.skill_name for s in existing_skills_rows if s.skill_name]

        focus_clean = data.focus.strip() if data.focus else None
        # If multiple resumes were uploaded in this record, distribute new questions across all of them
        section_matches = list(
            re.finditer(
                r"(?m)^=== RESUME \d+: (.+?) \(([^)]+)\) ===\n",
                resume_text,
            )
        )
        if len(section_matches) > 1:
            multi_inputs: list[dict[str, str]] = []
            for idx, m in enumerate(section_matches):
                start = m.end()
                end = section_matches[idx + 1].start() if idx + 1 < len(section_matches) else len(resume_text)
                multi_inputs.append(
                    {
                        "file_name": m.group(1).strip(),
                        "text": resume_text[start:end].strip(),
                    }
                )
            detected_field, extracted_skills, new_questions, _, _ = generate_multi_resume_questions(
                resumes_data=multi_inputs,
                count=data.count,
                existing_questions=existing_questions,
                focus=focus_clean,
            )
        else:
            detected_field, extracted_skills, new_questions = generate_resume_questions(
                resume_text=resume_text,
                count=data.count,
                existing_questions=existing_questions,
                focus=focus_clean,
            )

        # Merge any newly discovered skills into the DB
        existing_skill_lower = {s.lower() for s in existing_skills}
        merged_skills = list(existing_skills)
        for skill in extracted_skills:
            if skill.lower() not in existing_skill_lower:
                existing_skill_lower.add(skill.lower())
                merged_skills.append(skill)
                db.add(Skill(resume_id=resume.id, skill_name=skill, confidence_score=1.0))

        for question in new_questions:
            db.add(InterviewQuestion(resume_id=resume.id, question=question))

        all_questions = existing_questions + new_questions
        existing_resumes_meta = None
        if resume.result_json:
            try:
                old_parsed = json.loads(resume.result_json)
                if isinstance(old_parsed, dict) and isinstance(old_parsed.get("resumes"), list):
                    existing_resumes_meta = old_parsed["resumes"]
            except json.JSONDecodeError:
                pass

        updated_payload: dict = {
            "field": detected_field,
            "questions": all_questions,
            "skills": merged_skills,
        }
        if existing_resumes_meta is not None:
            updated_payload["resumes"] = existing_resumes_meta

        resume.result_json = json.dumps(updated_payload)
        db.commit()

        return {
            "resume_id": resume.id,
            "field": detected_field,
            "new_questions": new_questions,
            "questions": all_questions,
            "skills": merged_skills,
            "total_questions": len(all_questions),
            "resumes": existing_resumes_meta or [],
        }
    finally:
        db.close()


@router.get("/resume/{resume_id}/ats-score")
async def get_resume_ats_score(
    resume_id: int,
    target_role: str = Query(default=""),
):
    db: Session = SessionLocal()
    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume or not resume.file_path or not os.path.exists(resume.file_path):
            raise HTTPException(
                status_code=404,
                detail="Resume not found or PDF file was removed.",
            )

        resume_text = extract_resume_text(resume.file_path)
        if not resume_text.strip() and resume.extracted_text:
            resume_text = resume.extracted_text

        return analyze_resume_ats(
            resume_text=resume_text,
            file_name=resume.file_name or "resume.pdf",
            target_role=target_role.strip(),
        )
    finally:
        db.close()


@router.delete("/resume/{resume_id}")
async def delete_resume(resume_id: int):
    db: Session = SessionLocal()
    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Resume not found.")

        file_path = resume.file_path
        db.query(InterviewQuestion).filter(
            InterviewQuestion.resume_id == resume_id
        ).delete(synchronize_session=False)
        db.query(Skill).filter(Skill.resume_id == resume_id).delete(
            synchronize_session=False
        )
        db.delete(resume)
        db.commit()

        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass

        return {"msg": "Resume deleted successfully", "resume_id": resume_id}
    finally:
        db.close()


@router.get("/resume/{resume_id}")
async def get_resume(resume_id: int):
    db: Session = SessionLocal()

    try:
        resume = db.query(Resume).filter(Resume.id == resume_id).first()
        if not resume:
            return {"field": "", "questions": [], "skills": []}

        questions = (
            db.query(InterviewQuestion)
            .filter(InterviewQuestion.resume_id == resume_id)
            .order_by(InterviewQuestion.id.asc())
            .all()
        )
        skills = db.query(Skill).filter(Skill.resume_id == resume_id).all()

        field = ""
        resumes_meta: list = []
        if resume.result_json:
            try:
                parsed = json.loads(resume.result_json)
                if isinstance(parsed, dict):
                    if isinstance(parsed.get("field"), str):
                        field = parsed["field"]
                    if isinstance(parsed.get("resumes"), list):
                        resumes_meta = parsed["resumes"]
            except json.JSONDecodeError:
                pass
        if not field and resume.extracted_text:
            field = detect_resume_field(resume.extracted_text)

        return {
            "field": field,
            "questions": [q.question for q in questions],
            "skills": [s.skill_name for s in skills] or extract_skills(resume.extracted_text or ""),
            "resumes": resumes_meta,
        }
    finally:
        db.close()