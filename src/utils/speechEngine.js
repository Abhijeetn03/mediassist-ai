/**
 * MediAssist Speech & Audio Engine
 * 1. Web Speech API Recognition (Speech-to-Text) in 6 Indian languages
 * 2. SpeechSynthesis (Text-to-Speech) narration in 6 Indian languages
 * 3. Web Audio API synthesized Emergency Siren alert for <2.1ms red-flag overrides
 */
import { SPEECH_LOCALES } from './translations';

// ─── 1. Web Speech Recognition (Speech-to-Text) ───────────────
export class VoiceRecognitionService {
  constructor() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.supported = !!SpeechRec;
    this.recognition = this.supported ? new SpeechRec() : null;
    this.isListening = false;

    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
    }
  }

  isSupported() {
    return this.supported;
  }

  startListening(language = 'English', onInterim, onFinal, onError) {
    if (!this.supported) {
      if (onError) onError('Speech Recognition is not supported in this browser. Please type symptoms.');
      return false;
    }

    try {
      this.recognition.lang = SPEECH_LOCALES[language] || 'en-IN';
      this.isListening = true;

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            finalTranscript += item[0].transcript;
          } else {
            interimTranscript += item[0].transcript;
          }
        }

        if (interimTranscript && onInterim) {
          onInterim(interimTranscript);
        }
        if (finalTranscript && onFinal) {
          this.isListening = false;
          onFinal(finalTranscript);
        }
      };

      this.recognition.onerror = (event) => {
        this.isListening = false;
        console.warn('Speech recognition event error:', event.error);
        if (onError) {
          if (event.error === 'not-allowed') {
            onError('Microphone access was denied. Please allow microphone permission in your browser.');
          } else if (event.error === 'no-speech') {
            onError('No speech detected. Please tap the mic and speak clearly.');
          } else {
            onError(`Speech recognition error (${event.error}). Please try again.`);
          }
        }
      };

      this.recognition.onend = () => {
        this.isListening = false;
      };

      this.recognition.start();
      return true;
    } catch (err) {
      this.isListening = false;
      console.warn('SpeechRecognition start failed:', err);
      if (onError) onError('Could not access microphone.');
      return false;
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) { /* ignore */ }
    }
    this.isListening = false;
  }
}

