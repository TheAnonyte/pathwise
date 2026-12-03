import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
    AlertCircle,
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    FileCheck2,
    FileText,
    Upload,
    X,
} from 'lucide-react'
import { apiUrl } from '../config/api'
import { SAMPLE_PRESETS } from '../data/samplePresets'
import ATSResumeBuilder from './ATSResumeBuilder'

const ANALYSIS_STEPS = [
    'Extracting text and section structure from PDF',
    'Mapping verified skills from your background',
    'Benchmarking gaps against target role requirements',
    'Assembling weekly learning plan and project briefs',
]

const PATH_NODES = [
    {
        id: 'baseline',
        step: '01',
        label: 'Resume Baseline',
        detail: 'Parses PDF sections & detects verified skills',
        cx: 36,
        cy: 76,
    },
    {
        id: 'gaps',
        step: '02',
        label: 'Gap Priority',
        detail: 'Isolates critical requirements vs. nice-to-haves',
        cx: 196,
        cy: 46,
    },
    {
        id: 'ready',
        step: '03',
        label: 'Role Readiness',
        detail: 'Weekly milestones, ATS CV & graded interview prep',
        cx: 364,
        cy: 18,
    },
]

const WORKFLOW_LEDGER = [
    {
        numeral: '01',
        title: 'Skill & Gap Audit',
        detail:
            'Extracts skills from your resume, scores role alignment, and ranks missing capabilities into Critical, Important, and Supporting tiers.',
    },
    {
        numeral: '02',
        title: 'Weekly Plan & Project Briefs',
        detail:
            'Turns skill gaps into a 4–8 week milestone checklist with external study references and copyable architecture blueprints.',
    },
    {
        numeral: '03',
        title: 'ATS CV Builder & Interview Prep',
        detail:
            'Drafts or rewrites single-column ATS resumes from rough notes and grades mock interview answers on technical accuracy and clarity.',
    },
]

const GLOBAL_PLACEMENTS = [
    { name: 'Ananya Krishnan', city: 'Chennai, IN', offer: 'SDE Intern', company: 'Microsoft' },
    { name: 'Lucas Almeida', city: 'São Paulo, BR', offer: 'Backend Engineer', company: 'Stripe' },
    { name: 'Haruto Takahashi', city: 'Tokyo, JP', offer: 'ML Intern', company: 'NVIDIA' },
    { name: 'Amara Okafor', city: 'Lagos, NG', offer: 'Cloud Intern', company: 'Amazon' },
    { name: 'Elena Fischer', city: 'Munich, DE', offer: 'Data Engineer', company: 'SAP' },
    { name: 'Mateo Morales', city: 'Mexico City, MX', offer: 'Product Intern', company: 'Shopify' },
    { name: 'Ji-hoon Park', city: 'Seoul, KR', offer: 'Systems Engineer', company: 'Samsung Research' },
    { name: 'Chloé Bernard', city: 'Paris, FR', offer: 'Applied AI Intern', company: 'Datadog' },
    { name: 'Rohan Deshmukh', city: 'Pune, IN', offer: 'Platform Engineer', company: 'Atlassian' },
    { name: 'Maya Patel', city: 'Toronto, CA', offer: 'SWE Intern', company: 'Google' },
    { name: 'Sofia Lindqvist', city: 'Stockholm, SE', offer: 'Backend Intern', company: 'Spotify' },
    { name: 'Daniel Tan', city: 'Singapore, SG', offer: 'Infra Engineer', company: 'Grab' },
]

