import React, { useState } from 'react';
import { X, Send, PhoneCall, MoreVertical, CheckCheck, Sparkles, Mic, AlertTriangle } from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';
import { voiceRecognition, playEmergencySirenAlert } from '../utils/speechEngine';

export default function WhatsAppSimulator({ isOpen, onClose, currentLang = 'English' }) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  const [messages, setMessages] = useState([
    { 
      id: 1, 
      sender: 'bot', 
      text: 'Namaste! 🙏 Welcome to MediAssist WhatsApp Health Helpline.\n\nReply with your symptom (e.g., "Fever for 2 days") or tap one of the quick options below:', 
      time: '10:00 AM' 
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (customText) => {
    const textToSend = customText || input;
    if (!textToSend.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Quick Command Checks
    const lower = textToSend.toLowerCase().trim();
    if (lower === 'vax' || lower === 'vaccine' || lower === 'टीका') {
      setTimeout(() => {
        const botMsg = {
          id: Date.now() + 1,
          sender: 'bot',
          text: '💉 *ICMR National Immunization Schedule:*\n\n• *At Birth:* BCG, OPV-0, Hepatitis B\n• *6 Weeks:* Pentavalent-1, OPV-1, Rotavirus-1, fIPV-1, PCV-1\n• *10 Weeks:* Pentavalent-2, OPV-2, Rotavirus-2\n• *14 Weeks:* Pentavalent-3, OPV-3, Rotavirus-3, PCV-2\n• *9-12 Months:* MR-1 (Measles-Rubella), PCV Booster\n\nAll vaccines are provided *100% free* at your nearest government PHC.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, botMsg]);
        setIsLoading(false);
      }, 500);
      return;
    }

    if (lower === 'phc' || lower === 'clinic' || lower === 'अस्पताल') {
      setTimeout(() => {
        const botMsg = {
          id: Date.now() + 1,
          sender: 'bot',
          text: '🏥 *Nearest Registered Health Facilities:*\n\n1. *Primary Health Centre (PHC) Rampur*\n   📍 2.4 km away | 8 AM - 4 PM\n   📞 +91 98765 43210\n\n2. *Community Health Centre (CHC) Sundarnagar*\n   📍 7.8 km away | Open 24/7\n   📞 +91 98123 45678\n\n🚨 For Free Emergency Ambulance, dial *108*.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, botMsg]);
        setIsLoading(false);
      }, 500);
      return;
    }

    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend, language: currentLang })
      });
      const data = await res.json();

      let replyText = `*[MediAssist Triage Guidance]*\nLevel: ${data.triageLevel}\n\n${data.recommendation}`;
      if (data.triageLevel === 'EMERGENCY') {
        replyText = `🚨 *URGENT EMERGENCY ALERT!*\n\n${data.recommendation}\n\n📞 *Call 108 Emergency Ambulance Immediately.*`;
        playEmergencySirenAlert(2.0);
      }

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: replyText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: '👨‍⚕️ Please consult your nearest Primary Health Center (PHC). Boil drinking water and rest.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      voiceRecognition.stopListening();
      setIsListening(false);
      return;
    }

    voiceRecognition.startListening(
      currentLang,
      (interim) => setInput(interim),
      (final) => {
        setInput(final);
        setIsListening(false);
        setTimeout(() => handleSend(final), 300);
      },
      () => setIsListening(false)
    );
    setIsListening(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      
      {/* Phone Mockup Frame */}
      <div className="w-full max-w-sm bg-slate-900 border-4 border-slate-700 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col h-[650px] relative animate-slide-up">
        
        {/* Notch */}
        <div className="w-32 h-4 bg-slate-800 mx-auto rounded-b-xl flex items-center justify-center">
          <div className="w-12 h-1 bg-slate-700 rounded-full" />
        </div>

        {/* WhatsApp Header */}
        <div className="bg-emerald-800 text-white p-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm shadow">
              🏥
            </div>
            <div>
              <h4 className="font-bold text-sm leading-none">MediAssist AI</h4>
              <span className="text-[10px] text-emerald-200">Official Health Channel • Online</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <a href="tel:108" className="p-1.5 hover:bg-emerald-700 rounded-full text-emerald-100" title="Call 108">
              <PhoneCall className="w-4 h-4 text-emerald-200" />
            </a>
            <button onClick={onClose} className="p-1 hover:bg-emerald-700 rounded-full text-emerald-100 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 bg-[#0b141a] p-3 overflow-y-auto space-y-3 bg-[radial-gradient(#1f2c34_1px,transparent_1px)] [background-size:16px_16px]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg p-2.5 text-xs text-slate-100 whitespace-pre-wrap shadow ${
                  m.sender === 'user' ? 'bg-[#005c4b] rounded-tr-none' : 'bg-[#202c33] rounded-tl-none'
                }`}
              >
                <p className="leading-relaxed">{m.text}</p>
                <div className="flex items-center justify-end gap-1 mt-1 text-[9px] text-slate-400">
                  <span>{m.time}</span>
                  {m.sender === 'user' && <CheckCheck className="w-3 h-3 text-cyan-400" />}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-1.5 text-slate-400 text-xs bg-[#202c33] p-2 rounded-lg max-w-[140px] animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>Typing advice...</span>
            </div>
          )}
        </div>

        {/* Quick Action Chips */}
        <div className="p-2 bg-[#111b21] border-t border-slate-800 flex gap-1.5 overflow-x-auto text-xs">
          <button
            onClick={() => handleSend('Fever and body ache for 2 days')}
            className="whitespace-nowrap bg-[#202c33] hover:bg-[#2a3942] text-slate-200 px-2.5 py-1 rounded-full text-[11px] border border-slate-700 cursor-pointer"
          >
            Fever Query
          </button>
          <button
            onClick={() => handleSend('Severe chest pain and difficulty breathing')}
            className="whitespace-nowrap bg-rose-950/80 hover:bg-rose-900 text-rose-300 px-2.5 py-1 rounded-full text-[11px] border border-rose-800 cursor-pointer"
          >
            🚨 Emergency
          </button>
          <button
            onClick={() => handleSend('VAX')}
            className="whitespace-nowrap bg-[#202c33] hover:bg-[#2a3942] text-slate-200 px-2.5 py-1 rounded-full text-[11px] border border-slate-700 cursor-pointer"
          >
            💉 Vaccines
          </button>
          <button
            onClick={() => handleSend('PHC')}
            className="whitespace-nowrap bg-[#202c33] hover:bg-[#2a3942] text-slate-200 px-2.5 py-1 rounded-full text-[11px] border border-slate-700 cursor-pointer"
          >
            🏥 Find PHC
          </button>
        </div>

        {/* WhatsApp Input Bar */}
        <div className="bg-[#202c33] p-2 flex items-center gap-2 border-t border-slate-700">
          <button
            onClick={handleVoiceInput}
            className={`p-2 rounded-full cursor-pointer transition-all ${
              isListening ? 'bg-rose-600 text-white animate-pulse' : 'text-slate-400 hover:text-white'
            }`}
            title="Speak message"
          >
            <Mic className="w-4 h-4" />
          </button>

          <input
            type="text"
            placeholder={isListening ? 'Listening on WhatsApp...' : 'Type a health message...'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            className="flex-1 bg-[#2a3942] text-white text-xs px-3 py-2 rounded-full focus:outline-none placeholder-slate-400"
          />

          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="bg-[#00a884] hover:bg-[#02906f] p-2 rounded-full text-white cursor-pointer disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
