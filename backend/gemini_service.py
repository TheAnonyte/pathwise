"""
Gemini AI Service for Pathwise AI
Handles career analysis, skill gap identification, and roadmap generation
"""

import google.generativeai as genai
import json
from typing import Any, List, Optional
from pydantic import BaseModel, Field


# Pydantic models for structured responses
class Skill(BaseModel):
    name: str
    proficiency: Optional[str] = None


class MissingSkill(BaseModel):
    name: str
    importance: str  # "Critical", "Important", "Nice-to-have"
    reason: str


class RoadmapWeek(BaseModel):
    week: int
    focus: str
    topics: List[str]
    resources: Optional[List[str]] = None  # Phase 2


class ProjectIdea(BaseModel):
    title: str
    description: str
    technologies: List[str]
    difficulty: str  # "Beginner", "Intermediate", "Advanced"


class CareerAnalysisResponse(BaseModel):
    current_skills: List[Skill]
    missing_skills: List[MissingSkill]
    match_score: int = Field(..., ge=0, le=100)
    roadmap: List[RoadmapWeek]
    project_ideas: Optional[List[ProjectIdea]] = None  # Phase 2


class InterviewEvaluationResponse(BaseModel):
    overall_score: int = Field(..., ge=0, le=10)
    technical_accuracy: int = Field(..., ge=0, le=10)
    clarity_structure: int = Field(..., ge=0, le=10)
    strengths: List[str]
    improvements: List[str]
    ideal_answer: str
    follow_up_tip: str


class BulletRewrite(BaseModel):
    original: str
    improved: str
    added_keywords: List[str]
    why_it_works: str


class ResumeRewriteResponse(BaseModel):
    ats_summary: str
    matched_keywords: List[str]
    missing_keywords: List[str]
    rewrites: List[BulletRewrite]


class ProjectBlueprintResponse(BaseModel):
    architecture_summary: str
    folder_structure: List[str]
    core_features: List[str]
    sprint_plan: List[str]
    readme_snippet: str


class RoleComparisonItem(BaseModel):
    role_title: str
    match_score: int = Field(..., ge=0, le=100)
    top_matching_skills: List[str]
    key_gaps: List[str]
    estimated_ramp_weeks: int = Field(..., ge=1, le=52)
    verdict: str


class RoleComparisonResponse(BaseModel):
    comparisons: List[RoleComparisonItem]


