import { useState } from 'react'
import axios from 'axios'
import { AlertCircle, ArrowRight, Check, Copy, FileEdit, Loader2, Sparkles } from 'lucide-react'
import { apiUrl } from '../config/api'

export default function ResumeRewriterTab({
    resumeText,
    targetJobTitle,
    missingSkills,
    onRewriteComplete,
}) {
    const [customBullets, setCustomBullets] = useState('')
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [copiedIdx, setCopiedIdx] = useState(null)

    const handleRewrite = async () => {
        setLoading(true)
        setError('')
        try {
            const response = await axios.post(apiUrl('/api/rewrite-resume'), {
                resume_text: resumeText || `Target Role: ${targetJobTitle}`,
                target_job_title: targetJobTitle,
                missing_skills: (missingSkills || []).map((s) => s.name),
                custom_bullets: customBullets.trim() || null,
            })
            setResult(response.data.data)
            onRewriteComplete?.()
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to rewrite resume bullets. Ensure the backend is running.')
        } finally {
            setLoading(false)
        }
    }

    const handleCopy = async (text, idx) => {
        try {
            await navigator.clipboard.writeText(text)
            setCopiedIdx(idx)
            setTimeout(() => setCopiedIdx(null), 1800)
        } catch {
            // Clipboard blocked
        }
    }

    return (
        <div className="studio-panel p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-xl font-bold text-ink">ATS Resume Forge</h2>
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[var(--accent-tint)] border border-accent/30 text-accent font-medium">
                            +50 XP • Before → After
                        </span>
                    </div>
                    <p className="text-sm text-ink-muted mt-1">
                        Transform passive resume lines into impact-driven, ATS-aligned bullets tailored for{' '}
                        <span className="text-ink font-semibold">{targetJobTitle}</span>.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleRewrite}
                    disabled={loading}
                    className="studio-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium disabled:opacity-50"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Optimizing Bullets...</span>
                        </>
                    ) : (
                        <>
                            <Sparkles className="w-4 h-4" />
                            <span>{result ? 'Regenerate Rewrites' : 'Rewrite My Resume Bullets'}</span>
                        </>
                    )}
                </button>
            </div>

            <div>
                <label className="block font-mono text-xs uppercase tracking-wider text-ink-muted mb-2">
                    Optional: Paste specific experience or project bullets to prioritize
                </label>
                <textarea
                    rows={3}
                    value={customBullets}
                    onChange={(e) => setCustomBullets(e.target.value)}
                    placeholder="- Built REST APIs with Flask for internal inventory tracking&#10;- Wrote Python scripts to clean weekly CSV reports"
                    className="w-full p-3.5 bg-paper border border-rule rounded-editorial focus:bg-surface focus:border-accent text-ink placeholder:text-ink-muted/65 text-sm transition-colors"
                />
            </div>

            {error && (
                <div role="alert" className="flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-4 py-3 rounded-editorial text-sm">
                    <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {!result && !loading && (
                <div className="bg-paper border border-dashed border-rule rounded-editorial p-8 text-center space-y-2">
                    <FileEdit className="w-7 h-7 text-accent mx-auto" />
                    <p className="text-sm text-ink-muted">
                        Click <span className="text-accent font-semibold">Rewrite My Resume Bullets</span> to audit ATS keywords and generate side-by-side improvements.
                    </p>
                </div>
            )}

            {result && (
                <div className="animate-pop-in space-y-6">
                    <div className="bg-paper border border-rule rounded-editorial p-5 space-y-4">
                        <p className="text-sm text-ink leading-relaxed">{result.ats_summary}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-pass mb-2">
                                    Matched ATS Keywords
                                </h3>
                                <div className="flex flex-wrap gap-1.5">
                                    {(result.matched_keywords || []).map((kw, idx) => (
                                        <span
                                            key={idx}
                                            className="font-mono text-xs px-2.5 py-0.5 rounded bg-[var(--status-pass-bg)] border border-status-pass/30 text-status-pass"
                                        >
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-warn mb-2">
                                    Missing Keywords to Add (If Applicable)
                                </h3>
                                <div className="flex flex-wrap gap-1.5">
                                    {(result.missing_keywords || []).map((kw, idx) => (
                                        <span
                                            key={idx}
                                            className="font-mono text-xs px-2.5 py-0.5 rounded bg-[var(--status-warn-bg)] border border-status-warn/30 text-status-warn"
                                        >
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {(result.rewrites || []).map((item, idx) => (
                            <div
                                key={idx}
                                className="bg-paper border border-rule rounded-editorial p-5 space-y-3"
                            >
                                <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
                                    <div className="lg:col-span-5 p-3.5 rounded-editorial bg-surface border border-rule">
                                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                            Before
                                        </span>
                                        <p className="text-sm text-ink-muted mt-1 leading-relaxed">{item.original}</p>
                                    </div>

                                    <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
                                        <ArrowRight className="w-4 h-4 text-accent" />
                                    </div>

                                    <div className="lg:col-span-5 p-3.5 rounded-editorial bg-[var(--accent-tint)] border border-accent/35">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                                                After (ATS Optimized)
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(item.improved, idx)}
                                                className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:text-accent-hover"
                                            >
                                                {copiedIdx === idx ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-status-pass" />
                                                        <span>Copied</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3.5 h-3.5" />
                                                        <span>Copy</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                        <p className="text-sm text-ink font-medium mt-1 leading-relaxed">
                                            {item.improved}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                                    <p className="text-ink-muted">{item.why_it_works}</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(item.added_keywords || []).map((kw, kIdx) => (
                                            <span
                                                key={kIdx}
                                                className="font-mono px-2 py-0.5 rounded bg-surface text-accent border border-rule"
                                            >
                                                +{kw}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
