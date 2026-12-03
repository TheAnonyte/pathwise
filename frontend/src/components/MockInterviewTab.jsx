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
    const [evaluations, setEvaluations] = useState([]) // [{ question, answer, evaluation }]
    const [currentEval, setCurrentEval] = useState(null)
    const [loading, setLoading] = useState(false)
    const [evaluating, setEvaluating] = useState(false)
    const [error, setError] = useState('')

    // Voice capabilities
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
        <div className="glass rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-dark-border">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-white">Interview Arena</h2>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-medium">
                            +40–60 XP / Answer
                        </span>
                    </div>
                    <p className="text-sm text-gray-400 mt-1">
                        Practice tailored questions for <span className="text-white font-medium">{targetJobTitle}</span> with live technical &amp; clarity scoring.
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
                            className={`inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-colors ${
                                voiceOutput
                                    ? 'bg-neon-cyan/15 border-neon-cyan text-neon-cyan'
                                    : 'bg-dark-card border-dark-border text-gray-400 hover:text-white'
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
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-dark-card border border-dark-border text-gray-300 hover:text-white"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-2.5 bg-red-950/50 border border-red-500/60 text-red-200 px-4 py-3 rounded-xl text-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {/* Setup Screen */}
            {questions.length === 0 && (
                <div className="bg-dark-card/80 border border-dark-border rounded-xl p-6 text-center space-y-5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/30 flex items-center justify-center mx-auto">
                        <Sparkles className="w-6 h-6 text-neon-cyan" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">Choose Interview Difficulty</h3>
                        <p className="text-sm text-gray-400 mt-1">
                            Generates 5 questions grounded in your resume and grades every answer out of 10.
                        </p>
                    </div>
                    <div className="flex justify-center gap-2.5 flex-wrap">
                        {['easy', 'medium', 'hard'].map((level) => (
                            <button
                                key={level}
                                type="button"
                                onClick={() => setDifficulty(level)}
                                className={`px-4 py-2 rounded-xl text-sm font-medium capitalize border transition-colors ${
                                    difficulty === level
                                        ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan'
                                        : 'bg-dark-bg border-dark-border text-gray-400 hover:text-white'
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
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 font-bold hover:opacity-95 disabled:opacity-50"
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

            {/* Active Question */}
            {questions.length > 0 && !isComplete && (
                <div className="space-y-5">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                        <span className="font-medium text-neon-cyan">
                            Question {currentIdx + 1} of {questions.length} ({difficulty})
                        </span>
                        <span>Answered: {evaluations.length}/{questions.length}</span>
                    </div>

                    <div className="p-5 rounded-xl bg-dark-card border border-neon-cyan/30">
                        <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                            {questions[currentIdx]}
                        </p>
                    </div>

                    {!currentEval ? (
                        <form onSubmit={handleSubmitAnswer} className="space-y-3">
                            <div className="relative">
                                <textarea
                                    rows={5}
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    placeholder="Type your response or use the mic to dictate..."
                                    disabled={evaluating}
                                    className="w-full p-4 bg-dark-card border border-dark-border rounded-xl focus:outline-none focus:ring-2 focus:ring-neon-cyan text-white placeholder-gray-500 text-sm resize-y"
                                />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                {speechSupported ? (
                                    <button
                                        type="button"
                                        onClick={toggleListening}
                                        disabled={evaluating}
                                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm border transition-colors ${
                                            isListening
                                                ? 'bg-pink-950/70 border-neon-pink text-pink-200 animate-pulse'
                                                : 'bg-dark-card border-dark-border text-gray-300 hover:border-neon-cyan hover:text-neon-cyan'
                                        }`}
                                    >
                                        {isListening ? (
                                            <>
                                                <MicOff className="w-4 h-4" />
                                                <span>Stop Recording</span>
                                            </>
                                        ) : (
                                            <>
                                                <Mic className="w-4 h-4" />
                                                <span>Voice Answer</span>
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <span className="text-xs text-gray-500">
                                        Voice dictation is available in Chrome/Edge browsers.
                                    </span>
                                )}

                                <button
                                    type="submit"
                                    disabled={evaluating || !answer.trim()}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-500 text-slate-950 text-sm font-bold disabled:opacity-50"
                                >
                                    {evaluating ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Grading Answer...</span>
                                        </>
                                    ) : (
                                        <span>Submit for AI Grading</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-4 bg-dark-card/90 border border-dark-border rounded-xl p-5">
                            <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 rounded-lg bg-dark-bg border border-dark-border text-center">
                                    <div className="text-xs text-slate-400">Overall</div>
                                    <div className="text-2xl font-bold text-emerald-400">
                                        {currentEval.overall_score}/10
                                    </div>
                                </div>
                                <div className="p-3 rounded-lg bg-dark-bg border border-dark-border text-center">
                                    <div className="text-xs text-slate-400">Technical</div>
                                    <div className="text-2xl font-bold text-sky-300">
                                        {currentEval.technical_accuracy}/10
                                    </div>
                                </div>
                                <div className="p-3 rounded-lg bg-dark-bg border border-dark-border text-center">
                                    <div className="text-xs text-slate-400">Clarity</div>
                                    <div className="text-2xl font-bold text-amber-300">
                                        {currentEval.clarity_structure}/10
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-3.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">
                                        Strengths
                                    </h4>
                                    <ul className="space-y-1 text-xs sm:text-sm text-gray-200">
                                        {(currentEval.strengths || []).map((s, idx) => (
                                            <li key={idx} className="flex items-start gap-1.5">
                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                                                <span>{s}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="p-3.5 rounded-lg bg-pink-950/25 border border-pink-500/30">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-pink-300 mb-2">
                                        How to Improve
                                    </h4>
                                    <ul className="space-y-1 text-xs sm:text-sm text-gray-200">
                                        {(currentEval.improvements || []).map((item, idx) => (
                                            <li key={idx}>• {item}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="p-4 rounded-lg bg-dark-bg border border-dark-border space-y-2">
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-neon-cyan">
                                    High-Impact Sample Answer
                                </h4>
                                <p className="text-sm text-gray-200 leading-relaxed">{currentEval.ideal_answer}</p>
                                {currentEval.follow_up_tip && (
                                    <p className="text-xs text-purple-300 pt-1">
                                        Follow-up Tip: {currentEval.follow_up_tip}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleNextQuestion}
                                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-neon-cyan to-neon-purple text-white text-sm font-semibold"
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

            {/* Final Scorecard */}
            {isComplete && (
                <div className="bg-dark-card/90 border border-neon-cyan/40 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-neon-cyan/15 border border-neon-cyan/40 flex items-center justify-center">
                                <Award className="w-6 h-6 text-neon-cyan" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white">Interview Complete</h3>
                                <p className="text-sm text-gray-400">
                                    Average Score across {evaluations.length} questions
                                </p>
                            </div>
                        </div>
                        <div className="text-3xl font-extrabold text-neon-cyan">{avgOverall} / 10</div>
                    </div>

                    <div className="space-y-2.5">
                        {evaluations.map((item, idx) => (
                            <div
                                key={idx}
                                className="p-3.5 rounded-lg bg-dark-bg border border-dark-border flex items-center justify-between gap-3"
                            >
                                <p className="text-sm text-gray-200 truncate">
                                    Q{idx + 1}: {item.question}
                                </p>
                                <span className="text-sm font-semibold text-neon-purple flex-shrink-0">
                                    {item.evaluation.overall_score}/10
                                </span>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={resetSession}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-neon-cyan to-neon-purple text-white text-sm font-semibold"
                    >
                        <RotateCcw className="w-4 h-4" />
                        <span>Run Another Mock Interview</span>
                    </button>
                </div>
            )}
        </div>
    )
}