class GeminiService:
    """Handles all Gemini AI interactions for career analysis"""
    
    def __init__(self, api_key: str):
        """
        Initialize Gemini service
        
        Args:
            api_key: Google Gemini API key
        """
        genai.configure(api_key=api_key)
    
    def _generate_with_fallback(self, prompt: str, json_mode: bool = False) -> str:
        """
        Generate content by trying multiple models until one succeeds
        """
        models_to_try = [
            'gemini-2.0-flash',        # Most reliable current version
            'gemini-2.0-flash-lite',   # Faster alternative
            'gemini-2.0-flash-001',    # Pinned version
            'gemini-2.5-flash',        # Newest experimental
            'gemini-flash-latest',     # Generic alias
        ]
        
        last_error = None
        generation_config = {"response_mime_type": "application/json"} if json_mode else None
        
        for model_name in models_to_try:
            try:
                print(f"Attempting to use model: {model_name}")
                model = genai.GenerativeModel(model_name)
                if generation_config:
                    response = model.generate_content(prompt, generation_config=generation_config)
                else:
                    response = model.generate_content(prompt)
                return response.text
            except Exception as e:
                print(f"Model {model_name} failed: {str(e)}")
                last_error = e
                continue
        
        # If all failed, try to list available models for debugging
        available_models = []
        try:
            print("All specific models failed. Listing available models...")
            for m in genai.list_models():
                available_models.append(m.name)
                print(f"Available model: {m.name}")
        except Exception as e:
            print(f"Failed to list models: {str(e)}")
            available_models = [f"Failed to list models: {str(e)}"]
            
        error_msg = f"All AI models failed to generate content. Last error: {str(last_error)}. Available models: {', '.join(available_models)}"
        raise ValueError(error_msg)

    @staticmethod
    def _parse_json_response(response_text: str) -> Any:
        """Strip optional markdown code fences and parse JSON."""
        cleaned = response_text.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```", 1)[1].split("```", 1)[0].strip()
        return json.loads(cleaned)

    def analyze_resume(
        self, 
        resume_text: str, 
        target_job_title: str,
        include_resources: bool = False,
        include_projects: bool = False,
        job_description: Optional[str] = None
    ) -> CareerAnalysisResponse:
        """
        Analyze resume against target job title (and optional job description)
        
        Args:
            resume_text: Extracted text from resume
            target_job_title: Desired job role
            include_resources: Include resource links (Phase 2)
            include_projects: Include project ideas (Phase 2)
            job_description: Optional job posting text for tighter matching
            
        Returns:
            Structured career analysis response
        """
        prompt = self._build_analysis_prompt(
            resume_text, 
            target_job_title,
            include_resources,
            include_projects,
            job_description
        )
        
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            analysis_data = self._parse_json_response(response_text)
            
            # Validate and return structured response
            return CareerAnalysisResponse(**analysis_data)
            
        except Exception as e:
            raise ValueError(f"Failed to analyze resume: {str(e)}")
    
    def _build_analysis_prompt(
        self, 
        resume_text: str, 
        target_job_title: str,
        include_resources: bool,
        include_projects: bool,
        job_description: Optional[str] = None
    ) -> str:
        """Build the structured prompt for Gemini"""
        
        resource_instruction = ""
        if include_resources:
            resource_instruction = """
            - For each roadmap week, include a "resources" array with 2-3 relevant learning resources (YouTube channels, documentation links, or course names)
            """
        
        project_instruction = ""
        if include_projects:
            project_instruction = """
            - Include a "project_ideas" array with 3 unique project suggestions that would strengthen the resume for this role
            - Each project should have: title, description, technologies (array), and difficulty level
            """

        jd_section = ""
        if job_description and job_description.strip():
            jd_section = f"\n**Target Job Description:**\n{job_description.strip()}\n"
        
        prompt = f"""
You are an expert career advisor and technical recruiter. Analyze the following resume against the target job title and provide a comprehensive career gap analysis.

**Target Job Title:** {target_job_title}
{jd_section}
**Resume Content:**
{resume_text}

**Instructions:**
Provide a detailed JSON response with the following structure:

1. **current_skills**: Array of skills found in the resume
   - Each skill should have: name, proficiency (if mentioned)

2. **missing_skills**: Array of skills required for the target role but missing from the resume
   - Each skill should have: name, importance ("Critical", "Important", or "Nice-to-have"), reason (why it's needed)

3. **match_score**: Integer from 0-100 indicating how well the candidate matches the target role
   - Consider: skill overlap, experience level, domain knowledge, and career trajectory

4. **roadmap**: Array of 4-8 weekly learning plans to bridge the skill gap
   - Each week should have: week (number), focus (main theme), topics (array of specific things to learn)
   {resource_instruction}

{project_instruction}

**CRITICAL:** Return ONLY valid JSON. No markdown formatting, no explanations, just the JSON object.

**Example Structure:**
{{
  "current_skills": [
    {{"name": "Python", "proficiency": "Intermediate"}},
    {{"name": "SQL", "proficiency": "Beginner"}}
  ],
  "missing_skills": [
    {{"name": "FastAPI", "importance": "Critical", "reason": "Required for building modern Python APIs"}},
    {{"name": "Docker", "importance": "Important", "reason": "Essential for deployment and containerization"}}
  ],
  "match_score": 65,
  "roadmap": [
    {{
      "week": 1,
      "focus": "FastAPI Fundamentals",
      "topics": ["REST API basics", "FastAPI setup", "Path operations", "Request/Response models"]
      {', "resources": ["FastAPI Official Docs", "freeCodeCamp FastAPI Tutorial"]' if include_resources else ''}
    }}
  ]
  {', "project_ideas": [{"title": "Task Management API", "description": "Build a REST API with CRUD operations", "technologies": ["FastAPI", "PostgreSQL", "Docker"], "difficulty": "Intermediate"}]' if include_projects else ''}
}}

Now analyze the resume and provide the JSON response:
"""
        return prompt
    
    def generate_interview_questions(
        self, 
        resume_text: str, 
        target_job_title: str,
        difficulty: str = "medium"
    ) -> List[str]:
        """
        Generate mock interview questions (Phase 2)
        
        Args:
            resume_text: Extracted resume text
            target_job_title: Target role
            difficulty: Question difficulty (easy, medium, hard)
            
        Returns:
            List of interview questions
        """
        prompt = f"""
You are conducting a mock interview for a {target_job_title} position.

**Candidate's Resume:**
{resume_text}

**Instructions:**
Generate 5 {difficulty}-level interview questions based on:
1. The candidate's listed experience and projects
2. Common questions for {target_job_title} roles
3. Technical depth appropriate for their experience level

Return ONLY a JSON array of question strings.

Example: ["Question 1?", "Question 2?", "Question 3?", "Question 4?", "Question 5?"]
"""
        
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            questions = self._parse_json_response(response_text)
            return questions
            
        except Exception as e:
            raise ValueError(f"Failed to generate interview questions: {str(e)}")
    
    def chat_career_advice(self, question: str, context: Optional[str] = None) -> str:
        """
        Answer career-related questions
        
        Args:
            question: User's question
            context: Optional context (resume, previous analysis)
            
        Returns:
            AI response
        """
        context_text = f"\n\n**Context:**\n{context}" if context else ""
        
        prompt = f"""
You are a helpful career advisor. Answer the following question concisely and professionally.

**Question:** {question}
{context_text}

Provide a clear, actionable answer in 2-3 paragraphs.
"""
        
        try:
            response_text = self._generate_with_fallback(prompt)
            return response_text.strip()
        except Exception as e:
            raise ValueError(f"Failed to generate response: {str(e)}")

    def evaluate_interview_answer(
        self,
        question: str,
        answer: str,
        target_job_title: str,
        resume_text: Optional[str] = None,
    ) -> InterviewEvaluationResponse:
        """Evaluate a candidate's mock interview answer with rubric scores and an ideal response."""
        resume_context = f"\n**Candidate Resume:**\n{resume_text}\n" if resume_text else ""
        prompt = f"""
You are a senior technical interviewer evaluating a candidate for a {target_job_title} role.
{resume_context}
**Interview Question:** {question}
**Candidate's Answer:** {answer}

Grade the answer fairly and constructively. Return ONLY valid JSON matching this schema:
{{
  "overall_score": 7,
  "technical_accuracy": 8,
  "clarity_structure": 7,
  "strengths": ["Clear explanation of ...", "Good use of ..."],
  "improvements": ["Mention specific metrics or trade-offs", "Connect to ..."],
  "ideal_answer": "A concise, high-impact 3-5 sentence sample answer demonstrating STAR / technical depth.",
  "follow_up_tip": "One actionable tip to ace a follow-up question on this topic."
}}
Scores must be integers from 0 to 10.
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return InterviewEvaluationResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to evaluate interview answer: {str(e)}")

    def rewrite_resume_bullets(
        self,
        resume_text: str,
        target_job_title: str,
        missing_skills: Optional[List[str]] = None,
        custom_bullets: Optional[str] = None,
    ) -> ResumeRewriteResponse:
        """Generate ATS-optimized Before -> After resume bullet rewrites without fabricating experience."""
        missing_list = ", ".join(missing_skills or []) or "N/A"
        extra_section = (
            f"\n**Additional Bullets Provided by Candidate:**\n{custom_bullets.strip()}\n"
            if custom_bullets and custom_bullets.strip()
            else ""
        )
        prompt = f"""
