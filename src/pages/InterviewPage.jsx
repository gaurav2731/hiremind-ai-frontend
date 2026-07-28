import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { autoInterviewPrep, evaluateLiveAnswer, startSession } from '../api/hiremind'

const difficultyColor = { Easy: 'badge-green', Medium: 'badge-orange', Hard: 'badge-red' }

const roundIcons = {
  'Technical Deep Dive': '⚙️',
  'System Design': '🏗️',
  'Coding': '💻',
  'Behavioral Fit': '🧠',
  'HR Discussion': '🤝',
  'Managerial': '📊',
  'Domain Knowledge': '📚',
  'Case Study': '💡',
  'Career Motivation': '🎯',
  'Culture Fit': '🌟',
  'Clinical Assessment': '🩺',
  'Patient Communication': '💬',
  'Medication Safety': '💊',
  'Fundamentals': '📐',
}

function getRoundIcon(name) {
  return roundIcons[name] || '🎯'
}

// ─── Q&A Practice Flow Component ──────────────────────────────────────

function QAPracticeMode({
  questions,
  roundName,
  onComplete,
  onBack,
}) {
  const { sessionId, resumeData, jdData, resumeId } = useApp()
  const [qIdx, setQIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [phase, setPhase] = useState('answering') // answering | evaluating | feedback
  const [history, setHistory] = useState([])
  const [error, setError] = useState(null)
  const [expandedHints, setExpandedHints] = useState(false)
  const [practiceSessionId, setPracticeSessionId] = useState(null)
  const sessionInited = useRef(false)

  const total = questions.length
  const q = questions[qIdx]

  // Start a practice session on mount so evaluateLiveAnswer works
  useEffect(() => {
    if (sessionInited.current) return
    sessionInited.current = true
    startSession(sessionId + '-practice', resumeId, resumeData, jdData, 'Practice Mode')
      .then(() => setPracticeSessionId(sessionId + '-practice'))
      .catch(() => {
        // If session start fails, fall back to the main session ID
        setPracticeSessionId(sessionId)
      })
  }, [])

  const handleSubmit = async () => {
    if (!answer.trim()) return
    setPhase('evaluating')
    setError(null)
    try {
      const sid = practiceSessionId || sessionId
      const res = await evaluateLiveAnswer(sid, q.question, answer.trim(), 'english')
      const fb = res.data
      setFeedback(fb)
      setHistory(prev => [...prev, { question: q, answer: answer.trim(), feedback: fb }])
      setPhase('feedback')
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to evaluate answer. Try again.')
      setPhase('answering')
    }
  }

  const handleNext = () => {
    const nextIdx = qIdx + 1
    if (nextIdx < total) {
      setQIdx(nextIdx)
      setAnswer('')
      setFeedback(null)
      setExpandedHints(false)
      setPhase('answering')
    } else {
      onComplete(history)
    }
  }

  const progress = Math.round(((qIdx) / total) * 100)

  return (
    <div className="fade-in-up">
      {/* Progress + Round info */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16,
        padding: '10px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, flexWrap: 'wrap',
      }}>
        {roundName && (
          <>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{roundName}</span>
            <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
          </>
        )}
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Question {qIdx + 1} of {total}
        </span>
        <div style={{ flex: 1, maxWidth: 160, minWidth: 80 }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginLeft: 'auto' }}>
          ← End Practice
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 12 }}>
          ❌ {error}
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', color: '#f87171' }} onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Question Card */}
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 12, padding: 20, marginBottom: 16,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-blue)', letterSpacing: '0.05em', marginBottom: 10 }}>
          Q{qIdx + 1} · {q.difficulty}
          <span className={`badge ${difficultyColor[q.difficulty] || 'badge-blue'}`} style={{ marginLeft: 8, fontSize: 10 }}>
            {q.difficulty}
          </span>
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.6, marginBottom: 12 }}>
          {q.question}
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>
          🤔 {q.why_asked}
        </div>

        {/* Answer hints toggle */}
        <button
          className="btn btn-ghost btn-sm"
          style={{ fontSize: 12 }}
          onClick={() => setExpandedHints(!expandedHints)}
        >
          {expandedHints ? '▲ Hide hints' : '▼ Show answer hints'}
        </button>
        {expandedHints && (
          <div style={{ marginTop: 8 }}>
            {q.ideal_answer_hint && (
              <div className="question-hint" style={{ fontSize: 13, marginBottom: 6 }}>
                💡 <strong>Ideal answer:</strong> {q.ideal_answer_hint}
              </div>
            )}
            {q.follow_up && (
              <div className="question-followup" style={{ fontSize: 13 }}>
                🔁 <strong>Follow-up:</strong> {q.follow_up}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Answer Area */}
      {phase === 'answering' && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 16,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>📝 Your Answer</div>
          <textarea
            style={{
              width: '100%', minHeight: 100, resize: 'vertical',
              background: 'var(--bg-secondary)', border: '1px solid var(--border)',
              borderRadius: 8, padding: 12, fontSize: 14, lineHeight: 1.6,
              color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif',
              outline: 'none', boxSizing: 'border-box',
            }}
            placeholder="Type your answer here..."
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={!answer.trim()}
            >
              ✅ Submit Answer
            </button>
          </div>
        </div>
      )}

      {/* Evaluating */}
      {phase === 'evaluating' && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 40, textAlign: 'center',
        }}>
          <div style={{ width: 32, height: 32, margin: '0 auto 16px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-purple)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
          <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Evaluating your answer...</div>
        </div>
      )}

      {/* Feedback */}
      {phase === 'feedback' && feedback && (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 20,
        }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap' }}>
            {/* Score */}
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 18, fontWeight: 800,
                background: feedback.score >= 70 ? 'rgba(16,185,129,0.15)' : feedback.score >= 40 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                color: feedback.score >= 70 ? '#34d399' : feedback.score >= 40 ? '#fbbf24' : '#f87171',
              }}>
                {feedback.score}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>Score</div>
            </div>
            {/* Feedback text */}
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>💬 Feedback</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{feedback.feedback}</div>
              {/* Strengths */}
              {feedback.strengths?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-green)', marginBottom: 4 }}>✅ Strengths</div>
                  {feedback.strengths.map((s, i) => (
                    <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 4, marginBottom: 2 }}><span>•</span>{s}</div>
                  ))}
                </div>
              )}
              {/* Areas to improve */}
              {feedback.areas_to_improve?.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-orange)', marginBottom: 4 }}>🔸 Areas to Improve</div>
                  {feedback.areas_to_improve.map((a, i) => (
                    <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 4, marginBottom: 2 }}><span>•</span>{a}</div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Follow-up */}
          {feedback.follow_up_question && (
            <div style={{
              background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 14,
            }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#c4b5fd', marginBottom: 4 }}>🔁 Follow-up</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{feedback.follow_up_question}</div>
            </div>
          )}

          {/* Next Step */}
          <button className="btn btn-primary btn-full" onClick={handleNext}>
            {qIdx + 1 < total ? 'Next Question →' : '🎉 Complete Practice'}
          </button>
        </div>
      )}

      {/* History */}
      {history.length > 0 && phase !== 'feedback' && (
        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)', padding: '8px 0', fontWeight: 600 }}>
            📋 History ({history.length} completed)
          </summary>
          <div style={{ marginTop: 8 }}>
            {history.map((h, i) => (
              <div key={i} style={{
                padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 8, marginBottom: 6,
              }}>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Q{i + 1}: {h.question.question}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 2 }}>🗣️ {h.answer}</div>
                <div style={{ fontSize: 12, color: h.feedback.score >= 70 ? 'var(--accent-green)' : h.feedback.score >= 40 ? 'var(--accent-orange)' : 'var(--accent-red)', fontWeight: 700 }}>
                  Score: {h.feedback.score}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

// ─── Summary Screen ───────────────────────────────────────────────────

function PracticeSummary({ history, roundName, onRestart, onBackToModes }) {
  const avgScore = history.length > 0
    ? Math.round(history.reduce((s, h) => s + (h.feedback?.score || 0), 0) / history.length)
    : 0

  return (
    <div className="fade-in-up" style={{
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: 16, padding: 40, textAlign: 'center',
    }}>
      <div style={{ fontSize: 56, marginBottom: 12 }}>🎉</div>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Practice Complete!</h2>
      {roundName && <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>{roundName}</p>}
      <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginBottom: 28, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 32, fontWeight: 800, color: 'var(--accent-blue)' }}>{history.length}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Questions Answered</div>
        </div>
        <div>
          <div style={{ fontSize: 32, fontWeight: 800, color: avgScore >= 70 ? 'var(--accent-green)' : avgScore >= 40 ? 'var(--accent-orange)' : 'var(--accent-red)' }}>
            {avgScore}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Average Score</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={onRestart}>🔄 Practice Again</button>
        <button className="btn btn-secondary" onClick={onBackToModes}>← Back to Modes</button>
      </div>
    </div>
  )
}