function formatFileSize(bytes) {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function LandingPage({
    hasExistingAnalysis,
    setAnalysisData,
    setResumeText,
    setTargetJobTitle,
}) {
    const navigate = useNavigate()
    const [jobTitle, setJobTitle] = useState('')
    const [jobDescription, setJobDescription] = useState('')
    const [showJobDescription, setShowJobDescription] = useState(false)
    const [resume, setResume] = useState(null)
    const [isDragging, setIsDragging] = useState(false)
    const [loading, setLoading] = useState(false)
    const [loadingStep, setLoadingStep] = useState(0)
    const [elapsedSeconds, setElapsedSeconds] = useState(0)
    const [error, setError] = useState('')
    const [showCvBuilder, setShowCvBuilder] = useState(false)
    const [activeNode, setActiveNode] = useState(1)
    const lowerBandRef = useRef(null)

    useEffect(() => {
        axios.get(apiUrl('/'), { timeout: 90000 }).catch(() => {})
    }, [])

    useEffect(() => {
        const el = lowerBandRef.current
        if (!el) return
        if (typeof IntersectionObserver === 'undefined') {
            el.classList.add('is-visible')
            return
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible')
                        observer.unobserve(entry.target)
                    }
                })
            },
            { threshold: 0.1 }
        )
        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (!loading) {
            setLoadingStep(0)
            setElapsedSeconds(0)
            return
        }

        const stepInterval = setInterval(() => {
            setLoadingStep((prev) => (prev < ANALYSIS_STEPS.length - 1 ? prev + 1 : prev))
        }, 2400)

        const timerInterval = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1)
        }, 1000)

        return () => {
            clearInterval(stepInterval)
            clearInterval(timerInterval)
        }
    }, [loading])

    const validateAndSetFile = (file) => {
        if (!file) return
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
        if (isPdf) {
            setResume(file)
            setError('')
        } else {
            setError('Please upload a valid PDF file (.pdf).')
            setResume(null)
        }
    }

    const handleFileChange = (e) => {
        validateAndSetFile(e.target.files?.[0])
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        if (!loading) setIsDragging(true)
    }

    const handleDragLeave = (e) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setIsDragging(false)
        if (loading) return
        validateAndSetFile(e.dataTransfer.files?.[0])
    }

    const handleLoadPreset = (preset) => {
        setAnalysisData({ ...preset.analysisData, _isDemo: true })
        setTargetJobTitle(preset.targetJobTitle)
        setResumeText(preset.resumeText)
        navigate('/dashboard')
    }

    const handleAnalyzeGeneratedCV = async (plainText, builtJobTitle) => {
        const response = await axios.post(
            apiUrl('/api/analyze-resume-text'),
            {
                resume_text: plainText,
                target_job_title: builtJobTitle,
                include_resources: true,
                include_projects: true,
            },
            { timeout: 120000 }
        )
        if (response.data.success) {
            setAnalysisData(response.data.data)
            setTargetJobTitle(builtJobTitle)
            setResumeText(response.data.resume_text || plainText)
            setShowCvBuilder(false)
            navigate('/dashboard')
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!jobTitle.trim()) {
            setError('Enter a target job title before running an analysis.')
            return
        }

        if (!resume) {
            setError('Upload a PDF resume—or open the ATS Resume Builder to create one.')
            return
        }

        setLoading(true)
        setError('')

        try {
            const formData = new FormData()
            formData.append('resume', resume)
            formData.append('target_job_title', jobTitle.trim())
            formData.append('include_resources', 'true')
            formData.append('include_projects', 'true')
            if (jobDescription.trim()) {
                formData.append('job_description', jobDescription.trim())
            }

            const response = await axios.post(apiUrl('/api/analyze-resume'), formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                timeout: 120000,
            })

            if (response.data.success) {
                setAnalysisData(response.data.data)
                setTargetJobTitle(jobTitle.trim())
                setResumeText(response.data.resume_text || '')
                navigate('/dashboard')
            } else {
                setError('Analysis failed. Please try again.')
            }
        } catch (err) {
            if (err.code === 'ECONNABORTED') {
                setError('Request timed out. The server may have been waking up from sleep — please try again.')
            } else if (err.response) {
                setError(err.response.data.detail || 'Server error. Please try again.')
            } else if (err.request) {
                setError('Cannot connect to server. Please ensure the backend is running.')
            } else {
                setError('An unexpected error occurred.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-paper text-ink flex flex-col relative overflow-x-hidden">
            {/* Animated Technical Drafting Background */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
                <div className="absolute -inset-16 studio-bg-grid opacity-75" />
                <svg
                    viewBox="0 0 600 600"
                    className="absolute -top-32 -right-32 w-[520px] h-[520px] text-rule studio-orbit-slow opacity-70"
                    fill="none"
                >
                    <circle cx="300" cy="300" r="240" stroke="currentColor" strokeWidth="1" strokeDasharray="6 8" />
                    <circle cx="300" cy="300" r="170" stroke="#0047FF" strokeOpacity="0.18" strokeWidth="1" />
                    <line x1="300" y1="20" x2="300" y2="580" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
                    <line x1="20" y1="300" x2="580" y2="300" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
                </svg>
                <svg
                    viewBox="0 0 420 420"
                    className="absolute bottom-12 -left-28 w-[360px] h-[360px] text-rule studio-orbit-reverse opacity-60 hidden md:block"
                    fill="none"
                >
                    <circle cx="210" cy="210" r="180" stroke="currentColor" strokeWidth="1" strokeDasharray="3 9" />
                    <rect
                        x="95"
                        y="95"
                        width="230"
                        height="230"
                        stroke="#0047FF"
                        strokeOpacity="0.12"
                        strokeWidth="1"
                    />
                </svg>
                <div className="absolute top-1/3 left-10 w-3 h-3 border-t border-l border-accent/40 studio-float-slow hidden lg:block" />
                <div
                    className="absolute bottom-1/4 right-16 w-4 h-4 border-b border-r border-accent/40 studio-float-slow hidden lg:block"
                    style={{ animationDelay: '2.5s' }}
                />
            </div>

            {/* Precision Studio Masthead */}
            <header className="border-b border-rule bg-surface sticky top-0 z-30">
                <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" aria-hidden="true" />
                            <span className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-ink">
                                Pathwise
                            </span>
                        </div>
                        <span className="hidden sm:inline text-rule" aria-hidden="true">
                            |
                        </span>
                        <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                            Career &amp; Resume Workbench
                        </span>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4">
                        {hasExistingAnalysis && (
                            <Link
                                to="/dashboard"
                                className="group inline-flex items-center gap-1.5 font-mono text-xs text-accent hover:text-accent-hover transition-colors"
                            >
                                <span>Resume last scan</span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={() => setShowCvBuilder(true)}
                            disabled={loading}
                            className="studio-btn-secondary px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                            <FileCheck2 className="w-3.5 h-3.5 text-accent" />
                            <span>Build ATS CV</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Moving Global Student Placement & Internship Ticker Bar */}
            <div className="relative z-20 bg-ink text-paper border-b border-ink overflow-hidden">
                <div className="flex items-center">
                    <div className="bg-accent text-white font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-semibold px-3 sm:px-4 py-2 flex-shrink-0 z-10 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
                        <span>Global Offers</span>
                    </div>
                    <div className="marquee-wrapper flex-1 overflow-hidden py-2">
                        <div className="marquee-track">
                            {[0, 1].map((dupIndex) => (
                                <div key={dupIndex} className="flex items-center shrink-0">
                                    {GLOBAL_PLACEMENTS.map((item, idx) => (
                                        <span
                                            key={`${dupIndex}-${idx}`}
                                            className="inline-flex items-center gap-2 px-5 font-mono text-[11px] sm:text-xs whitespace-nowrap"
                                        >
                                            <span className="font-semibold text-white">{item.name}</span>
                                            <span className="text-slate-400">({item.city})</span>
                                            <span className="text-slate-300">→</span>
                                            <span className="text-emerald-300 font-medium">{item.offer}</span>
                                            <span className="text-slate-400">@</span>
                                            <span className="text-white font-semibold">{item.company}</span>
                                            <span className="text-slate-600 pl-3" aria-hidden="true">
                                                /
                                            </span>
                                        </span>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 relative z-10">
                {/* Hero Asymmetric 12-Column Grid */}
                <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        {/* Left Column (7 cols): Kinetic Typography + Interactive Trajectory Diagram */}
                        <div className="lg:col-span-7 space-y-6">
                            <div className="reveal-hero reveal-delay-1 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-surface border border-rule">
                                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent font-medium">
                                    01 // Skill Gap &amp; ATS Workbench
                                </span>
                            </div>

                            <h1 className="font-display text-[2.25rem] sm:text-[3rem] lg:text-[3.6rem] leading-[1.06] tracking-[-0.03em] font-bold text-ink max-w-2xl">
                                <span className="line-mask">
                                    <span className="line-reveal line-delay-1">
                                        See the exact distance
                                    </span>
                                </span>
                                <span className="line-mask">
                                    <span className="line-reveal line-delay-2">
                                        between your resume
                                    </span>
                                </span>
                                <span className="line-mask">
                                    <span className="line-reveal line-delay-3">
                                        and <span className="text-accent">the offer.</span>
                                    </span>
                                </span>
                            </h1>

                            <p className="reveal-hero reveal-delay-3 text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                                Upload a PDF resume and target job title—or paste a live job description. Pathwise extracts your baseline skills, ranks missing requirements, and maps a week-by-week plan.
                            </p>

                            {/* Interactive Animated Trajectory Graphic */}
                            <div className="reveal-hero reveal-delay-4 studio-panel p-4 sm:p-5 max-w-xl">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                                        Trajectory Map
                                    </span>
                                    <span className="font-mono text-[11px] text-accent font-medium">
                                        {PATH_NODES[activeNode].step} / {PATH_NODES[activeNode].label}
                                    </span>
                                </div>

                                <svg
                                    viewBox="0 0 400 96"
                                    className="w-full h-24 overflow-visible"
                                    role="img"
                                    aria-label="Three-stage Pathwise progression diagram"
                                >
                                    {/* Baseline dashed reference */}
                                    <line
                                        x1="36"
                                        y1="76"
                                        x2="364"
                                        y2="76"
                                        stroke="#D4D9E2"
                                        strokeWidth="1"
                                        strokeDasharray="4 4"
                                    />
                                    {/* Animated Trajectory Curve */}
                                    <path
                                        d="M 36 76 C 110 74, 130 50, 196 46 C 264 42, 300 22, 364 18"
                                        fill="none"
                                        stroke="#0047FF"
                                        strokeWidth="2.25"
                                        strokeLinecap="round"
                                        className="svg-draw-path"
                                    />
                                    {PATH_NODES.map((node, idx) => {
                                        const isActive = activeNode === idx
                                        return (
                                            <g
                                                key={node.id}
                                                className="cursor-pointer"
                                                onMouseEnter={() => setActiveNode(idx)}
                                                onClick={() => setActiveNode(idx)}
                                            >
                                                {isActive && (
                                                    <circle
                                                        cx={node.cx}
                                                        cy={node.cy}
                                                        r="10"
                                                        fill="none"
                                                        stroke="#0047FF"
                                                        strokeWidth="1.5"
                                                        className="svg-node-ping"
                                                    />
                                                )}
                                                <circle
                                                    cx={node.cx}
                                                    cy={node.cy}
                                                    r={isActive ? 6 : 4.5}
                                                    fill={isActive ? '#0047FF' : '#FFFFFF'}
                                                    stroke="#0047FF"
                                                    strokeWidth="2"
                                                    style={{ transition: 'r 200ms ease, fill 200ms ease' }}
                                                />
                                            </g>
                                        )
                                    })}
                                </svg>

                                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-rule mt-1">
                                    {PATH_NODES.map((node, idx) => {
                                        const isActive = activeNode === idx
                                        return (
                                            <button
                                                key={node.id}
                                                type="button"
                                                onMouseEnter={() => setActiveNode(idx)}
                                                onFocus={() => setActiveNode(idx)}
                                                onClick={() => setActiveNode(idx)}
                                                className={`text-left p-2 rounded transition-colors ${
                                                    isActive ? 'bg-[var(--accent-tint)]' : 'hover:bg-paper'
                                                }`}
                                            >
                                                <div
                                                    className={`font-mono text-[11px] font-medium ${
                                                        isActive ? 'text-accent' : 'text-ink-muted'
                                                    }`}
                                                >
                                                    {node.step} {node.label}
                                                </div>
                                                <div className="text-[11px] text-ink-muted leading-snug mt-0.5 hidden sm:block">
                                                    {node.detail}
                                                </div>
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* No Resume Callout */}
                            <div className="reveal-hero reveal-delay-4 bg-surface-muted border border-rule rounded-editorial-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-xl">
                                <div className="space-y-1">
                                    <h2 className="text-sm font-semibold text-ink">
                                        Starting without a formatted resume?
                                    </h2>
                                    <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                                        Fill rough details, answer AI follow-up questions, audit ATS readiness, and export a clean PDF.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowCvBuilder(true)}
                                    disabled={loading}
                                    className="studio-btn-secondary px-4 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap inline-flex items-center justify-center gap-2 flex-shrink-0"
                                >
                                    <FileCheck2 className="w-4 h-4 text-accent" />
                                    <span>Open CV Builder</span>
                                </button>
                            </div>
                        </div>

                        {/* Right Column (5 cols): Studio Scan Workbench */}
                        <div className="lg:col-span-5 reveal-hero reveal-delay-3">
                            <div className="studio-panel p-6 sm:p-7">
                                <div className="flex items-center justify-between pb-4 mb-5 border-b border-rule">
                                    <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink font-semibold">
                                        Scan Workbench
                                    </span>
                                    <span className="font-mono text-[11px] text-ink-muted">
                                        PDF → Analysis
                                    </span>
                                </div>

                                <form onSubmit={handleSubmit} className="space-y-5">
                                    {/* Target Job Title */}
                                    <div>
                                        <label
                                            htmlFor="jobTitle"
                                            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-2"
                                        >
                                            Target Job Title
                                        </label>
                                        <input
                                            type="text"
                                            id="jobTitle"
                                            value={jobTitle}
                                            onChange={(e) => setJobTitle(e.target.value)}
                                            placeholder="e.g., Backend Python Engineer"
                                            className="w-full px-3.5 py-2.5 bg-paper border border-rule rounded-editorial text-sm sm:text-base text-ink placeholder:text-ink-muted/65 focus:bg-surface focus:border-accent transition-colors"
                                            disabled={loading}
                                        />
                                    </div>

                                    {/* Smooth Accordion Job Description Toggle */}
                                    <div>
                                        <button
                                            type="button"
                                            aria-expanded={showJobDescription}
                                            onClick={() => setShowJobDescription((prev) => !prev)}
                                            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-accent transition-colors"
                                        >
                                            <ChevronDown
                                                className={`w-3.5 h-3.5 transition-transform duration-300 ${
                                                    showJobDescription ? 'rotate-180 text-accent' : ''
                                                }`}
                                            />
                                            <span>
                                                {showJobDescription
                                                    ? 'Hide job description'
                                                    : 'Add job description (optional)'}
                                            </span>
                                        </button>

                                        <div
                                            className="accordion-content"
                                            data-open={showJobDescription}
                                        >
                                            <div className="accordion-inner">
                                                <textarea
                                                    rows={4}
                                                    value={jobDescription}
                                                    onChange={(e) => setJobDescription(e.target.value)}
                                                    placeholder="Paste responsibilities or required skills from a real posting..."
                                                    className="mt-2.5 w-full px-3.5 py-2.5 bg-paper border border-rule rounded-editorial text-sm text-ink placeholder:text-ink-muted/65 focus:bg-surface focus:border-accent resize-y transition-colors"
                                                    disabled={loading}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* PDF Upload Dropzone */}
                                    <div>
                                        <label
                                            htmlFor="resume"
                                            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-2"
                                        >
                                            Resume (PDF)
                                        </label>
                                        <div
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={handleDrop}
                                            className={`rounded-editorial border border-dashed transition-all duration-200 ${
                                                isDragging
                                                    ? 'border-accent bg-[var(--accent-tint)] scale-[1.01]'
                                                    : resume
                                                        ? 'border-accent/60 bg-[var(--accent-tint)]/50'
                                                        : 'border-rule bg-paper hover:border-ink'
                                            }`}
                                        >
                                            <input
                                                type="file"
                                                id="resume"
                                                accept=".pdf,application/pdf"
                                                onChange={handleFileChange}
                                                className="sr-only"
                                                disabled={loading}
                                            />

                                            {resume ? (
                                                <div className="animate-pop-in flex items-center justify-between px-3.5 py-3.5 gap-3">
                                                    <label
                                                        htmlFor="resume"
                                                        className="flex items-center gap-3 cursor-pointer min-w-0 flex-1"
                                                    >
                                                        <div className="w-9 h-9 rounded-editorial bg-surface border border-rule flex items-center justify-center flex-shrink-0">
                                                            <FileText className="w-4 h-4 text-accent" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-ink truncate">
                                                                {resume.name}
                                                            </p>
                                                            <p className="font-mono text-[11px] text-ink-muted">
                                                                {formatFileSize(resume.size)} • Click to replace
                                                            </p>
                                                        </div>
                                                    </label>
                                                    <button
                                                        type="button"
                                                        onClick={() => setResume(null)}
                                                        disabled={loading}
                                                        aria-label="Remove uploaded PDF"
                                                        className="p-1.5 rounded-editorial text-ink-muted hover:text-ink hover:bg-surface transition-colors"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <label
                                                    htmlFor="resume"
                                                    className="flex flex-col items-center justify-center py-6 px-4 text-center cursor-pointer group"
                                                >
                                                    <Upload className="w-5 h-5 text-accent mb-2 group-hover:-translate-y-0.5 transition-transform duration-200" />
                                                    <p className="text-sm font-medium text-ink">
                                                        Drop a PDF here, or{' '}
                                                        <span className="text-accent underline underline-offset-2">
                                                            choose a file
                                                        </span>
                                                    </p>
                                                    <p className="font-mono text-[11px] text-ink-muted mt-1">
                                                        Single or multi-page .pdf
                                                    </p>
                                                </label>
                                            )}
                                        </div>
                                    </div>

                                    {/* Error Banner */}
                                    {error && (
                                        <div
                                            role="alert"
                                            className="animate-pop-in flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-3.5 py-3 rounded-editorial text-sm"
                                        >
                                            <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                                            <span>{error}</span>
                                        </div>
                                    )}

                                    {/* Staged Progress Stepper */}
                                    {loading && (
                                        <div
                                            aria-live="polite"
                                            className="animate-pop-in bg-paper border border-rule rounded-editorial p-4 space-y-2.5"
                                        >
                                            <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted pb-1 border-b border-rule">
                                                <span className="text-accent font-medium">
                                                    RUNNING ANALYSIS
                                                </span>
                                                <span>{elapsedSeconds}s</span>
                                            </div>
                                            {ANALYSIS_STEPS.map((label, idx) => {
                                                const isDone = idx < loadingStep
                                                const isCurrent = idx === loadingStep
                                                return (
                                                    <div
                                                        key={label}
                                                        className="flex items-center gap-2.5 text-xs transition-opacity duration-200"
                                                    >
                                                        {isDone ? (
                                                            <Check className="w-3.5 h-3.5 text-status-pass flex-shrink-0" />
                                                        ) : isCurrent ? (
                                                            <span className="w-3.5 h-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin flex-shrink-0" />
                                                        ) : (
                                                            <span className="w-3.5 h-3.5 rounded-full border border-rule flex-shrink-0" />
                                                        )}
                                                        <span
                                                            className={
                                                                isDone
                                                                    ? 'text-ink-muted'
                                                                    : isCurrent
                                                                        ? 'text-ink font-medium'
                                                                        : 'text-ink-muted/60'
                                                            }
                                                        >
                                                            {label}
                                                        </span>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {/* Primary Submit */}
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className={`group w-full py-3 px-5 font-medium text-sm sm:text-base flex items-center justify-center gap-2 ${
                                            loading
                                                ? 'bg-surface-muted text-ink-muted border border-rule rounded-editorial cursor-not-allowed'
                                                : 'studio-btn-primary'
                                        }`}
                                    >
                                        <span>{loading ? 'Analyzing Resume...' : 'Analyze Resume'}</span>
                                        {!loading && (
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Lower Asymmetric Band: Sample Scenarios (5 cols) + Workflow Ledger (7 cols) */}
                <section className="border-t border-rule bg-surface">
                    <div
                        ref={lowerBandRef}
                        className="scroll-reveal max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12"
                    >
                        {/* Left (5 cols): Sample Scenarios Index */}
                        <div className="lg:col-span-5 space-y-4">
                            <div>
                                <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                                    02 // Sample Scenarios
                                </p>
                                <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink mt-1.5">
                                    Try without uploading a file
                                </h2>
                                <p className="text-sm text-ink-muted mt-1">
                                    Load a pre-parsed candidate profile to inspect the dashboard tools immediately.
                                </p>
                            </div>

                            <ul className="border-y border-rule divide-y divide-rule">
                                {SAMPLE_PRESETS.map((preset, idx) => (
                                    <li key={preset.id}>
                                        <button
                                            type="button"
                                            disabled={loading}
                                            onClick={() => handleLoadPreset(preset)}
                                            className="group relative w-full py-3.5 px-3 flex items-center justify-between gap-3 text-left hover:bg-paper transition-colors duration-200"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-accent scale-y-0 group-hover:scale-y-100 origin-center transition-transform duration-200"
                                            />
                                            <div className="flex items-baseline gap-3 min-w-0">
                                                <span className="font-mono text-xs text-accent font-semibold">
                                                    0{idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-ink group-hover:text-accent group-hover:translate-x-0.5 transition-all duration-200 truncate">
                                                        {preset.label}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-ink-muted truncate">
                                                        {preset.targetJobTitle}
                                                    </div>
                                                </div>
                                            </div>
                                            <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200 flex-shrink-0" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Right (7 cols): Architectural Workflow Ledger */}
                        <div className="lg:col-span-7 space-y-4">
                            <div>
                                <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent">
                                    03 // Inside the Workbench
                                </p>
                                <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink mt-1.5">
                                    What Pathwise generates from one scan
                                </h2>
                            </div>

                            <div className="border-t border-rule divide-y divide-rule">
                                {WORKFLOW_LEDGER.map((row) => (
                                    <div
                                        key={row.numeral}
                                        className="py-4 px-2 -mx-2 rounded hover:bg-paper transition-colors duration-200 grid grid-cols-12 gap-4 items-baseline"
                                    >
                                        <div className="col-span-2 sm:col-span-1 font-mono text-xs font-semibold text-accent">
                                            {row.numeral}
                                        </div>
                                        <div className="col-span-10 sm:col-span-4 text-sm font-semibold text-ink">
                                            {row.title}
                                        </div>
                                        <div className="col-span-12 sm:col-span-7 text-sm text-ink-muted leading-relaxed">
                                            {row.detail}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Minimal Footer */}
            <footer className="border-t border-rule bg-paper relative z-10">
                <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-ink-muted">
                        Pathwise — Team Anonyte &amp; BrainByte
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                        FastAPI • Gemini • Single-column ATS
                    </span>
                </div>
            </footer>

            {/* ATS CV Builder Modal */}
            {showCvBuilder && (
                <div className="fixed inset-0 z-50 bg-[#0D0E11]/70 overflow-y-auto p-4 sm:p-6">
                    <div className="animate-pop-in max-w-4xl mx-auto my-4">
                        <ATSResumeBuilder
                            isModal
                            initialJobTitle={jobTitle}
                            onClose={() => setShowCvBuilder(false)}
                            onAnalyzeGeneratedCV={handleAnalyzeGeneratedCV}
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
