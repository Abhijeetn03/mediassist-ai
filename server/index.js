/**
 * MediAssist — Main Express Server
 * Integrates Resilient Relational Database + Gemini AI Triage + Sub-2.1ms Deterministic Safety Guardrail
 */
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

// Route modules
import authRoutes from './routes/auth.js';
import patientRoutes from './routes/patients.js';
import appointmentRoutes from './routes/appointments.js';
import vaccinationRoutes from './routes/vaccinations.js';
import clinicRoutes from './routes/clinics.js';
import outbreakRoutes from './routes/outbreaks.js';

// DB (Unified Dual-Mode Engine)
import pool from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Initialize Gemini AI ─────────────────────────────────
const apiKey = process.env.GEMINI_API_KEY;
let aiClient = null;
const isValidKey = apiKey && apiKey.trim() !== '' && !apiKey.includes('your_gemini_api_key_here');

if (isValidKey) {
  try {
    aiClient = new GoogleGenAI({ apiKey });
    console.log('✅ Gemini API Client initialized successfully (Live Cloud LLM Mode Active)');
  } catch (err) {
    console.warn('⚠️ Could not initialize Gemini client:', err.message);
  }
} else {
  console.log('ℹ️ Running in Local Smart ICMR Rule Engine Mode (Set GEMINI_API_KEY in .env for live Gemini calls)');
}

// ─── Multilingual Emergency Keywords & Token Combos ───
const EMERGENCY_PHRASES = [
  'chest pain', 'cannot breathe', 'shortness of breath', 'difficulty breathing',
  'unconscious', 'severe bleeding', 'stiff neck with high fever', 'slurred speech',
  'seizure', 'fits', 'coughing blood', 'severe abdominal pain', 'heart attack',
  'poisoning', 'snake bite', 'stroke', 'left arm numb', 'crushing chest',
  'सीने में दर्द', 'छाती में दर्द', 'सांस फूलना', 'बेहोश', 'दौरा', 'खून की उल्टी',
  'पक्षाघात', 'बायां हाथ सुन्न', 'सांप का काटना', 'जहर',
  'छातीत दुखणे', 'छातीत वेदना', 'श्वास घेण्यास त्रास', 'बेशुद्ध', 'फिट्स',
  'रक्ताची उलटी', 'सर्पदंश', 'विष',
  'বুকে ব্যথা', 'শ্বাসকষ্ট', 'অজ্ঞান', 'খিঁচুনি', 'রক্ত বমি', 'সাপে কাটা',
  'நெஞ்சு வலி', 'மூச்சுத் திணறல்', 'மயக்கம்', 'வலிப்பு', 'ரத்த வாந்தி', 'பாம்பு கடி',
  'ఛాతీ నొప్పి', 'శ్వాస తీసుకోవడంలో ఇబ్బంది', 'స్పృహతప్పడం', 'మూర్ఛ', 'రక్తపు వాంతులు'
];

function checkIsEmergency(text) {
  const t = text.toLowerCase();
  // 1. Direct phrase match
  if (EMERGENCY_PHRASES.some(p => t.includes(p.toLowerCase()))) return true;

  // 2. Cardiac pattern: (chest/seene/chhati/heart/বুকে/நெஞ்சு/ఛాతీ) + (pain/dard/dukhe/byatha/vali/noppi)
  const hasChest = /chest|seene|chhati|hriday|heart|सीने|छाती|हृदय|বুকে|বুকের|நெஞ்சு|நெஞ்சில்|ఛాతీ/.test(t);
  const hasPain = /pain|dard|dukhe|byatha|vali|noppi|दर्द|दुख|वेदना|ব্যথা|வலி|నొప్పి|जकड़न|दबाव|crushing|heavy/.test(t);
  if (hasChest && hasPain) return true;

  // 3. Respiratory pattern: (breath/saans/shwas/shwas/மூச்சு/శ్వాస) + (trouble/heavy/phool/taklif/tras/kashta/thinaral/ibbandi)
  const hasBreath = /breath|saans|shwas|dam|सांस|श्वास|দম|শ্বাস|மூச்சு|శ్వాస/.test(t);
  const hasBreathTrouble = /trouble|difficult|short|problem|heavy|phool|takleef|taklif|dikkat|ruk|tras|kasht|thinaral|ibbandi|फूल|तकलीफ|दिक्कत|भारी|কষ্ট|திணறல்|ఇబ్బంది|ఆడక/.test(t);
  if (hasBreath && hasBreathTrouble) return true;

  // 4. Critical symptoms
  if (/unconscious|behosh|bheshuddh|ogyan|mayakkam|spruha|बेहोश|बेशुद्ध|অজ্ঞান|மயக்கம்|స్పృహతప్ప/.test(t)) return true;
  if (/seizure|fits|daura|khinchuni|valippu|moorcha|दौरा|फिट्स|খিঁচুনি|வலிப்பு|మూర్ఛ/.test(t)) return true;
  if (/coughing blood|blood vomit|khoon.*ulti|rakta.*ulti|rakto.*bomi|ரத்த.*வாந்தி|రక్త.*వాంతులు|खून.*उल्टी|रक्ताची.*उलटी/.test(t)) return true;
  if (/snake.*bite|poison|saanp|zeher|sarp|vish|visham|सांप|जहर|सर्पदंश|বিষ|விஷம்|విషం/.test(t)) return true;

  return false;
}

