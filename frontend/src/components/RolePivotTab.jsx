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
        <div className="glass rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-border">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-white">Career Multiverse Pivot</h2>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/40 text-sky-200 font-medium">
                            +35 XP • Compare 3 Paths
                        </span>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">
                        Benchmark your current resume across alternative career tracks to find your fastest ramp-up.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleCompare}
                    disabled={loading || roles.length < 2}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 text-sm font-bold disabled:opacity-50"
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

            {/* Role Picker */}
            <div className="bg-dark-card/80 border border-dark-border rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                    {roles.map((role, idx) => (
                        <span
                            key={role}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neon-cyan/15 border border-neon-cyan/40 text-sm text-white"
                        >
                            <span>{role}</span>
                            <button
                                type="button"
                                onClick={() => removeRole(idx)}
                                aria-label={`Remove ${role}`}
                                className="text-gray-300 hover:text-white"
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
                                className="flex-1 px-3 py-1.5 bg-dark-bg border border-dark-border rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-neon-cyan"
                            />
                            <button
                                type="button"
                                onClick={() => addRole(newRole)}
                                className="px-3 py-1.5 rounded-lg bg-dark-bg border border-dark-border text-xs text-gray-200 hover:border-neon-cyan inline-flex items-center gap-1"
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
                                    className="text-xs px-2.5 py-1 rounded-lg bg-dark-bg border border-dark-border text-gray-400 hover:text-neon-cyan hover:border-neon-cyan/50"
                                >
                                    + {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {error && (
                <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {comparisons.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {comparisons.map((item, idx) => {
                        const isBest = item.match_score === bestScore
                        return (
                            <div
                                key={idx}
                                className={`rounded-xl p-5 bg-dark-card/90 border flex flex-col justify-between gap-4 ${
                                    isBest ? 'border-neon-cyan shadow-lg' : 'border-dark-border'
                                }`}
                            >
                                <div className="space-y-4">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="font-semibold text-white text-base">{item.role_title}</h3>
                                        {isBest && (
                                            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/40 flex-shrink-0">
                                                <Sparkles className="w-3 h-3" />
                                                Best Fit
                                            </span>
                                        )}
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between text-xs mb-1">
                                            <span className="text-gray-400">Match Score</span>
                                            <span className="font-bold text-white">{item.match_score}%</span>
                                        </div>
                                        <div className="h-2 w-full bg-dark-bg rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-neon-cyan to-neon-purple rounded-full"
                                                style={{ width: `${item.match_score}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 text-xs text-purple-200">
                                        <Clock className="w-3.5 h-3.5 text-neon-purple" />
                                        <span>Estimated ramp-up: ~{item.estimated_ramp_weeks} weeks</span>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium text-emerald-300 mb-1.5">Top Matching Skills</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(item.top_matching_skills || []).map((s, sIdx) => (
                                                <span
                                                    key={sIdx}
                                                    className="text-xs px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-200"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-xs font-medium text-pink-300 mb-1.5">Key Gaps</p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {(item.key_gaps || []).map((g, gIdx) => (
                                                <span
                                                    key={gIdx}
                                                    className="text-xs px-2 py-0.5 rounded bg-pink-950/60 border border-pink-500/30 text-pink-200"
                                                >
                                                    {g}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <p className="text-xs text-gray-300 pt-3 border-t border-dark-border leading-relaxed">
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
