const GAMIFICATION_KEY = 'pathwise_quest_stats_v1'

export const RANKS = [
    { level: 1, minXp: 0, title: 'Apprentice Explorer', color: 'text-sky-300', badgeBg: 'bg-sky-500/15 border-sky-400/40' },
    { level: 2, minXp: 175, title: 'Skill Strategist', color: 'text-emerald-300', badgeBg: 'bg-emerald-500/15 border-emerald-400/40' },
    { level: 3, minXp: 350, title: 'Stack Architect', color: 'text-amber-300', badgeBg: 'bg-amber-500/15 border-amber-400/40' },
    { level: 4, minXp: 600, title: 'Interview Gladiator', color: 'text-orange-300', badgeBg: 'bg-orange-500/15 border-orange-400/40' },
    { level: 5, minXp: 900, title: 'Offer-Ready Legend', color: 'text-yellow-300', badgeBg: 'bg-yellow-500/20 border-yellow-400/50' },
]

export const BADGE_DEFINITIONS = [
    {
        id: 'first_scan',
        name: 'First Scan',
        description: 'Completed a career gap & readiness scan',
        xpHint: '+100 XP',
    },
    {
        id: 'momentum_builder',
        name: 'Momentum Builder',
        description: 'Cleared 3 or more roadmap milestones',
        xpHint: '+25 XP / task',
    },
    {
        id: 'week_conqueror',
        name: 'Stage Conqueror',
        description: 'Cleared an entire quest stage 100%',
        xpHint: '+75 XP bonus',
    },
    {
        id: 'ats_tactician',
        name: 'ATS Tactician',
        description: 'Forged AI-rewritten resume bullets',
        xpHint: '+50 XP',
    },
    {
        id: 'arena_ace',
        name: 'Arena Ace',
        description: 'Scored 7/10+ in a graded mock interview',
        xpHint: '+60 XP',
    },
    {
        id: 'blueprint_master',
        name: 'Blueprint Master',
        description: 'Generated a 1-click project architecture',
        xpHint: '+35 XP',
    },
    {
        id: 'cv_architect',
        name: 'CV Architect',
        description: 'Built & audited an ATS-approved resume',
        xpHint: '+60 XP',
    },
    {
        id: 'cert_pathfinder',
        name: 'Cert Pathfinder',
        description: 'Found free & student-discounted global certs',
        xpHint: '+30 XP',
    },
]

export function loadQuestStats(roleKey) {
    try {
        const raw = localStorage.getItem(GAMIFICATION_KEY)
        if (!raw) return defaultRoleStats()
        const all = JSON.parse(raw)
        return { ...defaultRoleStats(), ...(all?.[roleKey] || {}) }
    } catch {
        return defaultRoleStats()
    }
}

export function saveQuestStats(roleKey, stats) {
    try {
        const raw = localStorage.getItem(GAMIFICATION_KEY)
        const all = raw ? JSON.parse(raw) : {}
        all[roleKey] = stats
        localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(all))
    } catch {
        // Ignore storage errors
    }
}

function defaultRoleStats() {
    return {
        interviewAnswers: 0,
        highScoreInterview: false,
        atsRewritesRun: false,
        blueprintsGenerated: 0,
        rolePivotsRun: false,
        cvBuilt: false,
        certsExplored: false,
    }
}

export function computeGamification({ roadmap, completedTopics, stats, baselineScore }) {
    let completedMilestones = 0
    let completedWeeks = 0
    let totalMilestones = 0

    ;(roadmap || []).forEach((week, wIdx) => {
        const topics = week.topics || []
        let weekDone = 0
        topics.forEach((_, tIdx) => {
            totalMilestones += 1
            if (completedTopics?.[`${wIdx}-${tIdx}`]) {
                completedMilestones += 1
                weekDone += 1
            }
        })
        if (topics.length > 0 && weekDone === topics.length) {
            completedWeeks += 1
        }
    })

    const scanXp = 100
    const milestoneXp = completedMilestones * 25
    const weekBonusXp = completedWeeks * 75
    const interviewXp = (stats.interviewAnswers || 0) * 40 + (stats.highScoreInterview ? 20 : 0)
    const atsXp = stats.atsRewritesRun ? 50 : 0
    const blueprintXp = Math.min(3, stats.blueprintsGenerated || 0) * 35
    const pivotXp = stats.rolePivotsRun ? 35 : 0
    const cvBuilderXp = stats.cvBuilt ? 60 : 0
    const certsXp = stats.certsExplored ? 30 : 0

    const totalXp = scanXp + milestoneXp + weekBonusXp + interviewXp + atsXp + blueprintXp + pivotXp + cvBuilderXp + certsXp

    let currentRank = RANKS[0]
    for (const rank of RANKS) {
        if (totalXp >= rank.minXp) {
            currentRank = rank
        }
    }
    const nextRank = RANKS.find((r) => r.level === currentRank.level + 1) || null
    const xpIntoLevel = totalXp - currentRank.minXp
    const xpNeededForNext = nextRank ? nextRank.minXp - currentRank.minXp : 1
    const levelProgressPct = nextRank
        ? Math.min(100, Math.round((xpIntoLevel / xpNeededForNext) * 100))
        : 100

    const unlockedBadges = new Set(['first_scan'])
    if (completedMilestones >= 3) unlockedBadges.add('momentum_builder')
    if (completedWeeks >= 1) unlockedBadges.add('week_conqueror')
    if (stats.atsRewritesRun) unlockedBadges.add('ats_tactician')
    if (stats.highScoreInterview) unlockedBadges.add('arena_ace')
    if ((stats.blueprintsGenerated || 0) >= 1) unlockedBadges.add('blueprint_master')
    if (stats.cvBuilt) unlockedBadges.add('cv_architect')
    if (stats.certsExplored) unlockedBadges.add('cert_pathfinder')

    // Projected Readiness: baseline match score + simulated boost as quests are cleared
    const questRatio = totalMilestones > 0 ? completedMilestones / totalMilestones : 0
    const maxPotentialGain = Math.max(4, Math.round((100 - baselineScore) * 0.72))
    const projectedScore = Math.min(99, Math.round(baselineScore + questRatio * maxPotentialGain))

    return {
        totalXp,
        currentRank,
        nextRank,
        levelProgressPct,
        xpToNext: nextRank ? Math.max(0, nextRank.minXp - totalXp) : 0,
        completedMilestones,
        totalMilestones,
        completedWeeks,
        unlockedBadges,
        projectedScore,
        scoreBoost: projectedScore - baselineScore,
    }
}
