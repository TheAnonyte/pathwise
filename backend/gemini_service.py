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


class CVFollowUpQuestion(BaseModel):
    id: str
    section: str
    question: str
    placeholder: str
    why_needed: str


class CVAskDetailsResponse(BaseModel):
    completion_estimate: int = Field(..., ge=0, le=100)
    missing_areas: List[str]
    questions: List[CVFollowUpQuestion]


class CVQualityCheck(BaseModel):
    category: str
    status: str  # "pass" or "warn"
    feedback: str


class CVExperienceEntry(BaseModel):
    role: str
    company: str
    duration: str
    bullets: List[str]


class CVProjectEntry(BaseModel):
    name: str
    tech_stack: str
    bullets: List[str]


class CVEducationEntry(BaseModel):
    degree: str
    institution: str
    year: str
    details: Optional[str] = None


class GeneratedATSResume(BaseModel):
    full_name: str
    headline: str
    contact_line: str
    professional_summary: str
    skills_grouped: List[str]
    experience: List[CVExperienceEntry] = Field(default_factory=list)
    projects: List[CVProjectEntry] = Field(default_factory=list)
    education: List[CVEducationEntry] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    ats_score: int = Field(..., ge=0, le=100)
    quality_checks: List[CVQualityCheck]
    improvement_tips: List[str]
    plain_text_resume: str


class CertificationOption(BaseModel):
    skill_or_topic: str
    credential_name: str
    provider: str
    recognition_level: str  # "Globally Recognized", "Industry Standard", "Verified Credential"
    cost_tier: str  # "100% Free", "Free Audit / Financial Aid", "Student Discount"
    estimated_cost: str
    student_id_benefit: str
    how_to_claim: str
    official_url: str


class StudentPerkItem(BaseModel):
    program_name: str
    provider: str
    benefit_summary: str
    eligibility: str
    official_url: str


class CertificationFinderResponse(BaseModel):
    strategy_summary: str
    recommendations: List[CertificationOption]
    student_perks: List[StudentPerkItem] = Field(default_factory=list)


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
            'gemini-3.5-flash-lite',    # Recommended fast free-tier model
            'gemini-flash-lite-latest', # Latest flash-lite alias
            'gemini-3.5-flash',         # Balanced 3.5 flash
            'gemini-3.7-flash',         # Newer 3.7 flash
            'gemini-3.8-flash',         # Latest 3.8 flash
            'gemini-flash-latest',      # Generic flash alias
            'gemini-3.1-flash-lite',    # Fallback flash-lite
            'gemini-4-argon',           # Fallback 4.x model
        ]
        
        last_error = None
        generation_config = {"response_mime_type": "application/json"} if json_mode else None
        
        for model_name in models_to_try:
            try:
                print(f"Attempting to use model: {model_name}")
                model = genai.GenerativeModel(model_name)
                if generation_config:
                    response = model.generate_content(
                        prompt,
                        generation_config=generation_config,
                        request_options={"timeout": 25},
                    )
                else:
                    response = model.generate_content(
                        prompt,
                        request_options={"timeout": 25},
                    )
                return response.text
            except Exception as e:
                print(f"Model {model_name} failed: {str(e)}")
                last_error = e
                continue
        
        # Log available models on server for debugging without flooding client response
        try:
            print("All specific models failed. Listing available models...")
            for m in genai.list_models():
                print(f"Available model: {m.name}")
        except Exception as e:
            print(f"Failed to list models: {str(e)}")
            
        error_msg = f"All AI models failed to generate content. Last error: {str(last_error)}"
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

    def ask_cv_details(
        self,
        target_job_title: str,
        profile_data: dict,
    ) -> CVAskDetailsResponse:
        """Analyze partial candidate info and ask targeted follow-up questions to build an ATS resume."""
        profile_json = json.dumps(profile_data, indent=2)
        prompt = f"""
You are an expert ATS resume coach interviewing a candidate who wants an ATS-approved resume for: {target_job_title}.

**Information Provided So Far:**
{profile_json}

**Task:**
1. Estimate how complete their details are (0-100) for building a strong ATS resume.
2. List missing or weak areas (e.g., "Quantified metrics in experience", "Missing contact links", "Project impact").
3. Ask 3 to 5 concise, high-value follow-up questions to gather missing details (metrics, tools, project outcomes, or certifications).

Return ONLY valid JSON:
{{
  "completion_estimate": 55,
  "missing_areas": ["Quantified results", "GitHub/LinkedIn URL"],
  "questions": [
    {{
      "id": "q1",
      "section": "experience",
      "question": "What measurable impact did your main project or job achieve (e.g., speed improvement, users served, hours saved)?",
      "placeholder": "e.g., Reduced report generation time from 4 hours to 10 minutes for 12 teammates",
      "why_needed": "ATS and recruiters prioritize quantified achievements over generic duties."
    }}
  ]
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return CVAskDetailsResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to generate follow-up questions: {str(e)}")

    def build_and_check_ats_cv(
        self,
        target_job_title: str,
        profile_data: dict,
        ai_answers: Optional[List[dict]] = None,
    ) -> GeneratedATSResume:
        """Check candidate details for gaps/issues and generate a clean ATS-approved resume."""
        profile_json = json.dumps(profile_data, indent=2)
        answers_json = json.dumps(ai_answers or [], indent=2)
        prompt = f"""
You are a senior technical recruiter and ATS (Applicant Tracking System) auditor creating an ATS-approved resume for: {target_job_title}.

**Candidate Raw Details:**
{profile_json}

