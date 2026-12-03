import { useEffect, useState } from 'react'
import axios from 'axios'
import { AlertCircle, Check, Copy, FolderTree, Layers, Loader2, X } from 'lucide-react'
import { apiUrl } from '../config/api'

export default function ProjectBlueprintModal({
    project,
    targetJobTitle,
    onBlueprintLoaded,
    onClose,
}) {
    const [blueprint, setBlueprint] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [copiedReadme, setCopiedReadme] = useState(false)

    useEffect(() => {
        if (!project) return
        let cancelled = false

        const fetchBlueprint = async () => {
            setLoading(true)
            setError('')
            try {
                const response = await axios.post(apiUrl('/api/project-blueprint'), {
                    project_title: project.title,
                    project_description: project.description,
                    technologies: project.technologies || [],
                    target_job_title: targetJobTitle,
                })
                if (!cancelled) {
                    setBlueprint(response.data.blueprint)
                    onBlueprintLoaded?.()
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.detail ||
                            'Could not generate blueprint. Please make sure the backend is running.'
                    )
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        fetchBlueprint()
        return () => {
            cancelled = true
        }
    }, [project, targetJobTitle])

    const handleCopyReadme = async () => {
        if (!blueprint?.readme_snippet) return
        try {
            await navigator.clipboard.writeText(blueprint.readme_snippet)
            setCopiedReadme(true)
            setTimeout(() => setCopiedReadme(false), 2000)
        } catch {
            // Clipboard permission denied
        }
    }

    return (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="glass rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-neon-cyan/40 shadow-2xl">
                <div className="px-6 py-4 bg-dark-card border-b border-dark-border flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-neon-cyan">
                            1-Click Project Blueprint
                        </span>
                        <h3 className="text-lg font-bold text-white truncate">{project.title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close blueprint modal"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-5">
                    {loading && (
                        <div className="py-12 flex flex-col items-center gap-3 text-gray-300">
                            <Loader2 className="w-7 h-7 animate-spin text-neon-cyan" />
                            <p className="text-sm">Designing architecture, folder structure &amp; sprint plan...</p>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {blueprint && (
                        <>
                            <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-1.5">
                                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neon-cyan">
                                    <Layers className="w-3.5 h-3.5" />
                                    <span>Architecture Summary</span>
                                </div>
                                <p className="text-sm text-gray-200 leading-relaxed">
                                    {blueprint.architecture_summary}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-2">
                                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
                                        <FolderTree className="w-3.5 h-3.5" />
                                        <span>Folder Structure</span>
                                    </div>
                                    <pre className="text-xs text-cyan-200 bg-dark-bg p-3 rounded-lg overflow-x-auto leading-relaxed">
                                        {(blueprint.folder_structure || []).join('\n')}
                                    </pre>
                                </div>

                                <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-2">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-pink-300">
                                        2-Week Sprint Plan
                                    </h4>
                                    <ul className="space-y-2 text-xs sm:text-sm text-gray-200">
                                        {(blueprint.sprint_plan || []).map((step, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <span className="text-neon-pink font-bold">{idx + 1}.</span>
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-2">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                                    Core MVP Features
                                </h4>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-200">
                                    {(blueprint.core_features || []).map((feat, idx) => (
                                        <li key={idx} className="flex items-start gap-1.5">
                                            <Check className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-300">
                                        Starter README.md
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={handleCopyReadme}
                                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-dark-bg border border-dark-border text-neon-cyan hover:border-neon-cyan"
                                    >
                                        {copiedReadme ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                <span>Copied</span>
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-3.5 h-3.5" />
                                                <span>Copy README</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                <pre className="text-xs text-gray-200 bg-dark-bg p-3 rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed">
                                    {blueprint.readme_snippet}
                                </pre>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
