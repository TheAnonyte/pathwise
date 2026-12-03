import { useMemo, useState } from 'react'
import axios from 'axios'
import {
    AlertCircle,
    Award,
    BadgeCheck,
    ExternalLink,
    Globe,
    GraduationCap,
    Loader2,
    Search,
    Tag,
} from 'lucide-react'
import { apiUrl } from '../config/api'

function safePortalHref(rawUrl, fallbackQuery) {
    const trimmed = String(rawUrl || '').trim()
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed
    }
    return `https://www.google.com/search?q=${encodeURIComponent(fallbackQuery || 'official certification')}`
}

export default function CertPerksTab({ missingSkills = [], targetJobTitle, onCertsFound }) {
    const [selectedSkills, setSelectedSkills] = useState(() =>
        (missingSkills || []).slice(0, 3).map((s) => s.name)
    )
    const [customQuery, setCustomQuery] = useState('')
    const [hasStudentId, setHasStudentId] = useState(true)
    const [costFilter, setCostFilter] = useState('All')
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const toggleSkillChip = (name) => {
        setSelectedSkills((prev) =>
            prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
        )
    }

    const handleSearch = async (overrideSkills) => {
        const skillsList = overrideSkills || [
            ...selectedSkills,
            ...(customQuery.trim() ? [customQuery.trim()] : []),
        ]

        if (!skillsList.length && !targetJobTitle) {
            setError('Select at least one skill gap or enter a skill/certification to search.')
            return
        }

        setLoading(true)
        setError('')
        try {
            const response = await axios.post(apiUrl('/api/find-certifications'), {
                skills: skillsList.length ? skillsList : [targetJobTitle],
                target_job_title: targetJobTitle,
                has_student_id: hasStudentId,
            })
            setResult(response.data.data)
            onCertsFound?.()
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                    'Could not fetch certifications right now. Please ensure the backend is running.'
            )
        } finally {
            setLoading(false)
        }
    }

    const recommendations = result?.recommendations || []
    const studentPerks = result?.student_perks || []

    const filteredRecommendations = useMemo(() => {
        if (costFilter === 'All') return recommendations
        if (costFilter === '100% Free') {
            return recommendations.filter((r) => /free/i.test(r.cost_tier) && !/discount/i.test(r.cost_tier))
        }
        return recommendations.filter((r) => /student|discount|aid/i.test(r.cost_tier))
    }, [recommendations, costFilter])

    return (
        <div className="space-y-6">
            <div className="studio-panel p-6 space-y-5">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="font-display text-xl font-bold text-ink">
                                Global Certs &amp; Student ID Perks Finder
                            </h2>
                            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[var(--accent-tint)] border border-accent/30 text-accent font-medium">
                                +30 XP • Lowest Cost &amp; Globally Recognized
                            </span>
                        </div>
                        <p className="text-sm text-ink-muted mt-1">
                            Find the cheapest or 100% free globally recognized credentials for your skill gaps—plus verified Student ID discounts.
                        </p>
                    </div>

                    {/* Student ID Toggle */}
                    <button
                        type="button"
                        role="switch"
                        aria-checked={hasStudentId}
                        onClick={() => setHasStudentId((prev) => !prev)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-editorial border text-xs font-medium transition-colors ${
                            hasStudentId
                                ? 'bg-[var(--status-pass-bg)] border-status-pass/40 text-status-pass'
                                : 'bg-paper border-rule text-ink-muted'
                        }`}
                    >
                        <GraduationCap className="w-4 h-4" />
                        <span>Student ID / .edu Perks: {hasStudentId ? 'ON' : 'OFF'}</span>
                    </button>
                </div>

                {/* Missing Skill Quick-Select Chips */}
                {missingSkills.length > 0 && (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                                Pick from your detected skill gaps
                            </span>
                            <button
                                type="button"
                                onClick={() => setSelectedSkills(missingSkills.map((s) => s.name))}
                                className="font-mono text-[11px] text-accent hover:underline"
                            >
                                Select all ({missingSkills.length})
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {missingSkills.map((skill) => {
                                const active = selectedSkills.includes(skill.name)
                                return (
                                    <button
                                        key={skill.name}
                                        type="button"
                                        onClick={() => toggleSkillChip(skill.name)}
                                        className={`font-mono text-xs px-3 py-1.5 rounded-editorial border transition-colors ${
                                            active
                                                ? 'bg-ink border-ink text-white'
                                                : 'bg-paper border-rule text-ink-muted hover:text-ink hover:border-ink'
                                        }`}
                                    >
                                        {active ? '✓ ' : '+ '}
                                        {skill.name}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Custom Skill / Cert Search */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault()
                        handleSearch()
                    }}
                    className="flex flex-col sm:flex-row gap-2.5"
                >
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={customQuery}
                            onChange={(e) => setCustomQuery(e.target.value)}
                            placeholder="Add any extra skill or cert (e.g., AWS Cloud, Kubernetes, SQL, TensorFlow)..."
                            className="w-full pl-10 pr-4 py-2.5 bg-paper border border-rule rounded-editorial text-sm text-ink placeholder:text-ink-muted/65 focus:bg-surface focus:border-accent transition-colors"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="studio-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium whitespace-nowrap disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Finding Best Options...</span>
                            </>
                        ) : (
                            <>
                                <Award className="w-4 h-4" />
                                <span>Find Free &amp; Student Certs</span>
                            </>
                        )}
                    </button>
                </form>

                {error && (
                    <div role="alert" className="flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-4 py-3 rounded-editorial text-sm">
                        <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                {!result && !loading && (
                    <div className="bg-paper border border-dashed border-rule rounded-editorial p-8 text-center space-y-2">
                        <Globe className="w-7 h-7 text-accent mx-auto" />
                        <p className="text-sm text-ink-muted">
                            Click <span className="text-accent font-semibold">Find Free &amp; Student Certs</span> to get globally recognized credentials ranked from free to lowest student cost.
                        </p>
                    </div>
                )}
            </div>

            {/* Results */}
            {result && (
                <div className="animate-pop-in space-y-6">
                    {/* Strategy Summary + Cost Filter */}
                    <div className="studio-panel p-5 flex flex-wrap items-center justify-between gap-4">
                        <p className="text-sm text-ink leading-relaxed max-w-3xl">
                            {result.strategy_summary}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {['All', '100% Free', 'Student Discount'].map((filter) => (
                                <button
                                    key={filter}
                                    type="button"
                                    onClick={() => setCostFilter(filter)}
                                    className={`font-mono text-[11px] px-2.5 py-1 rounded border transition-colors ${
                                        costFilter === filter
                                            ? 'bg-ink border-ink text-white font-medium'
                                            : 'bg-paper border-rule text-ink-muted hover:text-ink'
                                    }`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Certification Recommendation Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredRecommendations.map((item, idx) => {
                            const isCompletelyFree =
                                /free/i.test(item.cost_tier) && !/discount/i.test(item.cost_tier)
                            const costBadgeClass = isCompletelyFree
                                ? 'bg-[var(--status-pass-bg)] text-status-pass border-status-pass/30'
                                : 'bg-[var(--accent-tint)] text-accent border-accent/30'

                            return (
                                <div
                                    key={idx}
                                    className="studio-panel p-5 flex flex-col justify-between gap-4"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                                                {item.skill_or_topic} • {item.provider}
                                            </span>
                                            <span
                                                className={`font-mono text-[11px] px-2.5 py-0.5 rounded border font-semibold flex-shrink-0 ${costBadgeClass}`}
                                            >
                                                {item.cost_tier}
                                            </span>
                                        </div>

                                        <div>
                                            <h3 className="font-display text-lg font-bold text-ink leading-snug">
                                                {item.credential_name}
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-3 mt-1.5 font-mono text-xs text-ink-muted">
                                                <span className="inline-flex items-center gap-1 text-status-pass font-medium">
                                                    <BadgeCheck className="w-3.5 h-3.5" />
                                                    {item.recognition_level}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Tag className="w-3.5 h-3.5 text-accent" />
                                                    {item.estimated_cost}
                                                </span>
                                            </div>
                                        </div>

                                        {item.student_id_benefit && (
                                            <div className="p-3 rounded-editorial bg-paper border border-rule space-y-1">
                                                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                                                    <GraduationCap className="w-3.5 h-3.5" />
                                                    <span>Student ID Benefit</span>
                                                </div>
                                                <p className="text-xs text-ink leading-relaxed">
                                                    {item.student_id_benefit}
                                                </p>
                                            </div>
                                        )}

                                        <p className="text-xs text-ink-muted leading-relaxed">
                                            <strong className="text-ink">How to claim:</strong> {item.how_to_claim}
                                        </p>
                                    </div>

                                    <div className="pt-2 border-t border-rule flex justify-end">
                                        <a
                                            href={safePortalHref(
                                                item.official_url,
                                                `${item.provider} ${item.credential_name}`
                                            )}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="studio-btn-secondary inline-flex items-center gap-1.5 font-mono text-xs px-3.5 py-2 hover:border-accent hover:text-accent"
                                        >
                                            <span>Open Official Portal</span>
                                            <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Global Student ID Benefits Bundle */}
                    {studentPerks.length > 0 && (
                        <div className="studio-panel p-6 space-y-4">
                            <div className="flex items-center gap-2">
                                <GraduationCap className="w-5 h-5 text-accent" />
                                <h3 className="font-display text-lg font-bold text-ink">
                                    Student ID Programs &amp; Academic Bundles
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {studentPerks.map((perk, idx) => (
                                    <div
                                        key={idx}
                                        className="p-4 rounded-editorial bg-paper border border-rule flex flex-col justify-between gap-3"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-semibold text-sm text-ink">
                                                    {perk.program_name}
                                                </span>
                                                <span className="font-mono text-[11px] text-ink-muted">
                                                    {perk.provider}
                                                </span>
                                            </div>
                                            <p className="text-xs text-ink-muted leading-relaxed">
                                                {perk.benefit_summary}
                                            </p>
                                            <p className="font-mono text-[11px] text-status-pass">
                                                Eligibility: {perk.eligibility}
                                            </p>
                                        </div>
                                        <a
                                            href={safePortalHref(perk.official_url, perk.program_name)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline self-start"
                                        >
                                            <span>Verify Student Status</span>
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