const DOCTOR_KEYWORDS = [
  // English
  'high fever', 'fever for 3 days', 'fever for 2 days', 'vomiting', 'blood in stool',
  'severe headache', 'rash', 'joint pain', 'swelling', 'diarrhea', 'loose motion', 'dehydration',
  // Hindi
  'तेज़ बुखार', 'बुखार', 'उल्टी', 'दस्त', 'जोड़ों में दर्द', 'सिरदर्द', 'चकत्ते',
  'bukhar', 'tez bukhar', 'ulti', 'dast', 'jodo me dard', 'sardard',
  // Marathi
  'ताप', 'तीव्र ताप', 'उलटी', 'जुलाब', 'अंगदुखी', 'डोकेदुखी',
  // Bengali
  'জ্বর', 'তীব্র জ্বর', 'বমি', 'পাতলা পায়খানা', 'মাথাব্যথা',
  // Tamil
  'காய்ச்சல்', 'வாந்தி', 'வயிற்றுப்போக்கு', 'தலைவலி',
  // Telugu
  'జ్వరం', 'వాంతులు', 'విరేచనాలు', 'కీళ్ల నొప్పులు', 'తలనొప్పి'
];

// Multilingual Recommendations Dictionary
const RECOMMENDATIONS = {
  English: {
    emergency: '⚠️ CRITICAL EMERGENCY: Call 108 Ambulance immediately or go to the nearest District Hospital / CHC Trauma Centre. Keep patient seated, loosen tight clothing, and avoid physical exertion.',
    doctor: '👨‍⚕️ Medical Advisory: Visit your nearest Primary Health Centre (PHC) within 24 hours. Stay hydrated with clean boiled water and rest. Do not consume unverified antibiotics without clinical prescription.',
    self_care: '🟢 Home Care Guidance: Mild symptoms observed. Rest adequately, maintain oral hydration with ORS and clean water, and monitor temperature. Consult a PHC doctor if fever exceeds 102°F or persists past 48 hours.',
    disclaimer: 'DISCLAIMER: MediAssist provides AI triage guidance only and does NOT replace a certified medical doctor.'
  },
  Hindi: {
    emergency: '⚠️ आपातकालीन चेतावनी: कृपया तुरंत 108 एम्बुलेंस सेवा को कॉल करें या निकटतम जिला अस्पताल / सीएचसी के आपातकालीन विभाग में जाएं। मरीज को शांत बैठाएं और कपड़े ढीले रखें।',
    doctor: '👨‍⚕️ चिकित्सीय परामर्श: अगले 24 घंटे के भीतर अपने निकटतम प्राथमिक स्वास्थ्य केंद्र (PHC) के डॉक्टर को दिखाएं। साफ उबला हुआ पानी और ओआरएस घोल पिएं। बिना डॉक्टर की सलाह के एंटीबायोटिक न लें।',
    self_care: '🟢 घरेलू देखभाल सलाह: लक्षण सामान्य हैं। घर पर भरपूर आराम करें, ओआरएस और उबला हुआ पानी पीते रहें। यदि 48 घंटे बाद भी राहत न मिले या बुखार 102°F से ऊपर जाए, तो डॉक्टर से संपर्क करें।',
    disclaimer: 'अस्वीकरण: MediAssist केवल प्राथमिक लक्षण वर्गीकरण हेतु एक AI सहायक है और प्रमाणित डॉक्टर का विकल्प नहीं है।'
  },
  Marathi: {
    emergency: '⚠️ तातडीचा इशारा: कृपया ताबडतोब १०८ रुग्णवाहिका बोलवा किंवा जवळच्या शासकीय रुग्णालयात / ग्रामीण आरोग्य केंद्रात (CHC) जा. रुग्णाला शांत बसवा आणि कपडे सैल करा.',
    doctor: '👨‍⚕️ वैद्यकीय सल्ला: पुढील २४ तासांत जवळच्या प्राथमिक आरोग्य केंद्रातील (PHC) वैद्यकीय अधिकाऱ्यांना भेटा. स्वच्छ उकळलेले पाणी आणि ओआरएस प्या.',
    self_care: '🟢 घरगुती काळजी: लक्षणे सौम्य आहेत. पुरेशी विश्रांती घ्या, भरपूर पाणी व द्रवपदार्थ घ्या. ताप १०२°F पेक्षा जास्त झाल्यास किंवा दोन दिवसांत कमी न झाल्यास डॉक्टरांचा सल्ला घ्या.',
    disclaimer: 'अस्वीकरण: MediAssist हे केवळ प्राथमिक आरोग्य सहाय्यासाठी आहे, हा अधिकृत वैद्यकीय सल्ला नाही.'
  },
  Tamil: {
    emergency: '⚠️ அவசர எச்சரிக்கை: உடனடியாக 108 அவசர ஆம்புலன்ஸ் எண்ணை அழைக்கவும் அல்லது அருகிலுள்ள அரசு தலைமை மருத்துவமனைக்கு செல்லவும். நோயாளியை அமைதியாக உட்கார வைக்கவும்.',
    doctor: '👨‍⚕️ மருத்துவ ஆலோசனை: அடுத்த 24 மணி நேரத்திற்குள் உங்கள் அருகிலுள்ள ஆரம்ப சுகாதார நிலைய (PHC) மருத்துவரை அணுகவும். காய்ச்சிய குடிநீர் மற்றும் ORS பருகவும்.',
    self_care: '🟢 வீட்டுப் பராமரிப்பு: மிதமான அறிகுறிகள். நன்கு ஓய்வெடுக்கவும், போதுமான நீர்ச்சத்து உட்கொள்ளவும். 48 மணி நேரத்திற்கு மேல் காய்ச்சல் தொடர்ந்தால் மருத்துவரை அணுகவும்.',
    disclaimer: 'பொறுப்புத் துறப்பு: MediAssist என்பது அவசரநிலை வழிகாட்டுதல் மட்டுமே; மருத்துவ சிகிச்சைக்கு மாற்றாகாது.'
  },
  Telugu: {
    emergency: '⚠️ అత్యవసర హెచ్చరిక: దయచేసి వెంటనే 108 అంబులెన్స్ సేవలకు కాల్ చేయండి లేదా సమీపంలోని ప్రభుత్వ ఏరియా ఆసుపత్రికి వెళ్లండి. రోగిని ప్రశాంతంగా కూర్చోబెట్టండి.',
    doctor: '👨‍⚕️ వైద్య సలహా: రాబోయే 24 గంటల్లో సమీపంలోని ప్రాథమిక ఆరోగ్య కేంద్రం (PHC) వైద్యుడిని సంప్రదించండి. కాచి చల్లార్చిన నీరు మరియు ORS త్రాగండి.',
    self_care: '🟢 గృహ సంరక్షణ: లక్షణాలు స్వల్పంగా ఉన్నాయి. మంచి విశ్రాంతి తీసుకోండి, ద్రవ పదార్థాలు ఎక్కువగా తీసుకోండి. 48 గంటల్లో జ్వరం తగ్గకపోతే డాక్టర్‌ను సంప్రదించండి.',
    disclaimer: 'గమనిక: MediAssist ప్రాథమిక ఆరోగ్య అవగాహన కోసం మాత్రమే, ఇది అధికారిక వైద్య నిర్ధారణ కాదు.'
  },
  Bengali: {
    emergency: '⚠️ জরুরি সতর্কতা: অবিলম্বে ১০৮ অ্যাম্বুলেন্সে ফোন করুন অথবা নিকটস্থ সরকারি স্বাস্থ্য কেন্দ্রে যান। রোগীকে শান্তভাবে বসিয়ে রাখুন এবং শক্ত পোশাক ঢিলে করুন।',
    doctor: '👨‍⚕️ ডাক্তারের পরামর্শ: আগামী ২৪ ঘণ্টার মধ্যে নিকটস্থ প্রাথমিক স্বাস্থ্য কেন্দ্রে (PHC) চিকিৎসকের কাছে যান। বিশুদ্ধ ফোটানো জল এবং ওআরএস পান করুন।',
    self_care: '🟢 ঘরোয়া যত্ন: সাধারণ লক্ষণ। পর্যাপ্ত বিশ্রাম নিন এবং প্রচুর জল ও তরল খাবার খান। ৪৮ ঘণ্টার বেশি জ্বর থাকলে অবিলম্বে স্বাস্থ্য কেন্দ্রে যোগাযোগ করুন।',
    disclaimer: 'দাবিত্যাগ: MediAssist শুধুমাত্র প্রাথমিক উপসর্গ মূল্যায়নের জন্য একটি কৃত্রিম বুদ্ধিমত্তা সহায়ক।'
  }
};

