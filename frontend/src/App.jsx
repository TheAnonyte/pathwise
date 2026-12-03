import { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './components/LandingPage'
import Dashboard from './components/Dashboard'

const STORAGE_KEY = 'pathwise_session_v1'

function loadStoredSession() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (parsed && parsed.analysisData) {
            return parsed
        }
    } catch {
        // Ignore corrupted localStorage data
    }
    return null
}

function App() {
    const initialSession = loadStoredSession()
    const [analysisData, setAnalysisData] = useState(initialSession?.analysisData || null)
    const [resumeText, setResumeText] = useState(initialSession?.resumeText || '')
    const [targetJobTitle, setTargetJobTitle] = useState(initialSession?.targetJobTitle || '')

    useEffect(() => {
        try {
            if (analysisData) {
                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify({ analysisData, resumeText, targetJobTitle })
                )
            } else {
                localStorage.removeItem(STORAGE_KEY)
            }
        } catch {
            // Ignore storage quota errors
        }
    }, [analysisData, resumeText, targetJobTitle])

    return (
        <Router>
            <div className="min-h-screen bg-paper text-ink">
                <Routes>
                    <Route
                        path="/"
                        element={
                            <LandingPage
                                hasExistingAnalysis={Boolean(analysisData)}
                                setAnalysisData={setAnalysisData}
                                setResumeText={setResumeText}
                                setTargetJobTitle={setTargetJobTitle}
                            />
                        }
                    />
                    <Route
                        path="/dashboard"
                        element={
                            analysisData ? (
                                <Dashboard
                                    analysisData={analysisData}
                                    resumeText={resumeText}
                                    targetJobTitle={targetJobTitle}
                                    setAnalysisData={setAnalysisData}
                                    setResumeText={setResumeText}
                                    setTargetJobTitle={setTargetJobTitle}
                                />
                            ) : (
                                <Navigate to="/" replace />
                            )
                        }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </div>
        </Router>
    )
}

export default App
