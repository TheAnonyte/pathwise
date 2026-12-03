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
        <div className="glass rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-border">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-white">ATS Resume Forge</h2>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-medium">
                            +50 XP • Before → After
                        </span>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">
                        Transform passive resume lines into impact-driven, ATS-aligned bullets tailored for{' '}
                        <span className="text-white font-medium">{targetJobTitle}</span>.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleRewrite}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 text-sm font-bold hover:opacity-95 disabled:opacity-50"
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
                <label className="block text-xs font-medium text-gray-400 mb-2">
                    Optional: Paste specific experience/project bullets you want prioritized
                </label>
                <textarea
                    rows={3}
                    value={customBullets}
                    onChange={(e) => setCustomBullets(e.target.value)}
                    placeholder="- Built REST APIs with Flask for internal inventory tracking&#10;- Wrote Python scripts to clean weekly CSV reports"
                    className="w-full p-3.5 bg-dark-card border border-dark-border rounded-xl focus:outline-none focus:ring-2 focus:ring-neon-cyan text-white placeholder-gray-500 text-sm"
                />
            </div>

            {error && (
                <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {!result && !loading && (
                <div className="bg-dark-card/60 border border-dashed border-dark-border rounded-xl p-8 text-center space-y-2">
                    <FileEdit className="w-8 h-8 text-neon-cyan mx-auto" />
                    <p className="text-sm text-gray-300">
                        Click <span className="text-neon-cyan font-medium">Rewrite My Resume Bullets</span> to audit your ATS keywords and generate side-by-side improvements.
                    </p>
                </div>
            )}

            {result && (
                <div className="space-y-6">
                    {/* ATS Keyword Coverage */}
                    <div className="bg-dark-card/90 border border-dark-border rounded-xl p-5 space-y-4">
                        <p className="text-sm text-gray-200 leading-relaxed">{result.ats_summary}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">
                                    Matched ATS Keywords
                                </h3>
                                <div className="flex flex-wrap gap-1.5">
                                    {(result.matched_keywords || []).map((kw, idx) => (
                                        <span
                                            key={idx}
                                            className="text-xs px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-200"
                                        >
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wider text-pink-300 mb-2">
                                    Missing ATS Keywords to Add (If Applicable)
                                </h3>
                                <div className="flex flex-wrap gap-1.5">
                                    {(result.missing_keywords || []).map((kw, idx) => (
                                        <span
                                            key={idx}
                                            className="text-xs px-2.5 py-1 rounded-full bg-pink-950/70 border border-pink-500/40 text-pink-200"
                                        >
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Before -> After Diff Cards */}
                    <div className="space-y-4">
                        {(result.rewrites || []).map((item, idx) => (
                            <div
                                key={idx}
                                className="bg-dark-card/90 border border-dark-border rounded-xl p-5 space-y-3"
                            >
                                <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
                                    <div className="lg:col-span-5 p-3.5 rounded-lg bg-dark-bg border border-dark-border">
                                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                                            Before
                                        </span>
                                        <p className="text-sm text-gray-300 mt-1 leading-relaxed">{item.original}</p>
                                    </div>

                                    <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
                                        <ArrowRight className="w-5 h-5 text-neon-cyan" />
                                    </div>

                                    <div className="lg:col-span-5 p-3.5 rounded-lg bg-neon-cyan/10 border border-neon-cyan/40">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                                                After (ATS Optimized)
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopy(item.improved, idx)}
                                                className="inline-flex items-center gap-1 text-xs text-cyan-200 hover:text-white"
                                            >
                                                {copiedIdx === idx ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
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
                                        <p className="text-sm text-white font-medium mt-1 leading-relaxed">
                                            {item.improved}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                                    <p className="text-gray-400">{item.why_it_works}</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(item.added_keywords || []).map((kw, kIdx) => (
                                            <span
                                                key={kIdx}
                                                className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-200 border border-sky-500/35"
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