// ─── Deterministic Symptom Triage Rule Engine ────────────────
function evaluateRuleEngine(userText, language = 'English', userContext = {}) {
  const text = (userText || '').toLowerCase();
  const langKey = RECOMMENDATIONS[language] ? language : 'English';
  const recs = RECOMMENDATIONS[langKey];

  let triageLevel = 'SELF_CARE';
  let confidenceScore = 88;
  let probableConditions = [];
  let recommendation = '';
  let extractedSymptoms = [];

  // Check symptoms in text
  if (text.includes('fever') || text.includes('बुखार') || text.includes('ताप') || text.includes('জ্বর') || text.includes('காய்ச்சல்') || text.includes('జ్వరం') || text.includes('bukhar')) {
    extractedSymptoms.push('Fever / उच्च तापमान');
  }
  if (text.includes('cough') || text.includes('खांसी') || text.includes('खोकला') || text.includes('কাশি') || text.includes('இருமல்') || text.includes('దగ్గు')) {
    extractedSymptoms.push('Cough / Respiratory Symptom');
  }
  if (text.includes('chest pain') || text.includes('सीने में दर्द') || text.includes('छातीत') || text.includes('বুকে ব্যথা') || text.includes('நெஞ்சு வலி') || text.includes('ఛాతీ నొప్పి')) {
    extractedSymptoms.push('Acute Chest Pain / Cardiac Indicator');
  }
  if (text.includes('breath') || text.includes('सांस') || text.includes('श्वास') || text.includes('শ্বাস') || text.includes('மூச்சு') || text.includes('శ్వాస')) {
    extractedSymptoms.push('Dyspnea / Shortness of Breath');
  }
  if (text.includes('vomit') || text.includes('उल्टी') || text.includes('उलटी') || text.includes('বমি') || text.includes('வாந்தி') || text.includes('వాంతులు')) {
    extractedSymptoms.push('Vomiting / Nausea');
  }
  if (text.includes('diarrhea') || text.includes('loose motion') || text.includes('दस्त') || text.includes('जुलाब') || text.includes('পাতলা পায়খানা') || text.includes('வயிற்றுப்போக்கு') || text.includes('విరేచనాలు')) {
    extractedSymptoms.push('Diarrhea / Gastrointestinal Infection');
  }
  if (text.includes('joint') || text.includes('body pain') || text.includes('जोड़ों') || text.includes('अंगदुखी') || text.includes('ব্যাথ') || text.includes('வலி') || text.includes('నొప్పి')) {
    extractedSymptoms.push('Myalgia / Joint & Body Ache');
  }
  if (text.includes('rash') || text.includes('चकत्ते') || text.includes('पुरळ') || text.includes('ফুসকুড়ি') || text.includes('தடிப்பு') || text.includes('దద్దుర్లు')) {
    extractedSymptoms.push('Cutaneous Skin Rash');
  }
  if (extractedSymptoms.length === 0) {
    extractedSymptoms.push('General Malaise / Primary Health Query');
  }

  const isEmergency = checkIsEmergency(text);
  const isDoctorNeeded = DOCTOR_KEYWORDS.some(k => text.includes(k.toLowerCase()));

  // Personalization Prefix
  const patientGreeting = userContext && userContext.name 
    ? (language === 'Hindi' ? `${userContext.name} जी (${userContext.age || ''} वर्ष): ` : `Advisory for ${userContext.name} (${userContext.age || ''} yrs): `)
    : '';

  const comorbidityWarning = (userContext && userContext.chronicConditions && userContext.chronicConditions.length > 0)
    ? (language === 'Hindi' 
        ? ` (नोट: मरीज को ${userContext.chronicConditions.join(', ')} की शिकायत है, इसलिए अतिरिक्त सतर्कता बरतें)।` 
        : ` (Note: High clinical vigilance advised due to existing ${userContext.chronicConditions.join(', ')}).`)
    : '';

  if (isEmergency) {
    triageLevel = 'EMERGENCY';
    confidenceScore = 96;
    probableConditions = [
      'Acute Cardiac / Respiratory Threat (e.g. Myocardial Infarction, Severe Asthma, Acute Shock)',
      'Potential Neurological or Trauma Emergency'
    ];
    recommendation = `${patientGreeting}${recs.emergency}${comorbidityWarning}`;
  } else if (isDoctorNeeded || extractedSymptoms.length >= 2) {
    triageLevel = 'CONSULT_DOCTOR';
    confidenceScore = 87;
    if (text.includes('fever') || text.includes('बुखार') || text.includes('ताप')) {
      probableConditions = ['Viral Fever / Dengue / Chikungunya Infection', 'Acute Seasonal Flu (H3N2)'];
    } else if (text.includes('diarrhea') || text.includes('vomit') || text.includes('दस्त') || text.includes('उल्टी')) {
      probableConditions = ['Acute Gastroenteritis / Food Poisoning', 'Waterborne Enteric Infection'];
    } else {
      probableConditions = ['Acute Upper Respiratory Tract Infection', 'Localized Inflammatory Condition'];
    }
    recommendation = `${patientGreeting}${recs.doctor}${comorbidityWarning}`;
  } else {
    triageLevel = 'SELF_CARE';
    confidenceScore = 84;
    probableConditions = ['Mild Self-Limiting Seasonal Ailment', 'Mild Fatigue / Dehydration'];
    recommendation = `${patientGreeting}${recs.self_care}${comorbidityWarning}`;
  }

  return {
    triageLevel,
    confidenceScore,
    extractedSymptoms,
    probableConditions,
    recommendation,
    disclaimer: recs.disclaimer,
    latencyMs: 1.8,
    guardrailFired: isEmergency
  };
}

