import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Compass,
    FileCheck2,
    FileText,
    Flame,
    Play,
    ShieldCheck,
    Sparkles,
    Target,
    Trophy,
    Upload,
    X,
} from 'lucide-react'
import { apiUrl } from '../config/api'
import { SAMPLE_PRESETS } from '../data/samplePresets'
import ATSResumeBuilder from './ATSResumeBuilder'

const ANALYSIS_STEPS = [
    'Extracting text & structure from PDF',
    'Mapping your current technical skills',
    'Evaluating skill gaps against target role',
    'Generating personalized roadmap & projects',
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

    useEffect(() => {
        // Silently wake up Render free-tier backend while user prepares their resume
        axios.get(apiUrl('/'), { timeout: 90000 }).catch(() => {})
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
            setError('Please upload a valid PDF file (.pdf)')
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
            setError('Please enter a target job title')
            return
        }

        if (!resume) {
            setError('Please upload your resume (PDF)')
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
        <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative overflow-hidden bg-grid-pattern">
            {/* Ambient background orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute w-[28rem] h-[28rem] bg-brand-emerald/10 rounded-full blur-3xl -top-48 -left-48 animate-float" />
                <div
                    className="absolute w-[28rem] h-[28rem] bg-brand-amber/10 rounded-full blur-3xl -bottom-48 -right-48 animate-float"
                    style={{ animationDelay: '1.2s' }}
                />
            </div>

            <div className="max-w-2xl w-full relative z-10 py-6">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-card/90 border border-brand-emerald/35 text-xs font-medium text-emerald-300 mb-4">
                        <Trophy className="w-3.5 h-3.5 text-brand-amber" />
                        <span>Gamified Career Intelligence • Team Anonyte </span>
                    </div>
                    <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight mb-3 bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 bg-clip-text text-transparent">
                        Pathwise AI
                    </h1>
                    <p className="text-base sm:text-lg text-slate-300 max-w-xl mx-auto">
                        Turn your resume into an interactive Career Quest — uncover skill gaps, earn XP across learning stages, and level up your interview readiness.
                    </p>
                </div>

                {/* Main Form Card */}
                <div className="glass rounded-2xl p-6 sm:p-8 shadow-2xl border border-dark-border">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-semibold text-white">
                                Start Your Career Quest
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Earn <span className="text-amber-300 font-semibold">+100 XP</span> for your initial skill scan
                            </p>
                        </div>
                        {hasExistingAnalysis && (
                            <Link
                                to="/dashboard"
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3.5 py-1.5 rounded-full bg-dark-card border border-brand-emerald/45 text-emerald-300 hover:border-brand-emerald transition-colors"
                            >
                                <span>Resume active quest</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Job Title Input */}
                        <div>
                            <label htmlFor="jobTitle" className="block text-sm font-medium mb-2 text-gray-300">
                                Target Job Title
                            </label>
                            <div className="relative">
                                <Target className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    id="jobTitle"
                                    value={jobTitle}
                                    onChange={(e) => setJobTitle(e.target.value)}
                                    placeholder="e.g., Backend Python Engineer, Data Scientist, Full-Stack Developer"
                                    className="w-full pl-10 pr-4 py-3 bg-dark-card border border-dark-border rounded-xl focus:outline-none focus:ring-2 focus:ring-neon-cyan text-white placeholder-gray-500 text-sm sm:text-base transition-colors"
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        {/* Optional Job Description Toggle */}
                        <div>
                            <button
                                type="button"
                                onClick={() => setShowJobDescription((prev) => !prev)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-neon-cyan transition-colors"
                            >
                                {showJobDescription ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                )}
                                <span>
                                    {showJobDescription
                                        ? 'Hide target job description'
                                        : 'Paste a job description for tighter matching (optional)'}
                                </span>
                            </button>

                            {showJobDescription && (
                                <textarea
                                    rows={4}
                                    value={jobDescription}
                                    onChange={(e) => setJobDescription(e.target.value)}
                                    placeholder="Paste requirements or responsibilities from a job posting..."
                                    className="mt-2 w-full px-4 py-3 bg-dark-card border border-dark-border rounded-xl focus:outline-none focus:ring-2 focus:ring-neon-purple text-white placeholder-gray-500 text-sm resize-y transition-colors"
                                    disabled={loading}
                                />
                            )}
                        </div>

                        {/* Drag & Drop Resume Upload */}
                        <div>
                            <label htmlFor="resume" className="block text-sm font-medium mb-2 text-gray-300">
                                Upload Resume (PDF)
                            </label>
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`relative rounded-xl border-2 border-dashed transition-colors ${
                                    isDragging
                                        ? 'border-neon-cyan bg-neon-cyan/10'
                                        : resume
                                            ? 'border-neon-cyan/70 bg-dark-card/90'
                                            : 'border-dark-border bg-dark-card/70 hover:border-neon-purple/70'
                                }`}
                            >
                                <input
                                    type="file"
                                    id="resume"
                                    accept=".pdf,application/pdf"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    disabled={loading}
                                />

                                {resume ? (
                                    <div className="flex items-center justify-between px-4 py-4 gap-3">
                                        <label
                                            htmlFor="resume"
                                            className="flex items-center gap-3 cursor-pointer min-w-0 flex-1"
                                        >
                                            <div className="w-10 h-10 rounded-lg bg-neon-cyan/15 border border-neon-cyan/30 flex items-center justify-center flex-shrink-0">
                                                <FileText className="w-5 h-5 text-neon-cyan" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-white truncate">
                                                    {resume.name}
                                                </p>
                                                <p className="text-xs text-neon-cyan">
                                                    Ready • {formatFileSize(resume.size)} (click to replace)
                                                </p>
                                            </div>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => setResume(null)}
                                            disabled={loading}
                                            aria-label="Remove uploaded PDF"
                                            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="resume"
                                        className="flex flex-col items-center justify-center py-7 px-4 text-center cursor-pointer"
                                    >
                                        <div className="w-11 h-11 rounded-full bg-dark-bg border border-dark-border flex items-center justify-center mb-2.5">
                                            <Upload className="w-5 h-5 text-neon-cyan" />
                                        </div>
                                        <p className="text-sm font-medium text-gray-200">
                                            Drop your PDF resume here, or{' '}
                                            <span className="text-neon-cyan underline underline-offset-2">browse</span>
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">PDF format supported</p>
                                    </label>
                                )}
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Staged Progress Stepper during Loading */}
                        {loading && (
                            <div className="bg-dark-card/90 border border-neon-cyan/30 rounded-xl p-4 space-y-2.5">
                                <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                                    <span className="font-medium text-neon-cyan">Analyzing with Gemini AI...</span>
                                    <span>{elapsedSeconds}s elapsed</span>
                                </div>
                                {ANALYSIS_STEPS.map((label, idx) => {
                                    const isDone = idx < loadingStep
                                    const isCurrent = idx === loadingStep
                                    return (
                                        <div key={label} className="flex items-center gap-2.5 text-xs sm:text-sm">
                                            {isDone ? (
                                                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                            ) : isCurrent ? (
                                                <span className="w-4 h-4 rounded-full border-2 border-neon-cyan border-t-transparent animate-spin flex-shrink-0" />
                                            ) : (
                                                <span className="w-4 h-4 rounded-full border border-dark-border flex-shrink-0" />
                                            )}
                                            <span
                                                className={
                                                    isDone
                                                        ? 'text-gray-300'
                                                        : isCurrent
                                                            ? 'text-white font-medium'
                                                            : 'text-gray-500'
                                                }
                                            >
                                                {label}
                                            </span>
                                        </div>
                                    )
                                })}
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-3.5 px-6 rounded-xl font-semibold text-base flex items-center justify-center gap-2 ${
                                loading
                                    ? 'bg-slate-700 cursor-not-allowed text-slate-300'
                                    : 'bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 hover:opacity-95 text-slate-950 font-bold shadow-lg neon-glow-cyan'
                            } transition-all duration-200`}
                        >
                            {loading ? (
                                <span>Scanning Resume &amp; Generating Quests...</span>
                            ) : (
                                <>
                                    <span>Launch Career Scan</span>
                                    <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Build ATS Resume CTA */}
                    <div className="mt-5 p-4 rounded-xl bg-dark-card/85 border border-brand-sky/35 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/35 flex items-center justify-center flex-shrink-0">
                                <FileCheck2 className="w-4 h-4 text-brand-sky" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-white">
                                    Don&apos;t have a professional resume yet?
                                </p>
                                <p className="text-xs text-slate-400">
                                    Fill quick details — AI asks missing questions, audits ATS strength, and builds your CV.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowCvBuilder(true)}
                            disabled={loading}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500/15 border border-sky-400/50 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors"
                        >
                            <Sparkles className="w-3.5 h-3.5 text-brand-amber" />
                            <span>Build ATS Resume</span>
                        </button>
                    </div>

                    {/* 1-Click Demo Presets */}
                    <div className="mt-7 pt-6 border-t border-dark-border">
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                                Instant Starter Quests (No PDF Required)
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {SAMPLE_PRESETS.map((preset) => (
                                <button
                                    key={preset.id}
                                    type="button"
                                    disabled={loading}
                                    onClick={() => handleLoadPreset(preset)}
                                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-slate-200 hover:border-brand-emerald hover:text-emerald-300 transition-colors"
                                >
                                    <Play className="w-3 h-3 text-brand-amber" />
                                    <span>{preset.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Feature Highlights */}
                    <div className="mt-6 pt-5 border-t border-dark-border grid grid-cols-3 gap-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                            <Flame className="w-4 h-4 text-brand-amber" />
                            <span className="text-xs text-slate-400">XP &amp; Quest Stages</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <ShieldCheck className="w-4 h-4 text-brand-emerald" />
                            <span className="text-xs text-slate-400">ATS Resume Forge</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <Compass className="w-4 h-4 text-brand-sky" />
                            <span className="text-xs text-slate-400">Graded AI Arena</span>
                        </div>
                    </div>
                </div>
            </div>

            {showCvBuilder && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-4 sm:p-6">
                    <div className="max-w-4xl mx-auto my-4">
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
