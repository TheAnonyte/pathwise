import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import ReactMarkdown from 'react-markdown'
import { Bot, Briefcase, MessageSquare, RotateCcw, Send, Sparkles, User, X } from 'lucide-react'
import { apiUrl } from '../config/api'

const QUICK_PROMPTS = [
    'How should I close my critical skill gaps fastest?',
    'Which project idea gives me the highest ROI?',
    'How should I position my current skills for this role?',
]

export default function CareerChatbot({ analysisData, resumeText, targetJobTitle, onClose }) {
    const initialGreeting = {
        role: 'assistant',
        content: `Hi! I'm your **Pathwise AI Advisor** for **${targetJobTitle || 'your target role'}**. Ask me about closing your skill gaps, prioritizing your roadmap, or launch a tailored mock interview below.`,
    }

    const [messages, setMessages] = useState([initialGreeting])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [mode, setMode] = useState('advisor') // 'advisor' or 'interviewer'
    const [interviewQuestions, setInterviewQuestions] = useState([])
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const messagesEndRef = useRef(null)

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, loading])

    const buildAdvisorContext = () => {
        const missing = (analysisData?.missing_skills || [])
            .map((s) => `${s.name} (${s.importance})`)
            .join(', ')
        const score = analysisData?.match_score ?? 'N/A'
        return [
            `Target Role: ${targetJobTitle}`,
            `Match Score: ${score}%`,
            missing ? `Missing Skills: ${missing}` : '',
            resumeText ? `Resume:\n${resumeText}` : '',
        ]
            .filter(Boolean)
            .join('\n')
    }

    const sendQuestion = async (rawText) => {
        const messageText = rawText.trim()
        if (!messageText || loading) return

        const userMessage = { role: 'user', content: messageText }
        setMessages((prev) => [...prev, userMessage])
        setInput('')
        setLoading(true)

        try {
            if (mode === 'advisor') {
                const response = await axios.post(apiUrl('/api/chat'), {
                    question: messageText,
                    context: buildAdvisorContext(),
                })

                setMessages((prev) => [
                    ...prev,
                    { role: 'assistant', content: response.data.response },
                ])
            } else {
                const currentQuestion = interviewQuestions[currentQuestionIndex]
                const evalResponse = await axios.post(apiUrl('/api/evaluate-answer'), {
                    question: currentQuestion,
                    answer: messageText,
                    target_job_title: targetJobTitle,
                    resume_text: resumeText,
                })
                const ev = evalResponse.data.evaluation
                const feedbackMarkdown = [
                    `**Score: ${ev.overall_score}/10** (Technical: ${ev.technical_accuracy}/10 • Clarity: ${ev.clarity_structure}/10)`,
                    ev.strengths?.[0] ? `**Strength:** ${ev.strengths[0]}` : '',
                    ev.improvements?.[0] ? `**Improve:** ${ev.improvements[0]}` : '',
                    ev.follow_up_tip ? `**Tip:** ${ev.follow_up_tip}` : '',
                ]
                    .filter(Boolean)
                    .join('\n\n')

                const nextIndex = currentQuestionIndex + 1
                setMessages((prev) => [...prev, { role: 'assistant', content: feedbackMarkdown }])

                if (nextIndex < interviewQuestions.length) {
                    setTimeout(() => {
                        setMessages((prev) => [
                            ...prev,
                            {
                                role: 'assistant',
                                content: `**Question ${nextIndex + 1}/${interviewQuestions.length}:** ${interviewQuestions[nextIndex]}`,
                            },
                        ])
                        setCurrentQuestionIndex(nextIndex)
                    }, 500)
                } else {
                    setTimeout(() => {
                        setMessages((prev) => [
                            ...prev,
                            {
                                role: 'assistant',
                                content:
                                    'Mock interview complete! Open the **Mock Interview** tab for voice mode and full session scorecards, or ask me any career questions here.',
                            },
                        ])
                        setMode('advisor')
                    }, 500)
                }
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: 'Sorry, I encountered a connection error. Please make sure the backend is reachable and try again.',
                },
            ])
        } finally {
            setLoading(false)
        }
    }

    const startInterview = async (difficulty = 'medium') => {
        if (loading) return
        setLoading(true)
        try {
            const response = await axios.post(apiUrl('/api/generate-interview'), {
                resume_text: resumeText || `Target Role: ${targetJobTitle}`,
                target_job_title: targetJobTitle,
                difficulty,
            })

            const questions = response.data.questions || []
            if (!questions.length) {
                throw new Error('No questions returned')
            }
            setInterviewQuestions(questions)
            setCurrentQuestionIndex(0)
            setMode('interviewer')

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: `Prepared **${questions.length} ${difficulty}-level** interview questions for **${targetJobTitle}**. Let's begin!`,
                },
                {
                    role: 'assistant',
                    content: `**Question 1/${questions.length}:** ${questions[0]}`,
                },
            ])
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: "Sorry, I couldn't generate interview questions right now. Please try again.",
                },
            ])
        } finally {
            setLoading(false)
        }
    }

    const handleResetChat = () => {
        setMode('advisor')
        setInterviewQuestions([])
        setCurrentQuestionIndex(0)
        setMessages([initialGreeting])
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            sendQuestion(input)
        }
    }

    return (
        <div className="fixed bottom-24 right-4 sm:right-6 w-[calc(100vw-2rem)] sm:w-[400px] h-[75vh] max-h-[620px] glass rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-neon-cyan/30">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 p-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-black/25 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-white text-sm truncate">Career Assistant</h3>
                        <p className="text-[11px] text-white/90 flex items-center gap-1">
                            {mode === 'advisor' ? (
                                <>
                                    <MessageSquare className="w-3 h-3" />
                                    <span>Advisor Mode</span>
                                </>
                            ) : (
                                <>
                                    <Briefcase className="w-3 h-3" />
                                    <span>
                                        Interview ({currentQuestionIndex + 1}/{interviewQuestions.length})
                                    </span>
                                </>
                            )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={handleResetChat}
                        title="Reset conversation"
                        className="text-white/90 hover:text-white hover:bg-white/20 rounded-lg p-1.5 transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close chat"
                        className="text-white/90 hover:text-white hover:bg-white/20 rounded-lg p-1.5 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((message, index) => {
                    const isUser = message.role === 'user'
                    return (
                        <div
                            key={index}
                            className={`flex items-start gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                            {!isUser && (
                                <div className="w-6 h-6 rounded-full bg-neon-cyan/15 border border-neon-cyan/40 flex items-center justify-center flex-shrink-0 mt-1">
                                    <Sparkles className="w-3 h-3 text-neon-cyan" />
                                </div>
                            )}
                            <div
                                className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                                    isUser
                                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-medium rounded-br-sm'
                                        : 'bg-dark-card border border-dark-border text-slate-200 rounded-bl-sm'
                                }`}
                            >
                                {isUser ? (
                                    <p className="whitespace-pre-wrap">{message.content}</p>
                                ) : (
                                    <div className="space-y-2 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:list-decimal [&>ol]:pl-4 [&>p]:leading-relaxed [&_strong]:text-white [&_code]:bg-dark-bg [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-neon-cyan [&_code]:text-xs">
                                        <ReactMarkdown>{message.content}</ReactMarkdown>
                                    </div>
                                )}
                            </div>
                            {isUser && (
                                <div className="w-6 h-6 rounded-full bg-neon-purple/20 border border-neon-purple/40 flex items-center justify-center flex-shrink-0 mt-1">
                                    <User className="w-3 h-3 text-purple-200" />
                                </div>
                            )}
                        </div>
                    )
                })}
                {loading && (
                    <div className="flex justify-start items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-neon-cyan/15 border border-neon-cyan/40 flex items-center justify-center">
                            <Sparkles className="w-3 h-3 text-neon-cyan" />
                        </div>
                        <div className="bg-dark-card border border-dark-border px-4 py-2.5 rounded-2xl">
                            <div className="flex space-x-1.5">
                                <div className="w-2 h-2 bg-neon-cyan rounded-full animate-bounce" />
                                <div
                                    className="w-2 h-2 bg-neon-purple rounded-full animate-bounce"
                                    style={{ animationDelay: '0.12s' }}
                                />
                                <div
                                    className="w-2 h-2 bg-neon-pink rounded-full animate-bounce"
                                    style={{ animationDelay: '0.24s' }}
                                />
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions (advisor starter) */}
            {mode === 'advisor' && messages.length <= 2 && (
                <div className="px-3.5 pb-2.5 space-y-2 border-t border-dark-border/60 pt-2.5 bg-dark-bg/40">
                    <div className="flex gap-1.5 flex-wrap">
                        <button
                            type="button"
                            onClick={() => startInterview('easy')}
                            className="text-[11px] px-2.5 py-1 bg-dark-card border border-neon-cyan/50 text-cyan-200 rounded-full hover:bg-neon-cyan/15 transition-colors"
                            disabled={loading}
                        >
                            Easy Interview
                        </button>
                        <button
                            type="button"
                            onClick={() => startInterview('medium')}
                            className="text-[11px] px-2.5 py-1 bg-dark-card border border-neon-purple/50 text-purple-200 rounded-full hover:bg-neon-purple/15 transition-colors"
                            disabled={loading}
                        >
                            Medium Interview
                        </button>
                        <button
                            type="button"
                            onClick={() => startInterview('hard')}
                            className="text-[11px] px-2.5 py-1 bg-dark-card border border-neon-pink/50 text-pink-200 rounded-full hover:bg-neon-pink/15 transition-colors"
                            disabled={loading}
                        >
                            Hard Interview
                        </button>
                    </div>
                    <div className="flex flex-col gap-1">
                        {QUICK_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                type="button"
                                disabled={loading}
                                onClick={() => sendQuestion(prompt)}
                                className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-dark-card/80 border border-dark-border text-gray-300 hover:border-neon-cyan/50 hover:text-white transition-colors truncate"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Input */}
            <div className="p-3.5 border-t border-dark-border bg-dark-bg/60">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={mode === 'advisor' ? 'Ask a career question...' : 'Type your interview answer...'}
                        className="flex-1 px-3.5 py-2 bg-dark-card border border-dark-border rounded-xl focus:outline-none focus:ring-2 focus:ring-neon-cyan text-white text-sm placeholder-gray-500"
                        disabled={loading}
                    />
                    <button
                        type="button"
                        onClick={() => sendQuestion(input)}
                        disabled={loading || !input.trim()}
                        aria-label="Send message"
                        className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-amber-500 rounded-xl text-slate-950 font-bold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}