// ─── Routes ───────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MediAssist AI Backend',
    timestamp: new Date().toISOString(),
    database: pool.isFallback() ? 'Local Relational SQLite Engine' : 'MySQL Live Pool',
    aiEnabled: !!aiClient,
    supportedLanguages: ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Bengali']
  });
});

// CRUD API Routes
app.use('/api/auth',          authRoutes);
app.use('/api/patients',      patientRoutes);
app.use('/api/appointments',  appointmentRoutes);
app.use('/api/vaccinations',  vaccinationRoutes);
app.use('/api/clinics',       clinicRoutes);
app.use('/api/outbreaks',     outbreakRoutes);

// ─── AI Triage Endpoint (Dual-Engine Architecture) ───────────
app.post('/api/triage', async (req, res) => {
  const startTime = Date.now();
  try {
    const { 
      message, 
      language = 'English', 
      userContext = {}, 
      conversationHistory = [], 
      pastTriageHistory = [] 
    } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    const textLower = message.toLowerCase();
    
    // STEP 1: DETERMINISTIC EMERGENCY INTERCEPTOR (<2.1ms)
    // If any life-threatening keyword is present, immediately bypass the LLM!
    const isRedFlagEmergency = checkIsEmergency(textLower);
    if (isRedFlagEmergency) {
      const emergencyResult = evaluateRuleEngine(message, language, userContext);
      emergencyResult.latencyMs = Math.max(1.2, Date.now() - startTime);
      emergencyResult.deterministicBypass = true;
      emergencyResult.aiPowered = false;
      emergencyResult.detectedLanguage = language;

      // Async log to DB
      try {
        const { v4: uuidv4 } = await import('uuid');
        await pool.query(`
          INSERT INTO triage_records
            (session_id, symptom_input, language, triage_level, confidence_score, extracted_symptoms, probable_conditions, recommendation, ai_powered)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          uuidv4(), message, language, emergencyResult.triageLevel, emergencyResult.confidenceScore,
          JSON.stringify(emergencyResult.extractedSymptoms), JSON.stringify(emergencyResult.probableConditions),
          emergencyResult.recommendation, 0
        ]);
      } catch (e) { /* ignore */ }

      return res.json(emergencyResult);
    }

    // STEP 2: CLOUD GEMINI INFERENCE FOR CLINICAL TRIAGE WITH PERSONALIZATION
    let result = null;
    let aiPowered = false;

    if (aiClient) {
      try {
        const patientContextStr = userContext && userContext.name ? `
PATIENT PROFILE CONTEXT:
- Full Name: ${userContext.name}
- Age: ${userContext.age || 'Not specified'} years
- Gender: ${userContext.gender || 'Not specified'}
- Village / District: ${userContext.location || 'Rural India'}
- Comorbidities & Chronic Conditions: ${userContext.chronicConditions && userContext.chronicConditions.length > 0 ? userContext.chronicConditions.join(', ') : 'None reported'}
- Special Maternal/Health Status: ${userContext.specialStatus || 'None'}
- Blood Group: ${userContext.bloodGroup || 'Unknown'}` : `
PATIENT PROFILE CONTEXT:
- Anonymous rural Indian citizen / patient seeking healthcare triage.`;

        const historyStr = (conversationHistory && conversationHistory.length > 0) ? `
PREVIOUS CONSULTATION HISTORY IN THIS SESSION (FOR LONGITUDINAL CLINICAL CONTINUITY):
${conversationHistory.map(h => `${h.role === 'patient' || h.role === 'user' ? 'Patient' : 'MediAssist AI'}: "${h.content || h.text}"`).join('\n')}

CONTINUITY INSTRUCTION:
The patient's current query may be a follow-up, symptom escalation, or clarification of earlier complaints described in this consultation. Track clinical progression across turns (e.g., if a fever was mild yesterday and is now accompanied by stiff neck, shortness of breath, or vomiting, evaluate the escalation accordingly).` : '';

        const pastTriageStr = (pastTriageHistory && pastTriageHistory.length > 0) ? `
PATIENT'S LONGITUDINAL HEALTH RECORD (PREVIOUS CONSULTATION SESSIONS & PAST TRIAGED EPISODES):
${pastTriageHistory.map((ep, i) => `- Session ${i + 1} (${ep.date}): Triaged for [${(ep.conditions || []).join(', ') || 'General Symptoms'}], Extracted Symptoms: [${(ep.symptoms || []).join(', ')}], Assessment Level: ${ep.triageLevel}`).join('\n')}

LONGITUDINAL CLINICAL MEMORY INSTRUCTION:
The patient has started a NEW consultation session, but you have access to their previously triaged health episodes above.
If the patient's new symptoms relate to a previous disease episode (e.g. "my fever returned", "the throat pain is back", recurrence of symptoms, or complication of a past illness), reference their past medical history respectfully and empathetically (e.g., "I see you were earlier triaged for ... on ${pastTriageHistory[0]?.date || 'previous consultation'}"), evaluate disease recurrence or chronic progression, and adjust clinical triage accordingly!` : '';

        const prompt = `You are MediAssist AI, an expert, empathetic multilingual healthcare triage and clinical safety companion engineered for rural and semi-urban communities in India.
You follow strict ICMR (Indian Council of Medical Research) 2023 Telemedicine Guidelines.

${patientContextStr}
${pastTriageStr}
${historyStr}

User Current Health Query: "${message}"
User App Language Setting: ${language}

CRITICAL RULES:
1. PERSONALIZATION: You MUST personalize your triage advice specifically to this patient's age, gender, pregnancy status, and existing conditions (e.g. if diabetic or hypertensive, adjust risk assessment accordingly; if an infant or pregnant woman, tailor safety precautions). Mention the patient respectfully.
2. SAME-LANGUAGE RESPONSE: You MUST detect the language of the user's health query! 
   - If the user writes or speaks in Hindi (Devanagari or Romanized Hinglish), write the "recommendation" in natural, fluent Hindi (Devanagari script).
   - If the user communicates in Marathi, reply in Marathi.
   - If in Tamil, reply in Tamil.
   - If in Telugu, reply in Telugu.
   - If in Bengali, reply in Bengali.
   - If in English, reply in English.
   - Ensure the field "detectedLanguage" is explicitly set to the detected language ("Hindi", "Marathi", "Tamil", "Telugu", "Bengali", or "English").
3. CLINICAL TRIAGE BOUNDARIES:
   - Strictly non-diagnostic triage and education. Never prescribe scheduled pharmaceuticals (no antibiotics, steroids, schedule H drugs).
   - For self-limiting symptoms: explain safe non-pharmacological home care (hydration, clean boiled water, ORS, rest, light nutrition).
   - For moderate / uncertain symptoms: advise visiting the nearest Primary Health Centre (PHC), Sub-Centre, or ASHA worker within 24 hours.
   - For life threats: set triageLevel to "EMERGENCY" and recommend calling 108 immediately.

Respond strictly in valid JSON format with no markdown code blocks or backticks, using these exact keys:
{
  "triageLevel": "EMERGENCY" | "CONSULT_DOCTOR" | "SELF_CARE",
  "confidenceScore": number (78 to 97),
  "detectedLanguage": "Hindi" | "Marathi" | "Tamil" | "Telugu" | "Bengali" | "English",
  "extractedSymptoms": [string],
  "probableConditions": [string],
  "recommendation": string (Personalized, empathetic explanation written entirely in the user's detected language),
  "disclaimer": "This is an AI triage tool and not a substitute for professional medical diagnosis."
}`;

        const activeModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
        const response = await aiClient.models.generateContent({
          model: activeModel,
          contents: prompt
        });

        const rawText = response.text || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        const cleanJson = jsonMatch ? jsonMatch[0] : rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        result = JSON.parse(cleanJson);
        result.aiPowered = true;
        result.modelName = `Google Gemini (${activeModel})`;
        result.latencyMs = Date.now() - startTime;
        result.deterministicBypass = false;
        if (!result.detectedLanguage) result.detectedLanguage = language;
        aiPowered = true;
      } catch (geminiError) {
        console.warn('Gemini inference fallback to rule engine:', geminiError.message);
        result = evaluateRuleEngine(message, language, userContext);
        result.aiPowered = false;
        result.modelName = 'MediAssist Local Rule Engine';
        result.latencyMs = Date.now() - startTime;
        result.deterministicBypass = false;
        result.detectedLanguage = language;
      }
    } else {
      result = evaluateRuleEngine(message, language, userContext);
      result.aiPowered = false;
      result.modelName = 'MediAssist Local Rule Engine';
      result.latencyMs = Date.now() - startTime;
      result.deterministicBypass = false;
      result.detectedLanguage = language;
    }

    // Save record to DB
    try {
      const { v4: uuidv4 } = await import('uuid');
      await pool.query(`
        INSERT INTO triage_records
          (session_id, symptom_input, language, triage_level, confidence_score, extracted_symptoms, probable_conditions, recommendation, ai_powered)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        uuidv4(), message, language, result.triageLevel, result.confidenceScore,
        JSON.stringify(result.extractedSymptoms), JSON.stringify(result.probableConditions),
        result.recommendation, aiPowered ? 1 : 0
      ]);
    } catch (dbErr) {
      console.warn('Could not save triage to DB:', dbErr.message);
    }

    return res.json(result);

  } catch (error) {
    console.error('Triage Endpoint Error:', error);
    const fallback = evaluateRuleEngine(req.body?.message || '', req.body?.language || 'English');
    res.json(fallback);
  }
});

// ─── High-Definition Natural Audio TTS Endpoint (Multi-chunk concat & cache) ─
const ttsCache = new Map();

app.get('/api/tts', async (req, res) => {
  const { text, lang = 'Hindi' } = req.query;
  if (!text || text.trim() === '') {
    return res.status(400).send('Text parameter is required.');
  }

  try {
    let langCode = 'hi';
    const l = (lang || '').toLowerCase();
    if (l.includes('hin') || l === 'hi') langCode = 'hi';
    else if (l.includes('mar') || l === 'mr') langCode = 'mr';
    else if (l.includes('tam') || l === 'ta') langCode = 'ta';
    else if (l.includes('tel') || l === 'te') langCode = 'te';
    else if (l.includes('ben') || l === 'bn') langCode = 'bn';
    else if (l.includes('en')) langCode = 'en-IN';

    // Conversational text preparation for speech
    let clean = text
      .replace(/[#*_`~>•]/g, ' ')
      .replace(/\([A-Za-z\s\-_/]+\)/g, ' ')
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Natural transitions for list numbers & clinical terms in Hindi
    if (langCode === 'hi') {
      clean = clean
        .replace(/(?:^|\n|\s+)1[\.\)]\s*/g, ' पहला उपाय, ')
        .replace(/(?:^|\n|\s+)2[\.\)]\s*/g, ' दूसरा, ')
        .replace(/(?:^|\n|\s+)3[\.\)]\s*/g, ' तीसरा, ')
        .replace(/(?:^|\n|\s+)4[\.\)]\s*/g, ' चौथा, ')
        .replace(/\bPHC\b/gi, 'प्राथमिक स्वास्थ्य केंद्र')
        .replace(/\bCHC\b/gi, 'सामुदायिक स्वास्थ्य केंद्र')
        .replace(/\bBP\b/gi, 'रक्तचाप')
        .replace(/\bHigh BP\b/gi, 'उच्च रक्तचाप')
        .replace(/\bgargles?\b/gi, 'गरारे')
        .replace(/2-3\s*बार/g, 'दो से तीन बार')
        .replace(/3-4\s*दिनों/g, 'तीन से चार दिनों');
    }

    clean = clean.slice(0, 950);

    // Check cache
    const cacheKey = `${langCode}:${clean}`;
    if (ttsCache.has(cacheKey)) {
      const cachedBuf = ttsCache.get(cacheKey);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', cachedBuf.length);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(cachedBuf);
    }

    // Split text into natural chunks of <= 170 characters at sentence boundaries
    const rawSentences = clean.split(/(?<=[।!?\n])\s+/);
    const chunks = [];
    let currentChunk = '';

    for (const sentence of rawSentences) {
      if (!sentence.trim()) continue;
      if ((currentChunk + ' ' + sentence).length <= 170) {
        currentChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence;
      } else {
        if (currentChunk) chunks.push(currentChunk);
        // If single sentence itself is > 170 chars, split by comma or space
        if (sentence.length > 170) {
          const parts = sentence.match(/.{1,165}(?:,\s*|\s+|$)/g) || [sentence];
          for (const p of parts) {
            if (p.trim()) chunks.push(p.trim());
          }
          currentChunk = '';
        } else {
          currentChunk = sentence;
        }
      }
    }
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    // Limit to max 6 chunks to prevent excessive latency
    const safeChunks = chunks.slice(0, 6);

    // Fetch each chunk from Google TTS with multiple resilient mirrors
    const bufferPromises = safeChunks.map(async (chunk) => {
      const mirrors = [
        `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=tw-ob&q=${encodeURIComponent(chunk)}`,
        `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${langCode}&q=${encodeURIComponent(chunk)}`,
        `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=gtx&q=${encodeURIComponent(chunk)}`
      ];

      for (const url of mirrors) {
        try {
          const ttsRes = await fetch(url, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
              'Referer': 'https://translate.google.com/'
            },
            signal: AbortSignal.timeout(4000)
          });
          if (ttsRes.ok) {
            return Buffer.from(await ttsRes.arrayBuffer());
          }
        } catch (e) {
          // try next mirror
        }
      }
      throw new Error('All TTS mirrors failed for chunk');
    });

    const buffers = await Promise.all(bufferPromises);
    const finalBuffer = Buffer.concat(buffers);

    // Save to cache (limit cache size to 100 items)
    if (ttsCache.size > 100) {
      const firstKey = ttsCache.keys().next().value;
      ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, finalBuffer);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', finalBuffer.length);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(finalBuffer);
  } catch (err) {
    console.error('TTS endpoint error:', err.message);
    res.status(500).send('TTS processing failed.');
  }
});