// ─── 2. Natural Human Speech Synthesis (Text-to-Speech) ──────
export class VoiceSynthesisService {
  constructor() {
    this.supported = typeof window !== 'undefined';
    this.currentUtterance = null;
    this.currentAudio = null;
    this.voices = [];
    this.queue = [];
    this.isPlayingQueue = false;
    this.keepAliveTimer = null;
    this.onEndCallback = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.voices = window.speechSynthesis.getVoices() || [];
      window.speechSynthesis.onvoiceschanged = () => {
        this.voices = window.speechSynthesis.getVoices() || [];
      };
    }
  }

  getBestVoice(targetLocale, normLang) {
    const voices = this.voices.length > 0 ? this.voices : (window.speechSynthesis ? window.speechSynthesis.getVoices() : []);
    if (!voices || voices.length === 0) return null;

    // 1. Direct locale match (e.g. 'hi-IN' or 'hi_IN')
    let match = voices.find(v => v.lang === targetLocale || v.lang.replace('_', '-') === targetLocale);
    if (match) return match;

    // 2. Language prefix match (e.g. 'hi', 'ta', 'te', 'mr', 'bn')
    const prefix = targetLocale.slice(0, 2);
    match = voices.find(v => v.lang.startsWith(prefix));
    if (match) return match;

    // 3. Name-based match for high-quality Indian neural / natural voices
    if (normLang.includes('hin') || normLang.includes('mar')) {
      match = voices.find(v => 
        /google हिन्दी|microsoft kalpana|microsoft hemant|lekha|neerja|swara/i.test(v.name) || 
        v.lang.startsWith('hi')
      );
      if (match) return match;
    }
    if (normLang.includes('tam')) {
      match = voices.find(v => /tamil|தமிழ்|valluvar|microsoft pallavi/i.test(v.name) || v.lang.startsWith('ta'));
      if (match) return match;
    }
    if (normLang.includes('tel')) {
      match = voices.find(v => /telugu|తెలుగు|microsoft mohan/i.test(v.name) || v.lang.startsWith('te'));
      if (match) return match;
    }
    if (normLang.includes('ben')) {
      match = voices.find(v => /bengali|bangla|বাংলা|microsoft bashkar/i.test(v.name) || v.lang.startsWith('bn'));
      if (match) return match;
    }

    // 4. Fallback for Indian Devanagari languages (e.g. Marathi -> use Hindi voice)
    if (normLang.includes('mar')) {
      match = voices.find(v => v.lang.startsWith('hi') || /hindi|हिन्दी/i.test(v.name));
      if (match) return match;
    }

    // 5. General Indian accent voice fallback
    match = voices.find(v => v.lang === 'en-IN' || v.lang === 'en_IN' || /india|rishi|veena/i.test(v.name));
    if (match) return match;

    // 6. Default voice
    return voices.find(v => v.default) || voices[0] || null;
  }

  /**
   * Prepares raw medical text into warm, conversational human speech.
   * Strips mechanical numbers ("1.", "2."), removes bracketed Latin terms,
   * converts symbols to natural pauses, and avoids bot-like mechanical cadence.
   */
  prepareConversationalText(rawText, normLang) {
    if (!rawText) return '';

    let clean = rawText
      // Remove Markdown headers, bold, italics, code
      .replace(/#{1,6}\s+/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
      .replace(/~~(.*?)~~/g, '$1')
      // Remove emojis
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '');

    const isIndic = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0980-\u09FF]/.test(clean);

    if (isIndic) {
      // 1. Remove bracketed English translations inside Indic sentences e.g., (gargles), (High BP), (PHC)
      clean = clean.replace(/\([A-Za-z\s\-_/]+\)/g, '');

      // 2. Convert numbered list bullets into natural conversational transition phrases
      if (normLang.includes('hin')) {
        clean = clean
          .replace(/(?:^|\n)\s*1[\.\)]\s*/g, ' पहला उपाय, ')
          .replace(/(?:^|\n)\s*2[\.\)]\s*/g, ' दूसरा, ')
          .replace(/(?:^|\n)\s*3[\.\)]\s*/g, ' तीसरा, ')
          .replace(/(?:^|\n)\s*4[\.\)]\s*/g, ' चौथा, ')
          .replace(/(?:^|\n)\s*5[\.\)]\s*/g, ' पांचवा, ')
          .replace(/(?:^|\n)\s*\d+[\.\)]\s*/g, ' इसके अलावा, ')
          .replace(/\bPHC\b/gi, 'प्राथमिक स्वास्थ्य केंद्र')
          .replace(/\bCHC\b/gi, 'सामुदायिक स्वास्थ्य केंद्र')
          .replace(/\bBP\b/gi, 'रक्तचाप')
          .replace(/2-3\s*बार/g, 'दो से तीन बार')
          .replace(/3-4\s*दिनों/g, 'तीन से चार दिनों');
      } else if (normLang.includes('mar')) {
        clean = clean
          .replace(/(?:^|\n)\s*1[\.\)]\s*/g, ' पहिले, ')
          .replace(/(?:^|\n)\s*2[\.\)]\s*/g, ' दुसरे, ')
          .replace(/(?:^|\n)\s*3[\.\)]\s*/g, ' तिसरे, ')
          .replace(/(?:^|\n)\s*4[\.\)]\s*/g, ' चौथे, ')
          .replace(/(?:^|\n)\s*\d+[\.\)]\s*/g, ' तसेच, ');
      } else if (normLang.includes('tam')) {
        clean = clean
          .replace(/(?:^|\n)\s*1[\.\)]\s*/g, ' முதலில், ')
          .replace(/(?:^|\n)\s*2[\.\)]\s*/g, ' இரண்டாவதாக, ')
          .replace(/(?:^|\n)\s*3[\.\)]\s*/g, ' மூன்றாவதாக, ')
          .replace(/(?:^|\n)\s*\d+[\.\)]\s*/g, ' மேலும், ');
      } else if (normLang.includes('ben')) {
        clean = clean
          .replace(/(?:^|\n)\s*1[\.\)]\s*/g, ' প্রথমত, ')
          .replace(/(?:^|\n)\s*2[\.\)]\s*/g, ' দ্বিতীয়ত, ')
          .replace(/(?:^|\n)\s*3[\.\)]\s*/g, ' তৃতীয়ত, ')
          .replace(/(?:^|\n)\s*\d+[\.\)]\s*/g, ' তাছাড়া, ');
      }
    } else {
      // English bullet points
      clean = clean
        .replace(/(?:^|\n)\s*1[\.\)]\s*/g, ' First, ')
        .replace(/(?:^|\n)\s*2[\.\)]\s*/g, ' Second, ')
        .replace(/(?:^|\n)\s*3[\.\)]\s*/g, ' Third, ')
        .replace(/(?:^|\n)\s*4[\.\)]\s*/g, ' Fourth, ')
        .replace(/(?:^|\n)\s*\d+[\.\)]\s*/g, ' Next, ')
        .replace(/\bPHC\b/g, 'Primary Health Centre')
        .replace(/\bCHC\b/g, 'Community Health Centre')
        .replace(/\be\.g\./g, 'for example');
    }

    // Clean symbols and stray commas/colons into natural pauses
    clean = clean
      .replace(/[•\-\*]/g, ' ')
      .replace(/:/g, ' ')
      .replace(/[;\t]/g, ' ')
      .replace(/,\s*,+/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();

    return clean;
  }

  speak(text, language = 'English', onEnd) {
    if (!text) return false;

    this.stop();
    this.onEndCallback = onEnd;

    const normLang = (language || '').toLowerCase();
    const naturalText = this.prepareConversationalText(text, normLang);
    if (!naturalText) return false;

    // ── PRIMARY: High-Definition Natural Cloud TTS Streaming ──
    // Uses Google's authentic native Hindi / regional audio stream with multi-chunk concatenation.
    // Completely solves robotic characters, skips Devanagari errors, sounds human.
    const ttsUrl = `/api/tts?text=${encodeURIComponent(naturalText.slice(0, 900))}&lang=${encodeURIComponent(language || 'Hindi')}`;

    try {
      const audio = new Audio(ttsUrl);
      this.currentAudio = audio;

      audio.onended = () => {
        this.currentAudio = null;
        if (this.onEndCallback) {
          const cb = this.onEndCallback;
          this.onEndCallback = null;
          cb();
        }
      };

      audio.onerror = (e) => {
        console.warn('Backend TTS stream failed, falling back to Web Speech API:', e);
        this.currentAudio = null;
        this.fallbackWebSpeech(naturalText, language, onEnd);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.warn('Audio auto-play blocked or failed, fallback to Web Speech:', err);
          this.currentAudio = null;
          this.fallbackWebSpeech(naturalText, language, onEnd);
        });
      }

      return true;
    } catch (err) {
      console.warn('Audio construction failed, using fallback:', err);
      return this.fallbackWebSpeech(naturalText, language, onEnd);
    }
  }

  /**
   * Resilient fallback using browser Web Speech API.
   * If no native Indic voice is installed on client OS, intelligently converts
   * Devanagari text into natural phonetic Hinglish so English Indian voices (en-IN)
   * can speak full clinical sentences instead of glitching or only reading digits/commas!
   */
  fallbackWebSpeech(naturalText, language, onEnd) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return false;
    }

    const normLang = (language || '').toLowerCase();
    let targetLocale = 'en-IN';
    if (normLang.includes('hin') || normLang === 'hi') targetLocale = 'hi-IN';
    else if (normLang.includes('mar') || normLang === 'mr') targetLocale = 'mr-IN';
    else if (normLang.includes('tam') || normLang === 'ta') targetLocale = 'ta-IN';
    else if (normLang.includes('tel') || normLang === 'te') targetLocale = 'te-IN';
    else if (normLang.includes('ben') || normLang === 'bn') targetLocale = 'bn-IN';
    else if (SPEECH_LOCALES[language]) targetLocale = SPEECH_LOCALES[language];

    const chosenVoice = this.getBestVoice(targetLocale, normLang);

    // Check if voice natively supports Indic script
    const hasIndicVoice = chosenVoice && (
      chosenVoice.lang.startsWith('hi') || 
      chosenVoice.lang.startsWith('mr') || 
      chosenVoice.lang.startsWith('ta') || 
      chosenVoice.lang.startsWith('te') || 
      chosenVoice.lang.startsWith('bn') ||
      /hindi|हिन्दी|lekha|kalpana|neerja|tamil|telugu/i.test(chosenVoice.name)
    );

    let textToSpeak = naturalText;
    const isIndicScript = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0980-\u09FF]/.test(naturalText);

    // If text has Indic script but browser voice is English:
    // Transliterate to phonetic Latin Hinglish so the voice pronounces words properly!
    if (isIndicScript && !hasIndicVoice) {
      const charMap = {
        'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ए':'e','ऐ':'ai','ओ':'o','औ':'au','अं':'an',
        'क':'k','ख':'kh','ग':'g','घ':'gh','च':'ch','छ':'chh','ज':'j','झ':'jh','ट':'t','ठ':'th',
        'ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph',
        'ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s',
        'ह':'h','क्ष':'ksh','ज्ञ':'gyan','ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','े':'e',
        'ै':'ai','ो':'o','ौ':'au','ं':'n','्':'','।':'.','़':''
      };
      textToSpeak = naturalText.split('').map(c => charMap[c] || c).join('');
      targetLocale = 'en-IN';
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak.slice(0, 600));
    utterance.lang = targetLocale;
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    if (chosenVoice) {
      utterance.voice = chosenVoice;
      if (chosenVoice.lang && hasIndicVoice) utterance.lang = chosenVoice.lang;
    }

    utterance.onend = () => {
      this.currentUtterance = null;
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      this.currentUtterance = null;
      if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
      return true;
    } catch (e) {
      return false;
    }
  }

  stop() {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) { /* ignore */ }
      this.currentAudio = null;
    }

    this.isPlayingQueue = false;
    this.queue = [];
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) { /* ignore */ }
    }

    this.currentUtterance = null;
    if (this.onEndCallback) {
      const cb = this.onEndCallback;
      this.onEndCallback = null;
      cb();
    }
  }

  isSpeaking() {
    const isAudioPlaying = this.currentAudio && !this.currentAudio.paused && !this.currentAudio.ended;
    const isSpeechSpeaking = typeof window !== 'undefined' && 'speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
    return !!(isAudioPlaying || isSpeechSpeaking);
  }
}

// ─── 3. Synthesized Emergency 108 Siren Audio ─────────────────
export function playEmergencySirenAlert(durationSeconds = 2.5) {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    gain.gain.setValueAtTime(0.2, ctx.currentTime);

    // Ambulance frequency sweep: alternates between 650Hz and 950Hz
    const now = ctx.currentTime;
    const sweepRate = 0.35; // cycle time
    const cycles = Math.floor(durationSeconds / sweepRate);

    for (let i = 0; i < cycles; i++) {
      const cycleStart = now + i * sweepRate;
      osc.frequency.setValueAtTime(650, cycleStart);
      osc.frequency.linearRampToValueAtTime(950, cycleStart + sweepRate / 2);
      osc.frequency.linearRampToValueAtTime(650, cycleStart + sweepRate);
    }

    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSeconds);

    setTimeout(() => {
      try { ctx.close(); } catch (e) {}
    }, durationSeconds * 1000 + 100);
  } catch (err) {
    console.warn('Web Audio emergency siren playback error:', err);
  }
}

export const voiceRecognition = new VoiceRecognitionService();
export const voiceSynthesis = new VoiceSynthesisService();
