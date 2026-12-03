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
    Compass,
    Copy,
    Crown,
    Download,
    ExternalLink,
    FileCheck2,
    FileEdit,
    Flame,
    FolderGit2,
    GraduationCap,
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
import CertPerksTab from './CertPerksTab'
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

    const handleCertsFound = () => {
        const firstTime = !questStats.certsExplored
        setQuestStats((prev) => ({ ...prev, certsExplored: true }))
        if (firstTime) showXpNotification('Cert Pathfinder Unlocked!', '+30 XP')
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
            `# Pathwise Career Plan — ${targetJobTitle}`,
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
        a.download = `pathwise-${(targetJobTitle || 'career-plan').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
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
                ? 'Solid foundation — clear milestones to boost readiness'
                : 'Early stage — follow weekly stages to build momentum'

    const tabs = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'roadmap', label: `Quests (${roadmap.length}w)`, icon: Map },
        ...(projectIdeas.length > 0
            ? [{ id: 'projects', label: `Blueprints (${projectIdeas.length})`, icon: FolderGit2 }]
            : []),
        { id: 'interview', label: 'Arena', icon: Mic },
        { id: 'rewriter', label: 'ATS Forge', icon: FileEdit },
        { id: 'cv-builder', label: 'CV Builder', icon: FileCheck2 },
        { id: 'certs', label: 'Certs & Perks', icon: GraduationCap },
        { id: 'pivot', label: 'Role Pivot', icon: Compass },
    ]

    return (
        <div className="min-h-screen bg-paper text-ink pb-28 relative overflow-x-hidden">
            {/* Subtle Animated Drafting Grid Backdrop */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
                <div className="absolute -inset-16 studio-bg-grid opacity-55" />
            </div>

            {/* Floating XP Toast */}
            {xpToast && (
                <div className="animate-pop-in fixed top-20 right-6 z-50 px-4 py-2.5 rounded-editorial bg-ink text-white border border-ink shadow-lg flex items-center gap-2.5">
                    <Zap className="w-4 h-4 text-amber-300" />
                    <span className="font-mono text-xs font-semibold text-amber-300">{xpToast.xpAmount}</span>
                    <span className="text-xs font-medium">{xpToast.label}</span>
                </div>
            )}

            {/* Studio Top Masthead */}
            <header className="sticky top-0 z-30 bg-surface border-b border-rule">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <Link
                            to="/"
                            className="studio-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">New Scan</span>
                        </Link>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0" aria-hidden="true" />
                                <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-ink truncate">
                                    {targetJobTitle || 'Career Analysis'}
                                </h1>
                                {analysisData._isDemo && (
                                    <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--accent-tint)] border border-accent/30 text-accent font-medium">
                                        Sample
                                    </span>
                                )}
                            </div>
                            <p className="font-mono text-[11px] text-ink-muted hidden sm:block">
                                Pathwise Workbench // Role Readiness &amp; Prep
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportMarkdown}
                            className="studio-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium"
                        >
                            <Download className="w-3.5 h-3.5 text-ink-muted" />
                            <span className="hidden sm:inline">Export Plan</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setChatOpen((prev) => !prev)}
                            className="studio-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium"
                        >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>AI Mentor</span>
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6 relative z-10">
                {/* Mastery & Progression Ledger */}
                <section className="reveal-hero studio-panel p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-editorial bg-[var(--accent-tint)] border border-accent/30 flex items-center justify-center flex-shrink-0">
                                <Crown className="w-5 h-5 text-accent" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded bg-ink text-white">
                                        LVL 0{gamification.currentRank.level} // {gamification.currentRank.title}
                                    </span>
                                    <span className="font-mono text-xs font-semibold text-accent flex items-center gap-1">
                                        <Flame className="w-3.5 h-3.5" />
                                        {gamification.totalXp} XP
                                    </span>
                                </div>
                                <p className="text-xs text-ink-muted mt-1">
                                    {gamification.nextRank
                                        ? `${gamification.xpToNext} XP to Level 0${gamification.nextRank.level} (${gamification.nextRank.title})`
                                        : 'Max Rank Achieved — Offer-Ready Legend'}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            aria-expanded={showBadges}
                            onClick={() => setShowBadges((prev) => !prev)}
                            className="studio-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium"
                        >
                            <Trophy className="w-3.5 h-3.5 text-status-warn" />
                            <span>
                                Badges ({gamification.unlockedBadges.size}/{BADGE_DEFINITIONS.length})
                            </span>
                            <ChevronDown
                                className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-300 ${
                                    showBadges ? 'rotate-180' : ''
                                }`}
                            />
                        </button>
                    </div>

                    {/* XP Progress Rule */}
                    <div className="h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                        <div
                            className="h-full bg-accent rounded-full transition-all duration-700"
                            style={{ width: `${gamification.levelProgressPct}%` }}
                        />
                    </div>

                    {/* Smooth Accordion Trophy Badges */}
                    <div className="accordion-content" data-open={showBadges}>
                        <div className="accordion-inner">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-rule">
                                {BADGE_DEFINITIONS.map((badge) => {
                                    const unlocked = gamification.unlockedBadges.has(badge.id)
                                    return (
                                        <div
                                            key={badge.id}
                                            className={`p-3 rounded-editorial border flex items-start gap-2.5 transition-colors ${
                                                unlocked
                                                    ? 'bg-[var(--status-pass-bg)] border-status-pass/35'
                                                    : 'bg-paper border-rule opacity-65'
                                            }`}
                                        >
                                            <div
                                                className={`w-7 h-7 rounded flex items-center justify-center flex-shrink-0 ${
                                                    unlocked
                                                        ? 'bg-status-pass text-white'
                                                        : 'bg-surface-muted text-ink-muted'
                                                }`}
                                            >
                                                {unlocked ? (
                                                    <Shield className="w-3.5 h-3.5" />
                                                ) : (
                                                    <Lock className="w-3.5 h-3.5" />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-1.5">
                                                    <span className="text-xs font-semibold text-ink truncate">
                                                        {badge.name}
                                                    </span>
                                                    <span className="font-mono text-[10px] font-semibold text-accent">
                                                        {badge.xpHint}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">
                                                    {badge.description}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                </section>

                {/* KPI Ledger Strip */}
                <section className="reveal-hero reveal-delay-1 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="studio-panel p-4">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-1.5">
                            <span>Readiness</span>
                            <Target className="w-4 h-4 text-accent" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="font-display text-2xl sm:text-3xl font-bold text-ink">
                                {displayedScore}%
                            </span>
                            {gamification.scoreBoost > 0 && (
                                <span className="font-mono text-xs font-semibold text-status-pass">
                                    +{gamification.scoreBoost}%
                                </span>
                            )}
                        </div>
                        <div className="mt-2.5 h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-accent rounded-full transition-all duration-700"
                                style={{ width: `${displayedScore}%` }}
                            />
                        </div>
                    </div>

                    <div className="studio-panel p-4">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-1.5">
                            <span>Verified Skills</span>
                            <Award className="w-4 h-4 text-status-pass" />
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold text-ink">
                            {currentSkills.length}
                        </div>
                        <p className="font-mono text-[11px] text-ink-muted mt-1">
                            Baseline scan: {matchScore}%
                        </p>
                    </div>

                    <div className="studio-panel p-4">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-1.5">
                            <span>Skill Gaps</span>
                            <AlertTriangle className="w-4 h-4 text-status-warn" />
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold text-ink">
                            {missingSkills.length}
                        </div>
                        <p className="font-mono text-[11px] text-status-warn mt-1">
                            {gapStats.Critical} Critical priority
                        </p>
                    </div>

                    <div className="studio-panel p-4">
                        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-1.5">
                            <span>Quests Done</span>
                            <CheckCircle2 className="w-4 h-4 text-accent" />
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold text-ink">
                            {progressPercent}%
                        </div>
                        <p className="font-mono text-[11px] text-ink-muted mt-1">
                            {gamification.completedMilestones}/{gamification.totalMilestones} milestones
                        </p>
                    </div>
                </section>

                {/* Tab Navigation */}
                <nav
                    className="flex items-center gap-1.5 overflow-x-auto border-b border-rule pb-px"
                    aria-label="Dashboard sections"
                >
                    {tabs.map((tab) => {
                        const Icon = tab.icon
                        const isActive = activeTab === tab.id
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                                    isActive
                                        ? 'text-accent font-semibold'
                                        : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                <span>{tab.label}</span>
                                <span
                                    aria-hidden="true"
                                    className={`absolute bottom-0 left-0 right-0 h-0.5 bg-accent transition-transform duration-200 origin-left ${
                                        isActive ? 'scale-x-100' : 'scale-x-0'
                                    }`}
                                />
                            </button>
                        )
                    })}
                </nav>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                    <div className="animate-pop-in grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Left Column (5 cols): Readiness Gauge + Breakdown */}
                        <div className="lg:col-span-5 space-y-6">
                            <div className="studio-panel p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="font-display text-lg font-bold text-ink">
                                        Readiness Meter
                                    </h2>
                                    {gamification.scoreBoost > 0 && (
                                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[var(--status-pass-bg)] text-status-pass border border-status-pass/30">
                                            {matchScore}% → {displayedScore}%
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
                                                stroke="#E9ECF1"
                                                strokeWidth="12"
                                                fill="none"
                                            />
                                            <circle
                                                cx="96"
                                                cy="96"
                                                r={radius}
                                                stroke="#0047FF"
                                                strokeWidth="12"
                                                fill="none"
                                                strokeDasharray={circumference}
                                                strokeDashoffset={strokeDashoffset}
                                                className="transition-all duration-1000 ease-out"
                                                strokeLinecap="round"
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex items-center justify-center flex-col">
                                            <span className="font-display text-5xl font-bold text-ink">
                                                {displayedScore}%
                                            </span>
                                            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted mt-1">
                                                {gamification.scoreBoost > 0 ? 'Projected Fit' : 'Role Match'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-center text-ink-muted mt-4 text-sm">{readinessText}</p>
                                </div>
                            </div>

                            <div className="studio-panel p-6">
                                <h2 className="font-display text-lg font-bold text-ink mb-4">
                                    Gap Priority Breakdown
                                </h2>
                                <div className="space-y-4">
                                    {[
                                        {
                                            label: 'Critical',
                                            count: gapStats.Critical,
                                            barClass: 'bg-status-warn',
                                            textClass: 'text-status-warn',
                                        },
                                        {
                                            label: 'Important',
                                            count: gapStats.Important,
                                            barClass: 'bg-accent',
                                            textClass: 'text-accent',
                                        },
                                        {
                                            label: 'Nice-to-have',
                                            count: gapStats['Nice-to-have'],
                                            barClass: 'bg-status-pass',
                                            textClass: 'text-status-pass',
                                        },
                                    ].map((item) => {
                                        const pct =
                                            missingSkills.length > 0
                                                ? Math.round((item.count / missingSkills.length) * 100)
                                                : 0
                                        return (
                                            <div key={item.label}>
                                                <div className="flex items-center justify-between font-mono text-xs mb-1.5">
                                                    <span className={`font-semibold ${item.textClass}`}>
                                                        {item.label}
                                                    </span>
                                                    <span className="text-ink-muted">
                                                        {item.count} ({pct}%)
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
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

                        {/* Right Column (7 cols): Verified Skills + Priority Gaps */}
                        <div className="lg:col-span-7 space-y-6">
                            <div className="studio-panel p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="font-display text-lg font-bold text-ink">
                                        Verified Skills
                                    </h2>
                                    <span className="font-mono text-xs text-ink-muted">
                                        {currentSkills.length} detected
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {currentSkills.length > 0 ? (
                                        currentSkills.map((skill, index) => (
                                            <div
                                                key={index}
                                                className="px-3 py-1.5 bg-paper border border-rule rounded-editorial text-sm inline-flex items-center gap-2"
                                            >
                                                <span className="text-ink font-medium">{skill.name}</span>
                                                {skill.proficiency && (
                                                    <span className="font-mono text-[11px] text-ink-muted bg-surface px-1.5 py-0.5 rounded border border-rule">
                                                        {skill.proficiency}
                                                    </span>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-ink-muted text-sm">No skills identified.</p>
                                    )}
                                </div>
                            </div>

                            <div className="studio-panel p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                    <h2 className="font-display text-lg font-bold text-ink">
                                        Priority Skill Gaps
                                    </h2>
                                    <div className="flex flex-wrap gap-1.5">
                                        {['All', 'Critical', 'Important', 'Nice-to-have'].map((filter) => (
                                            <button
                                                key={filter}
                                                type="button"
                                                onClick={() => setGapFilter(filter)}
                                                className={`font-mono text-[11px] px-2.5 py-1 rounded border transition-colors ${
                                                    gapFilter === filter
                                                        ? 'bg-ink border-ink text-white font-medium'
                                                        : 'bg-paper border-rule text-ink-muted hover:text-ink'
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
                                                className="p-4 bg-paper rounded-editorial border border-rule border-l-4"
                                                style={{
                                                    borderLeftColor:
                                                        skill.importance === 'Critical'
                                                            ? '#A15C07'
                                                            : skill.importance === 'Important'
                                                                ? '#0047FF'
                                                                : '#0F6B46',
                                                }}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1">
                                                        <h3 className="font-semibold text-ink text-sm sm:text-base">
                                                            {skill.name}
                                                        </h3>
                                                        <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                                                            {skill.reason}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`font-mono text-[11px] px-2.5 py-0.5 rounded font-medium flex-shrink-0 border ${
                                                            skill.importance === 'Critical'
                                                                ? 'bg-[var(--status-warn-bg)] text-status-warn border-status-warn/30'
                                                                : skill.importance === 'Important'
                                                                    ? 'bg-[var(--accent-tint)] text-accent border-accent/30'
                                                                    : 'bg-[var(--status-pass-bg)] text-status-pass border-status-pass/30'
                                                        }`}
                                                    >
                                                        {skill.importance}
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-ink-muted text-sm">No skill gaps match this filter.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: QUEST ROADMAP */}
                {activeTab === 'roadmap' && (
                    <div className="animate-pop-in studio-panel p-6 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
                            <div>
                                <h2 className="font-display text-xl font-bold text-ink">
                                    Career Quest Stages
                                </h2>
                                <p className="text-sm text-ink-muted mt-0.5">
                                    Earn <span className="font-mono font-semibold text-accent">+25 XP</span> per milestone and{' '}
                                    <span className="font-mono font-semibold text-status-pass">+75 XP bonus</span> when a stage reaches 100%.
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="font-mono text-xs font-semibold text-accent">
                                    {gamification.completedMilestones}/{gamification.totalMilestones} cleared ({progressPercent}%)
                                </span>
                                {gamification.completedMilestones > 0 && (
                                    <button
                                        type="button"
                                        onClick={resetRoadmapProgress}
                                        className="studio-btn-secondary inline-flex items-center gap-1 text-xs px-3 py-1.5"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-accent rounded-full transition-all duration-500"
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
                                            className={`rounded-editorial border transition-colors ${
                                                weekComplete
                                                    ? 'bg-[var(--status-pass-bg)]/40 border-status-pass/45'
                                                    : 'bg-paper border-rule'
                                            }`}
                                        >
                                            <button
                                                type="button"
                                                aria-expanded={!isCollapsed}
                                                onClick={() => toggleWeekCollapse(wIdx)}
                                                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left"
                                            >
                                                <div className="flex items-center gap-3.5 min-w-0">
                                                    <div
                                                        className={`w-10 h-10 rounded-editorial flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 ${
                                                            weekComplete
                                                                ? 'bg-status-pass text-white'
                                                                : 'bg-ink text-white'
                                                        }`}
                                                    >
                                                        {weekComplete ? <Check className="w-4 h-4" /> : `S0${week.week}`}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="font-semibold text-base sm:text-lg text-ink truncate">
                                                                Stage {week.week}: {week.focus}
                                                            </h3>
                                                            <span
                                                                className={`font-mono text-[11px] px-2 py-0.5 rounded font-medium ${
                                                                    weekComplete
                                                                        ? 'bg-status-pass/15 text-status-pass'
                                                                        : 'bg-[var(--accent-tint)] text-accent'
                                                                }`}
                                                            >
                                                                {weekComplete ? 'Cleared ✓' : '+75 XP Bonus'}
                                                            </span>
                                                        </div>
                                                        <p className="font-mono text-xs text-ink-muted mt-0.5">
                                                            {weekDoneCount} of {topics.length} milestones completed
                                                        </p>
                                                    </div>
                                                </div>
                                                <ChevronDown
                                                    className={`w-5 h-5 text-ink-muted flex-shrink-0 transition-transform duration-300 ${
                                                        isCollapsed ? '' : 'rotate-180'
                                                    }`}
                                                />
                                            </button>

                                            <div className="accordion-content" data-open={!isCollapsed}>
                                                <div className="accordion-inner">
                                                    <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-rule space-y-4">
                                                        <ul className="space-y-1.5 pt-2">
                                                            {topics.map((topic, tIdx) => {
                                                                const checked = Boolean(completedTopics[`${wIdx}-${tIdx}`])
                                                                return (
                                                                    <li key={tIdx}>
                                                                        <label className="flex items-start justify-between gap-3 p-2.5 rounded-editorial hover:bg-surface cursor-pointer transition-colors">
                                                                            <div className="flex items-start gap-3">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={checked}
                                                                                    onChange={() => toggleTopic(wIdx, tIdx)}
                                                                                    className="mt-0.5 h-4 w-4 rounded border-rule text-accent focus:ring-accent cursor-pointer"
                                                                                />
                                                                                <span
                                                                                    className={`text-sm leading-relaxed ${
                                                                                        checked
                                                                                            ? 'line-through text-ink-muted'
                                                                                            : 'text-ink'
                                                                                    }`}
                                                                                >
                                                                                    {topic}
                                                                                </span>
                                                                            </div>
                                                                            <span
                                                                                className={`font-mono text-[11px] font-semibold flex-shrink-0 ${
                                                                                    checked ? 'text-status-pass' : 'text-accent'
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
                                                            <div className="pt-3 border-t border-rule">
                                                                <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted mb-2">
                                                                    <BookOpen className="w-3.5 h-3.5 text-accent" />
                                                                    <span>Resources</span>
                                                                </div>
                                                                <div className="flex flex-wrap gap-2">
                                                                    {week.resources.map((resource, resIndex) => (
                                                                        <a
                                                                            key={resIndex}
                                                                            href={getResourceHref(resource)}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="font-mono text-xs px-3 py-1.5 bg-surface text-accent border border-rule rounded-editorial hover:border-accent transition-colors inline-flex items-center gap-1.5"
                                                                        >
                                                                            <span>{getResourceLabel(resource)}</span>
                                                                            <ExternalLink className="w-3 h-3" />
                                                                        </a>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })
                            ) : (
                                <p className="text-ink-muted text-sm">No roadmap available.</p>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: PROJECT BLUEPRINTS */}
                {activeTab === 'projects' && (
                    <div className="animate-pop-in studio-panel p-6 space-y-5">
                        <div>
                            <h2 className="font-display text-xl font-bold text-ink">
                                Portfolio Project Blueprints
                            </h2>
                            <p className="text-sm text-ink-muted mt-1">
                                Generate a 1-click architecture blueprint (+35 XP) to start building proof-of-work.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {projectIdeas.map((project, index) => {
                                const diff = (project.difficulty || '').toLowerCase()
                                const diffBadge =
                                    diff === 'beginner'
                                        ? 'bg-[var(--status-pass-bg)] text-status-pass border-status-pass/30'
                                        : diff === 'advanced'
                                            ? 'bg-[var(--status-warn-bg)] text-status-warn border-status-warn/30'
                                            : 'bg-[var(--accent-tint)] text-accent border-accent/30'

                                return (
                                    <div
                                        key={index}
                                        className="bg-paper rounded-editorial p-5 border border-rule hover:border-ink transition-colors flex flex-col justify-between gap-4"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-2.5">
                                                <h3 className="font-semibold text-ink text-base leading-snug">
                                                    {project.title}
                                                </h3>
                                                <span
                                                    className={`font-mono text-[11px] px-2 py-0.5 rounded border font-medium flex-shrink-0 ${diffBadge}`}
                                                >
                                                    {project.difficulty}
                                                </span>
                                            </div>
                                            <p className="text-sm text-ink-muted leading-relaxed mb-4">
                                                {project.description}
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {(project.technologies || []).map((tech, techIndex) => (
                                                    <span
                                                        key={techIndex}
                                                        className="font-mono text-[11px] px-2 py-0.5 bg-surface text-ink border border-rule rounded"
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
                                                className="studio-btn-secondary flex-1 py-2 px-3 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                                            >
                                                {copiedProjectIdx === index ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5 text-status-pass" />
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
                                                className="studio-btn-primary flex-1 py-2 px-3 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                                            >
                                                <Layers className="w-3.5 h-3.5" />
                                                <span>Blueprint</span>
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 4: ARENA */}
                {activeTab === 'interview' && (
                    <div className="animate-pop-in">
                        <MockInterviewTab
                            resumeText={resumeText}
                            targetJobTitle={targetJobTitle}
                            onAnswerGraded={handleInterviewGraded}
                        />
                    </div>
                )}

                {/* TAB 5: ATS FORGE */}
                {activeTab === 'rewriter' && (
                    <div className="animate-pop-in">
                        <ResumeRewriterTab
                            resumeText={resumeText}
                            targetJobTitle={targetJobTitle}
                            missingSkills={missingSkills}
                            onRewriteComplete={handleAtsRewriteRun}
                        />
                    </div>
                )}

                {/* TAB 6: ATS CV BUILDER */}
                {activeTab === 'cv-builder' && (
                    <div className="animate-pop-in">
                        <ATSResumeBuilder
                            initialJobTitle={targetJobTitle}
                            initialResumeText={resumeText}
                            onCvGenerated={handleCvBuilt}
                            onAnalyzeGeneratedCV={setAnalysisData ? handleAnalyzeBuiltCv : undefined}
                        />
                    </div>
                )}

                {/* TAB 7: CERTS & STUDENT ID PERKS */}
                {activeTab === 'certs' && (
                    <div className="animate-pop-in">
                        <CertPerksTab
                            missingSkills={missingSkills}
                            targetJobTitle={targetJobTitle}
                            onCertsFound={handleCertsFound}
                        />
                    </div>
                )}

                {/* TAB 8: ROLE PIVOT */}
                {activeTab === 'pivot' && (
                    <div className="animate-pop-in">
                        <RolePivotTab
                            resumeText={resumeText}
                            targetJobTitle={targetJobTitle}
                            onCompareComplete={handleRolePivotRun}
                        />
                    </div>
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
                className="studio-btn-primary fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center z-40"
            >
                <Sparkles className="w-5 h-5" />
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