You are an expert ATS resume strategist and hiring manager for {target_job_title} roles.

**Candidate Resume:**
{resume_text}
{extra_section}
**Identified Target Role Skill Gaps:** {missing_list}

**Strict Rules:**
- Extract 3 to 5 existing resume bullets or project/experience statements (prioritizing any Additional Bullets if provided).
- Rewrite each bullet using strong action verbs, measurable impact framing (use realistic placeholders like "[X%]" only if metrics are missing, never invent fake company names or technologies the candidate didn't use), and relevant ATS keywords where truthful.
- Identify which ATS keywords from the target role are already matched vs. missing.

Return ONLY valid JSON matching this exact structure:
{{
  "ats_summary": "1-2 sentence assessment of the resume's ATS readiness for {target_job_title}.",
  "matched_keywords": ["Python", "REST API"],
  "missing_keywords": ["FastAPI", "Docker"],
  "rewrites": [
    {{
      "original": "Exact or close original line from resume",
      "improved": "Action-oriented, quantified, ATS-aligned rewrite",
      "added_keywords": ["RESTful APIs", "SQLite"],
      "why_it_works": "Brief explanation of why recruiters prefer this version."
    }}
  ]
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return ResumeRewriteResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to rewrite resume bullets: {str(e)}")

    def generate_project_blueprint(
        self,
        project_title: str,
        project_description: str,
        technologies: List[str],
        target_job_title: str,
    ) -> ProjectBlueprintResponse:
        """Generate a concrete implementation blueprint and starter README for a suggested project."""
        tech_str = ", ".join(technologies)
        prompt = f"""
You are a principal software architect helping a candidate build a portfolio project for a {target_job_title} role.

**Project Title:** {project_title}
**Description:** {project_description}
**Technologies:** {tech_str}

Return ONLY valid JSON matching this exact structure:
{{
  "architecture_summary": "2-3 sentences explaining the system architecture and data flow.",
  "folder_structure": [
    "src/",
    "src/api/routes.py",
    "src/services/core.py",
    "tests/test_api.py",
    "Dockerfile",
    "README.md"
  ],
  "core_features": ["Feature 1", "Feature 2", "Feature 3", "Feature 4"],
  "sprint_plan": [
    "Day 1-2: ...",
    "Day 3-5: ...",
    "Day 6-8: ...",
    "Day 9-10: ..."
  ],
  "readme_snippet": "# {project_title}\\n\\nShort crisp README markdown starter with setup & architecture highlights."
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return ProjectBlueprintResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to generate project blueprint: {str(e)}")

    def compare_target_roles(
        self,
        resume_text: str,
        roles: List[str],
    ) -> RoleComparisonResponse:
        """Compare how well a candidate's resume fits up to 3 alternative target roles."""
        cleaned_roles = [r.strip() for r in roles if r.strip()][:3]
        roles_list = "\n".join(f"- {r}" for r in cleaned_roles)
        prompt = f"""
You are a career strategist comparing a candidate's fit across multiple target roles.

**Candidate Resume:**
{resume_text}

**Roles to Compare:**
{roles_list}

Evaluate each role objectively based on the candidate's current resume. Return ONLY valid JSON:
{{
  "comparisons": [
    {{
      "role_title": "Role Name",
      "match_score": 72,
      "top_matching_skills": ["Skill 1", "Skill 2", "Skill 3"],
      "key_gaps": ["Gap 1", "Gap 2"],
      "estimated_ramp_weeks": 4,
      "verdict": "1-sentence strategic summary of this career pivot."
    }}
  ]
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return RoleComparisonResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to compare target roles: {str(e)}")
