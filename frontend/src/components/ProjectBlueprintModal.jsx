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
        <div className="fixed inset-0 z-50 bg-[#0D0E11]/70 flex items-center justify-center p-4">
            <div className="animate-pop-in studio-panel max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
                <div className="px-6 py-4 bg-paper border-b border-rule flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                            Project Blueprint
                        </span>
                        <h3 className="font-display text-lg font-bold text-ink truncate">{project.title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close blueprint modal"
                        className="p-1.5 rounded-editorial text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-5 bg-surface">
                    {loading && (
                        <div className="py-12 flex flex-col items-center gap-3 text-ink-muted">
                            <Loader2 className="w-6 h-6 animate-spin text-accent" />
                            <p className="text-sm">Designing architecture, folder structure, and sprint plan...</p>
                        </div>
                    )}

                    {error && (
                        <div role="alert" className="flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-4 py-3 rounded-editorial text-sm">
                            <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {blueprint && (
                        <>
                            <div className="p-4 rounded-editorial bg-paper border border-rule space-y-1.5">
                                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                                    <Layers className="w-3.5 h-3.5" />
                                    <span>Architecture Summary</span>
                                </div>
                                <p className="text-sm text-ink leading-relaxed">
                                    {blueprint.architecture_summary}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-editorial bg-paper border border-rule space-y-2">
                                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                                        <FolderTree className="w-3.5 h-3.5 text-accent" />
                                        <span>Folder Structure</span>
                                    </div>
                                    <pre className="font-mono text-xs text-ink bg-surface border border-rule p-3 rounded-editorial overflow-x-auto leading-relaxed">
                                        {(blueprint.folder_structure || []).join('\n')}
                                    </pre>
                                </div>

                                <div className="p-4 rounded-editorial bg-paper border border-rule space-y-2">
                                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                                        2-Week Sprint Plan
                                    </h4>
                                    <ul className="space-y-2 text-xs sm:text-sm text-ink">
                                        {(blueprint.sprint_plan || []).map((step, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <span className="font-mono text-xs text-accent font-bold">
                                                    0{idx + 1}
                                                </span>
                                                <span>{step}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="p-4 rounded-editorial bg-paper border border-rule space-y-2">
                                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-pass">
                                    Core MVP Features
                                </h4>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-ink">
                                    {(blueprint.core_features || []).map((feat, idx) => (
                                        <li key={idx} className="flex items-start gap-1.5">
                                            <Check className="w-4 h-4 text-status-pass flex-shrink-0 mt-0.5" />
                                            <span>{feat}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="p-4 rounded-editorial bg-paper border border-rule space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                                        Starter README.md
                                    </h4>
                                    <button
                                        type="button"
                                        onClick={handleCopyReadme}
                                        className="studio-btn-secondary inline-flex items-center gap-1 font-mono text-xs px-2.5 py-1"
                                    >
                                        {copiedReadme ? (
                                            <>
                                                <Check className="w-3.5 h-3.5 text-status-pass" />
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
                                <pre className="font-mono text-xs text-ink bg-surface border border-rule p-3 rounded-editorial overflow-x-auto whitespace-pre-wrap leading-relaxed">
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
