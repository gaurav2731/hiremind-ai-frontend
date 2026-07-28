import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { autoInterviewPrep, evaluateLiveAnswer, startSession } from '../api/hiremind'
import Layout from '../components/Layout'

// ─── Bilingual UI strings ───────────────────────────────────────────────
const UI = {
  english: {
    title: 'Live Interview',
    subtitle: 'AI-powered video interview with real-time voice & vision',
    setupTitle: 'Ready for Your Interview?',
    setupDesc: 'The AI will use your webcam and microphone to conduct a live interview. The AI can see you — it analyzes your expressions, confidence, and body language to give richer feedback. Questions are tailored to your resume and job description.',
    startInterview: '▶ Start Live Interview',
    stopInterview: '⏹ End Interview',
    nextQuestion: 'Next Question →',
    languageLabel: 'Interview Language',
    cameraLabel: 'Camera',
    micLabel: 'Microphone',
    cameraOn: 'Camera On',
    cameraOff: 'Camera Off',
    micOn: 'Mic Active',
    micOff: 'Mic Off',
    waitingForQuestion: 'AI is preparing your next question...',
    listening: '🎤 Listening... Speak now',
    clickToSpeak: 'Click the mic button and speak your answer',
    processingAnswer: 'Processing your answer...',
    yourAnswer: 'Your Answer',
    aiQuestion: 'Interviewer',
    feedback: 'Feedback',
    score: 'Score',
    strengths: 'Strengths',
    improvements: 'Areas to Improve',
    followUp: 'Follow-up',
    sessionComplete: '🎉 Interview Complete!',
    sessionSummary: 'Great job! You completed the live interview. Check the AI Coach for more practice.',
    practiceWithCoach: '💬 Practice with AI Coach',
    backToPrep: '← Back to Interview Prep',
    error: 'Something went wrong. Please try again.',
    needSetup: 'Setup Required',
    needSetupDesc: 'Upload your resume and add a job description to start a live interview.',
    webcamError: 'Could not access camera. Please allow camera permission and try again.',
    micError: 'Could not access microphone. Please allow microphone permission.',
    browserSupport: 'Your browser may not support voice recognition. Try Chrome or Edge.',
    permissionDenied: 'Camera or microphone permission denied. Please allow access in your browser settings.',
    analyzingYou: 'AI is observing you...',
    confidenceMeter: 'Confidence',
    engagementMeter: 'Engagement',
    expression: 'Expression',
    bodyLanguage: 'Body Language',
    aiSeesYou: 'AI Vision',
    visionEnabled: 'Vision analysis active',
    visionDisabled: 'Frame analysis paused',
    speakingHint: 'Speak clearly into the mic. The AI is watching your expressions and listening to your answer.',
  },
  hindi: {
    title: 'लाइव इंटरव्यू',
    subtitle: 'AI-संचालित वीडियो इंटरव्यू रियल-टाइम आवाज़ और विज़न के साथ',
    setupTitle: 'अपने इंटरव्यू के लिए तैयार हैं?',
    setupDesc: 'AI आपके वेबकैम और माइक्रोफ़ोन का उपयोग करके लाइव इंटरव्यू लेगा। AI आपको देख सकता है — वह आपके भाव, आत्मविश्वास और बॉडी लैंग्वेज का विश्लेषण करके बेहतर फीडबैक देता है। प्रश्न आपके रिज़्यूमे और जॉब डिस्क्रिप्शन के अनुसार तैयार किए जाएंगे।',
    startInterview: '▶ लाइव इंटरव्यू शुरू करें',
    stopInterview: '⏹ इंटरव्यू समाप्त करें',
    nextQuestion: 'अगला प्रश्न →',
    languageLabel: 'इंटरव्यू की भाषा',
    cameraLabel: 'कैमरा',
    micLabel: 'माइक्रोफ़ोन',
    cameraOn: 'कैमरा चालू',
    cameraOff: 'कैमरा बंद',
    micOn: 'माइक सक्रिय',
    micOff: 'माइक बंद',
    waitingForQuestion: 'AI आपका अगला प्रश्न तैयार कर रहा है...',
    listening: '🎤 सुन रहा हूँ... अब बोलें',
    clickToSpeak: 'माइक बटन दबाएं और अपना जवाब बोलें',
    processingAnswer: 'आपके जवाब का विश्लेषण हो रहा है...',
    yourAnswer: 'आपका जवाब',
    aiQuestion: 'इंटरव्यूअर',
    feedback: 'फीडबैक',
    score: 'स्कोर',
    strengths: 'खूबियाँ',
    improvements: 'सुधार के क्षेत्र',
    followUp: 'फॉलो-अप',
    sessionComplete: '🎉 इंटरव्यू पूरा हुआ!',
    sessionSummary: 'बहुत बढ़िया! आपने लाइव इंटरव्यू पूरा कर लिया। और अभ्यास के लिए AI कोच का उपयोग करें।',
    practiceWithCoach: '💬 AI कोच से अभ्यास करें',
    backToPrep: '← इंटरव्यू तैयारी पर वापस जाएं',
    error: 'कुछ गलत हो गया। कृपया पुनः प्रयास करें।',
    needSetup: 'सेटअप आवश्यक',
    needSetupDesc: 'लाइव इंटरव्यू शुरू करने के लिए अपना रिज़्यूमे अपलोड करें और जॉब डिस्क्रिप्शन जोड़ें।',
    webcamError: 'कैमरा एक्सेस नहीं हो सका। कृपया कैमरा अनुमति दें और पुनः प्रयास करें।',
    micError: 'माइक्रोफ़ोन एक्सेस नहीं हो सका। कृपया माइक्रोफ़ोन अनुमति दें।',
    browserSupport: 'आपका ब्राउज़र वॉइस रिकग्निशन को सपोर्ट नहीं करता। Chrome या Edge का उपयोग करें।',
    permissionDenied: 'कैमरा या माइक्रोफ़ोन की अनुमति अस्वीकृत। कृपया ब्राउज़र सेटिंग्स में अनुमति दें।',
    analyzingYou: 'AI आपको देख रहा है...',
    confidenceMeter: 'आत्मविश्वास',
    engagementMeter: 'जुड़ाव',
    expression: 'भाव',
    bodyLanguage: 'बॉडी लैंग्वेज',
    aiSeesYou: 'AI विज़न',
    visionEnabled: 'विज़न विश्लेषण सक्रिय',
    visionDisabled: 'फ्रेम विश्लेषण बंद',
    speakingHint: 'माइक में स्पष्ट बोलें। AI आपके भाव देख रहा है और आपके जवाब सुन रहा है।',
  },
}