// ─── Main Interview Page ──────────────────────────────────────────────

export default function InterviewPage() {
  const { resumeData, jdData, resumeId } = useApp()
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState(null)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  // Mode state: 'select' | 'live' | 'round-pick' | 'round-practice' | 'stepwise-practice' | 'summary'
  const [mode, setMode] = useState('select')
  const [expandedRound, setExpandedRound] = useState(null)
  const [expandedQ, setExpandedQ] = useState({})

  // Round practice state
  const [selectedRoundIdx, setSelectedRoundIdx] = useState(null)

  // Summary state
  const [practiceHistory, setPracticeHistory] = useState([])
  const [practiceRoundName, setPracticeRoundName] = useState(null)

  // Existing full-plan state
  const [showFullPlan, setShowFullPlan] = useState(false)

  const handleStartPrep = async () => {
    setLoading(true); setError(null)
    try {
      const res = await autoInterviewPrep(resumeId, resumeData, jdData)
      setPlan(res.data)
      if (res.data?.rounds?.length > 0) {
        setExpandedRound(0)
      }
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to generate interview prep. Check your API key and try again.')
    } finally { setLoading(false) }
  }

  const handleRoundPractice = async (roundIdx) => {
    if (!plan) {
      await handleStartPrep()
    }
    setSelectedRoundIdx(roundIdx)
    setMode('round-practice')
    setPracticeHistory([])
    setPracticeRoundName(null)
  }

  const handleStepwiseStart = async () => {
    if (!plan) {
      await handleStartPrep()
    }
    setMode('stepwise-practice')
    setPracticeHistory([])
    setPracticeRoundName(null)
  }

  const handlePracticeComplete = (history) => {
    setPracticeHistory(history)
    setMode('summary')
  }

  const handleBack = () => {
    setMode('select')
    setSelectedRoundIdx(null)
    setPracticeHistory([])
    setPracticeRoundName(null)
  }

  const toggleQuestion = (roundIdx, qIdx) => {
    const key = `${roundIdx}-${qIdx}`
    setExpandedQ(prev => ({ ...prev, [key]: !prev[key] }))
  }

  if (!resumeData || !jdData) {
    return (
      <div className="empty-state fade-in">
        <div className="empty-icon">🎤</div>
        <div className="empty-title">Setup Required</div>
        <div className="empty-desc">
          Upload your resume and add a job description to get a personalized interview preparation plan.
          The AI will analyze your profile and generate relevant questions — just like a real interviewer.
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          {!resumeData && <button className="btn btn-primary" onClick={() => navigate('/resume')}>Upload Resume</button>}
          {!jdData && <button className="btn btn-secondary" onClick={() => navigate('/job')}>Add Job Description</button>}
        </div>
      </div>
    )
  }

  const totalQuestions = plan?.rounds?.reduce((sum, r) => sum + (r.questions?.length || 0), 0) || 0

  // ── Mode: Live Interview (just a card to navigate) ────────────────

  if (mode === 'live') {
    return (
      <div className="fade-in" style={{ maxWidth: 600, margin: '0 auto' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setMode('select')} style={{ marginBottom: 16 }}>
          ← Back to Modes
        </button>
        <div style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--border)',
          borderRadius: 16, padding: 48, textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎥</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>Live Voice/Video Interview</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, maxWidth: 480, margin: '0 auto 24px', lineHeight: 1.7 }}>
            Experience a real interview with AI that sees and hears you. The AI uses your webcam to analyze
            your expressions, confidence, and body language — giving you richer, more personalized feedback.
            Works with speech recognition and text-to-speech. Supports English and Hindi.
          </p>
          <div style={{
            display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 24, flexWrap: 'wrap',
            color: 'var(--text-secondary)', fontSize: 13,
          }}>
            <span>🎤 Voice Recognition</span>
            <span>👁️ AI Vision Analysis</span>
            <span>💬 Bilingual (EN/HI)</span>
            <span>📊 Real-time Scores</span>
          </div>
          <button className="btn btn-primary btn-lg pulse-glow" onClick={() => navigate('/live-interview')}>
            🚀 Go to Live Interview
          </button>
        </div>
      </div>
    )
  }

  // ── Mode: Round Practice (Q&A for one specific round) ─────────────

  if (mode === 'round-practice' && plan && selectedRoundIdx !== null) {
    const round = plan.rounds[selectedRoundIdx]
    const flatQuestions = round?.questions || []
    if (flatQuestions.length === 0) {
      return (
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🤷</div>
          <h3>No questions available for this round</h3>
          <button className="btn btn-primary" onClick={() => setMode('round-pick')} style={{ marginTop: 16 }}>← Pick another round</button>
        </div>
      )
    }
    return (
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <QAPracticeMode
          questions={flatQuestions}
          roundName={round.round_name}
          onComplete={(history) => {
            setPracticeRoundName(round.round_name)
            handlePracticeComplete(history)
          }}
          onBack={() => setMode('round-pick')}
        />
      </div>
    )
  }

  // ── Mode: Stepwise Practice (all rounds sequentially) ─────────────

  if (mode === 'stepwise-practice' && plan) {
    const allQuestions = []
    plan.rounds.forEach((round, ri) => {
      round.questions.forEach((q) => {
        allQuestions.push({ ...q, roundName: round.round_name, roundIdx: ri })
      })
    })

    if (allQuestions.length === 0) {
      return (
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🤷</div>
          <h3>No questions in the plan</h3>
          <button className="btn btn-primary" onClick={handleStartPrep} style={{ marginTop: 16 }}>🔄 Regenerate Plan</button>
        </div>
      )
    }

    return (
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <QAPracticeMode
          questions={allQuestions}
          roundName={null} // Round name shown per-question
          onComplete={(history) => {
            setPracticeRoundName('Full Interview')
            handlePracticeComplete(history)
          }}
          onBack={handleBack}
        />
      </div>
    )
  }

  // ── Mode: Summary ─────────────────────────────────────────────────

  if (mode === 'summary') {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <PracticeSummary
          history={practiceHistory}
          roundName={practiceRoundName}
          onRestart={() => {
            setMode(practiceRoundName === 'Full Interview' ? 'stepwise-practice' : 'round-practice')
            setPracticeHistory([])
          }}
          onBackToModes={handleBack}
        />
      </div>
    )
  }

  // ── Mode: Round Pick (select which round to practice) ─────────────

  if (mode === 'round-pick') {
    return (
      <div className="fade-in">
        <button className="btn btn-ghost btn-sm" onClick={() => setMode('select')} style={{ marginBottom: 16 }}>
          ← Back to Modes
        </button>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 16 }}>🎯 Select a Round to Practice</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24, maxWidth: 500 }}>
          Pick a specific interview round to practice independently. Each round has tailored questions
          based on your resume and the job description.
        </p>

        {!plan && !loading && (
          <button className="btn btn-primary btn-lg" onClick={handleStartPrep}>
            🚀 Generate Interview Plan
          </button>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ width: 32, height: 32, margin: '0 auto 12px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-blue)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
            <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Generating interview plan...</div>
          </div>
        )}

        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>❌ {error}</div>}

        {plan && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {plan.rounds?.map((round, rIdx) => (
              <div
                key={rIdx}
                onClick={() => handleRoundPractice(rIdx)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
                  padding: '16px 18px', borderRadius: 14,
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: 'rgba(59,130,246,0.12)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 22,
                }}>
                  {round.icon || getRoundIcon(round.round_name)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{round.round_name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {round.round_description}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-blue">{round.questions?.length || 0} questions</span>
                  <span style={{ fontSize: 16, color: 'var(--text-muted)' }}>→</span>
                </div>
              </div>
            ))}

            {/* View Full Plan link */}
            <button
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'center', marginTop: 8 }}
              onClick={() => setShowFullPlan(true)}
            >
              📋 View Full Interview Plan
            </button>
          </div>
        )}

        {/* Full Plan Overlay (shown when "View Full Plan" is clicked) */}
        {showFullPlan && plan && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.7)', display: 'flex',
            alignItems: 'flex-start', justifyContent: 'center',
            padding: 40, overflowY: 'auto',
          }}>
            <div style={{
              maxWidth: 700, width: '100%',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)', borderRadius: 16,
              padding: 28,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>📋 Full Interview Plan</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowFullPlan(false)}>✕</button>
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <span className="badge badge-blue">{plan.rounds?.length || 0} rounds</span>
                <span className="badge badge-purple">{totalQuestions} questions</span>
              </div>
              {/* Summary Banner */}
              <div style={{
                background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(139,92,246,0.06))',
                border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: 16, marginBottom: 16,
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)', marginBottom: 4 }}>🧑‍💼 {plan.candidate_summary}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>📊 {plan.job_fit_analysis}</div>
              </div>
              {plan.overall_tips?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--accent-green)' }}>💡 Tips</div>
                  {plan.overall_tips.map((tip, i) => (
                    <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, marginBottom: 4 }}>
                      <span style={{ color: 'var(--accent-green)' }}>→</span>{tip}
                    </div>
                  ))}
                </div>
              )}
              {plan.rounds?.map((round, rIdx) => (
                <div key={rIdx} style={{ marginBottom: 10 }}>
                  <div
                    onClick={() => setExpandedRound(expandedRound === rIdx ? null : rIdx)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px', borderRadius: 10,
                      background: expandedRound === rIdx ? 'var(--bg-card)' : 'var(--bg-secondary)',
                      border: `1px solid ${expandedRound === rIdx ? 'rgba(59,130,246,0.3)' : 'var(--border)'}`,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(59,130,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                      {round.icon || getRoundIcon(round.round_name)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{round.round_name}</div>
                    </div>
                    <span className="badge badge-blue" style={{ fontSize: 10 }}>{round.questions?.length || 0} questions</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', transition: 'transform 0.2s', transform: expandedRound === rIdx ? 'rotate(180deg)' : 'none' }}>▾</span>
                  </div>
                  {expandedRound === rIdx && (
                    <div style={{ border: '1px solid var(--border)', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '14px', background: 'var(--bg-card)' }}>
                      {round.questions?.map((q, qIdx) => (
                        <div key={qIdx} style={{ fontSize: 13, marginBottom: 8, padding: '8px 10px', background: 'rgba(59,130,246,0.04)', borderRadius: 8 }}>
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>Q{qIdx + 1}: {q.question}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>🤔 {q.why_asked}</div>
                          {q.ideal_answer_hint && <div style={{ fontSize: 12, color: 'var(--accent-green)', marginTop: 4 }}>💡 {q.ideal_answer_hint}</div>}
                          {q.follow_up && <div style={{ fontSize: 12, color: 'var(--accent-purple)', marginTop: 2 }}>🔁 {q.follow_up}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // ── Default: Mode Selector ────────────────────────────────────────

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>
          🎤 <span style={{ background: 'var(--gradient-brand)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Interview Preparation</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 600 }}>
          Choose how you want to prepare. Practice individual rounds, go through a complete step-by-step
          interview, or jump into a live video interview with real-time AI feedback.
        </p>
      </div>

      {/* Profile Summary */}
      <div style={{
        display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 28,
        padding: 16, background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 12, alignItems: 'center',
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: 'var(--gradient-brand)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', fontSize: 20,
        }}>
          {resumeData.name?.charAt(0)?.toUpperCase() || '?'}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{resumeData.name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {jdData.job_title}{jdData.company_name ? ` at ${jdData.company_name}` : ''}
          </div>
        </div>
        {resumeData.skills?.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
            {resumeData.skills.slice(0, 5).map(s => (
              <span key={s} className="badge badge-blue">{s}</span>
            ))}
          </div>
        )}
      </div>

      {/* Mode Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 24 }}>
        {/* Option 1: Live Interview */}
        <div
          className="mode-card"
          onClick={() => setMode('live')}
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 28, cursor: 'pointer',
            transition: 'all 0.2s', position: 'relative', overflow: 'hidden',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(6,182,212,0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
        >
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎥</div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Live Interview</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>
            Video interview with voice recognition, AI vision analysis, and real-time feedback.
          </p>
          <div style={{
            display: 'flex', gap: 4, flexWrap: 'wrap',
            fontSize: 11, color: 'var(--text-muted)',
          }}>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(6,182,212,0.1)', color: '#22d3ee' }}>🎤 Voice</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(6,182,212,0.1)', color: '#22d3ee' }}>👁️ Vision</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(6,182,212,0.1)', color: '#22d3ee' }}>🌐 Bilingual</span>
          </div>
        </div>

        {/* Option 2: Practice by Round */}
        <div
          className="mode-card"
          onClick={() => { setMode('round-pick'); if (!plan) handleStartPrep() }}
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 28, cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
        >
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎯</div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Practice by Round</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>
            Pick a specific round — Technical, Behavioral, HR, or any other — and practice independently.
          </p>
          <div style={{
            display: 'flex', gap: 4, flexWrap: 'wrap',
            fontSize: 11, color: 'var(--text-muted)',
          }}>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(139,92,246,0.1)', color: '#c4b5fd' }}>⚙️ Technical</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(139,92,246,0.1)', color: '#c4b5fd' }}>🧠 Behavioral</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(139,92,246,0.1)', color: '#c4b5fd' }}>🤝 HR</span>
          </div>
        </div>

        {/* Option 3: Stepwise Interview */}
        <div
          className="mode-card"
          onClick={() => { setMode('stepwise-practice'); if (!plan) handleStartPrep() }}
          style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 16, padding: 28, cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(16,185,129,0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
        >
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Step-by-Step Interview</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>
            A complete guided interview through all rounds, one question at a time, with scoring and feedback.
          </p>
          <div style={{
            display: 'flex', gap: 4, flexWrap: 'wrap',
            fontSize: 11, color: 'var(--text-muted)',
          }}>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.1)', color: '#34d399' }}>📊 All Rounds</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.1)', color: '#34d399' }}>✅ Feedback</span>
            <span style={{ padding: '2px 8px', borderRadius: 6, background: 'rgba(16,185,129,0.1)', color: '#34d399' }}>📈 Progress</span>
          </div>
        </div>
      </div>

      {/* Loading / Error states */}
      {loading && (
        <div style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--border)',
          borderRadius: 16, padding: 40, textAlign: 'center',
        }}>
          <div style={{ width: 40, height: 40, margin: '0 auto 16px', border: '3px solid var(--border)', borderTopColor: 'var(--accent-blue)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
          <div style={{ fontSize: 16, fontWeight: 700 }}>Analyzing Your Profile...</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>Creating your personalized interview plan.</div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ❌ {error}
        </div>
      )}

      {/* Full Plan View (shown when plan is loaded) */}
      {!loading && plan && (
        <div className="fade-in-up">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>📋 Full Interview Plan</h2>
            <span className="badge badge-blue">{plan.rounds?.length || 0} rounds</span>
            <span className="badge badge-purple">{totalQuestions} questions</span>
          </div>

          {/* Summary Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.08))',
            border: '1px solid rgba(59,130,246,0.25)', borderRadius: 16, padding: 24, marginBottom: 24,
          }}>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
                  🧑‍💼 Candidate Summary
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                  {plan.candidate_summary}
                </div>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-purple)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
                  📊 Job Fit Analysis
                </div>
                <div style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                  {plan.job_fit_analysis}
                </div>
              </div>
            </div>
          </div>

          {/* Overall Tips */}
          {plan.overall_tips?.length > 0 && (
            <div style={{
              background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: 12, padding: 18, marginBottom: 24,
            }}>
              <div style={{ fontWeight: 700, color: 'var(--accent-green)', fontSize: 14, marginBottom: 12 }}>💡 Overall Preparation Tips</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {plan.overall_tips.map((tip, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                    <span style={{ flexShrink: 0, color: 'var(--accent-green)' }}>→</span>
                    {tip}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rounds */}
          {plan.rounds?.map((round, rIdx) => (
            <div key={rIdx} style={{ marginBottom: 14 }}>
              <div
                onClick={() => setExpandedRound(expandedRound === rIdx ? null : rIdx)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '14px 18px', borderRadius: 12,
                  background: expandedRound === rIdx ? 'var(--bg-card)' : 'var(--bg-secondary)',
                  border: `1px solid ${expandedRound === rIdx ? 'rgba(59,130,246,0.3)' : 'var(--border)'}`,
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
              >
                <div style={{
                  width: 42, height: 42, borderRadius: 10,
                  background: 'rgba(59,130,246,0.12)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 20,
                }}>
                  {round.icon || getRoundIcon(round.round_name)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{round.round_name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {round.round_description}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="badge badge-blue">{round.questions?.length || 0} questions</span>
                  <span style={{
                    fontSize: 12, color: 'var(--text-muted)',
                    transition: 'transform 0.2s',
                    transform: expandedRound === rIdx ? 'rotate(180deg)' : 'none',
                  }}>
                    ▾
                  </span>
                </div>
              </div>

              {expandedRound === rIdx && (
                <div style={{
                  border: '1px solid var(--border)', borderTop: 'none',
                  borderRadius: '0 0 12px 12px', padding: '18px 18px 8px', background: 'var(--bg-card)',
                }}>
                  {round.tips?.length > 0 && (
                    <div style={{
                      background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)',
                      borderRadius: 10, padding: '12px 14px', marginBottom: 14,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 8 }}>📝 Round Tips</div>
                      {round.tips.map((tip, i) => (
                        <div key={i} style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', gap: 6, marginBottom: 2 }}>
                          <span style={{ flexShrink: 0 }}>→</span>{tip}
                        </div>
                      ))}
                    </div>
                  )}

                  {round.topics?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)', alignSelf: 'center' }}>📚 Revise:</span>
                      {round.topics.map(t => (
                        <span key={t} className="badge badge-purple">{t}</span>
                      ))}
                    </div>
                  )}

                  {round.questions?.map((q, qIdx) => (
                    <div key={qIdx} className="question-card" style={{ marginBottom: 10 }} data-testid={`question-${rIdx}-${qIdx}`}>
                      <div className="question-header">
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginBottom: 6, letterSpacing: '0.04em' }}>
                            Q{qIdx + 1}
                          </div>
                          <div className="question-text" style={{ fontSize: 15 }}>{q.question}</div>
                        </div>
                        <span className={`badge ${difficultyColor[q.difficulty] || 'badge-blue'}`} style={{ flexShrink: 0 }}>
                          {q.difficulty}
                        </span>
                      </div>
                      <div className="question-why" style={{ fontSize: 13 }}>🤔 {q.why_asked}</div>
                      {expandedQ[`${rIdx}-${qIdx}`] ? (
                        <div style={{ marginTop: 4 }}>
                          {q.ideal_answer_hint && (
                            <div className="question-hint" style={{ fontSize: 13 }}>
                              💡 <strong>Ideal answer should cover:</strong> {q.ideal_answer_hint}
                            </div>
                          )}
                          {q.follow_up && (
                            <div className="question-followup" style={{ fontSize: 13 }}>
                              🔁 <strong>Follow-up:</strong> {q.follow_up}
                            </div>
                          )}
                          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, fontSize: 12 }} onClick={() => toggleQuestion(rIdx, qIdx)}>▲ Hide hints</button>
                        </div>
                      ) : (
                        <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, fontSize: 12 }} onClick={() => toggleQuestion(rIdx, qIdx)}>▼ Show answer hints</button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('/live-interview')}>
              🎥 Start Live Voice/Video Interview
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/chat')}>
              💬 Practice with AI Coach
            </button>
            <button className="btn btn-ghost" onClick={handleStartPrep} disabled={loading}>
              {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Regenerating...</> : '🔄 Regenerate'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
