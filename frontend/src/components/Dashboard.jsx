import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    AlertTriangle,
    ArrowLeft,
    Award,
    BookOpen,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Compass,
    Copy,
    Download,
    ExternalLink,
    FileEdit,
    FolderGit2,
    Layers,
    LayoutDashboard,
    Map,
    MessageSquare,
    Mic,
    RotateCcw,
    Sparkles,
    Target,
} from 'lucide-react'
import CareerChatbot from './CareerChatbot'
import MockInterviewTab from './MockInterviewTab'
import ProjectBlueprintModal from './ProjectBlueprintModal'
import ResumeRewriterTab from './ResumeRewriterTab'
import RolePivotTab from './RolePivotTab'

const ROADMAP_PROGRESS_KEY = 'pathwise_roadmap_progress_v1'

function getResourceHref(resource) {
    const trimmed = String(resource || '').trim()
    if (/^https?:\/\//i.test(trimmed)) {
        return trimmed
    }
    if (/youtube/i.test(trimmed)) {
        return `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`
    }
    return `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
}

function getResourceLabel(resource) {
    const trimmed = String(resource || '').trim()
    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const url = new URL(trimmed)
            return url.hostname.replace(/^www\./, '') + (url.pathname !== '/' ? url.pathname.slice(0, 24) : '')
        } catch {
            return trimmed
        }
    }
    return trimmed
}

function loadCompletedTopics(roleKey) {
    try {
        const raw = localStorage.getItem(ROADMAP_PROGRESS_KEY)
        if (!raw) return {}
        const all = JSON.parse(raw)
        return all?.[roleKey] || {}
    } catch {
        return {}
    }
}

export default function Dashboard({ analysisData, resumeText, targetJobTitle }) {
    const [chatOpen, setChatOpen] = useState(false)
    const [activeTab, setActiveTab] = useState('overview')
    const [gapFilter, setGapFilter] = useState('All')
    const [copiedProjectIdx, setCopiedProjectIdx] = useState(null)
    const [selectedBlueprintProject, setSelectedBlueprintProject] = useState(null)

    const roleKey = `${targetJobTitle || 'role'}::${(analysisData.roadmap || []).length}`
    const [completedTopics, setCompletedTopics] = useState(() => loadCompletedTopics(roleKey))
    const [collapsedWeeks, setCollapsedWeeks] = useState({})

    useEffect(() => {
        setCompletedTopics(loadCompletedTopics(roleKey))
    }, [roleKey])

    useEffect(() => {
        try {
            const raw = localStorage.getItem(ROADMAP_PROGRESS_KEY)
            const all = raw ? JSON.parse(raw) : {}
            all[roleKey] = completedTopics
            localStorage.setItem(ROADMAP_PROGRESS_KEY, JSON.stringify(all))
        } catch {
            // Ignore localStorage quota errors
        }
    }, [completedTopics, roleKey])

    const matchScore = Math.max(0, Math.min(100, Number(analysisData.match_score) || 0))
    const currentSkills = analysisData.current_skills || []
    const missingSkills = analysisData.missing_skills || []
    const roadmap = analysisData.roadmap || []
    const projectIdeas = analysisData.project_ideas || []

    const gapStats = useMemo(() => {
        const counts = { Critical: 0, Important: 0, 'Nice-to-have': 0 }
        missingSkills.forEach((skill) => {
            if (counts[skill.importance] !== undefined) {
                counts[skill.importance] += 1
            } else {
                counts.Important += 1
            }
        })
        return counts
    }, [missingSkills])

    const filteredMissingSkills = useMemo(() => {
        if (gapFilter === 'All') return missingSkills
        return missingSkills.filter((skill) => skill.importance === gapFilter)
    }, [missingSkills, gapFilter])

    const { totalTopics, completedCount, progressPercent } = useMemo(() => {
        let total = 0
        let done = 0
        roadmap.forEach((week, wIdx) => {
            ;(week.topics || []).forEach((_, tIdx) => {
                total += 1
                if (completedTopics[`${wIdx}-${tIdx}`]) {
                    done += 1
                }
            })
        })
        return {
            totalTopics: total,
            completedCount: done,
            progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
        }
    }, [roadmap, completedTopics])

    const toggleTopic = (wIdx, tIdx) => {
        const key = `${wIdx}-${tIdx}`
        setCompletedTopics((prev) => ({
            ...prev,
            [key]: !prev[key],
        }))
    }

    const resetRoadmapProgress = () => {
        setCompletedTopics({})
    }

    const toggleWeekCollapse = (wIdx) => {
        setCollapsedWeeks((prev) => ({
            ...prev,
            [wIdx]: !prev[wIdx],
        }))
    }

    const handleCopyProjectBrief = async (project, idx) => {
        const brief = [
            `# ${project.title}`,
            `Difficulty: ${project.difficulty}`,
            `Tech Stack: ${(project.technologies || []).join(', ')}`,
            '',
            project.description,
        ].join('\n')
        try {
            await navigator.clipboard.writeText(brief)
            setCopiedProjectIdx(idx)
            setTimeout(() => setCopiedProjectIdx(null), 2000)
        } catch {
            // Clipboard permission denied
        }
    }

    const handleExportMarkdown = () => {
        const lines = [
            `# Pathwise AI Career Plan — ${targetJobTitle}`,
            `Match Score: ${matchScore}%`,
            '',
            '## Current Skills',
            ...currentSkills.map(
                (s) => `- ${s.name}${s.proficiency ? ` (${s.proficiency})` : ''}`
            ),
            '',
            '## Skill Gaps',
            ...missingSkills.map((s) => `- **${s.name}** [${s.importance}]: ${s.reason}`),
            '',
            '## Learning Roadmap',
            ...roadmap.flatMap((w) => [
                `### Week ${w.week}: ${w.focus}`,
                ...(w.topics || []).map((t) => `- [ ] ${t}`),
                ...(w.resources?.length ? [`Resources: ${w.resources.join(' | ')}`] : []),
                '',
            ]),
            ...(projectIdeas.length
                ? [
                      '## Project Ideas',
                      ...projectIdeas.map(
                          (p) =>
                              `- **${p.title}** (${p.difficulty}) — ${p.description} [${(p.technologies || []).join(', ')}]`
                      ),
                  ]
                : []),
        ]

        const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `pathwise-${(targetJobTitle || 'career-plan').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
        a.click()
        URL.revokeObjectURL(url)
    }

    // SVG gauge geometry (r = 84)
    const radius = 84
    const circumference = 2 * Math.PI * radius
    const strokeDashoffset = circumference - (matchScore / 100) * circumference

    const readinessText =
        matchScore >= 80
            ? 'Strong match — ready for targeted applications'
            : matchScore >= 60
                ? 'Solid foundation — close key gaps to stand out'
                : 'Early stage — follow the weekly roadmap to build momentum'

    const tabs = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'roadmap', label: `Roadmap (${roadmap.length}w)`, icon: Map },
        ...(projectIdeas.length > 0
            ? [{ id: 'projects', label: `Projects (${projectIdeas.length})`, icon: FolderGit2 }]
            : []),
        { id: 'interview', label: 'Mock Interview', icon: Mic },
        { id: 'rewriter', label: 'ATS Rewriter', icon: FileEdit },
        { id: 'pivot', label: 'Role Pivot', icon: Compass },
    ]

    return (
        <div className="min-h-screen bg-grid-pattern pb-28">
            {/* Sticky Top Bar */}
            <header className="sticky top-0 z-30 glass border-b border-dark-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-xs sm:text-sm text-gray-200 hover:border-neon-cyan hover:text-neon-cyan transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">New Analysis</span>
                        </Link>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-neon-cyan to-neon-purple bg-clip-text text-transparent truncate">
                                    {targetJobTitle || 'Career Analysis'}
                                </h1>
                                {analysisData._isDemo && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-neon-cyan/15 border border-neon-cyan/40 text-neon-cyan font-medium">
                                        Sample Demo
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-gray-400 hidden sm:block">
                                Pathwise AI Career Intelligence Dashboard
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportMarkdown}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dark-card border border-dark-border text-xs sm:text-sm text-gray-200 hover:border-neon-purple hover:text-white transition-colors"
                        >
                            <Download className="w-4 h-4 text-neon-purple" />
                            <span className="hidden sm:inline">Export Plan</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setChatOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-neon-cyan to-neon-purple text-xs sm:text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity"
                        >
                            <MessageSquare className="w-4 h-4" />
                            <span>AI Advisor</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
                {/* KPI Bento Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                            <span>Match Score</span>
                            <Target className="w-4 h-4 text-neon-cyan" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{matchScore}%</div>
                        <div className="mt-2 h-1.5 w-full bg-dark-bg rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-neon-cyan to-neon-purple rounded-full transition-all duration-700"
                                style={{ width: `${matchScore}%` }}
                            />
                        </div>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                            <span>Verified Skills</span>
                            <Award className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{currentSkills.length}</div>
                        <p className="text-xs text-gray-400 mt-1">Extracted from resume</p>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                            <span>Skill Gaps</span>
                            <AlertTriangle className="w-4 h-4 text-neon-pink" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{missingSkills.length}</div>
                        <p className="text-xs text-pink-300 mt-1">
                            {gapStats.Critical} Critical priority
                        </p>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                            <span>Roadmap Progress</span>
                            <CheckCircle2 className="w-4 h-4 text-neon-purple" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{progressPercent}%</div>
                        <p className="text-xs text-gray-400 mt-1">
                            {completedCount} of {totalTopics} milestones done
                        </p>
                    </div>
                </section>

                {/* Tab Navigation */}
                <nav className="flex items-center gap-2 overflow-x-auto pb-1" aria-label="Dashboard sections">
                    {tabs.map((tab) => {
                        const Icon = tab.icon
                        const isActive = activeTab === tab.id
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                                    isActive
                                        ? 'bg-gradient-to-r from-neon-cyan/20 to-neon-purple/25 border border-neon-cyan/60 text-white shadow-sm'
                                        : 'bg-dark-card/80 border border-dark-border text-gray-400 hover:text-white hover:border-gray-600'
                                }`}
                            >
                                <Icon className={`w-4 h-4 ${isActive ? 'text-neon-cyan' : ''}`} />
                                <span>{tab.label}</span>
                            </button>
                        )
                    })}
                </nav>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Left Column: Match Gauge + Gap Distribution */}
                        <div className="lg:col-span-5 space-y-6">
                            {/* Match Score Gauge */}
                            <div className="glass rounded-2xl p-6">
                                <h2 className="text-lg font-semibold text-white mb-4">Job Readiness Gauge</h2>
                                <div className="flex flex-col items-center">
                                    <div className="relative w-48 h-48">
                                        <svg className="transform -rotate-90 w-48 h-48" viewBox="0 0 192 192">
                                            <circle
                                                cx="96"
                                                cy="96"
                                                r={radius}
                                                stroke="currentColor"
                                                strokeWidth="12"
                                                fill="none"
                                                className="text-dark-border"
                                            />
                                            <circle
                                                cx="96"
                                                cy="96"
                                                r={radius}
                                                stroke="url(#matchGradient)"
                                                strokeWidth="12"
                                                fill="none"
                                                strokeDasharray={circumference}
                                                strokeDashoffset={strokeDashoffset}
                                                className="transition-all duration-1000 ease-out"
                                                strokeLinecap="round"
                                            />
                                            <defs>
                                                <linearGradient id="matchGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                                    <stop offset="0%" stopColor="#00f0ff" />
                                                    <stop offset="50%" stopColor="#b000ff" />
                                                    <stop offset="100%" stopColor="#ff00aa" />
                                                </linearGradient>
                                            </defs>
                                        </svg>
                                        <div className="absolute inset-0 flex items-center justify-center flex-col">
                                            <span className="text-5xl font-extrabold text-white">{matchScore}%</span>
                                            <span className="text-xs uppercase tracking-wider text-gray-400 mt-1">
                                                Role Match
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-center text-gray-300 mt-4 text-sm">{readinessText}</p>
                                </div>
                            </div>

                            {/* Skill Gap Priority Breakdown Chart */}
                            <div className="glass rounded-2xl p-6">
                                <h2 className="text-lg font-semibold text-white mb-4">Gap Priority Breakdown</h2>
                                <div className="space-y-4">
                                    {[
                                        {
                                            label: 'Critical',
                                            count: gapStats.Critical,
                                            barClass: 'bg-neon-pink',
                                            badgeClass: 'text-pink-300',
                                        },
                                        {
                                            label: 'Important',
                                            count: gapStats.Important,
                                            barClass: 'bg-neon-purple',
                                            badgeClass: 'text-purple-300',
                                        },
                                        {
                                            label: 'Nice-to-have',
                                            count: gapStats['Nice-to-have'],
                                            barClass: 'bg-neon-cyan',
                                            badgeClass: 'text-cyan-300',
                                        },
                                    ].map((item) => {
                                        const pct =
                                            missingSkills.length > 0
                                                ? Math.round((item.count / missingSkills.length) * 100)
                                                : 0
                                        return (
                                            <div key={item.label}>
                                                <div className="flex items-center justify-between text-xs mb-1.5">
                                                    <span className={`font-medium ${item.badgeClass}`}>
                                                        {item.label}
                                                    </span>
                                                    <span className="text-gray-300">
                                                        {item.count} ({pct}%)
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full bg-dark-bg rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full ${item.barClass} rounded-full transition-all duration-700`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Current Skills + Filterable Skill Gaps */}
                        <div className="lg:col-span-7 space-y-6">
                            {/* Current Skills */}
                            <div className="glass rounded-2xl p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-semibold text-white">Your Current Skills</h2>
                                    <span className="text-xs text-gray-400">{currentSkills.length} detected</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {currentSkills.length > 0 ? (
                                        currentSkills.map((skill, index) => (
                                            <div
                                                key={index}
                                                className="px-3.5 py-1.5 bg-gradient-to-r from-neon-cyan/15 to-neon-purple/15 border border-neon-cyan/30 rounded-full text-sm inline-flex items-center gap-2"
                                            >
                                                <span className="text-white font-medium">{skill.name}</span>
                                                {skill.proficiency && (
                                                    <span className="text-xs text-cyan-200/80 bg-dark-bg/70 px-2 py-0.5 rounded-full">
                                                        {skill.proficiency}
                                                    </span>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-gray-400 text-sm">No skills identified.</p>
                                    )}
                                </div>
                            </div>

                            {/* Filterable Skill Gaps */}
                            <div className="glass rounded-2xl p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                    <h2 className="text-lg font-semibold text-white">Priority Skill Gaps</h2>
                                    <div className="flex flex-wrap gap-1.5">
                                        {['All', 'Critical', 'Important', 'Nice-to-have'].map((filter) => (
                                            <button
                                                key={filter}
                                                type="button"
                                                onClick={() => setGapFilter(filter)}
                                                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                                                    gapFilter === filter
                                                        ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan font-medium'
                                                        : 'bg-dark-card border-dark-border text-gray-400 hover:text-white'
                                                }`}
                                            >
                                                {filter}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
                                    {filteredMissingSkills.length > 0 ? (
                                        filteredMissingSkills.map((skill, index) => (
                                            <div
                                                key={index}
                                                className="p-4 bg-dark-card/90 rounded-xl border border-dark-border border-l-4"
                                                style={{
                                                    borderLeftColor:
                                                        skill.importance === 'Critical'
                                                            ? '#ff00aa'
                                                            : skill.importance === 'Important'
                                                                ? '#b000ff'
                                                                : '#00f0ff',
                                                }}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-white text-sm sm:text-base">
                                                            {skill.name}
                                                        </h3>
                                                        <p className="text-xs sm:text-sm text-gray-300 mt-1 leading-relaxed">
                                                            {skill.reason}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
                                                            skill.importance === 'Critical'
                                                                ? 'bg-pink-950/80 text-pink-300 border border-pink-500/40'
                                                                : skill.importance === 'Important'
                                                                    ? 'bg-purple-950/80 text-purple-200 border border-purple-500/40'
                                                                    : 'bg-cyan-950/80 text-cyan-200 border border-cyan-500/40'
                                                        }`}
                                                    >
                                                        {skill.importance}
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-gray-400 text-sm">No skill gaps match this filter.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: INTERACTIVE ROADMAP */}
                {activeTab === 'roadmap' && (
                    <div className="glass rounded-2xl p-6 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-border">
                            <div>
                                <h2 className="text-xl font-semibold text-white">Interactive Learning Roadmap</h2>
                                <p className="text-sm text-gray-400 mt-0.5">
                                    Check off topics as you learn — progress saves automatically in your browser.
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-neon-cyan">
                                    {completedCount}/{totalTopics} completed ({progressPercent}%)
                                </span>
                                {completedCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={resetRoadmapProgress}
                                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-gray-300 hover:text-white hover:border-gray-500 transition-colors"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="h-2.5 w-full bg-dark-bg rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink rounded-full transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        <div className="space-y-4">
                            {roadmap.length > 0 ? (
                                roadmap.map((week, wIdx) => {
                                    const topics = week.topics || []
                                    const weekDoneCount = topics.filter(
                                        (_, tIdx) => completedTopics[`${wIdx}-${tIdx}`]
                                    ).length
                                    const isCollapsed = Boolean(collapsedWeeks[wIdx])
                                    const weekComplete = topics.length > 0 && weekDoneCount === topics.length

                                    return (
                                        <div
                                            key={wIdx}
                                            className={`rounded-xl bg-dark-card/90 border transition-colors ${
                                                weekComplete
                                                    ? 'border-emerald-500/50'
                                                    : 'border-dark-border hover:border-neon-cyan/50'
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => toggleWeekCollapse(wIdx)}
                                                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left"
                                            >
                                                <div className="flex items-center gap-3.5 min-w-0">
                                                    <div
                                                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                                                            weekComplete
                                                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                                                                : 'bg-gradient-to-br from-neon-cyan to-neon-purple text-white'
                                                        }`}
                                                    >
                                                        {weekComplete ? <Check className="w-5 h-5" /> : `W${week.week}`}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="font-semibold text-base sm:text-lg text-white truncate">
                                                            Week {week.week}: {week.focus}
                                                        </h3>
                                                        <p className="text-xs text-gray-400">
                                                            {weekDoneCount} of {topics.length} milestones completed
                                                        </p>
                                                    </div>
                                                </div>
                                                {isCollapsed ? (
                                                    <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                                ) : (
                                                    <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                                )}
                                            </button>

                                            {!isCollapsed && (
                                                <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-dark-border/60 space-y-4">
                                                    <ul className="space-y-2 pt-2">
                                                        {topics.map((topic, tIdx) => {
                                                            const checked = Boolean(completedTopics[`${wIdx}-${tIdx}`])
                                                            return (
                                                                <li key={tIdx}>
                                                                    <label className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={checked}
                                                                            onChange={() => toggleTopic(wIdx, tIdx)}
                                                                            className="mt-0.5 h-4 w-4 rounded border-dark-border bg-dark-bg text-neon-cyan focus:ring-neon-cyan cursor-pointer"
                                                                        />
                                                                        <span
                                                                            className={`text-sm leading-relaxed ${
                                                                                checked
                                                                                    ? 'line-through text-gray-500'
                                                                                    : 'text-gray-200'
                                                                            }`}
                                                                        >
                                                                            {topic}
                                                                        </span>
                                                                    </label>
                                                                </li>
                                                            )
                                                        })}
                                                    </ul>

                                                    {week.resources && week.resources.length > 0 && (
                                                        <div className="pt-3 border-t border-dark-border/60">
                                                            <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-2">
                                                                <BookOpen className="w-3.5 h-3.5 text-neon-purple" />
                                                                <span>Recommended Resources</span>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {week.resources.map((resource, resIndex) => (
                                                                    <a
                                                                        key={resIndex}
                                                                        href={getResourceHref(resource)}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-xs px-3 py-1.5 bg-neon-purple/15 text-purple-200 border border-neon-purple/35 rounded-full hover:bg-neon-purple/25 transition-colors inline-flex items-center gap-1.5"
                                                                    >
                                                                        <span>{getResourceLabel(resource)}</span>
                                                                        <ExternalLink className="w-3 h-3" />
                                                                    </a>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )
                                })
                            ) : (
                                <p className="text-gray-400 text-sm">No roadmap available.</p>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: PROJECT STUDIO */}
                {activeTab === 'projects' && (
                    <div className="glass rounded-2xl p-6 space-y-5">
                        <div>
                            <h2 className="text-xl font-semibold text-white">Resume-Boosting Project Ideas</h2>
                            <p className="text-sm text-gray-400 mt-1">
                                Build any of these scoped projects to close your skill gaps with proof-of-work.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {projectIdeas.map((project, index) => {
                                const diff = (project.difficulty || '').toLowerCase()
                                const diffBadge =
                                    diff === 'beginner'
                                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                                        : diff === 'advanced'
                                            ? 'bg-pink-950/80 text-pink-300 border-pink-500/40'
                                            : 'bg-cyan-950/80 text-cyan-200 border-cyan-500/40'

                                return (
                                    <div
                                        key={index}
                                        className="bg-dark-card/90 rounded-xl p-5 border border-dark-border hover:border-neon-pink/60 transition-colors flex flex-col justify-between gap-4"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2.5">
                                                <h3 className="font-semibold text-white text-base leading-snug">
                                                    {project.title}
                                                </h3>
                                                <span
                                                    className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium flex-shrink-0 ${diffBadge}`}
                                                >
                                                    {project.difficulty}
                                                </span>
                                            </div>
                                            <p className="text-sm text-gray-300 leading-relaxed mb-4">
                                                {project.description}
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {(project.technologies || []).map((tech, techIndex) => (
                                                    <span
                                                        key={techIndex}
                                                        className="text-xs px-2.5 py-1 bg-neon-pink/15 text-pink-200 border border-neon-pink/30 rounded-md"
                                                    >
                                                        {tech}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleCopyProjectBrief(project, index)}
                                                className="flex-1 py-2 px-3 rounded-lg bg-dark-bg border border-dark-border text-xs font-medium text-gray-200 hover:border-neon-cyan hover:text-neon-cyan transition-colors inline-flex items-center justify-center gap-1.5"
                                            >
                                                {copiedProjectIdx === index ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                        <span>Copied</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3.5 h-3.5" />
                                                        <span>Copy Brief</span>
                                                    </>
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBlueprintProject(project)}
                                                className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-neon-cyan/20 to-neon-purple/25 border border-neon-cyan/40 text-xs font-medium text-white hover:border-neon-cyan transition-colors inline-flex items-center justify-center gap-1.5"
                                            >
                                                <Layers className="w-3.5 h-3.5 text-neon-cyan" />
                                                <span>Blueprint</span>
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 4: GRADED MOCK INTERVIEW */}
                {activeTab === 'interview' && (
                    <MockInterviewTab resumeText={resumeText} targetJobTitle={targetJobTitle} />
                )}

                {/* TAB 5: ATS RESUME REWRITER */}
                {activeTab === 'rewriter' && (
                    <ResumeRewriterTab
                        resumeText={resumeText}
                        targetJobTitle={targetJobTitle}
                        missingSkills={missingSkills}
                    />
                )}

                {/* TAB 6: MULTI-ROLE PIVOT SIMULATOR */}
                {activeTab === 'pivot' && (
                    <RolePivotTab resumeText={resumeText} targetJobTitle={targetJobTitle} />
                )}
            </main>

            {selectedBlueprintProject && (
                <ProjectBlueprintModal
                    project={selectedBlueprintProject}
                    targetJobTitle={targetJobTitle}
                    onClose={() => setSelectedBlueprintProject(null)}
                />
            )}

            {/* Floating Chat Button */}
            <button
                type="button"
                onClick={() => setChatOpen((prev) => !prev)}
                aria-label={chatOpen ? 'Close AI Career Advisor' : 'Open AI Career Advisor'}
                className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-neon-cyan to-neon-purple rounded-full shadow-2xl neon-glow-cyan flex items-center justify-center text-white hover:scale-105 transition-transform z-40"
            >
                <Sparkles className="w-6 h-6" />
            </button>

            {/* Career Chatbot */}
            {chatOpen && (
                <CareerChatbot
                    analysisData={analysisData}
                    resumeText={resumeText}
                    targetJobTitle={targetJobTitle}
                    onClose={() => setChatOpen(false)}
                />
            )}
        </div>
    )
}