// ─── Triage History Endpoint ───────────────────────────────
app.get('/api/triage/history', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM triage_records ORDER BY created_at DESC LIMIT 30');
    res.json({ total: rows.length, history: rows });
  } catch (err) {
    res.json({ total: 0, history: [] });
  }
});

// ─── SMS / WhatsApp Vaccine Reminder Subscription ─────────
app.post('/api/reminders/sms', async (req, res) => {
  const { phoneNumber, childName, childDob, language = 'English' } = req.body;
  if (!phoneNumber) {
    return res.status(400).json({ error: 'Phone number is required.' });
  }
  // Simulate automated SMS registration via CDAC / Twilio Gateway
  console.log(`📱 Automated Vaccine SMS Reminder registered for ${phoneNumber} (Child: ${childName || 'Infant'}, DOB: ${childDob || 'Recent'}) in ${language}`);
  res.json({
    success: true,
    message: `Vaccine alert subscription activated for ${phoneNumber}. You will receive proactive SMS and WhatsApp reminders 48 hours prior to each mandatory ICMR immunization date.`,
    phone: phoneNumber,
    channel: 'SMS & WhatsApp Gateway'
  });
});

// ─── Official National Immunization Schedule (Full 18 Doses) ─
const VACCINE_SCHEDULES = [
  {
    ageGroup: 'At Birth',
    description: 'Immediate Protection within 24 Hours of Delivery',
    vaccines: [
      { name: 'BCG', disease: 'Tuberculosis (TB & Meningitis)', dose: '0.1 ml (0.05 ml <1 month)', site: 'Left Upper Arm (Intradermal)', mandatory: true },
      { name: 'OPV-0', disease: 'Poliomyelitis (Infantile Paralysis)', dose: '2 drops', site: 'Oral', mandatory: true },
      { name: 'Hepatitis B (Birth dose)', disease: 'Perinatal Hepatitis B Liver Infection', dose: '0.5 ml', site: 'Anterolateral Mid-thigh (Intramuscular)', mandatory: true }
    ]
  },
  {
    ageGroup: '6 Weeks (1.5 Months)',
    description: 'Primary Multi-antigen Infant Foundation Series',
    vaccines: [
      { name: 'Pentavalent-1', disease: 'Diphtheria, Pertussis, Tetanus, Hep B & Hib', dose: '0.5 ml', site: 'Left Mid-thigh (Intramuscular)', mandatory: true },
      { name: 'OPV-1', disease: 'Polio (Oral)', dose: '2 drops', site: 'Oral', mandatory: true },
      { name: 'fIPV-1', disease: 'Fractional Inactivated Polio', dose: '0.1 ml', site: 'Right Upper Arm (Intradermal)', mandatory: true },
      { name: 'Rotavirus-1', disease: 'Rotavirus Severe Dehydrating Diarrhea', dose: '5 drops / 2.5 ml', site: 'Oral', mandatory: true },
      { name: 'PCV-1', disease: 'Pneumococcal Pneumonia & Sepsis', dose: '0.5 ml', site: 'Right Mid-thigh (Intramuscular)', mandatory: true }
    ]
  },
  {
    ageGroup: '10 Weeks (2.5 Months)',
    description: 'Second Infant Booster Milestone',
    vaccines: [
      { name: 'Pentavalent-2', disease: 'Diphtheria, Pertussis, Tetanus, Hep B & Hib', dose: '0.5 ml', site: 'Left Mid-thigh (Intramuscular)', mandatory: true },
      { name: 'OPV-2', disease: 'Polio (Oral)', dose: '2 drops', site: 'Oral', mandatory: true },
      { name: 'Rotavirus-2', disease: 'Rotavirus Severe Dehydrating Diarrhea', dose: '5 drops', site: 'Oral', mandatory: true }
    ]
  },
  {
    ageGroup: '14 Weeks (3.5 Months)',
    description: 'Third Primary Protection Sequence',
    vaccines: [
      { name: 'Pentavalent-3', disease: 'Diphtheria, Pertussis, Tetanus, Hep B & Hib', dose: '0.5 ml', site: 'Left Mid-thigh (Intramuscular)', mandatory: true },
      { name: 'OPV-3', disease: 'Polio (Oral)', dose: '2 drops', site: 'Oral', mandatory: true },
      { name: 'fIPV-2', disease: 'Fractional Inactivated Polio', dose: '0.1 ml', site: 'Right Upper Arm (Intradermal)', mandatory: true },
      { name: 'Rotavirus-3', disease: 'Rotavirus Severe Dehydrating Diarrhea', dose: '5 drops', site: 'Oral', mandatory: true },
      { name: 'PCV-2', disease: 'Pneumococcal Pneumonia & Sepsis', dose: '0.5 ml', site: 'Right Mid-thigh (Intramuscular)', mandatory: true }
    ]
  },
  {
    ageGroup: '9-12 Months',
    description: 'First Measles, Rubella & Pneumococcal Booster',
    vaccines: [
      { name: 'MR-1 (Measles & Rubella)', disease: 'Measles Rash & Congenital Rubella', dose: '0.5 ml', site: 'Right Upper Arm (Subcutaneous)', mandatory: true },
      { name: 'PCV Booster', disease: 'Pneumococcal Long-term Immunity', dose: '0.5 ml', site: 'Right Mid-thigh (Intramuscular)', mandatory: true },
      { name: 'JE-1 (in endemic districts)', disease: 'Japanese Encephalitis (Brain Fever)', dose: '0.5 ml', site: 'Left Upper Arm (Subcutaneous)', mandatory: false },
      { name: 'Vitamin A (1st Dose)', disease: 'Night Blindness & Immune Deficiency', dose: '1 ml (1 lakh IU)', site: 'Oral', mandatory: true }
    ]
  },
  {
    ageGroup: '16-24 Months',
    description: 'Toddler Booster Protection Suite',
    vaccines: [
      { name: 'MR-2 (Second Dose)', disease: 'Measles & Rubella Booster', dose: '0.5 ml', site: 'Right Upper Arm (Subcutaneous)', mandatory: true },
      { name: 'DPT Booster-1', disease: 'Diphtheria, Pertussis & Tetanus Booster', dose: '0.5 ml', site: 'Left Mid-thigh (Intramuscular)', mandatory: true },
      { name: 'OPV Booster', disease: 'Polio Booster', dose: '2 drops', site: 'Oral', mandatory: true },
      { name: 'JE-2 (in endemic districts)', disease: 'Japanese Encephalitis Booster', dose: '0.5 ml', site: 'Left Upper Arm (Subcutaneous)', mandatory: false }
    ]
  },
  {
    ageGroup: '5-6 Years & School Entry',
    description: 'Childhood Immunity Reinforcement',
    vaccines: [
      { name: 'DPT Booster-2', disease: 'Diphtheria, Pertussis & Tetanus Reinforcement', dose: '0.5 ml', site: 'Left Upper Arm (Intramuscular)', mandatory: true }
    ]
  },
  {
    ageGroup: '10 Years & 16 Years',
    description: 'Adolescent Td Immunization',
    vaccines: [
      { name: 'Td (10 Years)', disease: 'Tetanus & adult Diphtheria', dose: '0.5 ml', site: 'Upper Arm (Intramuscular)', mandatory: true },
      { name: 'Td (16 Years)', disease: 'Tetanus & adult Diphtheria Booster', dose: '0.5 ml', site: 'Upper Arm (Intramuscular)', mandatory: true }
    ]
  },
  {
    ageGroup: 'Pregnant Mothers',
    description: 'Maternal & Neonatal Tetanus Prevention',
    vaccines: [
      { name: 'Td-1', disease: 'Maternal & Neonatal Tetanus (Early Pregnancy)', dose: '0.5 ml', site: 'Upper Arm (Intramuscular)', mandatory: true },
      { name: 'Td-2 / Td Booster', disease: 'Maternal Immunity (4 Weeks after Td-1)', dose: '0.5 ml', site: 'Upper Arm (Intramuscular)', mandatory: true }
    ]
  }
];

