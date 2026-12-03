import { useState } from 'react'
import axios from 'axios'
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    Bot,
    Check,
    CheckCircle2,
    Copy,
    Download,
    FileCheck2,
    Loader2,
    Printer,
    Sparkles,
    Wand2,
    X,
} from 'lucide-react'
import { apiUrl } from '../config/api'

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

const SAMPLE_PROFILE = {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    links: 'github.com/aaravsharma • linkedin.com/in/aaravsharma',
    summary: 'Backend-focused CS graduate who builds reliable Python APIs and automated data workflows.',
    skills: 'Python, FastAPI, Flask, PostgreSQL, SQL, Docker, Git, REST APIs, Pytest',
    experience:
        'Software Developer Intern at FinTrack Labs (May 2025 - Aug 2025): Built inventory REST endpoints with Flask & SQLite, automated CSV reporting scripts in Python.',
    projects:
        'URL Shortener & Analytics Service: Built with FastAPI and Redis for fast redirects and click counting.',
    education: 'B.Tech in Computer Science, NIT Surathkal (2025) - 8.4 CGPA',
    certifications: 'AWS Cloud Practitioner',
}

export default function ATSResumeBuilder({
    initialJobTitle = '',
    initialResumeText = '',
    onCvGenerated,
    onAnalyzeGeneratedCV,
    isModal = false,
    onClose,
}) {
    const [targetJobTitle, setTargetJobTitle] = useState(initialJobTitle || '')
    const [profile, setProfile] = useState({
        fullName: '',
        email: '',
        phone: '',
        location: '',
        links: '',
        summary: '',
        skills: '',
        experience: initialResumeText || '',
        projects: '',
        education: '',
        certifications: '',
    })

    const [askLoading, setAskLoading] = useState(false)
    const [generateLoading, setGenerateLoading] = useState(false)
    const [analyzeLoading, setAnalyzeLoading] = useState(false)
    const [error, setError] = useState('')

    const [aiQuestionsData, setAiQuestionsData] = useState(null)
    const [aiAnswers, setAiAnswers] = useState({})
    const [generatedCv, setGeneratedCv] = useState(null)
    const [copiedText, setCopiedText] = useState(false)

    const updateField = (field, value) => {
        setProfile((prev) => ({ ...prev, [field]: value }))
    }

    const fillSample = () => {
        if (!targetJobTitle.trim()) setTargetJobTitle('Backend Python Engineer')
        setProfile(SAMPLE_PROFILE)
        setError('')
    }

    const hasMinimumInfo =
        targetJobTitle.trim() &&
        (profile.fullName.trim() || profile.skills.trim() || profile.experience.trim() || profile.projects.trim())

    const handleAskDetails = async () => {
        if (!targetJobTitle.trim()) {
            setError('Please enter a Target Job Title so AI knows what details to ask for.')
            return
        }
        setAskLoading(true)
        setError('')
        try {
            const response = await axios.post(apiUrl('/api/cv-builder/ask-details'), {
                target_job_title: targetJobTitle.trim(),
                profile_data: profile,
            })
            setAiQuestionsData(response.data.data)
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                    'Could not generate AI follow-up questions. Please check backend connection.'
            )
        } finally {
            setAskLoading(false)
        }
    }

    const handleGenerateCv = async () => {
        if (!hasMinimumInfo) {
            setError('Please enter a Target Job Title and at least your name, skills, experience, or projects.')
            return
        }
        setGenerateLoading(true)
        setError('')

        const formattedAnswers = (aiQuestionsData?.questions || [])
            .filter((q) => (aiAnswers[q.id] || '').trim())
            .map((q) => ({
                section: q.section,
                question: q.question,
                answer: aiAnswers[q.id].trim(),
            }))

        try {
            const response = await axios.post(apiUrl('/api/cv-builder/generate'), {
                target_job_title: targetJobTitle.trim(),
                profile_data: profile,
                ai_answers: formattedAnswers,
            })
            const cv = response.data.cv
            setGeneratedCv(cv)
            onCvGenerated?.(cv)
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                    'Failed to audit and build ATS CV. Please try again.'
            )
        } finally {
            setGenerateLoading(false)
        }
    }

    const handleAnalyzeBuiltCv = async () => {
        if (!generatedCv?.plain_text_resume || !onAnalyzeGeneratedCV) return
        setAnalyzeLoading(true)
        setError('')
        try {
            await onAnalyzeGeneratedCV(generatedCv.plain_text_resume, targetJobTitle.trim())
        } catch (err) {
            setError(err.response?.data?.detail || 'Could not analyze generated CV.')
        } finally {
            setAnalyzeLoading(false)
        }
    }

    const handleCopyText = async () => {
        if (!generatedCv?.plain_text_resume) return
        try {
            await navigator.clipboard.writeText(generatedCv.plain_text_resume)
            setCopiedText(true)
            setTimeout(() => setCopiedText(false), 2000)
        } catch {
            // Clipboard blocked
        }
    }

    const handleDownloadTxt = () => {
        if (!generatedCv?.plain_text_resume) return
        const blob = new Blob([generatedCv.plain_text_resume], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${(generatedCv.full_name || 'ats-resume').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`
        a.click()
        URL.revokeObjectURL(url)
    }

    const handlePrintPdf = () => {
        if (!generatedCv) return
        const printWindow = window.open('', '_blank', 'width=850,height=1050')
        if (!printWindow) return

        const expHtml = (generatedCv.experience || [])
            .map(
                (e) => `
                <div class="entry">
                    <div class="row"><strong>${escapeHtml(e.role)}</strong> — ${escapeHtml(e.company)} <span>${escapeHtml(e.duration)}</span></div>
                    <ul>${(e.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
                </div>`
            )
            .join('')

        const projHtml = (generatedCv.projects || [])
            .map(
                (p) => `
                <div class="entry">
                    <div class="row"><strong>${escapeHtml(p.name)}</strong> <span>${escapeHtml(p.tech_stack)}</span></div>
                    <ul>${(p.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
                </div>`
            )
            .join('')

        const eduHtml = (generatedCv.education || [])
            .map(
                (ed) => `
                <div class="entry">
                    <div class="row"><strong>${escapeHtml(ed.degree)}</strong> — ${escapeHtml(ed.institution)} <span>${escapeHtml(ed.year)}</span></div>
                    ${ed.details ? `<div class="muted">${escapeHtml(ed.details)}</div>` : ''}
                </div>`
            )
            .join('')

        printWindow.document.write(`<!doctype html>
<html>
<head>
<title>${escapeHtml(generatedCv.full_name)} - ATS Resume</title>
<style>
  @page { margin: 0.55in; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; line-height: 1.45; font-size: 11pt; margin: 0; }
  h1 { font-size: 20pt; margin: 0 0 2px 0; }
  .headline { font-size: 11pt; font-weight: 600; color: #374151; margin-bottom: 4px; }
  .contact { font-size: 9.5pt; color: #4b5563; margin-bottom: 14px; border-bottom: 1.5px solid #111827; padding-bottom: 8px; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #d1d5db; padding-bottom: 3px; margin: 14px 0 8px 0; }
  p { margin: 0 0 8px 0; }
  .entry { margin-bottom: 9px; }
  .row { display: flex; justify-content: space-between; gap: 8px; }
  .row span { color: #4b5563; font-size: 10pt; }
  ul { margin: 4px 0 0 18px; padding: 0; }
  li { margin-bottom: 3px; }
  .muted { font-size: 9.5pt; color: #4b5563; }
</style>
</head>
<body>
  <h1>${escapeHtml(generatedCv.full_name)}</h1>
  <div class="headline">${escapeHtml(generatedCv.headline)}</div>
  <div class="contact">${escapeHtml(generatedCv.contact_line)}</div>

  <h2>Professional Summary</h2>
  <p>${escapeHtml(generatedCv.professional_summary)}</p>

  <h2>Technical Skills</h2>
  <ul>${(generatedCv.skills_grouped || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>

  ${expHtml ? `<h2>Experience</h2>${expHtml}` : ''}
  ${projHtml ? `<h2>Projects</h2>${projHtml}` : ''}
  ${eduHtml ? `<h2>Education</h2>${eduHtml}` : ''}
  ${
      generatedCv.certifications?.length
          ? `<h2>Certifications</h2><ul>${generatedCv.certifications.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>`
          : ''
  }
</body>
</html>`)
        printWindow.document.close()
        printWindow.focus()
        printWindow.print()
    }

    return (
        <div className="glass rounded-2xl p-5 sm:p-6 space-y-6 border border-brand-emerald/35">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dark-border">
                <div>
                    <div className="flex items-center gap-2">
                        <FileCheck2 className="w-5 h-5 text-brand-emerald" />
                        <h2 className="text-xl font-bold text-white">AI ATS Resume Builder &amp; Checker</h2>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-medium">
                            +60 XP • Single-Column ATS
                        </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">
                        Fill your details, let AI ask smart follow-up questions, audit your info, and export an ATS-approved CV.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fillSample}
                        className="text-xs px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-slate-200 hover:border-brand-amber hover:text-amber-300 transition-colors"
                    >
                        Fill Sample Details
                    </button>
                    {isModal && onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close ATS Resume Builder"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {/* Step 1: Details Form */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Target Job Title *
                    </label>
                    <input
                        type="text"
                        value={targetJobTitle}
                        onChange={(e) => setTargetJobTitle(e.target.value)}
                        placeholder="e.g., Backend Python Engineer"
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Full Name *
                    </label>
                    <input
                        type="text"
                        value={profile.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="e.g., Aarav Sharma"
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Email</label>
                    <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Phone &amp; City
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        <input
                            type="text"
                            value={profile.phone}
                            onChange={(e) => updateField('phone', e.target.value)}
                            placeholder="+91 98..."
                            className="w-full px-3 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                        />
                        <input
                            type="text"
                            value={profile.location}
                            onChange={(e) => updateField('location', e.target.value)}
                            placeholder="City, Country"
                            className="w-full px-3 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                        />
                    </div>
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        GitHub / LinkedIn / Portfolio Links
                    </label>
                    <input
                        type="text"
                        value={profile.links}
                        onChange={(e) => updateField('links', e.target.value)}
                        placeholder="github.com/username • linkedin.com/in/username"
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Skills (comma-separated)
                    </label>
                    <input
                        type="text"
                        value={profile.skills}
                        onChange={(e) => updateField('skills', e.target.value)}
                        placeholder="Python, FastAPI, React, PostgreSQL, Docker, Git..."
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Experience / Internships (rough notes are fine — AI will format &amp; check)
                    </label>
                    <textarea
                        rows={3}
                        value={profile.experience}
                        onChange={(e) => updateField('experience', e.target.value)}
                        placeholder="Role, company, dates, and what you built or improved..."
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Projects</label>
                    <textarea
                        rows={3}
                        value={profile.projects}
                        onChange={(e) => updateField('projects', e.target.value)}
                        placeholder="Project names, tech used, and outcomes..."
                        className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                    />
                </div>
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">Education</label>
                        <input
                            type="text"
                            value={profile.education}
                            onChange={(e) => updateField('education', e.target.value)}
                            placeholder="Degree, University, Graduation Year"
                            className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Certifications / Awards (optional)
                        </label>
                        <input
                            type="text"
                            value={profile.certifications}
                            onChange={(e) => updateField('certifications', e.target.value)}
                            placeholder="e.g., AWS Cloud Practitioner, Hackathon Winner"
                            className="w-full px-3.5 py-2.5 bg-dark-card border border-dark-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald"
                        />
                    </div>
                </div>
            </div>

            {/* Action Buttons: Ask AI Questions + Check & Build */}
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={handleAskDetails}
                    disabled={askLoading || generateLoading}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dark-card border border-brand-sky/50 text-sky-200 text-sm font-semibold hover:border-brand-sky transition-colors disabled:opacity-50"
                >
                    {askLoading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>AI Reviewing Your Info...</span>
                        </>
                    ) : (
                        <>
                            <Bot className="w-4 h-4 text-brand-sky" />
                            <span>AI: Ask Missing Details</span>
                        </>
                    )}
                </button>

                <button
                    type="button"
                    onClick={handleGenerateCv}
                    disabled={generateLoading || askLoading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 text-sm font-bold hover:opacity-95 disabled:opacity-50"
                >
                    {generateLoading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Checking Details &amp; Building CV...</span>
                        </>
                    ) : (
                        <>
                            <Wand2 className="w-4 h-4" />
                            <span>Check Details &amp; Generate ATS CV</span>
                        </>
                    )}
                </button>
            </div>

            {/* Step 2: AI Follow-up Question Coach */}
            {aiQuestionsData && (
                <div className="bg-dark-card/90 border border-brand-sky/40 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-brand-sky" />
                            <h3 className="text-sm font-semibold text-white">
                                AI Detail Coach — Answer these to boost ATS strength
                            </h3>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-200 border border-sky-500/35">
                            Current completeness: {aiQuestionsData.completion_estimate}%
                        </span>
                    </div>

                    {aiQuestionsData.missing_areas?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {aiQuestionsData.missing_areas.map((area, idx) => (
                                <span
                                    key={idx}
                                    className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300"
                                >
                                    Missing: {area}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="space-y-3">
                        {(aiQuestionsData.questions || []).map((q) => (
                            <div key={q.id} className="p-3.5 rounded-lg bg-dark-bg border border-dark-border space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="text-xs sm:text-sm font-medium text-white">
                                        {q.question}
                                    </label>
                                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-dark-card text-slate-400">
                                        {q.section}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400">{q.why_needed}</p>
                                <input
                                    type="text"
                                    value={aiAnswers[q.id] || ''}
                                    onChange={(e) =>
                                        setAiAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                                    }
                                    placeholder={q.placeholder}
                                    className="w-full px-3 py-2 bg-dark-card border border-dark-border rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-sky"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Step 3: AI Quality Check + ATS Resume Paper Preview */}
            {generatedCv && (
                <div className="space-y-5 pt-2 border-t border-dark-border">
                    {/* Audit Panel */}
                    <div className="bg-dark-card/90 border border-brand-emerald/40 rounded-xl p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base font-bold text-white">AI Detail Check &amp; ATS Audit</h3>
                                <p className="text-xs text-slate-400">
                                    Verified single-column structure, keyword alignment, and bullet impact.
                                </p>
                            </div>
                            <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-center">
                                <div className="text-[10px] uppercase tracking-wider text-emerald-300">
                                    ATS Score
                                </div>
                                <div className="text-2xl font-extrabold text-white">
                                    {generatedCv.ats_score}/100
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(generatedCv.quality_checks || []).map((check, idx) => {
                                const passed = (check.status || '').toLowerCase() === 'pass'
                                return (
                                    <div
                                        key={idx}
                                        className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                                            passed
                                                ? 'bg-emerald-950/30 border-emerald-500/35'
                                                : 'bg-amber-950/25 border-amber-500/40'
                                        }`}
                                    >
                                        {passed ? (
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                        ) : (
                                            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                                        )}
                                        <div>
                                            <div className="text-xs font-semibold text-white">{check.category}</div>
                                            <div className="text-xs text-slate-300 mt-0.5">{check.feedback}</div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        {generatedCv.improvement_tips?.length > 0 && (
                            <div className="text-xs text-slate-300 space-y-1 pt-1">
                                <span className="font-semibold text-amber-300">Tips to push to 95+:</span>
                                <ul className="list-disc pl-5 space-y-0.5">
                                    {generatedCv.improvement_tips.map((tip, idx) => (
                                        <li key={idx}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Export & Launch Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={handlePrintPdf}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:opacity-95"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Save / Print as PDF</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadTxt}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dark-card border border-dark-border text-slate-200 text-xs font-medium hover:border-brand-emerald"
                            >
                                <Download className="w-3.5 h-3.5 text-brand-emerald" />
                                <span>Download .txt</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleCopyText}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dark-card border border-dark-border text-slate-200 text-xs font-medium hover:border-brand-amber"
                            >
                                {copiedText ? (
                                    <>
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                        <span>Copied</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-3.5 h-3.5 text-brand-amber" />
                                        <span>Copy ATS Text</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {onAnalyzeGeneratedCV && (
                            <button
                                type="button"
                                onClick={handleAnalyzeBuiltCv}
                                disabled={analyzeLoading}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 text-xs font-bold hover:opacity-95 disabled:opacity-50"
                            >
                                {analyzeLoading ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Launching Career Quest...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Analyze This CV in Pathwise</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    {/* ATS Single-Column Resume Paper Preview */}
                    <div className="bg-white text-slate-900 rounded-xl p-6 sm:p-8 shadow-xl space-y-4 font-sans">
                        <div className="border-b-2 border-slate-900 pb-3">
                            <h3 className="text-2xl font-bold text-slate-950">{generatedCv.full_name}</h3>
                            <p className="text-sm font-semibold text-slate-700">{generatedCv.headline}</p>
                            <p className="text-xs text-slate-600 mt-1">{generatedCv.contact_line}</p>
                        </div>

                        <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
                                Professional Summary
                            </h4>
                            <p className="text-sm text-slate-800 leading-relaxed">
                                {generatedCv.professional_summary}
                            </p>
                        </div>

                        {generatedCv.skills_grouped?.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
                                    Technical Skills
                                </h4>
                                <ul className="list-disc pl-5 text-sm text-slate-800 space-y-0.5">
                                    {generatedCv.skills_grouped.map((group, idx) => (
                                        <li key={idx}>{group}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {generatedCv.experience?.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                                    Experience
                                </h4>
                                <div className="space-y-3">
                                    {generatedCv.experience.map((exp, idx) => (
                                        <div key={idx}>
                                            <div className="flex flex-wrap justify-between gap-2 text-sm">
                                                <span className="font-bold text-slate-900">
                                                    {exp.role} — {exp.company}
                                                </span>
                                                <span className="text-xs text-slate-600">{exp.duration}</span>
                                            </div>
                                            <ul className="list-disc pl-5 text-sm text-slate-800 mt-1 space-y-0.5">
                                                {(exp.bullets || []).map((b, bIdx) => (
                                                    <li key={bIdx}>{b}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {generatedCv.projects?.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                                    Projects
                                </h4>
                                <div className="space-y-2.5">
                                    {generatedCv.projects.map((proj, idx) => (
                                        <div key={idx}>
                                            <div className="flex flex-wrap justify-between gap-2 text-sm">
                                                <span className="font-bold text-slate-900">{proj.name}</span>
                                                <span className="text-xs text-slate-600">{proj.tech_stack}</span>
                                            </div>
                                            <ul className="list-disc pl-5 text-sm text-slate-800 mt-1 space-y-0.5">
                                                {(proj.bullets || []).map((b, bIdx) => (
                                                    <li key={bIdx}>{b}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {generatedCv.education?.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-2">
                                    Education
                                </h4>
                                <div className="space-y-1.5">
                                    {generatedCv.education.map((edu, idx) => (
                                        <div key={idx} className="text-sm">
                                            <div className="flex flex-wrap justify-between gap-2">
                                                <span className="font-bold text-slate-900">
                                                    {edu.degree} — {edu.institution}
                                                </span>
                                                <span className="text-xs text-slate-600">{edu.year}</span>
                                            </div>
                                            {edu.details && <p className="text-xs text-slate-600">{edu.details}</p>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {generatedCv.certifications?.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-1 mb-1.5">
                                    Certifications
                                </h4>
                                <ul className="list-disc pl-5 text-sm text-slate-800 space-y-0.5">
                                    {generatedCv.certifications.map((cert, idx) => (
                                        <li key={idx}>{cert}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