**Follow-up Q&A Answers:**
{answers_json}

**Strict Rules:**
- NEVER invent fake companies, degrees, or technologies the candidate did not mention.
- Use strong action verbs, clean single-column ATS formatting, and clear grouped skills (e.g., "Languages: Python, SQL").
- Perform an honest ATS quality check on the submitted details:
  - Check Contact Info, Target Role Alignment, Action Verbs & Metrics, Skills Keyword Density, and Completeness.
  - Mark each check "pass" or "warn" with clear feedback.
- Provide `plain_text_resume`: the complete, cleanly formatted plain-text resume ready for ATS parsing.

Return ONLY valid JSON matching this schema:
{{
  "full_name": "Candidate Name",
  "headline": "Target Role | Core Strengths",
  "contact_line": "email • phone • location • linkedin/github",
  "professional_summary": "2-3 sentence ATS-aligned summary.",
  "skills_grouped": ["Languages: Python, JavaScript", "Frameworks: FastAPI, React"],
  "experience": [
    {{
      "role": "Software Developer",
      "company": "Company Name",
      "duration": "2024 - Present",
      "bullets": ["Action-verb bullet with impact..."]
    }}
  ],
  "projects": [
    {{
      "name": "Project Name",
      "tech_stack": "Python, FastAPI, PostgreSQL",
      "bullets": ["Built ... achieving ..."]
    }}
  ],
  "education": [
    {{
      "degree": "B.Tech in Computer Science",
      "institution": "University Name",
      "year": "2025",
      "details": "GPA or coursework if provided"
    }}
  ],
  "certifications": ["Certification if provided"],
  "ats_score": 84,
  "quality_checks": [
    {{"category": "Contact Info", "status": "pass", "feedback": "Email and profile links present."}},
    {{"category": "Quantified Impact", "status": "warn", "feedback": "Add specific percentages or latency numbers to bullet 2."}}
  ],
  "improvement_tips": ["Tip 1", "Tip 2"],
  "plain_text_resume": "NAME\\nHeadline\\n..."
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return GeneratedATSResume(**data)
        except Exception as e:
            raise ValueError(f"Failed to build ATS resume: {str(e)}")

    def find_affordable_certifications(
        self,
        skills_or_query: List[str],
        target_job_title: str,
        has_student_id: bool = True,
    ) -> CertificationFinderResponse:
        """Recommend the cheapest/free globally recognized certifications and Student ID perks."""
        topics = ", ".join([s.strip() for s in skills_or_query if s.strip()]) or target_job_title
        student_note = (
            "The candidate HAS a valid Student ID / university (.edu) email — prioritize official student packs, free academic vouchers, and verified student exam discounts."
            if has_student_id
            else "The candidate does NOT have a student ID — prioritize 100% free open credentials, Coursera financial aid, and lowest-cost globally recognized options."
        )
        prompt = f"""
You are a global technical career & certification advisor helping a candidate targeting: {target_job_title}.

**Skills / Certifications Requested:** {topics}
**Student Status:** {student_note}

**Task:**
1. Recommend 4 to 6 of the **cheapest or completely free, globally recognized** certifications, badges, or verified credentials covering those exact skills.
   - Examples of real globally recognized programs: GitHub Student Developer Pack, Microsoft Learn / Azure Fundamentals (Student discount), AWS Educate / AWS Skill Builder, Google Cloud Skills Boost, freeCodeCamp certifications, MongoDB University, Cisco Networking Academy, Linux Foundation free courses, Coursera Financial Aid, Kaggle Learn, Harvard CS50.
   - Only provide official well-known portal URLs (e.g., https://education.github.com/pack, https://learn.microsoft.com/, https://www.freecodecamp.org/learn, https://explore.skillbuilder.aws/, https://cloud.google.com/edu, https://learn.mongodb.com/, https://www.coursera.org/financial-aid). Never invent fake promo codes or fake URLs.
2. Include 3 to 4 high-value **Global Student ID Benefits** (`student_perks`) relevant to {target_job_title} (free cloud credits, IDE licenses, exam discounts, or learning platforms).

Return ONLY valid JSON matching this schema:
{{
  "strategy_summary": "1-2 sentence advice on sequencing these free/low-cost credentials for maximum resume impact.",
  "recommendations": [
    {{
      "skill_or_topic": "Cloud & DevOps",
      "credential_name": "Microsoft Certified: Azure Fundamentals (AZ-900)",
      "provider": "Microsoft Learn",
      "recognition_level": "Globally Recognized",
      "cost_tier": "Student Discount",
      "estimated_cost": "Free learning path; exam discounted ~30-45% (or free via academic voucher events)",
      "student_id_benefit": "Verify academic status on Microsoft Learn for student exam discounts and free Azure for Students credits.",
      "how_to_claim": "Complete the free Microsoft Learn path and verify your .edu / student ID at Pearson VUE checkout.",
      "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/"
    }}
  ],
  "student_perks": [
    {{
      "program_name": "GitHub Student Developer Pack",
      "provider": "GitHub Education",
      "benefit_summary": "Free cloud credits (Azure/DigitalOcean), JetBrains IDEs, free domains, and developer tools.",
      "eligibility": "Valid school email (.edu) or uploaded student ID card.",
      "official_url": "https://education.github.com/pack"
    }}
  ]
}}
"""
        try:
            response_text = self._generate_with_fallback(prompt, json_mode=True)
            data = self._parse_json_response(response_text)
            return CertificationFinderResponse(**data)
        except Exception as e:
            raise ValueError(f"Failed to find certifications: {str(e)}")