// ─── Speech Recognition Hook ─────────────────────────────────────────────
function useSpeechRecognition(language) {
  const [transcript, setTranscript] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(true)
  const recognitionRef = useRef(null)

  const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition

  useEffect(() => {
    if (!SpeechRecognitionAPI) {
      setSpeechSupported(false)
      return
    }
  }, [SpeechRecognitionAPI])

  const startListening = useCallback(() => {
    if (!SpeechRecognitionAPI) {
      setSpeechSupported(false)
      return
    }

    const recognition = new SpeechRecognitionAPI()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = language === 'hindi' ? 'hi-IN' : 'en-US'

    recognition.onresult = (event) => {
      let finalTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        finalTranscript += event.results[i][0].transcript
      }
      setTranscript(finalTranscript)
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }, [language, SpeechRecognitionAPI])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
  }, [])

  return { transcript, isListening, speechSupported, startListening, stopListening, resetTranscript }
}

// ─── Text-to-Speech ─────────────────────────────────────────────────────
function speakText(text, lang) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang === 'hindi' ? 'hi-IN' : 'en-US'
  utterance.rate = 0.95
  utterance.pitch = 1.05

  const voices = window.speechSynthesis.getVoices()
  const langVoice = voices.find(v => v.lang.startsWith(lang === 'hindi' ? 'hi' : 'en'))
  if (langVoice) utterance.voice = langVoice

  window.speechSynthesis.speak(utterance)
  return utterance
}

function stopSpeaking() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

// ─── Camera Frame Capture Hook ─────────────────────────────────────────
function useFrameCapture(videoRef, enabled, intervalMs = 3000) {
  // Use ref to avoid re-renders on every frame capture
  const lastFrameRef = useRef(null)
  // Only increment nonce to trigger effect when a new frame arrives
  const [nonce, setNonce] = useState(0)
  const intervalRef = useRef(null)
  // Reusable canvas ref for performance
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!enabled || !videoRef.current) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    const capture = () => {
      const video = videoRef.current
      if (!video || !video.videoWidth) return

      let canvas = canvasRef.current
      if (!canvas) {
        canvas = document.createElement('canvas')
        canvas.width = 320
        canvas.height = 240
        canvasRef.current = canvas
      }
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, 320, 240)
      const b64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1]
      lastFrameRef.current = b64
      setNonce(n => n + 1)
    }

    // Capture immediately, then periodically
    capture()
    intervalRef.current = setInterval(capture, intervalMs)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, intervalMs, videoRef])

  return { frame: lastFrameRef.current, nonce, frameRef: lastFrameRef }
}

