"""
Pathwise AI - FastAPI Backend
AI-Powered Career Advisor by Team ANONYTE
"""

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Any, Dict, List, Optional
import os
from dotenv import load_dotenv
import time

from pdf_processor import PDFProcessor
from gemini_service import GeminiService, CareerAnalysisResponse

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="Pathwise AI API",
    description="AI-Powered Career Advisor by Team ANONYTE",
    version="1.0.0"
)

# CORS Configuration
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*").strip().strip("\"'")
allowed_origins = (
    [
        origin.strip().strip("\"'").rstrip("/")
        for origin in allowed_origins_env.split(",")
        if origin.strip().strip("\"'").rstrip("/")
    ]
    if allowed_origins_env and allowed_origins_env != "*"
    else ["*"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=allowed_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY not found in environment variables")

gemini_service = GeminiService(GEMINI_API_KEY)
pdf_processor = PDFProcessor()


# Request/Response Models
class ChatRequest(BaseModel):
    question: str
    context: Optional[str] = None


class InterviewRequest(BaseModel):
    resume_text: str
    target_job_title: str
    difficulty: str = "medium"


class EvaluateAnswerRequest(BaseModel):
    question: str
    answer: str
    target_job_title: str
    resume_text: Optional[str] = None


class RewriteResumeRequest(BaseModel):
    resume_text: str
    target_job_title: str
    missing_skills: Optional[List[str]] = None
    custom_bullets: Optional[str] = None


class ProjectBlueprintRequest(BaseModel):
    project_title: str
    project_description: str
    technologies: List[str]
    target_job_title: str


class RoleCompareRequest(BaseModel):
    resume_text: str
    roles: List[str]


class AnalyzeResumeTextRequest(BaseModel):
    resume_text: str
    target_job_title: str
    include_resources: bool = True
    include_projects: bool = True
    job_description: Optional[str] = None


class CVAskDetailsRequest(BaseModel):
    target_job_title: str
    profile_data: Dict[str, Any]


class CVGenerateRequest(BaseModel):
    target_job_title: str
    profile_data: Dict[str, Any]
    ai_answers: Optional[List[Dict[str, str]]] = None


class CertFinderRequest(BaseModel):
    skills: List[str]
    target_job_title: str
    has_student_id: bool = True


# Health check endpoint
@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "Pathwise AI API",
        "version": "1.0.0",
        "team": "ANONYTE"
    }


@app.post("/api/analyze-resume", response_model=dict)
async def analyze_resume(
    resume: UploadFile = File(...),
    target_job_title: str = Form(...),
    include_resources: bool = Form(False),
    include_projects: bool = Form(False),
    job_description: Optional[str] = Form(None)
):
    """
    Analyze resume against target job title (and optional job description)
    
    Phase 1: Returns skills, gaps, match score, and roadmap
    Phase 2: Optionally includes resource links and project ideas
    """
    start_time = time.time()
    
    try:
        # Validate file type
        if not resume.filename or not resume.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Only PDF files are supported")
        
        # Read PDF bytes
        pdf_bytes = await resume.read()
        if not pdf_bytes:
            raise HTTPException(status_code=400, detail="Uploaded PDF file is empty")
        
        # Validate PDF
        if not pdf_processor.validate_pdf(pdf_bytes):
            raise HTTPException(status_code=400, detail="Invalid or corrupted PDF file")
        
        # Extract text from PDF
        resume_text = pdf_processor.extract_text_from_pdf(pdf_bytes)
        
        # Analyze with Gemini
        analysis = gemini_service.analyze_resume(
            resume_text=resume_text,
            target_job_title=target_job_title,
            include_resources=include_resources,
            include_projects=include_projects,
            job_description=job_description
        )
        
        # Calculate processing time
        processing_time = time.time() - start_time
        
        # Return response including extracted resume_text for downstream chat & interview features
        return {
            "success": True,
            "data": analysis.model_dump(),
            "resume_text": resume_text,
            "metadata": {
                "processing_time_seconds": round(processing_time, 2),
                "target_job_title": target_job_title,
                "resume_filename": resume.filename
            }
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/generate-interview")
async def generate_interview(request: InterviewRequest):
    """
    Generate mock interview questions (Phase 2)
    """
    try:
        questions = gemini_service.generate_interview_questions(
            resume_text=request.resume_text,
            target_job_title=request.target_job_title,
            difficulty=request.difficulty
        )
        
        return {
            "success": True,
            "questions": questions,
            "difficulty": request.difficulty
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Career advice chatbot endpoint
    """
    try:
        response = gemini_service.chat_career_advice(
            question=request.question,
            context=request.context
        )
        
        return {
            "success": True,
            "response": response
        }
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/evaluate-answer")
async def evaluate_answer(request: EvaluateAnswerRequest):
    """Evaluate a mock interview answer with rubric scores and an ideal response (Phase 3)."""
    try:
        evaluation = gemini_service.evaluate_interview_answer(
            question=request.question,
            answer=request.answer,
            target_job_title=request.target_job_title,
            resume_text=request.resume_text,
        )
        return {"success": True, "evaluation": evaluation.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/rewrite-resume")
async def rewrite_resume(request: RewriteResumeRequest):
    """Generate ATS-optimized Before/After resume bullet rewrites (Phase 3)."""
    try:
        rewrites = gemini_service.rewrite_resume_bullets(
            resume_text=request.resume_text,
            target_job_title=request.target_job_title,
            missing_skills=request.missing_skills,
            custom_bullets=request.custom_bullets,
        )
        return {"success": True, "data": rewrites.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/project-blueprint")
async def project_blueprint(request: ProjectBlueprintRequest):
    """Generate an architecture blueprint and README starter for a project idea (Phase 3)."""
    try:
        blueprint = gemini_service.generate_project_blueprint(
            project_title=request.project_title,
            project_description=request.project_description,
            technologies=request.technologies,
            target_job_title=request.target_job_title,
        )
        return {"success": True, "blueprint": blueprint.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/compare-roles")
async def compare_roles(request: RoleCompareRequest):
    """Compare candidate resume fit across up to 3 target roles (Phase 3)."""
    if not request.roles or len([r for r in request.roles if r.strip()]) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 target roles to compare")
    try:
        comparison = gemini_service.compare_target_roles(
            resume_text=request.resume_text,
            roles=request.roles,
        )
        return {"success": True, "data": comparison.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/analyze-resume-text")
async def analyze_resume_text(request: AnalyzeResumeTextRequest):
    """Analyze plain-text resume directly (used after generating a CV in the ATS Builder)."""
    start_time = time.time()
    if not request.resume_text.strip():
        raise HTTPException(status_code=400, detail="Resume text cannot be empty")
    try:
        analysis = gemini_service.analyze_resume(
            resume_text=request.resume_text,
            target_job_title=request.target_job_title,
            include_resources=request.include_resources,
            include_projects=request.include_projects,
            job_description=request.job_description,
        )
        processing_time = time.time() - start_time
        return {
            "success": True,
            "data": analysis.model_dump(),
            "resume_text": request.resume_text,
            "metadata": {
                "processing_time_seconds": round(processing_time, 2),
                "target_job_title": request.target_job_title,
                "resume_filename": "ai-generated-ats-cv.txt",
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/cv-builder/ask-details")
async def cv_builder_ask_details(request: CVAskDetailsRequest):
    """Inspect partial user details and ask AI follow-up questions for a stronger ATS CV."""
    try:
        result = gemini_service.ask_cv_details(
            target_job_title=request.target_job_title,
            profile_data=request.profile_data,
        )
        return {"success": True, "data": result.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/cv-builder/generate")
async def cv_builder_generate(request: CVGenerateRequest):
    """Audit user details and generate an ATS-approved resume."""
    try:
        result = gemini_service.build_and_check_ats_cv(
            target_job_title=request.target_job_title,
            profile_data=request.profile_data,
            ai_answers=request.ai_answers,
        )
        return {"success": True, "cv": result.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/find-certifications")
async def find_certifications(request: CertFinderRequest):
    """Find cheapest/free globally recognized certifications and Student ID perks."""
    try:
        result = gemini_service.find_affordable_certifications(
            skills_or_query=request.skills,
            target_job_title=request.target_job_title,
            has_student_id=request.has_student_id,
        )
        return {"success": True, "data": result.model_dump()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", 8000)),
        reload=True
    )