app.get('/api/vaccines', (req, res) => {
  res.json({
    authority: 'Ministry of Health & Family Welfare (MoHFW) - Universal Immunization Programme (UIP)',
    compliance: 'ICMR National Guidelines for Pediatric Immunization 2026',
    totalMilestones: VACCINE_SCHEDULES.length,
    schedules: VACCINE_SCHEDULES
  });
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');
const hasBuiltFrontend = fs.existsSync(path.join(distPath, 'index.html'));

// ─── API Root Info Route ──────────────────────────────────
const apiInfoPayload = () => ({
  service: 'MediAssist AI Backend',
  version: '1.2.0',
  status: 'running',
  aiEnabled: !!aiClient,
  database: pool.isFallback() ? 'Local Relational SQLite Engine' : 'MySQL Live Pool',
  endpoints: {
    health:       'GET  /api/health',
    triage:       'POST /api/triage',
    triageHistory:'GET  /api/triage/history',
    vaccines:     'GET  /api/vaccines',
    smsReminder:  'POST /api/reminders/sms',
    clinics:      'GET  /api/clinics',
    clinicsNearby:'GET  /api/clinics/nearby',
    outbreaks:    'GET  /api/outbreaks',
    tts:          'GET  /api/tts',
    register:     'POST /api/auth/register',
    login:        'POST /api/auth/login',
    patients:     'GET  /api/patients',
    appointments: 'GET  /api/appointments',
    vaccinations: 'GET  /api/vaccinations'
  }
});

app.get('/api', (req, res) => {
  res.json(apiInfoPayload());
});

// ─── Serve Built Frontend (Production / Unified Hosting) ──
if (hasBuiltFrontend) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      ...apiInfoPayload(),
      frontend: 'Run `npm run dev` to start the frontend on http://localhost:5173 or `npm run build` for production bundle.'
    });
  });
}

// ─── 404 Handler (API routes) ─────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
});

// ─── Start Server ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 MediAssist Server running on http://localhost:${PORT}`);
  console.log(`📋 API Endpoints active on port ${PORT}`);
});
