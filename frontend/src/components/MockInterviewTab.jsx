import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
    AlertCircle,
    Award,
    CheckCircle2,
    ChevronRight,
    Loader2,
    Mic,
    MicOff,
    Play,
    RotateCcw,
    Sparkles,
    Volume2,
    VolumeX,
} from 'lucide-react'
import { apiUrl } from '../config/api'

export default function MockInterviewTab({ resumeText, targetJobTitle, onAnswerGraded }) {
    const [difficulty, setDifficulty] = useState('medium')
    const [questions, setQuestions] = useState([])
    const [currentIdx, setCurrentIdx] = useState(0)
    const [answer, setAnswer] = useState('')
    const [evaluations, setEvaluations] = useState([])
    const [currentEval, setCurrentEval] = useState(null)
    const [loading, setLoading] = useState(false)
    const [evaluating, setEvaluating] = useState(false)
    const [error, setError] = useState('')

    const [voiceOutput, setVoiceOutput] = useState(false)
    const [isListening, setIsListening] = useState(false)
    const recognitionRef = useRef(null)

    const SpeechRecognition =
        typeof window !== 'undefined' &&
        (window.SpeechRecognition || window.webkitSpeechRecognition)
    const speechSupported = Boolean(SpeechRecognition)
    const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

    useEffect(() => {
        return () => {
            recognitionRef.current?.stop()
            if (ttsSupported) window.speechSynthesis.cancel()
        }
    }, [ttsSupported])

    const speakText = (text) => {
        if (!ttsSupported || !voiceOutput || !text) return
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.rate = 1.02
        window.speechSynthesis.speak(utterance)
    }

    const startInterview = async () => {
        setLoading(true)
        setError('')
        setCurrentEval(null)
        setEvaluations([])
        setCurrentIdx(0)
        setAnswer('')

        try {
            const response = await axios.post(apiUrl('/api/generate-interview'), {
                resume_text: resumeText || `Target Role: ${targetJobTitle}`,
                target_job_title: targetJobTitle,
                difficulty,
            })
            const qs = response.data.questions || []
            if (!qs.length) throw new Error('No questions generated')
            setQuestions(qs)
            if (voiceOutput) speakText(qs[0])
        } catch (err) {
            setError(err.response?.data?.detail || 'Could not start mock interview. Please ensure the backend is running.')
        } finally {
            setLoading(false)
        }
    }

    const toggleListening = () => {
        if (!speechSupported) return
        if (isListening) {
            recognitionRef.current?.stop()
            setIsListening(false)
            return
        }

        const recognition = new SpeechRecognition()
        recognition.lang = 'en-US'
        recognition.interimResults = true
        recognition.continuous = true

        const baseAnswer = answer ? `${answer.trim()} ` : ''
        recognition.onresult = (event) => {
            let transcript = ''
            for (let i = 0; i < event.results.length; i += 1) {
                transcript += event.results[i][0].transcript
            }
            setAnswer(baseAnswer + transcript)
        }
        recognition.onerror = () => setIsListening(false)
        recognition.onend = () => setIsListening(false)

        recognitionRef.current = recognition
        recognition.start()
        setIsListening(true)
    }

    const handleSubmitAnswer = async (e) => {
        e.preventDefault()
        if (!answer.trim() || evaluating) return

        if (isListening) {
            recognitionRef.current?.stop()
            setIsListening(false)
        }

        setEvaluating(true)
        setError('')

        try {
            const question = questions[currentIdx]
            const response = await axios.post(apiUrl('/api/evaluate-answer'), {
                question,
                answer: answer.trim(),
                target_job_title: targetJobTitle,
                resume_text: resumeText,
            })
            const evaluation = response.data.evaluation
            setCurrentEval(evaluation)
            setEvaluations((prev) => [...prev, { question, answer: answer.trim(), evaluation }])
            onAnswerGraded?.(evaluation.overall_score || 0)
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to evaluate answer. Please try again.')
        } finally {
            setEvaluating(false)
        }
    }

    const handleNextQuestion = () => {
        const next = currentIdx + 1
        setCurrentIdx(next)
        setAnswer('')
        setCurrentEval(null)
        if (next < questions.length && voiceOutput) {
            speakText(questions[next])
        }
    }

    const resetSession = () => {
        recognitionRef.current?.stop()
        if (ttsSupported) window.speechSynthesis.cancel()
        setIsListening(false)
        setQuestions([])
        setEvaluations([])
        setCurrentEval(null)
        setCurrentIdx(0)
        setAnswer('')
        setError('')
    }

    const isComplete = questions.length > 0 && currentIdx >= questions.length
    const avgOverall = evaluations.length
        ? (evaluations.reduce((sum, item) => sum + (item.evaluation.overall_score || 0), 0) / evaluations.length).toFixed(1)
        : 0

    return (
        <div className="studio-panel p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-xl font-bold text-ink">Interview Arena</h2>
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-[var(--accent-tint)] border border-accent/30 text-accent font-medium">
                            +40–60 XP / Answer
                        </span>
                    </div>
                    <p className="text-sm text-ink-muted mt-1">
                        Practice tailored questions for <span className="text-ink font-semibold">{targetJobTitle}</span> with live technical and clarity scoring.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {ttsSupported && (
                        <button
                            type="button"
                            onClick={() => {
                                const next = !voiceOutput
                                setVoiceOutput(next)
                                if (!next) window.speechSynthesis.cancel()
                            }}
                            className={`inline-flex items-center gap-1.5 font-mono text-xs px-3 py-2 rounded-editorial border transition-colors ${
                                voiceOutput
                                    ? 'bg-[var(--accent-tint)] border-accent text-accent font-medium'
                                    : 'bg-paper border-rule text-ink-muted hover:text-ink'
                            }`}
                        >
                            {voiceOutput ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                            <span>Read Aloud</span>
                        </button>
                    )}
                    {questions.length > 0 && (
                        <button
                            type="button"
                            onClick={resetSession}
                            className="studio-btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-2"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div role="alert" className="flex items-start gap-2.5 bg-[var(--status-warn-bg)] border border-status-warn/40 border-l-4 border-l-status-warn text-ink px-4 py-3 rounded-editorial text-sm">
                    <AlertCircle className="w-4 h-4 text-status-warn flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {questions.length === 0 && (
                <div className="bg-paper border border-rule rounded-editorial p-6 sm:p-8 text-center space-y-5">
                    <div className="w-12 h-12 rounded-editorial bg-[var(--accent-tint)] border border-accent/30 flex items-center justify-center mx-auto">
                        <Sparkles className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                        <h3 className="font-display text-lg font-bold text-ink">Choose Interview Difficulty</h3>
                        <p className="text-sm text-ink-muted mt-1">
                            Generates 5 questions grounded in your resume and grades every answer out of 10.
                        </p>
                    </div>
                    <div className="flex justify-center gap-2 flex-wrap">
                        {['easy', 'medium', 'hard'].map((level) => (
                            <button
                                key={level}
                                type="button"
                                onClick={() => setDifficulty(level)}
                                className={`font-mono px-4 py-2 rounded-editorial text-xs uppercase tracking-wider font-medium border transition-colors ${
                                    difficulty === level
                                        ? 'bg-ink border-ink text-white'
                                        : 'bg-surface border-rule text-ink-muted hover:text-ink'
                                }`}
                            >
                                {level}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={startInterview}
                        disabled={loading}
                        className="studio-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-50"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Preparing Questions...</span>
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4" />
                                <span>Start Graded Interview</span>
                            </>
                        )}
                    </button>
                </div>
            )}

            {questions.length > 0 && !isComplete && (
                <div className="space-y-5">
                    <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
                        <span className="font-semibold text-accent">
                            QUESTION 0{currentIdx + 1} / 0{questions.length} ({difficulty.toUpperCase()})
                        </span>
                        <span>Answered: {evaluations.length}/{questions.length}</span>
                    </div>

                    <div className="p-5 rounded-editorial bg-paper border border-rule border-l-4 border-l-accent">
                        <p className="text-base sm:text-lg font-medium text-ink leading-relaxed">
                            {questions[currentIdx]}
                        </p>
                    </div>

                    {!currentEval ? (
                        <form onSubmit={handleSubmitAnswer} className="space-y-3">
                            <textarea
                                rows={5}
                                value={answer}
                                onChange={(e) => setAnswer(e.target.value)}
                                placeholder="Type your response or use the mic to dictate..."
                                disabled={evaluating}
                                className="w-full p-4 bg-paper border border-rule rounded-editorial focus:bg-surface focus:border-accent text-ink placeholder:text-ink-muted/65 text-sm resize-y transition-colors"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                {speechSupported ? (
                                    <button
                                        type="button"
                                        onClick={toggleListening}
                                        disabled={evaluating}
                                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-editorial text-xs font-medium border transition-colors ${
                                            isListening
                                                ? 'bg-[var(--status-warn-bg)] border-status-warn text-status-warn'
                                                : 'bg-surface border-rule text-ink hover:border-ink'
                                        }`}
                                    >
                                        {isListening ? (
                                            <>
                                                <MicOff className="w-4 h-4" />
                                                <span>Stop Recording</span>
                                            </>
                                        ) : (
                                            <>
                                                <Mic className="w-4 h-4 text-accent" />
                                                <span>Voice Answer</span>
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <span className="font-mono text-[11px] text-ink-muted">
                                        Voice dictation is supported in Chrome/Edge.
                                    </span>
                                )}

                                <button
                                    type="submit"
                                    disabled={evaluating || !answer.trim()}
                                    className="studio-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium disabled:opacity-50"
                                >
                                    {evaluating ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Grading Answer...</span>
                                        </>
                                    ) : (
                                        <span>Submit for Grading</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="animate-pop-in space-y-4 bg-paper border border-rule rounded-editorial p-5">
                            <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 rounded-editorial bg-surface border border-rule text-center">
                                    <div className="font-mono text-[11px] uppercase text-ink-muted">Overall</div>
                                    <div className="font-display text-2xl font-bold text-accent">
                                        {currentEval.overall_score}/10
                                    </div>
                                </div>
                                <div className="p-3 rounded-editorial bg-surface border border-rule text-center">
                                    <div className="font-mono text-[11px] uppercase text-ink-muted">Technical</div>
                                    <div className="font-display text-2xl font-bold text-status-pass">
                                        {currentEval.technical_accuracy}/10
                                    </div>
                                </div>
                                <div className="p-3 rounded-editorial bg-surface border border-rule text-center">
                                    <div className="font-mono text-[11px] uppercase text-ink-muted">Clarity</div>
                                    <div className="font-display text-2xl font-bold text-status-warn">
                                        {currentEval.clarity_structure}/10
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-editorial bg-[var(--status-pass-bg)] border border-status-pass/30">
                                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-pass mb-2">
                                        Strengths
                                    </h4>
                                    <ul className="space-y-1.5 text-xs sm:text-sm text-ink">
                                        {(currentEval.strengths || []).map((s, idx) => (
                                            <li key={idx} className="flex items-start gap-1.5">
                                                <CheckCircle2 className="w-3.5 h-3.5 text-status-pass flex-shrink-0 mt-0.5" />
                                                <span>{s}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="p-4 rounded-editorial bg-[var(--status-warn-bg)] border border-status-warn/30">
                                    <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-status-warn mb-2">
                                        How to Improve
                                    </h4>
                                    <ul className="space-y-1.5 text-xs sm:text-sm text-ink">
                                        {(currentEval.improvements || []).map((item, idx) => (
                                            <li key={idx}>• {item}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="p-4 rounded-editorial bg-surface border border-rule space-y-2">
                                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                                    High-Impact Sample Answer
                                </h4>
                                <p className="text-sm text-ink leading-relaxed">{currentEval.ideal_answer}</p>
                                {currentEval.follow_up_tip && (
                                    <p className="text-xs text-ink-muted pt-1 border-t border-rule">
                                        Follow-up Tip: {currentEval.follow_up_tip}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleNextQuestion}
                                    className="studio-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium"
                                >
                                    <span>
                                        {currentIdx + 1 < questions.length
                                            ? 'Next Question'
                                            : 'View Final Scorecard'}
                                    </span>
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {isComplete && (
                <div className="animate-pop-in bg-paper border border-rule rounded-editorial p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-editorial bg-[var(--accent-tint)] border border-accent/30 flex items-center justify-center">
                                <Award className="w-5 h-5 text-accent" />
                            </div>
                            <div>
                                <h3 className="font-display text-xl font-bold text-ink">Interview Complete</h3>
                                <p className="text-sm text-ink-muted">
                                    Average Score across {evaluations.length} questions
                                </p>
                            </div>
                        </div>
                        <div className="font-display text-3xl font-bold text-accent">{avgOverall} / 10</div>
                    </div>

                    <div className="space-y-2">
                        {evaluations.map((item, idx) => (
                            <div
                                key={idx}
                                className="p-3.5 rounded-editorial bg-surface border border-rule flex items-center justify-between gap-3"
                            >
                                <p className="text-sm text-ink truncate">
                                    <span className="font-mono text-xs text-ink-muted mr-2">Q0{idx + 1}</span>
                                    {item.question}
                                </p>
                                <span className="font-mono text-xs font-semibold text-accent flex-shrink-0">
                                    {item.evaluation.overall_score}/10
                                </span>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={resetSession}
                        className="studio-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"
                    >
                        <RotateCcw className="w-4 h-4" />
                        <span>Run Another Mock Interview</span>
                    </button>
                </div>
            )}
        </div>
    )
}
