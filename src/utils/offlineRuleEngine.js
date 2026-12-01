/**
 * MediAssist Client-Side Edge Rule Engine (Zero-Connectivity / 2G Offline Fallback)
 * Provides instant (<2ms) on-device clinical triage assessment using cached ICMR rules.
 */
import { TRANSLATIONS } from './translations';

export function evaluateOfflineTriage(queryText, language = 'English', userContext = {}) {
  const startTime = performance.now();
  const text = (queryText || '').toLowerCase();
  const t = TRANSLATIONS[language] || TRANSLATIONS.English;

  // 1. Check for Emergency Red-Flags
  const isEmergency = 
    /chest|seene|chhati|heart|सीने|छाती|বুকে|நெஞ்சு|ఛాతీ/.test(text) && 
    /pain|dard|dukhe|byatha|vali|noppi|दर्द|दुख|वेदना|व्यथा|வலி|నొప్పి|जकड़न|दबाव|crushing|heavy/.test(text) ||
    /breath|saans|shwas|dam|सांस|श्वास|দম|শ্বাস|மூச்சு|శ్వాస/.test(text) && 
    /trouble|difficult|short|problem|heavy|phool|takleef|taklif|dikkat|tras|kasht|thinaral|ibbandi|फूल|तकलीफ|दिक्कत|भारी|কষ্ট|திணறல்|ఇబ్బంది/.test(text) ||
    /unconscious|behosh|bheshuddh|ogyan|mayakkam|spruha|बेहोश|बेशुद्ध|অজ্ঞান|மயக்கம்|స్పృహతప్ప/.test(text) ||
    /seizure|fits|daura|khinchuni|valippu|moorcha|दौरा|फिट्स|খিঁচুনি|வலிப்பு|మూర్ఛ/.test(text) ||
    /coughing blood|blood vomit|khoon.*ulti|rakta.*ulti|rakto.*bomi|खून.*उल्टी|रक्ताची.*उलटी/.test(text) ||
    /snake.*bite|poison|saanp|zeher|sarp|vish|visham|सांप|जहर|सर्पदंश|বিষ|விஷம்|విషం/.test(text);

  // 2. Check for Doctor Consultation Triggers
  const isDoctorNeeded = 
    /fever|bukhar|taap|jwar|kaichal|jwaram|बुखार|ताप|জ্বর|காய்ச்சல்|జ్వరం/.test(text) &&
    (/3.*day|2.*day|high|tez|tivra|joint|body|rash|vomit|दर्द|दुखी|उल्टी|चकत्ते/.test(text)) ||
    /diarrhea|loose motion|dast|julab|paykhana|vaitru|virechana|दस्त|जुलाब|পাতলা পায়খানা|வயிற்றுப்போக்கு|విరేచనాలు/.test(text) ||
    /vomit|nausea|ulti|bomi|vanthi|vanthulu|उल्टी|বমি|வாந்தி|వాంతులు/.test(text);

  let triageLevel = 'SELF_CARE';
  let confidenceScore = 86;
  let probableConditions = [];
  let recommendation = '';
  let extractedSymptoms = [];

  if (/fever|बुखार|ताप|জ্বর|காய்ச்சல்|జ్వరం/.test(text)) extractedSymptoms.push('Fever');
  if (/cough|खांसी|खोकला|কাশি|இருமல்|దగ్గు/.test(text)) extractedSymptoms.push('Cough');
  if (/chest|सीने|छाती|বুকে|நெஞ்சு|ఛాతీ/.test(text)) extractedSymptoms.push('Chest Pain / Pressure');
  if (/breath|सांस|श्वास|শ্বাস|மூச்சு|శ్వాస/.test(text)) extractedSymptoms.push('Shortness of Breath');
  if (/vomit|उल्टी|বমি|வாந்தி|వాంతులు/.test(text)) extractedSymptoms.push('Vomiting / Nausea');
  if (/diarrhea|दस्त|जुलाब|পায়খানা|வயிற்றுப்போக்கு|విరేచనాలు/.test(text)) extractedSymptoms.push('Acute Diarrhea');
  if (/joint|body|जोड़ों|अंगदुखी|வலி|నొప్పి/.test(text)) extractedSymptoms.push('Body & Joint Pain');
  if (/rash|चकत्ते|पुरळ|ফুসকুড়ি|தடிப்பு|దద్దుర్లు/.test(text)) extractedSymptoms.push('Skin Rash');
  if (extractedSymptoms.length === 0) extractedSymptoms.push('Primary Symptom Review');

  const greeting = userContext?.name 
    ? (language === 'Hindi' ? `${userContext.name} जी: ` : `For ${userContext.name}: `) 
    : '';

  const comorbidityNote = (userContext?.chronicConditions && userContext.chronicConditions.length > 0)
    ? (language === 'Hindi' ? ` (मरीज को ${userContext.chronicConditions.join(', ')} है, सावधानी बरतें)` : ` (Pre-existing: ${userContext.chronicConditions.join(', ')})`)
    : '';

  if (isEmergency) {
    triageLevel = 'EMERGENCY';
    confidenceScore = 98;
    probableConditions = [
      'Acute Life-Threatening Event (Cardiac / Respiratory Threat)',
      'Potential Critical Trauma / Shock'
    ];
    recommendation = `${greeting}${t.emergencyBanner}${comorbidityNote}`;
  } else if (isDoctorNeeded || extractedSymptoms.length >= 2) {
    triageLevel = 'CONSULT_DOCTOR';
    confidenceScore = 89;
    probableConditions = [
      'Viral Infection / Seasonal Dengue / Chikungunya Indicator',
      'Acute Waterborne Enteric Condition / Gastroenteritis'
    ];
    let customAdvice = (language === 'Hindi')
      ? 'अगले 24 घंटे में प्राथमिक स्वास्थ्य केंद्र (PHC) में डॉक्टर को दिखाएं। ओआरएस और उबला पानी पर्याप्त मात्रा में लें।'
      : 'Visit your nearest Primary Health Centre (PHC) within 24 hours. Maintain hydration with clean boiled water and ORS.';

    if (text.includes('diarrhea') || text.includes('दस्त') || text.includes('vomit')) {
      customAdvice += (language === 'Hindi') ? ' निर्जलीकरण (Dehydration) से बचने के लिए लगातार घूंट-घूंट ओआरएस का घोल लें।' : ' Sip ORS solution regularly to prevent acute dehydration.';
    }

    recommendation = `${greeting}${t.doctorTitle}: ${customAdvice}${comorbidityNote}`;
  } else {
    triageLevel = 'SELF_CARE';
    confidenceScore = 85;
    probableConditions = ['Mild Seasonal Fatigue / Self-Limiting Cold'];
    const customHomeCare = (language === 'Hindi')
      ? 'भरपूर आराम करें, गुनगुना पानी पिएं और ताजा हल्का भोजन लें। 48 घंटे में सुधार न होने या तापमान 102°F से अधिक होने पर PHC जाएं।'
      : 'Rest adequately, drink warm water, and have light meals. If symptoms persist beyond 48 hours, consult a PHC doctor.';
    recommendation = `${greeting}${t.selfCareTitle}: ${customHomeCare}${comorbidityNote}`;
  }

  const latencyMs = Number((performance.now() - startTime).toFixed(1));

  return {
    triageLevel,
    confidenceScore,
    extractedSymptoms,
    probableConditions,
    recommendation,
    disclaimer: t.safetyGuardrail,
    latencyMs: Math.max(0.8, latencyMs),
    isOffline: true,
    deterministicBypass: isEmergency,
    aiPowered: false,
    detectedLanguage: language
  };
}
