import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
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
    Crown,
    Download,
    ExternalLink,
    FileCheck2,
    FileEdit,
    Flame,
    FolderGit2,
    Layers,
    LayoutDashboard,
    Lock,
    Map,
    MessageSquare,
    Mic,
    RotateCcw,
    Shield,
    Sparkles,
    Target,
    Trophy,
    Zap,
} from 'lucide-react'
import { apiUrl } from '../config/api'
import ATSResumeBuilder from './ATSResumeBuilder'
import CareerChatbot from './CareerChatbot'
import MockInterviewTab from './MockInterviewTab'
import ProjectBlueprintModal from './ProjectBlueprintModal'
import ResumeRewriterTab from './ResumeRewriterTab'
import RolePivotTab from './RolePivotTab'
import {
    BADGE_DEFINITIONS,
    computeGamification,
    loadQuestStats,
    saveQuestStats,
} from '../utils/gamification'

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

export default function Dashboard({
    analysisData,
    resumeText,
    targetJobTitle,
    setAnalysisData,
    setResumeText,
    setTargetJobTitle,
}) {
    const [chatOpen, setChatOpen] = useState(false)
    const [activeTab, setActiveTab] = useState('overview')
    const [gapFilter, setGapFilter] = useState('All')
    const [copiedProjectIdx, setCopiedProjectIdx] = useState(null)
    const [selectedBlueprintProject, setSelectedBlueprintProject] = useState(null)
    const [showBadges, setShowBadges] = useState(false)
    const [xpToast, setXpToast] = useState(null)
    const toastTimerRef = useRef(null)

    const roleKey = `${targetJobTitle || 'role'}::${(analysisData.roadmap || []).length}`
    const [completedTopics, setCompletedTopics] = useState(() => loadCompletedTopics(roleKey))
    const [questStats, setQuestStats] = useState(() => loadQuestStats(roleKey))
    const [collapsedWeeks, setCollapsedWeeks] = useState({})

    useEffect(() => {
        setCompletedTopics(loadCompletedTopics(roleKey))
        setQuestStats(loadQuestStats(roleKey))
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

    useEffect(() => {
        saveQuestStats(roleKey, questStats)
    }, [questStats, roleKey])

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        }
    }, [])

    const showXpNotification = (label, xpAmount) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
        setXpToast({ label, xpAmount })
        toastTimerRef.current = setTimeout(() => setXpToast(null), 2800)
    }

    const matchScore = Math.max(0, Math.min(100, Number(analysisData.match_score) || 0))
    const currentSkills = analysisData.current_skills || []
    const missingSkills = analysisData.missing_skills || []
    const roadmap = analysisData.roadmap || []
    const projectIdeas = analysisData.project_ideas || []

    const gamification = useMemo(
        () =>
            computeGamification({
                roadmap,
                completedTopics,
                stats: questStats,
                baselineScore: matchScore,
            }),
        [roadmap, completedTopics, questStats, matchScore]
    )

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

    const progressPercent =
        gamification.totalMilestones > 0
            ? Math.round((gamification.completedMilestones / gamification.totalMilestones) * 100)
            : 0

    const toggleTopic = (wIdx, tIdx) => {
        const key = `${wIdx}-${tIdx}`
        const wasChecked = Boolean(completedTopics[key])
        const nextMap = { ...completedTopics, [key]: !wasChecked }
        setCompletedTopics(nextMap)

        if (!wasChecked) {
            const topics = roadmap[wIdx]?.topics || []
            const allDoneInWeek =
                topics.length > 0 && topics.every((_, idx) => Boolean(nextMap[`${wIdx}-${idx}`]))
            if (allDoneInWeek) {
                showXpNotification(`Stage ${roadmap[wIdx].week} Cleared!`, '+100 XP')
            } else {
                showXpNotification('Milestone Completed', '+25 XP')
            }
        }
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

    const handleInterviewGraded = (overallScore) => {
        setQuestStats((prev) => ({
            ...prev,
            interviewAnswers: (prev.interviewAnswers || 0) + 1,
            highScoreInterview: prev.highScoreInterview || overallScore >= 7,
        }))
        showXpNotification(
            overallScore >= 7 ? 'Arena Ace Answer!' : 'Interview Answer Graded',
            overallScore >= 7 ? '+60 XP' : '+40 XP'
        )
    }

    const handleAtsRewriteRun = () => {
        const firstTime = !questStats.atsRewritesRun
        setQuestStats((prev) => ({ ...prev, atsRewritesRun: true }))
        if (firstTime) showXpNotification('ATS Tactician Unlocked!', '+50 XP')
    }

    const handleBlueprintGenerated = () => {
        const currentCount = questStats.blueprintsGenerated || 0
        setQuestStats((prev) => ({
            ...prev,
            blueprintsGenerated: currentCount + 1,
        }))
        if (currentCount < 3) showXpNotification('Project Blueprint Unlocked', '+35 XP')
    }

    const handleRolePivotRun = () => {
        const firstTime = !questStats.rolePivotsRun
        setQuestStats((prev) => ({ ...prev, rolePivotsRun: true }))
        if (firstTime) showXpNotification('Career Multiverse Explored', '+35 XP')
    }

    const handleCvBuilt = () => {
        const firstTime = !questStats.cvBuilt
        setQuestStats((prev) => ({ ...prev, cvBuilt: true }))
        if (firstTime) showXpNotification('CV Architect Unlocked!', '+60 XP')
    }

    const handleAnalyzeBuiltCv = async (plainText, builtJobTitle) => {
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
            setAnalysisData?.(response.data.data)
            setTargetJobTitle?.(builtJobTitle)
            setResumeText?.(response.data.resume_text || plainText)
            setActiveTab('overview')
            showXpNotification('Dashboard Updated with New ATS CV', '+60 XP')
        }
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
            `# Pathwise AI Career Quest — ${targetJobTitle}`,
            `Rank: Level ${gamification.currentRank.level} (${gamification.currentRank.title}) • ${gamification.totalXp} XP`,
            `Baseline Match Score: ${matchScore}% | Projected Readiness: ${gamification.projectedScore}%`,
            '',
            '## Current Skills',
            ...currentSkills.map(
                (s) => `- ${s.name}${s.proficiency ? ` (${s.proficiency})` : ''}`
            ),
            '',
            '## Skill Gaps',
            ...missingSkills.map((s) => `- **${s.name}** [${s.importance}]: ${s.reason}`),
            '',
            '## Learning Quest Stages',
            ...roadmap.flatMap((w, wIdx) => [
                `### Stage ${w.week}: ${w.focus}`,
                ...(w.topics || []).map(
                    (t, tIdx) => `- [${completedTopics[`${wIdx}-${tIdx}`] ? 'x' : ' '}] ${t}`
                ),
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
        a.download = `pathwise-${(targetJobTitle || 'career-quest').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
        a.click()
        URL.revokeObjectURL(url)
    }

    const displayedScore = gamification.projectedScore
    const radius = 84
    const circumference = 2 * Math.PI * radius
    const strokeDashoffset = circumference - (displayedScore / 100) * circumference

    const readinessText =
        displayedScore >= 80
            ? 'Strong match — ready for targeted applications'
            : displayedScore >= 60
                ? 'Solid foundation — clear quests to boost your score'
                : 'Early stage — complete weekly quests to level up readiness'

    const tabs = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'roadmap', label: `Quests (${roadmap.length}w)`, icon: Map },
        ...(projectIdeas.length > 0
            ? [{ id: 'projects', label: `Blueprints (${projectIdeas.length})`, icon: FolderGit2 }]
            : []),
        { id: 'interview', label: 'Arena', icon: Mic },
        { id: 'rewriter', label: 'ATS Forge', icon: FileEdit },
        { id: 'cv-builder', label: 'CV Builder', icon: FileCheck2 },
        { id: 'pivot', label: 'Role Pivot', icon: Compass },
    ]

    return (
        <div className="min-h-screen bg-grid-pattern pb-28">
            {/* Floating XP Toast */}
            {xpToast && (
                <div className="fixed top-20 right-6 z-50 px-4 py-2.5 rounded-xl bg-dark-elevated border border-brand-amber/60 shadow-2xl neon-glow-purple flex items-center gap-2.5 animate-bounce">
                    <Zap className="w-4 h-4 text-brand-amber" />
                    <span className="text-xs sm:text-sm font-bold text-amber-300">{xpToast.xpAmount}</span>
                    <span className="text-xs sm:text-sm text-white">{xpToast.label}</span>
                </div>
            )}

            {/* Sticky Top Bar */}
            <header className="sticky top-0 z-30 glass border-b border-dark-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-xs sm:text-sm text-slate-200 hover:border-brand-emerald hover:text-emerald-300 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">New Quest</span>
                        </Link>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 bg-clip-text text-transparent truncate">
                                    {targetJobTitle || 'Career Quest'}
                                </h1>
                                {analysisData._isDemo && (
                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-amber/15 border border-brand-amber/40 text-amber-300 font-medium">
                                        Starter Quest
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-400 hidden sm:block">
                                Pathwise AI • Gamified Career Intelligence
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportMarkdown}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dark-card border border-dark-border text-xs sm:text-sm text-slate-200 hover:border-brand-amber hover:text-white transition-colors"
                        >
                            <Download className="w-4 h-4 text-brand-amber" />
                            <span className="hidden sm:inline">Export Plan</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setChatOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-emerald-500 to-amber-500 text-xs sm:text-sm font-bold text-slate-950 shadow-md hover:opacity-95 transition-opacity"
                        >
                            <MessageSquare className="w-4 h-4" />
                            <span>AI Mentor</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
                {/* Gamified Player HUD Banner */}
                <section className="glass rounded-2xl p-4 sm:p-5 border border-brand-emerald/30 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/25 to-amber-500/25 border border-brand-amber/50 flex items-center justify-center flex-shrink-0">
                                <Crown className="w-6 h-6 text-brand-amber" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${gamification.currentRank.badgeBg} ${gamification.currentRank.color}`}
                                    >
                                        LVL {gamification.currentRank.level} • {gamification.currentRank.title}
                                    </span>
                                    <span className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                                        <Flame className="w-3.5 h-3.5" />
                                        {gamification.totalXp} XP
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">
                                    {gamification.nextRank
                                        ? `${gamification.xpToNext} XP to reach Level ${gamification.nextRank.level} (${gamification.nextRank.title})`
                                        : 'Max Rank Achieved — Offer-Ready Legend!'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setShowBadges((prev) => !prev)}
                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-dark-card border border-dark-border text-xs font-medium text-slate-200 hover:border-brand-amber transition-colors"
                            >
                                <Trophy className="w-4 h-4 text-brand-amber" />
                                <span>
                                    Badges ({gamification.unlockedBadges.size}/{BADGE_DEFINITIONS.length})
                                </span>
                                {showBadges ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                                ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* XP Progress Bar */}
                    <div className="h-2 w-full bg-dark-bg rounded-full overflow-hidden border border-dark-border/60">
                        <div
                            className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 rounded-full transition-all duration-700"
                            style={{ width: `${gamification.levelProgressPct}%` }}
                        />
                    </div>

                    {/* Expandable Trophy Badges Grid */}
                    {showBadges && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-dark-border/70">
                            {BADGE_DEFINITIONS.map((badge) => {
                                const unlocked = gamification.unlockedBadges.has(badge.id)
                                return (
                                    <div
                                        key={badge.id}
                                        className={`p-3 rounded-xl border flex items-start gap-3 ${
                                            unlocked
                                                ? 'bg-emerald-950/30 border-brand-emerald/45'
                                                : 'bg-dark-bg/70 border-dark-border opacity-60'
                                        }`}
                                    >
                                        <div
                                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                                unlocked
                                                    ? 'bg-brand-amber/20 text-brand-amber'
                                                    : 'bg-dark-card text-slate-500'
                                            }`}
                                        >
                                            {unlocked ? (
                                                <Shield className="w-4 h-4" />
                                            ) : (
                                                <Lock className="w-4 h-4" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-semibold text-white truncate">
                                                    {badge.name}
                                                </span>
                                                <span className="text-[10px] font-semibold text-amber-300">
                                                    {badge.xpHint}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 mt-0.5">{badge.description}</p>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </section>

                {/* KPI Bento Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                            <span>Projected Readiness</span>
                            <Target className="w-4 h-4 text-brand-emerald" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl sm:text-3xl font-bold text-white">{displayedScore}%</span>
                            {gamification.scoreBoost > 0 && (
                                <span className="text-xs font-semibold text-emerald-400">
                                    +{gamification.scoreBoost}% boost
                                </span>
                            )}
                        </div>
                        <div className="mt-2 h-1.5 w-full bg-dark-bg rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 rounded-full transition-all duration-700"
                                style={{ width: `${displayedScore}%` }}
                            />
                        </div>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                            <span>Verified Skills</span>
                            <Award className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{currentSkills.length}</div>
                        <p className="text-xs text-slate-400 mt-1">Baseline scan: {matchScore}%</p>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                            <span>Skill Quests</span>
                            <AlertTriangle className="w-4 h-4 text-brand-amber" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{missingSkills.length}</div>
                        <p className="text-xs text-amber-300 mt-1">
                            {gapStats.Critical} Boss-level gaps
                        </p>
                    </div>

                    <div className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                            <span>Quest Completion</span>
                            <CheckCircle2 className="w-4 h-4 text-brand-sky" />
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold text-white">{progressPercent}%</div>
                        <p className="text-xs text-slate-400 mt-1">
                            {gamification.completedMilestones}/{gamification.totalMilestones} milestones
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
                                        ? 'bg-gradient-to-r from-emerald-500/20 to-amber-500/20 border border-brand-emerald/60 text-white shadow-sm'
                                        : 'bg-dark-card/85 border border-dark-border text-slate-400 hover:text-white hover:border-slate-600'
                                }`}
                            >
                                <Icon className={`w-4 h-4 ${isActive ? 'text-brand-emerald' : ''}`} />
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
                            <div className="glass rounded-2xl p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-semibold text-white">Readiness Meter</h2>
                                    {gamification.scoreBoost > 0 && (
                                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                                            Baseline {matchScore}% → {displayedScore}%
                                        </span>
                                    )}
                                </div>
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
                                                    <stop offset="0%" stopColor="#10b981" />
                                                    <stop offset="55%" stopColor="#38bdf8" />
                                                    <stop offset="100%" stopColor="#f59e0b" />
                                                </linearGradient>
                                            </defs>
                                        </svg>
                                        <div className="absolute inset-0 flex items-center justify-center flex-col">
                                            <span className="text-5xl font-extrabold text-white">{displayedScore}%</span>
                                            <span className="text-xs uppercase tracking-wider text-slate-400 mt-1">
                                                {gamification.scoreBoost > 0 ? 'Projected Fit' : 'Role Match'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-center text-slate-300 mt-4 text-sm">{readinessText}</p>
                                </div>
                            </div>

                            <div className="glass rounded-2xl p-6">
                                <h2 className="text-lg font-semibold text-white mb-4">Gap Priority Breakdown</h2>
                                <div className="space-y-4">
                                    {[
                                        {
                                            label: 'Critical (Boss Quests)',
                                            count: gapStats.Critical,
                                            barClass: 'bg-amber-400',
                                            badgeClass: 'text-amber-300',
                                        },
                                        {
                                            label: 'Important (Core Skills)',
                                            count: gapStats.Important,
                                            barClass: 'bg-sky-400',
                                            badgeClass: 'text-sky-300',
                                        },
                                        {
                                            label: 'Nice-to-have (Bonus)',
                                            count: gapStats['Nice-to-have'],
                                            barClass: 'bg-emerald-400',
                                            badgeClass: 'text-emerald-300',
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
                                                    <span className="text-slate-300">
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
                            <div className="glass rounded-2xl p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-semibold text-white">Unlocked Arsenal (Current Skills)</h2>
                                    <span className="text-xs text-slate-400">{currentSkills.length} detected</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {currentSkills.length > 0 ? (
                                        currentSkills.map((skill, index) => (
                                            <div
                                                key={index}
                                                className="px-3.5 py-1.5 bg-emerald-500/10 border border-brand-emerald/35 rounded-full text-sm inline-flex items-center gap-2"
                                            >
                                                <span className="text-white font-medium">{skill.name}</span>
                                                {skill.proficiency && (
                                                    <span className="text-xs text-emerald-200 bg-dark-bg/80 px-2 py-0.5 rounded-full">
                                                        {skill.proficiency}
                                                    </span>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-slate-400 text-sm">No skills identified.</p>
                                    )}
                                </div>
                            </div>

                            <div className="glass rounded-2xl p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                    <h2 className="text-lg font-semibold text-white">Target Skill Gaps</h2>
                                    <div className="flex flex-wrap gap-1.5">
                                        {['All', 'Critical', 'Important', 'Nice-to-have'].map((filter) => (
                                            <button
                                                key={filter}
                                                type="button"
                                                onClick={() => setGapFilter(filter)}
                                                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                                                    gapFilter === filter
                                                        ? 'bg-brand-emerald/20 border-brand-emerald text-emerald-300 font-medium'
                                                        : 'bg-dark-card border-dark-border text-slate-400 hover:text-white'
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
                                                            ? '#f59e0b'
                                                            : skill.importance === 'Important'
                                                                ? '#38bdf8'
                                                                : '#10b981',
                                                }}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-white text-sm sm:text-base">
                                                            {skill.name}
                                                        </h3>
                                                        <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                                                            {skill.reason}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
                                                            skill.importance === 'Critical'
                                                                ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                                                                : skill.importance === 'Important'
                                                                    ? 'bg-sky-950/80 text-sky-200 border border-sky-500/40'
                                                                    : 'bg-emerald-950/80 text-emerald-200 border border-emerald-500/40'
                                                        }`}
                                                    >
                                                        {skill.importance}
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-slate-400 text-sm">No skill gaps match this filter.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: GAMIFIED QUEST ROADMAP */}
                {activeTab === 'roadmap' && (
                    <div className="glass rounded-2xl p-6 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-border">
                            <div>
                                <h2 className="text-xl font-semibold text-white">Career Quest Stages</h2>
                                <p className="text-sm text-slate-400 mt-0.5">
                                    Earn <span className="text-amber-300 font-semibold">+25 XP</span> per milestone and{' '}
                                    <span className="text-emerald-300 font-semibold">+75 XP bonus</span> for clearing a full stage.
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-emerald-300">
                                    {gamification.completedMilestones}/{gamification.totalMilestones} cleared ({progressPercent}%)
                                </span>
                                {gamification.completedMilestones > 0 && (
                                    <button
                                        type="button"
                                        onClick={resetRoadmapProgress}
                                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border text-slate-300 hover:text-white hover:border-slate-500 transition-colors"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="h-2.5 w-full bg-dark-bg rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 rounded-full transition-all duration-500"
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
                                                    ? 'border-brand-emerald/60'
                                                    : 'border-dark-border hover:border-brand-emerald/45'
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
                                                                : 'bg-gradient-to-br from-emerald-500 to-amber-500 text-slate-950'
                                                        }`}
                                                    >
                                                        {weekComplete ? <Check className="w-5 h-5" /> : `S${week.week}`}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="font-semibold text-base sm:text-lg text-white truncate">
                                                                Stage {week.week}: {week.focus}
                                                            </h3>
                                                            <span
                                                                className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                                                                    weekComplete
                                                                        ? 'bg-emerald-500/20 text-emerald-300'
                                                                        : 'bg-amber-500/15 text-amber-300'
                                                                }`}
                                                            >
                                                                {weekComplete ? 'Stage Cleared ✓' : '+75 XP Clear Bonus'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-400">
                                                            {weekDoneCount} of {topics.length} milestones completed
                                                        </p>
                                                    </div>
                                                </div>
                                                {isCollapsed ? (
                                                    <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
                                                ) : (
                                                    <ChevronUp className="w-5 h-5 text-slate-400 flex-shrink-0" />
                                                )}
                                            </button>

                                            {!isCollapsed && (
                                                <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-dark-border/60 space-y-4">
                                                    <ul className="space-y-2 pt-2">
                                                        {topics.map((topic, tIdx) => {
                                                            const checked = Boolean(completedTopics[`${wIdx}-${tIdx}`])
                                                            return (
                                                                <li key={tIdx}>
                                                                    <label className="flex items-start justify-between gap-3 p-2.5 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                                                                        <div className="flex items-start gap-3">
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={checked}
                                                                                onChange={() => toggleTopic(wIdx, tIdx)}
                                                                                className="mt-0.5 h-4 w-4 rounded border-dark-border bg-dark-bg text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                                                                            />
                                                                            <span
                                                                                className={`text-sm leading-relaxed ${
                                                                                    checked
                                                                                        ? 'line-through text-slate-500'
                                                                                        : 'text-slate-200'
                                                                                }`}
                                                                            >
                                                                                {topic}
                                                                            </span>
                                                                        </div>
                                                                        <span
                                                                            className={`text-[11px] font-semibold flex-shrink-0 ${
                                                                                checked ? 'text-emerald-400' : 'text-amber-300/80'
                                                                            }`}
                                                                        >
                                                                            {checked ? 'Earned' : '+25 XP'}
                                                                        </span>
                                                                    </label>
                                                                </li>
                                                            )
                                                        })}
                                                    </ul>

                                                    {week.resources && week.resources.length > 0 && (
                                                        <div className="pt-3 border-t border-dark-border/60">
                                                            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
                                                                <BookOpen className="w-3.5 h-3.5 text-brand-sky" />
                                                                <span>Quest Resources</span>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {week.resources.map((resource, resIndex) => (
                                                                    <a
                                                                        key={resIndex}
                                                                        href={getResourceHref(resource)}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-xs px-3 py-1.5 bg-sky-500/15 text-sky-200 border border-sky-500/35 rounded-full hover:bg-sky-500/25 transition-colors inline-flex items-center gap-1.5"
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
                                <p className="text-slate-400 text-sm">No roadmap available.</p>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: PROJECT BLUEPRINTS */}
                {activeTab === 'projects' && (
                    <div className="glass rounded-2xl p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-semibold text-white">Portfolio Project Quests</h2>
                                <p className="text-sm text-slate-400 mt-1">
                                    Unlock a 1-click architecture blueprint (+35 XP) to start building proof-of-work.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {projectIdeas.map((project, index) => {
                                const diff = (project.difficulty || '').toLowerCase()
                                const diffBadge =
                                    diff === 'beginner'
                                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                                        : diff === 'advanced'
                                            ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                                            : 'bg-sky-950/80 text-sky-200 border-sky-500/40'

                                return (
                                    <div
                                        key={index}
                                        className="bg-dark-card/90 rounded-xl p-5 border border-dark-border hover:border-brand-emerald/60 transition-colors flex flex-col justify-between gap-4"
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
                                            <p className="text-sm text-slate-300 leading-relaxed mb-4">
                                                {project.description}
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {(project.technologies || []).map((tech, techIndex) => (
                                                    <span
                                                        key={techIndex}
                                                        className="text-xs px-2.5 py-1 bg-sky-500/15 text-sky-200 border border-sky-500/30 rounded-md"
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
                                                className="flex-1 py-2 px-3 rounded-lg bg-dark-bg border border-dark-border text-xs font-medium text-slate-200 hover:border-brand-emerald hover:text-emerald-300 transition-colors inline-flex items-center justify-center gap-1.5"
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
                                                className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-500/20 to-amber-500/20 border border-brand-emerald/45 text-xs font-medium text-white hover:border-brand-emerald transition-colors inline-flex items-center justify-center gap-1.5"
                                            >
                                                <Layers className="w-3.5 h-3.5 text-brand-amber" />
                                                <span>Blueprint</span>
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 4: ARENA (GRADED MOCK INTERVIEW) */}
                {activeTab === 'interview' && (
                    <MockInterviewTab
                        resumeText={resumeText}
                        targetJobTitle={targetJobTitle}
                        onAnswerGraded={handleInterviewGraded}
                    />
                )}

                {/* TAB 5: ATS FORGE (RESUME REWRITER) */}
                {activeTab === 'rewriter' && (
                    <ResumeRewriterTab
                        resumeText={resumeText}
                        targetJobTitle={targetJobTitle}
                        missingSkills={missingSkills}
                        onRewriteComplete={handleAtsRewriteRun}
                    />
                )}

                {/* TAB 6: ROLE PIVOT */}
                {activeTab === 'pivot' && (
                    <RolePivotTab
                        resumeText={resumeText}
                        targetJobTitle={targetJobTitle}
                        onCompareComplete={handleRolePivotRun}
                    />
                )}

                {/* TAB 7: ATS CV BUILDER */}
                {activeTab === 'cv-builder' && (
                    <ATSResumeBuilder
                        initialJobTitle={targetJobTitle}
                        initialResumeText={resumeText}
                        onCvGenerated={handleCvBuilt}
                        onAnalyzeGeneratedCV={setAnalysisData ? handleAnalyzeBuiltCv : undefined}
                    />
                )}
            </main>

            {selectedBlueprintProject && (
                <ProjectBlueprintModal
                    project={selectedBlueprintProject}
                    targetJobTitle={targetJobTitle}
                    onBlueprintLoaded={handleBlueprintGenerated}
                    onClose={() => setSelectedBlueprintProject(null)}
                />
            )}

            {/* Floating Chat Button */}
            <button
                type="button"
                onClick={() => setChatOpen((prev) => !prev)}
                aria-label={chatOpen ? 'Close AI Career Mentor' : 'Open AI Career Mentor'}
                className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-emerald-500 to-amber-500 rounded-full shadow-2xl neon-glow-cyan flex items-center justify-center text-slate-950 hover:scale-105 transition-transform z-40"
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
