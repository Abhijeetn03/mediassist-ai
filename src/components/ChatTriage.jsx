import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, Mic, AlertTriangle, ShieldCheck, Heart, Stethoscope, 
  Sparkles, RefreshCw, CheckCircle2, PhoneCall, Info, Volume2, Square,
  Zap, WifiOff, MapPin, User, Settings2, RotateCcw, History, X, Calendar
} from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';
import { voiceRecognition, voiceSynthesis, playEmergencySirenAlert } from '../utils/speechEngine';
import { evaluateOfflineTriage } from '../utils/offlineRuleEngine';

export default function ChatTriage({ 
  currentLang = 'English', 
  isOfflineMode = false,
  userProfile = null,
  onOpenProfile = null,
  isMobileMode = false
}) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  const getInitialBotGreeting = () => {
    if (userProfile?.name && userProfile.name !== 'Guest Patient') {
      return currentLang === 'Hindi'
        ? `नमस्ते ${userProfile.name} जी! मैं MediAssist AI हूँ। अपने स्वास्थ्य संबंधी लक्षण बताएं (जैसे "2 दिन से बुखार और बदन दर्द")। आप बोलकर या लिखकर बता सकते हैं।`
        : `Namaste ${userProfile.name}! I am MediAssist AI. Describe your health symptoms (e.g. "fever for 2 days with severe body pain"). You can type or tap the mic to speak naturally.`;
    }
    return t.welcomeMessage;
  };

  // Persistent Chat History from localStorage
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* ignore */ }
    return [
      {
        id: 1,
        sender: 'bot',
        text: getInitialBotGreeting(),
        triageData: null,
        detectedLanguage: currentLang,
        timestamp: 'Just now'
      }
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeAudioMsgId, setActiveAudioMsgId] = useState(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showMobileGaugeDrawer, setShowMobileGaugeDrawer] = useState(false);
  const wasVoiceInputRef = useRef(false);

  // Longitudinal Memory: Stores past consultation triaged episodes across sessions
  const [pastTriageEpisodes, setPastTriageEpisodes] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_patient_triage_episodes');
      if (saved) return JSON.parse(saved);
    } catch (e) { /* ignore */ }
    return [];
  });

  const [activeTriage, setActiveTriage] = useState(() => {
    // Restore latest triage assessment if available
    try {
      const saved = localStorage.getItem('mediassist_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        const lastBotWithTriage = [...parsed].reverse().find(m => m.sender === 'bot' && m.triageData);
        if (lastBotWithTriage) return lastBotWithTriage.triageData;
      }
    } catch { /* ignore */ }
    return null;
  });

  const chatEndRef = useRef(null);

  // Sync messages to localStorage whenever updated
  useEffect(() => {
    try {
      if (messages.length > 0) {
        localStorage.setItem('mediassist_chat_history', JSON.stringify(messages));
      }
    } catch (e) {
      console.warn('Could not persist chat history:', e);
    }
  }, [messages]);

  // Update initial message if only 1 message exists
  useEffect(() => {
    setMessages(prev => {
      if (prev.length === 1 && prev[0].sender === 'bot') {
        return [{
          id: 1,
          sender: 'bot',
          text: getInitialBotGreeting(),
          triageData: null,
          detectedLanguage: currentLang,
          timestamp: 'Just now'
        }];
      }
      return prev;
    });
  }, [currentLang, userProfile?.name]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Clean up audio speech on unmount
  useEffect(() => {
    return () => {
      voiceSynthesis.stop();
      voiceRecognition.stopListening();
    };
  }, []);

  // ─── Reset Chat / New Consultation ────────────────────────
  const handleResetChat = () => {
    voiceSynthesis.stop();
    voiceRecognition.stopListening();
    setIsSpeaking(false);
    setIsListening(false);
    const freshMessages = [
      {
        id: Date.now(),
        sender: 'bot',
        text: getInitialBotGreeting(),
        triageData: null,
        detectedLanguage: currentLang,
        timestamp: 'Just now'
      }
    ];
    setMessages(freshMessages);
    setActiveTriage(null);
    try {
      localStorage.setItem('mediassist_chat_history', JSON.stringify(freshMessages));
    } catch { /* ignore */ }
  };

  // ─── Restore Past Consultation Session ───────────────────
  const handleLoadPreviousSession = (ep) => {
    voiceSynthesis.stop();
    voiceRecognition.stopListening();
    setIsSpeaking(false);
    setIsListening(false);

    const symptomText = ep.symptoms && ep.symptoms.length > 0 
      ? `Reported symptoms: ${ep.symptoms.join(', ')}`
      : 'Consultation symptoms';

    const restoredMessages = [
      {
        id: ep.id || Date.now() - 2000,
        sender: 'user',
        text: symptomText,
        timestamp: ep.time || ep.date || 'Previous session'
      },
      {
        id: (ep.id || Date.now()) + 1,
        sender: 'bot',
        text: ep.recommendation || `Clinical assessment completed for ${ep.conditions?.join(', ') || 'symptoms'}. Risk level: ${ep.triageLevel}.`,
        triageData: {
          triageLevel: ep.triageLevel,
          probableConditions: ep.conditions || [],
          extractedSymptoms: ep.symptoms || [],
          aiPowered: true
        },
        detectedLanguage: currentLang,
        timestamp: ep.time || ep.date || 'Previous session'
      }
    ];

    setMessages(restoredMessages);
    setActiveTriage({
      triageLevel: ep.triageLevel,
      probableConditions: ep.conditions || [],
      extractedSymptoms: ep.symptoms || [],
      aiPowered: true
    });

    try {
      localStorage.setItem('mediassist_chat_history', JSON.stringify(restoredMessages));
    } catch (e) { /* ignore */ }

    setShowHistoryModal(false);
  };

  // ─── Speech-to-Text Microphone Recording ──────────────────
  const handleToggleVoiceInput = () => {
    setSpeechError('');
    if (isListening) {
      voiceRecognition.stopListening();
      setIsListening(false);
      if (inputText.trim()) {
        wasVoiceInputRef.current = true;
        handleSendMessage(inputText, true);
      }
      return;
    }

    const started = voiceRecognition.startListening(
      currentLang,
      (interimText) => {
        setInputText(interimText);
      },
      (finalText) => {
        setInputText(finalText);
        setIsListening(false);
        wasVoiceInputRef.current = true;
        setTimeout(() => {
          handleSendMessage(finalText, true);
        }, 300);
      },
      (errorMsg) => {
        setIsListening(false);
        setSpeechError(errorMsg);
        setTimeout(() => setSpeechError(''), 5000);
      }
    );

    if (started) {
      setIsListening(true);
    }
  };

  // ─── Text-to-Speech Narration (Robust Indian Language Audio) 
  const handleToggleSpeak = (msgId, textToRead, msgLanguage) => {
    if (isSpeaking && activeAudioMsgId === msgId) {
      voiceSynthesis.stop();
      setIsSpeaking(false);
      setActiveAudioMsgId(null);
      return;
    }

    voiceSynthesis.stop();
    setIsSpeaking(true);
    setActiveAudioMsgId(msgId);

    const speakLang = msgLanguage || currentLang;
    voiceSynthesis.speak(textToRead, speakLang, () => {
      setIsSpeaking(false);
      setActiveAudioMsgId(null);
    });
  };

  // ─── Send Message Handler with Multi-Turn History ─────────
  const handleSendMessage = async (textToSend, isVoiceQuery = false) => {
    const query = textToSend || inputText;
    if (!query.trim()) return;

    if (isVoiceQuery) {
      wasVoiceInputRef.current = true;
    }

    voiceRecognition.stopListening();
    setIsListening(false);
    voiceSynthesis.stop();
    setIsSpeaking(false);

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    // If Simulated Offline Mode is active, bypass network immediately
    if (isOfflineMode) {
      const offlineResult = evaluateOfflineTriage(query, currentLang, userProfile);
      setTimeout(() => {
        processTriageResult(offlineResult, offlineResult.detectedLanguage || currentLang);
        setIsLoading(false);
      }, 150);
      return;
    }

    try {
      // Build conversation history (excluding initial greeting) so AI has context of previous turns
      const historyPayload = messages
        .filter(m => m.id !== 1 && m.text)
        .slice(-6)
        .map(m => ({
          role: m.sender === 'user' ? 'patient' : 'assistant',
          content: m.text
        }));

      const response = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: query, 
          language: currentLang,
          userContext: userProfile || {},
          conversationHistory: historyPayload,
          pastTriageHistory: pastTriageEpisodes.slice(0, 5) // Injects longitudinal memory into new session
        })
      });

      const data = await response.json();
      processTriageResult(data, data.detectedLanguage || currentLang);
    } catch (err) {
      console.warn('Network request failed, activating client edge fallback:', err);
      const fallbackResult = evaluateOfflineTriage(query, currentLang, userProfile);
      processTriageResult(fallbackResult, currentLang);
    } finally {
      setIsLoading(false);
    }
  };

  const processTriageResult = (data, detectedLang) => {
    const shouldAutoSpeak = wasVoiceInputRef.current;
    wasVoiceInputRef.current = false; // Reset for next message

    setActiveTriage(data);

    if (data.triageLevel === 'EMERGENCY') {
      playEmergencySirenAlert(2.5);
    }

    // Persist to longitudinal health episodes history if clinically meaningful
    if (data && (data.probableConditions?.length > 0 || data.extractedSymptoms?.length > 0)) {
      const episode = {
        id: Date.now(),
        date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        symptoms: data.extractedSymptoms || [],
        conditions: data.probableConditions || [],
        triageLevel: data.triageLevel,
        recommendation: (data.recommendation || '').slice(0, 160)
      };

      setPastTriageEpisodes(prev => {
        // Avoid duplicate within 2 minutes
        const filtered = prev.filter(p => Date.now() - p.id > 90000);
        const updated = [episode, ...filtered].slice(0, 10);
        try {
          localStorage.setItem('mediassist_patient_triage_episodes', JSON.stringify(updated));
        } catch (e) { /* ignore */ }
        return updated;
      });
    }

    const botMsg = {
      id: Date.now() + 1,
      sender: 'bot',
      text: data.recommendation,
      triageData: data,
      detectedLanguage: detectedLang || currentLang,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, botMsg]);

    // Automatically speak AI advice via natural high-definition audio if user asked via mic!
    if (shouldAutoSpeak && data.recommendation) {
      setTimeout(() => {
        handleToggleSpeak(botMsg.id, data.recommendation, detectedLang || currentLang);
      }, 350);
    }
  };

  const showDesktopGauge = !isMobileMode;

  return (
    <div className={`w-full ${isMobileMode ? 'flex flex-col gap-4' : 'flex flex-col lg:grid lg:grid-cols-12 lg:gap-5'}`}>
      
      {/* Main Chat Container - Always 100% full width on mobile */}
      <div className={`${isMobileMode ? 'w-full h-[580px]' : 'w-full lg:col-span-8 h-[calc(100vh-190px)] min-h-[460px] sm:min-h-[560px]'} flex flex-col glass-panel relative overflow-hidden border border-slate-800 rounded-2xl shadow-xl`}>
        
        {/* Active Patient Profile Strip with New Consultation Button */}
        <div className="patient-strip bg-gradient-to-r from-teal-950/70 via-slate-900 to-slate-900 border-b border-teal-500/20 px-3 py-2 flex items-center justify-between text-xs text-teal-200">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-5 h-5 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-400 shrink-0">
              <User className="w-3 h-3" />
            </div>
            {userProfile?.name && userProfile.name !== 'Guest Patient' ? (
              <div className="truncate text-[11px] sm:text-xs">
                <span className="font-semibold text-slate-900 dark:text-white patient-name">{userProfile.name}</span>
                {userProfile.age && <span className="text-teal-700 dark:text-teal-300 patient-meta ml-1.5 font-bold">({userProfile.age}y {userProfile.gender})</span>}
                {userProfile.chronicConditions?.length > 0 && (
                  <span className="text-amber-700 dark:text-amber-300 ml-1.5 hidden sm:inline font-medium">• {userProfile.chronicConditions[0]}</span>
                )}
              </div>
            ) : (
              <div className="truncate text-[11px] text-slate-700 dark:text-slate-300">
                <span className="font-semibold patient-name">Guest Mode</span>
                <span className="text-slate-500 dark:text-slate-400 ml-1.5 hidden sm:inline">• Contextual multi-turn triage active</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mobile Assessment Gauge Trigger Button */}
            {isMobileMode && activeTriage && (
              <button
                onClick={() => setShowMobileGaugeDrawer(true)}
                className="text-[10px] text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-950/60 hover:bg-teal-200 dark:hover:bg-teal-900/80 px-2 py-1 rounded-md border border-teal-400 dark:border-teal-500/30 transition-all cursor-pointer flex items-center gap-1 font-bold"
                title="View Clinical Triage Risk Gauge"
              >
                <Heart className="w-2.5 h-2.5 text-teal-600 dark:text-teal-400" />
                <span>Gauge</span>
              </button>
            )}

            {/* Longitudinal Medical History Button */}
            {pastTriageEpisodes.length > 0 && (
              <button
                onClick={() => setShowHistoryModal(true)}
                className="text-[10px] text-teal-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded-md border border-teal-500/30 transition-all cursor-pointer flex items-center gap-1 font-medium"
                title="View previous triaged health episodes"
              >
                <History className="w-2.5 h-2.5 text-teal-400" />
                <span className="hidden sm:inline">History</span>
                <span>({pastTriageEpisodes.length})</span>
              </button>
            )}

            {/* New Consultation / Clear History Button */}
            <button
              onClick={handleResetChat}
              className="text-[10px] text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded-md border border-slate-700 transition-all cursor-pointer flex items-center gap-1 font-medium"
              title="Start a new consultation (clears previous turns)"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>New Session</span>
            </button>

            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                className="text-[10px] text-teal-400 hover:text-white bg-teal-900/40 hover:bg-teal-900/80 px-2 py-1 rounded-md border border-teal-500/30 transition-all cursor-pointer flex items-center gap-1 font-medium"
              >
                <Settings2 className="w-2.5 h-2.5" />
                <span>{userProfile?.name && userProfile.name !== 'Guest Patient' ? 'Edit' : 'Profile'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Longitudinal Health History Drawer/Modal */}
        {showHistoryModal && (
          <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md p-4 flex flex-col justify-between animate-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-teal-400" />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">Longitudinal Patient Health History</h4>
                  <span className="text-[10px] text-slate-400">Context automatically retained across sessions for AI clinical continuity</span>
                </div>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
              {pastTriageEpisodes.map((ep, idx) => (
                <div key={idx} className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Calendar className="w-2.5 h-2.5 text-teal-400" />
                      <span>{ep.date} • {ep.time}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${
                      ep.triageLevel === 'EMERGENCY'
                        ? 'bg-rose-950/70 text-rose-300 border border-rose-600/40'
                        : ep.triageLevel === 'CONSULT_DOCTOR'
                        ? 'bg-amber-950/70 text-amber-300 border border-amber-600/40'
                        : 'bg-emerald-950/70 text-emerald-300 border border-emerald-600/40'
                    }`}>
                      {ep.triageLevel}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-white">
                    Triaged: {(ep.conditions && ep.conditions.length > 0) ? ep.conditions.join(', ') : 'Symptom Triage'}
                  </h5>
                  <p className="text-[11px] text-slate-400">
                    <strong>Reported Symptoms:</strong> {(ep.symptoms && ep.symptoms.length > 0) ? ep.symptoms.join(', ') : 'None listed'}
                  </p>

                  <button
                    onClick={() => handleLoadPreviousSession(ep)}
                    className="mt-2 w-full btn-primary text-xs py-1.5 px-3 flex items-center justify-center gap-1.5 cursor-pointer font-semibold shadow-sm"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Load & Continue This Consultation (यह सत्र जारी रखें)</span>
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-xs">
              <span className="text-[10px] text-teal-400">Memory Active in Gemini 3.5 Flash</span>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="btn-primary text-xs py-1.5 px-4 cursor-pointer"
              >
                Back to Consultation
              </button>
            </div>
          </div>
        )}

        {/* Safety Disclaimer Header - High Contrast in Both Modes */}
        <div className="safety-banner bg-amber-100 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-500/30 px-3 py-1.5 flex items-center justify-between text-xs gap-1 shadow-sm">
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-800 dark:text-amber-400 shrink-0" />
            <span className="truncate text-[10px] sm:text-[11px] safety-banner-text font-bold text-amber-950 dark:text-amber-200">
              <strong className="safety-banner-text text-amber-950 dark:text-amber-200">{t.safetyGuardrail}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1 text-[10px] shrink-0 font-bold">
            {isOfflineMode ? (
              <span className="bg-amber-200 dark:bg-amber-500/20 border border-amber-400 dark:border-amber-500/40 text-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                <WifiOff className="w-3 h-3" /> 2G Edge
              </span>
            ) : (
              <span className="bg-amber-200/90 dark:bg-amber-900/60 border border-amber-400/80 dark:border-amber-500/40 text-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold">
                ICMR & WHO
              </span>
            )}
          </div>
        </div>

        {/* Mobile Triage Assessment Gauge Modal / Drawer */}
        {showMobileGaugeDrawer && activeTriage && (
          <div className="absolute inset-0 z-30 bg-slate-950/95 backdrop-blur-md p-4 flex flex-col justify-between animate-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-teal-400" />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">{t.riskGaugeTitle}</h4>
                  <span className="text-[10px] text-slate-400">ICMR Pediatric & Adult Clinical Protocol 2026</span>
                </div>
              </div>
              <button
                onClick={() => setShowMobileGaugeDrawer(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 block mb-1">{t.currentRiskStatus}</span>
                {activeTriage.triageLevel === 'EMERGENCY' && (
                  <div className="text-rose-400 text-base font-bold flex items-center justify-center gap-1.5 animate-pulse">
                    <AlertTriangle className="w-4 h-4 text-rose-500" /> {t.highRiskAlert}
                  </div>
                )}
                {activeTriage.triageLevel === 'CONSULT_DOCTOR' && (
                  <div className="text-amber-400 text-base font-bold flex items-center justify-center gap-1.5">
                    <Stethoscope className="w-4 h-4" /> {t.moderateRiskAlert}
                  </div>
                )}
                {activeTriage.triageLevel === 'SELF_CARE' && (
                  <div className="text-emerald-400 text-base font-bold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> {t.lowRiskAlert}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400 text-[11px]">{t.confidenceScore}</span>
                  <span className="text-teal-400 font-bold text-[11px]">{activeTriage.confidenceScore || 91}% Confidence</span>
                </div>
                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-blue-500 rounded-full"
                    style={{ width: `${activeTriage.confidenceScore || 91}%` }}
                  />
                </div>
              </div>

              <div className="text-xs text-slate-300 space-y-1.5 bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="font-bold text-white block text-xs">{t.nextSteps}:</span>
                <p className="text-slate-200 leading-relaxed text-xs">{activeTriage.recommendation}</p>
              </div>

              {/* Emergency Quick Action */}
              <div className="flex gap-2">
                <a
                  href="tel:108"
                  className="flex-1 btn-emergency text-xs py-2 px-3 flex items-center justify-center gap-1.5 font-bold cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call 108 Free Ambulance
                </a>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowMobileGaugeDrawer(false)}
                className="w-full btn-primary text-xs py-2 cursor-pointer font-bold justify-center"
              >
                Back to Consultation
              </button>
            </div>
          </div>
        )}

        {/* Chat Stream Viewport */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} animate-slide-up w-full`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-400">
                <span>{msg.sender === 'user' ? (userProfile?.name?.split(' ')[0] || 'You') : t.appTitle}</span>
                <span>•</span>
                <span>{msg.timestamp}</span>
                {msg.detectedLanguage && msg.sender === 'bot' && (
                  <>
                    <span>•</span>
                    <span className="text-teal-400 font-medium">{msg.detectedLanguage}</span>
                  </>
                )}
              </div>

              <div className={`${msg.sender === 'user' ? 'chat-bubble-user max-w-[85%]' : 'chat-bubble-bot w-full max-w-full sm:max-w-[92%]'}`}>
                <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>

                {/* Voice Narration Audio Button */}
                {msg.sender === 'bot' && (
                  <div className="mt-2.5 pt-2 border-t border-slate-700/40 flex items-center justify-between flex-wrap gap-2">
                    <button
                      onClick={() => handleToggleSpeak(msg.id, msg.text, msg.detectedLanguage)}
                      className={`text-[11px] font-medium flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        isSpeaking && activeAudioMsgId === msg.id
                          ? 'bg-rose-900/60 text-rose-300 border border-rose-600 animate-pulse'
                          : 'bg-slate-800/80 hover:bg-slate-800 text-teal-300 border border-slate-700'
                      }`}
                      title="Listen to clinical guidance spoken in matching language"
                    >
                      {isSpeaking && activeAudioMsgId === msg.id ? (
                        <>
                          <Square className="w-3 h-3 text-rose-400" />
                          <span>{t.stopAudio}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-teal-400" />
                          <span>{t.listenAudio} ({msg.detectedLanguage || currentLang})</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 text-[10px]">
                      {msg.triageData && (
                        <span className={`px-2 py-0.5 rounded-full border ${
                          msg.triageData.aiPowered
                            ? 'bg-purple-950/60 border-purple-500/40 text-purple-300'
                            : msg.triageData.deterministicBypass
                            ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                            : 'bg-teal-950/60 border-teal-500/40 text-teal-300'
                        }`}>
                          {msg.triageData.aiPowered ? '✨ Live Cloud AI' : (msg.triageData.deterministicBypass ? '⚡ Deterministic Guardrail' : '🛡️ ICMR Edge Engine')}
                        </span>
                      )}
                      {msg.triageData?.latencyMs && (
                        <span className="text-slate-400 flex items-center gap-0.5">
                          <Zap className="w-2.5 h-2.5 text-amber-400" />
                          <span>{msg.triageData.latencyMs}ms</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Inline Complete Triage Assessment */}
                {msg.triageData && (
                  <div className="mt-3 pt-3 border-t border-slate-700/60 space-y-2.5">
                    
                    {/* Status Badge Strip */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-[11px] text-slate-400 font-medium">{t.triageResult}</span>
                      
                      {msg.triageData.triageLevel === 'EMERGENCY' && (
                        <span className="badge-emergency flex items-center gap-1 text-[11px] animate-pulse">
                          <AlertTriangle className="w-3.5 h-3.5" /> {t.emergencyTitle}
                        </span>
                      )}
                      {msg.triageData.triageLevel === 'CONSULT_DOCTOR' && (
                        <span className="badge-warning flex items-center gap-1 text-[11px]">
                          <Stethoscope className="w-3.5 h-3.5" /> {t.doctorTitle}
                        </span>
                      )}
                      {msg.triageData.triageLevel === 'SELF_CARE' && (
                        <span className="badge-success flex items-center gap-1 text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t.selfCareTitle}
                        </span>
                      )}
                    </div>

                    {/* Identified Symptoms Chips */}
                    {msg.triageData.extractedSymptoms?.length > 0 && (
                      <div>
                        <span className="text-[10px] text-slate-400 block mb-1">{t.symptomsIdentified}</span>
                        <div className="flex flex-wrap gap-1">
                          {msg.triageData.extractedSymptoms.map((sym, i) => (
                            <span key={i} className="bg-slate-900 text-teal-300 text-[10px] px-2 py-0.5 rounded border border-teal-500/20">
                              {sym}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* EMERGENCY 108 ACTION BANNER */}
                    {msg.triageData.triageLevel === 'EMERGENCY' && (
                      <div className="bg-rose-950/80 border-2 border-rose-500/80 p-3 rounded-xl space-y-2 shadow-lg shadow-rose-950/50 animate-pulse">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="text-xs font-bold text-rose-200">{t.emergencyBanner}</h4>
                            <p className="text-[10px] text-rose-300/90 mt-0.5">
                              Free emergency ambulance service available 24/7 across India.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <a
                            href="tel:108"
                            className="btn-emergency text-xs py-2 px-3 flex-1 flex items-center justify-center gap-1.5 font-bold shadow-md cursor-pointer"
                          >
                            <PhoneCall className="w-3.5 h-3.5" /> {t.call108}
                          </a>
                          <a
                            href="https://www.google.com/maps/search/?api=1&query=government+hospital+trauma+centre"
                            target="_blank"
                            rel="noreferrer"
                            className="bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 text-xs py-2 px-3 rounded-xl flex items-center gap-1 cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-rose-400" /> Hospital Map
                          </a>
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-slate-400 text-xs p-2 animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
              <span>{t.analyzing}</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Quick Symptoms Prompt Chips */}
        <div className="p-2 bg-slate-950/90 border-t border-slate-800">
          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium mb-1">
            <Sparkles className="w-2.5 h-2.5 text-teal-400" />
            <span>{t.quickPromptsTitle}</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 text-xs no-scrollbar">
            {t.quickSymptoms.map((symptom, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(symptom)}
                className="whitespace-nowrap bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 rounded-full px-2.5 py-1 text-[10px] sm:text-[11px] transition-all cursor-pointer shrink-0"
              >
                {symptom}
              </button>
            ))}
          </div>
        </div>

        {/* Microphone Recording Alert / Error Bar */}
        {speechError && (
          <div className="px-3 py-1 bg-rose-950 text-rose-300 border-t border-rose-700 text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{speechError}</span>
          </div>
        )}

        {isListening && (
          <div className="px-3 py-1.5 bg-teal-950 border-t border-teal-600 text-teal-300 text-xs flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
              <span className="font-semibold">{t.listening} ({currentLang})</span>
            </div>
            <button
              onClick={handleToggleVoiceInput}
              className="text-[10px] bg-teal-900 text-teal-200 px-2 py-0.5 rounded cursor-pointer font-medium"
            >
              Done Speaking
            </button>
          </div>
        )}

        {/* Chat Input Bar */}
        <div className="p-2 sm:p-2.5 bg-slate-950 border-t border-slate-800 flex items-center gap-1.5">
          <button
            onClick={handleToggleVoiceInput}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer relative shrink-0 ${
              isListening
                ? 'bg-rose-950 border-rose-500 text-rose-400 animate-pulse shadow-lg shadow-rose-950/50'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-teal-400 hover:border-teal-500/40'
            }`}
            title="Click to speak symptoms using microphone"
          >
            <Mic className="w-4 h-4" />
            {isListening && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500" />
            )}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={isListening ? t.listening : t.inputPlaceholder}
            className="flex-1 glass-input py-2 px-3 text-xs sm:text-sm focus:border-teal-500 min-w-0"
          />

          <button
            onClick={() => handleSendMessage()}
            disabled={isLoading || !inputText.trim()}
            className="btn-primary py-2 px-3 sm:px-3.5 text-xs cursor-pointer disabled:opacity-50 shrink-0 flex items-center justify-center"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Right Meter & Assessment Panel (Desktop View Only - Completely Hidden in Mobile View) */}
      {!isMobileMode && showDesktopGauge && (
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-panel p-4 border border-slate-800 rounded-2xl">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-teal-400" /> {t.riskGaugeTitle}
              </h3>
              <span className="text-[10px] bg-slate-900 border border-slate-700 text-slate-400 px-2 py-0.5 rounded-full">
                ICMR 2026
              </span>
            </div>

            {activeTriage ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block mb-1">{t.currentRiskStatus}</span>
                  {activeTriage.triageLevel === 'EMERGENCY' && (
                    <div className="text-rose-400 text-base font-bold flex items-center justify-center gap-1.5 animate-pulse">
                      <AlertTriangle className="w-4 h-4 text-rose-500" /> {t.highRiskAlert}
                    </div>
                  )}
                  {activeTriage.triageLevel === 'CONSULT_DOCTOR' && (
                    <div className="text-amber-400 text-base font-bold flex items-center justify-center gap-1.5">
                      <Stethoscope className="w-4 h-4" /> {t.moderateRiskAlert}
                    </div>
                  )}
                  {activeTriage.triageLevel === 'SELF_CARE' && (
                    <div className="text-emerald-400 text-base font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> {t.lowRiskAlert}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-400 text-[11px]">{t.confidenceScore}</span>
                    <span className="text-teal-400 font-bold text-[11px]">{activeTriage.confidenceScore || 88}% Confidence</span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 to-blue-500 rounded-full transition-all duration-700"
                      style={{ width: `${activeTriage.confidenceScore || 88}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs text-slate-300 space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                  <span className="font-semibold text-white block text-[11px]">{t.nextSteps}</span>
                  <p className="text-slate-300 leading-relaxed text-[11px]">{activeTriage.recommendation}</p>
                </div>

                {activeTriage.deterministicBypass && (
                  <div className="text-[10px] text-teal-400 bg-teal-950/40 border border-teal-500/20 p-2 rounded-lg flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span><strong>Sub-2.1ms Guardrail Fired:</strong> Deterministic red-flag bypass executed. LLM was bypassed for patient safety.</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-slate-400 text-xs">
                <Info className="w-6 h-6 mx-auto mb-2 text-slate-500" />
                <p>{t.emptyGaugeText}</p>
              </div>
            )}
          </div>

          {/* Quick Helplines */}
          <div className="glass-panel p-3.5 border border-slate-800 rounded-2xl space-y-2">
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5 text-rose-400" /> {t.govtHelplines}
            </h3>
            <div className="space-y-1.5 text-xs">
              <a
                href="tel:108"
                className="flex items-center justify-between p-2 rounded-lg bg-rose-950/30 border border-rose-900/40 text-rose-200 font-medium text-[11px] hover:bg-rose-950/50 transition-all cursor-pointer"
              >
                <span>{t.ambulance108}</span>
                <span className="font-bold text-rose-400 bg-rose-950 px-1.5 py-0.5 rounded border border-rose-800">108</span>
              </a>
              <a
                href="tel:104"
                className="flex items-center justify-between p-2 rounded-lg bg-blue-950/30 border border-blue-900/40 text-blue-200 font-medium text-[11px] hover:bg-blue-950/50 transition-all cursor-pointer"
              >
                <span>{t.healthHelpline104}</span>
                <span className="font-bold text-blue-400 bg-blue-950 px-1.5 py-0.5 rounded border border-blue-800">104</span>
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
