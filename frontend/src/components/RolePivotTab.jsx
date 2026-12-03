import { useState } from 'react'
import axios from 'axios'
import { AlertCircle, Clock, Compass, Loader2, Plus, Sparkles, X } from 'lucide-react'
import { apiUrl } from '../config/api'

const SUGGESTED_ROLES = [
    'Backend Engineer',
    'Full-Stack Engineer',
    'AI / ML Engineer',
    'Data Engineer',
    'DevOps / SRE Engineer',
]

export default function RolePivotTab({ resumeText, targetJobTitle, onCompareComplete }) {
    const [roles, setRoles] = useState(() => {
        const defaults = [targetJobTitle || 'Backend Engineer']
        for (const r of SUGGESTED_ROLES) {
            if (defaults.length >= 3) break
            if (!defaults.some((d) => d.toLowerCase() === r.toLowerCase())) {
                defaults.push(r)
            }
        }
        return defaults
    })
    const [newRole, setNewRole] = useState('')
    const [comparisons, setComparisons] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const addRole = (roleName) => {
        const trimmed = roleName.trim()
        if (!trimmed || roles.length >= 3) return
        if (roles.some((r) => r.toLowerCase() === trimmed.toLowerCase())) return
        setRoles((prev) => [...prev, trimmed])
        setNewRole('')
    }

    const removeRole = (idx) => {
        setRoles((prev) => prev.filter((_, i) => i !== idx))
    }

    const handleCompare = async () => {
        if (roles.length < 2) {
            setError('Select at least 2 roles to compare.')
            return
        }
        setLoading(true)
        setError('')
        try {
            const response = await axios.post(apiUrl('/api/compare-roles'), {
                resume_text: resumeText || `Current Target: ${targetJobTitle}`,
                roles,
            })
            setComparisons(response.data.data?.comparisons || [])
            onCompareComplete?.()
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to compare roles. Please ensure the backend is running.')
        } finally {
            setLoading(false)
        }
    }

    const bestScore = comparisons.length
        ? Math.max(...comparisons.map((c) => c.match_score || 0))
        : 0

    return (
        <div className="studio-panel p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-xl font-bold text-ink">Role Pivot Simulator</h2>
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[var(--accent-tint)] border border-accent/30 text-accent font-medium">
                            +35 XP • Compare 3 Paths
                        </span>
                    </div>
                    <p className="text-sm text-ink-muted mt-1">
                        Benchmark your current resume across alternative tracks to find your fastest ramp-up.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleCompare}
                    disabled={loading || roles.length < 2}
                    className="studio-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium disabled:opacity-50"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Comparing Roles...</span>
                        </>
                    ) : (
                        <>
                            <Compass className="w-4 h-4" />
                            <span>Compare Selected Roles</span>
                        </>
                    )}
                </button>
            </div>

            <div className="bg-paper border border-rule rounded-editorial p-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                    {roles.map((role, idx) => (
                        <span
                            key={role}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-surface border border-ink text-xs font-medium text-ink"
                        >
                            <span>{role}</span>
                            <button
                                type="button"
                                onClick={() => removeRole(idx)}
                                aria-label={`Remove ${role}`}
                                className="text-ink-muted hover:text-ink"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </span>
                    ))}
                </div>

                {roles.length < 3 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        <div className="flex gap-2 flex-1 min-w-[220px]">
                            <input
                                type="text"
                                value={newRole}
                                onChange={(e) => setNewRole(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault()
                                        addRole(newRole)
                                    }
                                }}
                                placeholder="Add another target role..."
                                className="flex-1 px-3 py-1.5 bg-surface border border-rule rounded-editorial text-sm text-ink placeholder:text-ink-muted/65 focus:border-accent"
                            />
                            <button
                                type="button"
                                onClick={() => addRole(newRole)}
                                className="studio-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add</span>
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {SUGGESTED_ROLES.filter(
                                (s) => !roles.some((r) => r.toLowerCase() === s.toLowerCase())
                            ).map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => addRole(suggestion)}
                                    className="font-mono text-[11px] px-2.5 py-1 rounded bg-surface border border-rule text-ink-muted hover:text-accent hover:border-accent"
                                >
                                    + {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {error && (
                <div role="alert" className="flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-4 py-3 rounded-editorial text-sm">
                    <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {comparisons.length > 0 && (
                <div className="animate-pop-in grid grid-cols-1 md:grid-cols-3 gap-4">
                    {comparisons.map((item, idx) => {
                        const isBest = item.match_score === bestScore
                        return (
                            <div
                                key={idx}
                                className={`rounded-editorial p-5 bg-paper border flex flex-col justify-between gap-4 ${
                                    isBest ? 'border-accent border-2' : 'border-rule'
                                }`}
                            >
                                <div className="space-y-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="font-semibold text-ink text-base">{item.role_title}</h3>
                                        {isBest && (
                                            <span className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded bg-accent text-white flex-shrink-0">
                                                <Sparkles className="w-3 h-3" />
                                                Best Fit
                                            </span>
                                        )}
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between font-mono text-xs mb-1.5">
                                            <span className="text-ink-muted">Match Score</span>
                                            <span className="font-bold text-ink">{item.match_score}%</span>
                                        </div>
                                        <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-accent rounded-full transition-all duration-700"
                                                style={{ width: `${item.match_score}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                                        <Clock className="w-3.5 h-3.5 text-accent" />
                                        <span>Estimated ramp: ~{item.estimated_ramp_weeks} weeks</span>
                                    </div>

                                    <div>
                                        <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-status-pass mb-1.5">
                                            Matching Skills
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(item.top_matching_skills || []).map((s, sIdx) => (
                                                <span
                                                    key={sIdx}
                                                    className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--status-pass-bg)] border border-status-pass/30 text-status-pass"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-status-warn mb-1.5">
                                            Key Gaps
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(item.key_gaps || []).map((g, gIdx) => (
                                                <span
                                                    key={gIdx}
                                                    className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--status-warn-bg)] border border-status-warn/30 text-status-warn"
                                                >
                                                    {g}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <p className="text-xs text-ink-muted pt-3 border-t border-rule leading-relaxed">
                                    {item.verdict}
                                </p>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
