from app.services.llm_provider import LLMProvider

class AIService:

    def generate_interview_questions(self, resume_text: str) -> str:
        prompt = f"""
        You are an expert interviewer across all academic and professional domains (BBA, MBA, BCA, MCA, B.Tech, Finance, Marketing, HR, Engineering, Healthcare, Law, Design, etc.).
        Based on the following resume text, generate 10 tailored interview questions.
        The questions should be relevant to the candidate's degree, domain, skills, projects, and experience.
        Return ONLY the questions, each on a new line. Do NOT include numbers, bullet points, headers, or any introductory text.
        
        Resume:
        {resume_text}
        """
        return LLMProvider.generate(prompt)

    def generate_questions(self, message: str) -> str:
        # Chat assistance: candidate preparation coaching across any field
        prompt = f"""
        You are a supportive, knowledgeable AI Interview Coach helping candidates from any background (BBA, MBA, BCA, MCA, B.Tech, Finance, Marketing, HR, Engineering, etc.) prepare for interviews.
        
        Candidate's message: "{message}"
        
        Answer their question clearly with structured STAR guidance, domain examples, or code snippets where applicable. Keep your reply concise, professional, and practical.
        """
        return LLMProvider.generate(prompt)


# Backward compatibility global function
def generate_interview_questions(resume_text: str) -> str:
    service = AIService()
    return service.generate_interview_questions(resume_text)