// ─── Live Interview Page ────────────────────────────────────────────────
function LiveInterviewContent() {
  const { resumeData, jdData, resumeId, sessionId } = useApp()
  const [lang, setLang] = useState('english')
  const navigate = useNavigate()
  const ui = UI[lang]

  // Media
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [cameraStatus, setCameraStatus] = useState('off')
  const [micStatus, setMicStatus] = useState('off')

  // Interview state
  const [phase, setPhase] = useState('setup')
  const [plan, setPlan] = useState(null)
  const [currentRoundIdx, setCurrentRoundIdx] = useState(0)
  const [currentQIdx, setCurrentQIdx] = useState(0)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [evaluation, setEvaluation] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState(null)

  // Vision analysis
  const [visualObservation, setVisualObservation] = useState(null)
  const [visionEnabled, setVisionEnabled] = useState(true)
  const [visionError, setVisionError] = useState(null)
  const inFlightRef = useRef(false)
  const debounceRef = useRef(null)

  // Speech
  const { transcript, isListening, speechSupported, startListening, stopListening, resetTranscript } = useSpeechRecognition(lang)

  // Camera frame capture (returns ref-backed frame to avoid re-renders)
  const frameEnabled = cameraStatus === 'on' && visionEnabled && (phase === 'answering' || phase === 'questioning')
  const { nonce: frameNonce, frameRef } = useFrameCapture(videoRef, frameEnabled, 3000)

  // Send frame for AI vision analysis when a new frame is captured
  useEffect(() => {
    if (!frameNonce || !sessionId || inFlightRef.current) return

    const frame = frameRef.current
    if (!frame) return

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      if (inFlightRef.current) return
      inFlightRef.current = true

      try {
        const token = localStorage.getItem('access_token')
        const res = await fetch('/api/interview/live/analyze-frame', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ session_id: sessionId, frame }),
        })
        if (res.ok) {
          const data = await res.json()
          setVisualObservation(data)
          setVisionError(null)
        } else {
          setVisionError(`Vision API error: ${res.status}`)
        }
      } catch (e) {
        setVisionError('Vision analysis unavailable')
      } finally {
        inFlightRef.current = false
      }
    }, 800)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [frameNonce, sessionId])

  // ── Camera & Mic Setup ─────────────────────────────────────────────────
  const startMedia = async () => {
    setCameraStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: true,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setCameraStatus('on')
      setMicStatus('on')
      return true
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError(ui.permissionDenied)
      } else {
        setError(ui.webcamError)
      }
      setCameraStatus('error')
      return false
    }
  }

  const stopMedia = () => {
    stopSpeaking()
    stopListening()
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraStatus('off')
    setMicStatus('off')
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => stopMedia()
  }, [])

  // ── Start Interview ────────────────────────────────────────────────────
  const handleStartInterview = async () => {
    // First request camera/mic. If denied, stop — don't proceed without media.
    setError(null)
    const mediaOk = await startMedia()
    if (!mediaOk) {
      // Error already set by startMedia. Stay on setup phase so user can retry.
      return
    }

    setPhase('preparing')
    setHistory([])
    setEvaluation(null)
    setVisualObservation(null)
    setVisionError(null)

    try {
      await startSession(sessionId, resumeId, resumeData, jdData, 'Live Interview')

      const res = await autoInterviewPrep(resumeId, resumeData, jdData)
      const interviewPlan = res.data

      if (!interviewPlan?.rounds?.length) {
        throw new Error('No questions generated')
      }

      const allQuestions = []
      interviewPlan.rounds.forEach((round, ri) => {
        round.questions.forEach((q, qi) => {
          allQuestions.push({
            ...q,
            roundName: round.round_name,
            roundIdx: ri,
            qIdx: qi,
          })
        })
      })

      setPlan({ ...interviewPlan, flatQuestions: allQuestions })
      setCurrentRoundIdx(0)
      setCurrentQIdx(0)
      askQuestion(allQuestions[0], 0)
    } catch (e) {
      setError(e.response?.data?.detail || e.message || ui.error)
      setPhase('setup')
      stopMedia()
    }
  }

  // ── Ask Question ───────────────────────────────────────────────────────
  const askQuestion = (question, idx) => {
    setCurrentQuestion(question)
    setCurrentQIdx(idx)
    setEvaluation(null)
    setVisualObservation(null)
    resetTranscript()
    setPhase('questioning')

    const questionText = lang === 'hindi'
      ? `आपसे मेरा अगला सवाल है: ${question.question}`
      : `Here's your next question: ${question.question}`

    speakText(questionText, lang)

    setTimeout(() => {
      if (speechSupported) {
        startListening()
        setPhase('answering')
      } else {
        setPhase('answering')
      }
    }, 2000)
  }

  // ── Submit Answer ──────────────────────────────────────────────────────
  const handleSubmitAnswer = async () => {
    stopListening()
    stopSpeaking()
    const answerText = transcript.trim()

    // Get current frame for vision-enhanced evaluation
    let currentFrame = frameRef.current
    if (!currentFrame && videoRef.current) {
      // Capture one last frame
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      const ctx = canvas.getContext('2d')
      ctx.drawImage(videoRef.current, 0, 0, 320, 240)
      currentFrame = canvas.toDataURL('image/jpeg', 0.6).split(',')[1]
    }

    setPhase('evaluating')

    try {
      const res = await evaluateLiveAnswer(sessionId, currentQuestion.question, answerText || '(No answer given)', lang)
      const feedback = res.data

      // Include the latest visual observation in the feedback
      if (visualObservation) {
        feedback.visual_observation = visualObservation
      }

      setEvaluation(feedback)

      setHistory(prev => [...prev, {
        question: currentQuestion,
        answer: answerText,
        feedback,
      }])

      const feedbackText = lang === 'hindi'
        ? `आपका स्कोर ${feedback.score} में से 100 है। ${feedback.feedback}`
        : `Your score is ${feedback.score} out of 100. ${feedback.feedback}`

      speakText(feedbackText, lang)

      setPhase('evaluating')
    } catch (e) {
      setError(e.response?.data?.detail || ui.error)
      setPhase('answering')
    }
  }

  // ── Next Question ──────────────────────────────────────────────────────
  const handleNextQuestion = () => {
    const flatQuestions = plan?.flatQuestions || []
    const nextIdx = currentQIdx + 1

    if (nextIdx < flatQuestions.length) {
      askQuestion(flatQuestions[nextIdx], nextIdx)
    } else {
      setPhase('complete')
      stopMedia()
      speakText(
        lang === 'hindi'
          ? 'इंटरव्यू पूरा हो गया है। बहुत बढ़िया!'
          : 'The interview is complete. Great job!',
        lang
      )
    }
  }

  // ── End Interview Early ────────────────────────────────────────────────
  const handleEndInterview = () => {
    stopMedia()
    stopListening()
    stopSpeaking()
    setPhase('complete')
  }

  // ── Render ─────────────────────────────────────────────────────────────
  if (!resumeData || !jdData) {
    return (
      <div className="empty-state fade-in">
        <div className="empty-icon">🎥</div>
        <div className="empty-title">{ui.needSetup}</div>
        <div className="empty-desc">{ui.needSetupDesc}</div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          {!resumeData && <button className="btn btn-primary" onClick={() => navigate('/app')}>Upload Resume</button>}
          {!jdData && <button className="btn btn-secondary" onClick={() => navigate('/app')}>Add Job Description</button>}
        </div>
      </div>
    )
  }

  const flatQuestions = plan?.flatQuestions || []
  const totalQuestions = flatQuestions.length
  const progress = totalQuestions > 0 ? Math.round((currentQIdx / totalQuestions) * 100) : 0

  // Confidence/engagement colors
  const confidenceColor = visualObservation?.confidence_level === 'high' ? 'var(--accent-green)'
    : visualObservation?.confidence_level === 'medium' ? 'var(--accent-orange)'
    : visualObservation?.confidence_level === 'low' ? 'var(--accent-red)' : 'var(--text-muted)'

  return (
    <div className="fade-in" style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
            🎥 {ui.title}
            {visualObservation && (
              <span style={{
                fontSize: 12, fontWeight: 600,
                background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.25)',
                borderRadius: 20, padding: '2px 10px', color: '#22d3ee',
              }}>
                👁️ AI Vision
              </span>
            )}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{ui.subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* Language toggle */}
          <div style={{
            display: 'flex', background: 'var(--bg-elevated)', borderRadius: 8, padding: 2,
            border: '1px solid var(--border)', overflow: 'hidden',
          }}>
            <button
              onClick={() => setLang('english')}
              style={{
                padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 600,
                border: 'none', cursor: 'pointer',
                background: lang === 'english' ? 'var(--gradient-brand)' : 'transparent',
                color: lang === 'english' ? 'white' : 'var(--text-secondary)',
                fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
              }}
            >
              🇬🇧 EN
            </button>
            <button
              onClick={() => setLang('hindi')}
              style={{
                padding: '6px 14px', borderRadius: 6, fontSize: 13, fontWeight: 600,
                border: 'none', cursor: 'pointer',
                background: lang === 'hindi' ? 'var(--gradient-brand)' : 'transparent',
                color: lang === 'hindi' ? 'white' : 'var(--text-secondary)',
                fontFamily: 'Inter, sans-serif', transition: 'all 0.2s',
              }}
            >
              🇮🇳 HI
            </button>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/app')}>
            {ui.backToPrep}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ❌ {error}
          <button
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: 'auto', color: '#f87171' }}
            onClick={() => setError(null)}
          >
            ✕
          </button>
        </div>
      )}

      {/* Setup Phase */}
      {phase === 'setup' && (
        <div style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--border)',
          borderRadius: 16, padding: 40, textAlign: 'center',
        }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🎙️</div>
          <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>{ui.setupTitle}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, maxWidth: 560, margin: '0 auto 8px', lineHeight: 1.7 }}>
            {ui.setupDesc}
          </p>
          <div style={{
            display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 24, flexWrap: 'wrap',
            color: 'var(--text-secondary)', fontSize: 13,
          }}>
            <span>📄 {resumeData.name}</span>
            <span>💼 {jdData.job_title}{jdData.company_name ? ` at ${jdData.company_name}` : ''}</span>
            <span>🌐 {lang === 'hindi' ? 'हिंदी' : 'English'}</span>
            <span style={{ color: '#22d3ee' }}>👁️ AI Vision</span>
          </div>
          {!speechSupported && (
            <div className="alert alert-warning" style={{ maxWidth: 480, margin: '0 auto 20px', textAlign: 'left' }}>
              ⚠️ {ui.browserSupport}
            </div>
          )}
          <button className="btn btn-primary btn-lg pulse-glow" onClick={handleStartInterview}>
            {ui.startInterview}
          </button>
        </div>
      )}

      {/* Active Interview */}
      {(phase === 'preparing' || phase === 'questioning' || phase === 'answering' || phase === 'evaluating') && (
        <div>
          {/* Status Bar */}
          <div style={{
            display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16,
            padding: '10px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 12, flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: cameraStatus === 'on' ? 'var(--accent-green)' : 'var(--accent-red)',
              }} />
              <span style={{ fontSize: 12 }}>{cameraStatus === 'on' ? ui.cameraOn : ui.cameraOff}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: isListening ? '#22d3ee' : micStatus === 'on' ? 'var(--accent-green)' : 'var(--accent-red)',
                animation: isListening ? 'pulse-glow 1s infinite' : 'none',
              }} />
              <span style={{ fontSize: 12 }}>{isListening ? ui.micOn : (micStatus === 'on' ? 'Mic Ready' : ui.micOff)}</span>
            </div>
            {/* Vision status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: visionError ? 'var(--accent-orange)' : visionEnabled && cameraStatus === 'on' ? '#22d3ee' : 'var(--text-muted)',
                animation: visionEnabled && frameEnabled && !visionError ? 'pulse-glow 1s infinite' : 'none',
              }} />
              <span style={{ fontSize: 12, color: visionError ? 'var(--accent-orange)' : 'inherit' }}>
                {visionError ? '⚠️ Vision' : visionEnabled ? ui.visionEnabled : ui.visionDisabled}
              </span>
            </div>
            {totalQuestions > 0 && (
              <>
                <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Q {currentQIdx + 1} / {totalQuestions}
                </span>
                <div style={{ flex: 1, maxWidth: 120 }}>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </>
            )}
            <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', color: '#f87171' }} onClick={handleEndInterview}>
              {ui.stopInterview}
            </button>
          </div>

          {/* Main Content Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: phase === 'answering' && visualObservation ? '1fr 1fr 1fr' : '1fr 1fr', gap: 16, marginBottom: 16 }}>
            {/* Webcam Column */}
            <div style={{
              background: '#000', borderRadius: 12, overflow: 'hidden',
              aspectRatio: '4/3', position: 'relative',
              border: cameraStatus === 'on' ? '1px solid var(--border)' : '1px solid var(--border)',
            }}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
              />
              {cameraStatus === 'requesting' && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', background: 'rgba(0,0,0,0.7)',
                }}>
                  <span style={{ color: 'white', fontSize: 14 }}>Requesting camera access...</span>
                </div>
              )}
              {cameraStatus === 'off' && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <span style={{ fontSize: 40 }}>📷</span>
                </div>
              )}
              {cameraStatus === 'error' && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', flexDirection: 'column', gap: 8,
                }}>
                  <span style={{ fontSize: 32 }}>🚫</span>
                  <span style={{ color: 'white', fontSize: 11, textAlign: 'center', padding: '0 16px' }}>
                    {ui.webcamError}
                  </span>
                </div>
              )}
              {/* Lang badge */}
              <div style={{
                position: 'absolute', bottom: 8, left: 8,
                padding: '2px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600,
                background: 'rgba(0,0,0,0.6)', color: 'white',
              }}>
                {lang === 'hindi' ? 'हिंदी' : 'English'}
              </div>
              {/* Listening indicator */}
              {isListening && (
                <div style={{
                  position: 'absolute', top: 8, right: 8, display: 'flex', gap: 3, alignItems: 'center',
                  padding: '3px 8px', borderRadius: 6, background: 'rgba(6,182,212,0.3)',
                }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22d3ee', animation: 'pulse-glow 1s infinite' }} />
                  <span style={{ color: 'white', fontSize: 10 }}>LIVE</span>
                </div>
              )}
            </div>

            {/* AI Vision Analysis Panel (shown during answering) */}
            {phase === 'answering' && visualObservation && (
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column',
                gap: 12,
              }}>
                <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>👁️ {ui.aiSeesYou}</span>
                  <span style={{
                    fontSize: 10, padding: '1px 8px', borderRadius: 10,
                    background: 'rgba(6,182,212,0.15)', color: '#22d3ee',
                  }}>LIVE</span>
                </div>

                {/* Confidence Meter */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    <span>{ui.confidenceMeter}</span>
                    <span style={{ color: confidenceColor, fontWeight: 700 }}>{visualObservation.confidence_level?.toUpperCase()}</span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${visualObservation.confidence_level === 'high' ? 'green' : visualObservation.confidence_level === 'medium' ? 'orange' : 'red'}`}
                      style={{ width: visualObservation.confidence_level === 'high' ? '85%' : visualObservation.confidence_level === 'medium' ? '55%' : '25%' }}
                    />
                  </div>
                </div>

                {/* Engagement Score */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    <span>{ui.engagementMeter}</span>
                    <span style={{ fontWeight: 700, color: visualObservation.engagement_score >= 70 ? 'var(--accent-green)' : visualObservation.engagement_score >= 40 ? 'var(--accent-orange)' : 'var(--accent-red)' }}>
                      {visualObservation.engagement_score}/100
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${visualObservation.engagement_score >= 70 ? 'green' : visualObservation.engagement_score >= 40 ? 'orange' : 'red'}`}
                      style={{ width: `${visualObservation.engagement_score}%` }}
                    />
                  </div>
                </div>

                {/* Expression */}
                <div style={{
                  background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
                  borderRadius: 8, padding: '10px 12px',
                }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#c4b5fd', marginBottom: 4 }}>😐 {ui.expression}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{visualObservation.dominant_expression}</div>
                </div>

                {/* Body Language */}
                <div style={{
                  background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.15)',
                  borderRadius: 8, padding: '10px 12px', flex: 1,
                }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#93c5fd', marginBottom: 4 }}>🧘 {ui.bodyLanguage}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{visualObservation.body_language_notes}</div>
                </div>

                {/* Expression Detail */}
                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  "{visualObservation.expression_detail}"
                </div>

                {/* Toggle */}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setVisionEnabled(!visionEnabled)}
                  style={{ fontSize: 11, alignSelf: 'flex-start' }}
                >
                  {visionEnabled ? '⏸ Pause vision' : '▶ Resume vision'}
                </button>
              </div>
            )}

            {/* Conversation Area */}
            <div style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column',
              maxHeight: 360, overflow: 'hidden',
            }}>
              {/* Preparing */}
              {phase === 'preparing' && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
                  <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent-blue)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                  <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{ui.waitingForQuestion}</div>
                </div>
              )}

              {/* Questioning / Answering / Evaluating */}
              {(phase === 'questioning' || phase === 'answering' || phase === 'evaluating') && currentQuestion && (
                <>
                  {/* AI Question Bubble */}
                  <div style={{
                    padding: '12px 14px', borderRadius: 10, background: 'rgba(59,130,246,0.1)',
                    border: '1px solid rgba(59,130,246,0.2)', marginBottom: 12,
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-blue)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>🧠</span> {ui.aiQuestion}
                      {currentQuestion.roundName && (
                        <span className="badge badge-blue" style={{ fontSize: 9 }}>{currentQuestion.roundName}</span>
                      )}
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.5 }}>
                      {currentQuestion.question}
                    </div>
                    {currentQuestion.why_asked && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                        🤔 {currentQuestion.why_asked}
                      </div>
                    )}
                  </div>

                  {/* Answering Phase */}
                  {phase === 'answering' && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      {isListening ? (
                        <div style={{
                          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                          justifyContent: 'center', gap: 8, padding: 16,
                          background: 'rgba(6,182,212,0.05)', borderRadius: 10,
                          border: '1px solid rgba(6,182,212,0.2)',
                        }}>
                          <div style={{ fontSize: 36, animation: 'pulse-glow 1s infinite' }}>🎤</div>
                          <div style={{ fontSize: 13, color: '#22d3ee', fontWeight: 600 }}>{ui.listening}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginBottom: 4 }}>
                            {ui.speakingHint}
                          </div>
                          {transcript && (
                            <div style={{
                              fontSize: 13, color: 'var(--text-primary)', textAlign: 'center',
                              maxWidth: '100%', wordBreak: 'break-word', lineHeight: 1.5,
                              padding: '8px 12px', background: 'rgba(0,0,0,0.2)', borderRadius: 8,
                            }}>
                              {transcript}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{
                          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                          justifyContent: 'center', gap: 12,
                        }}>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{ui.clickToSpeak}</div>
                          <button
                            className="btn btn-primary btn-lg pulse-glow"
                            onClick={() => startListening()}
                            style={{ fontSize: 14 }}
                          >
                            🎤 Start Speaking
                          </button>
                        </div>
                      )}

                      {/* Manual text input fallback */}
                      {!speechSupported && (
                        <div style={{ marginTop: 8 }}>
                          <textarea
                            style={{
                              width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                              borderRadius: 8, padding: '8px 10px', color: 'var(--text-primary)',
                              fontSize: 13, fontFamily: 'Inter, sans-serif', resize: 'none',
                              outline: 'none', minHeight: 60, boxSizing: 'border-box',
                            }}
                            placeholder={lang === 'hindi' ? 'अपना जवाब यहाँ टाइप करें...' : 'Type your answer here...'}
                            value={transcript}
                            onChange={e => setTranscript(e.target.value)}
                          />
                        </div>
                      )}

                      {transcript.trim() && (
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={handleSubmitAnswer}
                        >
                          {lang === 'hindi' ? '✅ जवाब जमा करें' : '✅ Submit Answer'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Evaluating */}
                  {phase === 'evaluating' && (
                    <div style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', gap: 12,
                    }}>
                      <div style={{ width: 28, height: 28, border: '3px solid var(--border)', borderTopColor: 'var(--accent-purple)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                      <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{ui.processingAnswer}</div>
                    </div>
                  )}

                  {/* Questioning Phase - wait indicator */}
                  {phase === 'questioning' && (
                    <div style={{
                      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', gap: 12,
                    }}>
                      <div style={{ fontSize: 32, animation: 'pulse-glow 1s infinite' }}>🔊</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Question is being read aloud...</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Evaluation Display */}
          {evaluation && (
            <div className="fade-in-up" style={{ marginBottom: 16 }}>
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 12, padding: 18,
              }}>
                <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap' }}>
                  {/* Score */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{
                      width: 56, height: 56, borderRadius: '50%', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 20, fontWeight: 800,
                      background: evaluation.score >= 70 ? 'rgba(16,185,129,0.15)' : evaluation.score >= 40 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                      color: evaluation.score >= 70 ? '#34d399' : evaluation.score >= 40 ? '#fbbf24' : '#f87171',
                    }}>
                      {evaluation.score}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>{ui.score}</div>
                  </div>
                  {/* Feedback */}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>💬 {ui.feedback}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{evaluation.feedback}</div>
                    {/* Strengths */}
                    {evaluation.strengths?.length > 0 && (
                      <div style={{ marginTop: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-green)', marginBottom: 4 }}>✅ {ui.strengths}</div>
                        {evaluation.strengths.map((s, i) => (
                          <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 4, marginBottom: 2 }}>
                            <span>•</span>{s}
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Areas to improve */}
                    {evaluation.areas_to_improve?.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-orange)', marginBottom: 4 }}>🔸 {ui.improvements}</div>
                        {evaluation.areas_to_improve.map((a, i) => (
                          <div key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 4, marginBottom: 2 }}>
                            <span>•</span>{a}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Visual Observation in Evaluation */}
                  {evaluation.visual_observation && (
                    <div style={{
                      background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.2)',
                      borderRadius: 10, padding: 14, minWidth: 200,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#22d3ee', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                        👁️ {ui.aiSeesYou}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{ui.confidenceMeter}:</span>
                          <span style={{ fontWeight: 600, color: confidenceColor }}>
                            {evaluation.visual_observation.confidence_level?.toUpperCase()}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{ui.engagementMeter}:</span>
                          <span style={{ fontWeight: 600 }}>{evaluation.visual_observation.engagement_score}/100</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{ui.expression}:</span> {evaluation.visual_observation.dominant_expression}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Follow-up */}
                {evaluation.follow_up_question && (
                  <div style={{
                    background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
                    borderRadius: 8, padding: '10px 12px', marginBottom: 12,
                  }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#c4b5fd', marginBottom: 4 }}>🔁 {ui.followUp}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{evaluation.follow_up_question}</div>
                  </div>
                )}

                {/* Next Question Button */}
                <button className="btn btn-primary btn-full" onClick={handleNextQuestion}>
                  {ui.nextQuestion}
                </button>
              </div>
            </div>
          )}

          {/* Interview History */}
          {history.length > 0 && (
            <details style={{ marginBottom: 16 }}>
              <summary style={{
                cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)',
                padding: '8px 0', fontWeight: 600,
              }}>
                📋 Interview History ({history.length} questions answered)
              </summary>
              <div style={{ marginTop: 8 }}>
                {history.map((h, i) => (
                  <div key={i} style={{
                    padding: '10px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                    borderRadius: 8, marginBottom: 6,
                  }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Q{i + 1}: {h.question.question}</div>
                    {h.answer && <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>🗣️ {h.answer}</div>}
                    {h.feedback && (
                      <div style={{ fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ color: h.feedback.score >= 70 ? 'var(--accent-green)' : h.feedback.score >= 40 ? 'var(--accent-orange)' : 'var(--accent-red)', fontWeight: 700 }}>
                          Score: {h.feedback.score}
                        </span>
                        {h.feedback.visual_observation && (
                          <span style={{ color: '#22d3ee', fontSize: 11 }}>
                            👁️ {h.feedback.visual_observation.confidence_level}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {/* Complete Phase */}
      {phase === 'complete' && (
        <div style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--border)',
          borderRadius: 16, padding: 48, textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
          <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>{ui.sessionComplete}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, maxWidth: 400, margin: '0 auto 24px', lineHeight: 1.7 }}>
            {ui.sessionSummary}
          </p>
          {/* Summary stats */}
          {history.length > 0 && (
            <div style={{
              display: 'flex', gap: 20, justifyContent: 'center', marginBottom: 24, flexWrap: 'wrap',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-blue)' }}>{history.length}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Questions</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accent-green)' }}>
                  {Math.round(history.reduce((s, h) => s + (h.feedback?.score || 0), 0) / history.length)}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Avg Score</div>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/app')}>
              {ui.practiceWithCoach}
            </button>
            <button className="btn btn-secondary" onClick={() => {
              setPhase('setup'); setPlan(null); setCurrentQuestion(null); setEvaluation(null); setHistory([]); setError(null); setVisualObservation(null); setVisionError(null)
            }}>
              🔄 {lang === 'hindi' ? 'फिर से इंटरव्यू लें' : 'Start New Interview'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Wrapped with Layout ────────────────────────────────────────────────
export default function LiveInterviewPage() {
  return (
    <Layout>
      <LiveInterviewContent />
    </Layout>
  )
}
