# Pathwise AI - AI-Powered Career Advisor

**Version:** 1.0 (Hackathon Edition)  
**Developer Team:** Team ANONYTE

An intelligent platform that bridges the gap between a candidate's current skills and their desired job role. Using AI-driven resume parsing and skill-gap analysis, it provides personalized roadmaps and interview preparation.

## 🚀 Features

### Phase 1: Core MVP
- **Resume Parser**: Extract text and skills from PDF resumes
- **Skill Gap Analysis**: Compare your skills against target job requirements
- **Match Score**: Visual gauge showing job readiness percentage
- **Learning Roadmap**: 4-8 week structured learning plan

### Phase 2: Enhanced Experience
- **AI Interviewer**: Mock interview questions based on your resume
- **Resource Links**: Curated YouTube/Documentation for each roadmap item
- **Project Ideas**: 3 unique project suggestions to strengthen your resume
- **Career Chatbot**: Ask follow-up career questions

## 🛠️ Tech Stack

- **Backend**: FastAPI (Python) with async processing
- **Frontend**: React.js + Vite + Tailwind CSS
- **AI Engine**: Google Gemini 1.5 Flash
- **PDF Processing**: PyMuPDF (fitz)
- **Styling**: Dark mode with neon accents (Team ANONYTE branding)

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- Google Gemini API Key ([Get one here](https://makersuite.google.com/app/apikey))

## 🔧 Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd pathwise-ai/backend
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Create a `.env` file from the example:
```bash
cp .env.example .env
```

5. Add your Gemini API key to `.env`:
```
GEMINI_API_KEY=your_actual_api_key_here
```

6. Run the backend server:
```bash
python main.py
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd pathwise-ai/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## 🎯 Usage

1. Open `http://localhost:3000` in your browser
2. Enter your target job title (e.g., "Python Developer")
3. Upload your resume (PDF format)
4. Click "Analyze My Career Path"
5. View your personalized dashboard with:
   - Job match score
   - Current skills
   - Missing skills (skill gaps)
   - 4-8 week learning roadmap
   - Project ideas
6. Use the chatbot to:
   - Ask career questions
   - Start a mock interview (Easy/Medium/Hard)

## 📊 Success Metrics

- **Processing Time**: Under 10 seconds for full analysis
- **Accuracy**: LLM correctly identifies at least 80% of relevant skills
- **UI/UX**: Professional, "Company-Ready" dashboard layout

## 🎨 Design

The application features a dark mode aesthetic with neon accents (cyan, purple, pink) representing Team ANONYTE's branding. The UI includes:
- Glassmorphism effects
- Smooth animations
- Gradient backgrounds
- Neon glow effects

## 📁 Project Structure

```
pathwise-ai/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── pdf_processor.py     # PDF text extraction
│   ├── gemini_service.py    # Gemini AI integration
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── CareerChatbot.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
└── README.md
```

## 🔌 API Endpoints

### `POST /api/analyze-resume`
Analyze resume against target job title
- **Body**: FormData with `resume` (PDF file), `target_job_title`, `include_resources`, `include_projects`
- **Response**: Analysis data with skills, gaps, match score, and roadmap

### `POST /api/generate-interview`
Generate mock interview questions
- **Body**: `{ resume_text, target_job_title, difficulty }`
- **Response**: Array of interview questions

### `POST /api/chat`
Career advice chatbot
- **Body**: `{ question, context }`
- **Response**: AI-generated career advice

## 🚧 Future Roadmap

- Direct LinkedIn profile scraping
- Integration with Job APIs (LinkedIn/Indeed)
- Portfolio website generator based on parsed resume
- Multi-language support
- Resume improvement suggestions

## 👥 Team ANONYTE

Built with ❤️ by Team ANONYTE for hackathons and beyond.

## 📄 License

This project is open source and available for educational purposes.
