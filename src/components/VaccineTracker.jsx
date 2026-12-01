import React, { useState, useEffect } from 'react';
import { 
  Syringe, ShieldCheck, Bell, CheckCircle, Calendar, Info, 
  Baby, AlertCircle, Clock, Check, Sparkles, Filter, Phone,
  ClipboardList, CheckCircle2, RotateCcw, Plus, Award, ChevronRight,
  User, Edit3, X, HelpCircle
} from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';

// Standard 18 Universal Immunization Programme (UIP) doses recommended by MoHFW & ICMR
const STANDARD_UIP_DOSES = [
  { id: 'vax-1', milestone: 'At Birth', ageWeeks: 0, name: 'BCG', disease: 'Tuberculosis (TB)', route: 'Intradermal' },
  { id: 'vax-2', milestone: 'At Birth', ageWeeks: 0, name: 'OPV-0', disease: 'Poliomyelitis (Infantile Paralysis)', route: 'Oral Drops' },
  { id: 'vax-3', milestone: 'At Birth', ageWeeks: 0, name: 'Hepatitis B (Birth Dose)', disease: 'Hepatitis B Liver Infection', route: 'Intramuscular' },
  { id: 'vax-4', milestone: '6 Weeks (1.5 Months)', ageWeeks: 6, name: 'Pentavalent-1', disease: 'Diphtheria, Pertussis, Tetanus, Hep B, Hib', route: 'Intramuscular' },
  { id: 'vax-5', milestone: '6 Weeks (1.5 Months)', ageWeeks: 6, name: 'OPV-1', disease: 'Polio Oral Drops', route: 'Oral Drops' },
  { id: 'vax-6', milestone: '6 Weeks (1.5 Months)', ageWeeks: 6, name: 'fIPV-1', disease: 'Fractional Inactivated Polio', route: 'Intradermal' },
  { id: 'vax-7', milestone: '6 Weeks (1.5 Months)', ageWeeks: 6, name: 'Rotavirus-1', disease: 'Rotavirus Diarrhea', route: 'Oral Drops' },
  { id: 'vax-8', milestone: '6 Weeks (1.5 Months)', ageWeeks: 6, name: 'PCV-1', disease: 'Pneumococcal Pneumonia & Meningitis', route: 'Intramuscular' },
  { id: 'vax-9', milestone: '10 Weeks (2.5 Months)', ageWeeks: 10, name: 'Pentavalent-2', disease: 'DPT, Hep B, Hib 2nd Dose', route: 'Intramuscular' },
  { id: 'vax-10', milestone: '10 Weeks (2.5 Months)', ageWeeks: 10, name: 'OPV-2', disease: 'Polio Oral Drops', route: 'Oral Drops' },
  { id: 'vax-11', milestone: '10 Weeks (2.5 Months)', ageWeeks: 10, name: 'Rotavirus-2', disease: 'Severe Infant Diarrhea', route: 'Oral Drops' },
  { id: 'vax-12', milestone: '14 Weeks (3.5 Months)', ageWeeks: 14, name: 'Pentavalent-3', disease: 'DPT, Hep B, Hib 3rd Dose', route: 'Intramuscular' },
  { id: 'vax-13', milestone: '14 Weeks (3.5 Months)', ageWeeks: 14, name: 'OPV-3', disease: 'Polio Oral Drops', route: 'Oral Drops' },
  { id: 'vax-14', milestone: '14 Weeks (3.5 Months)', ageWeeks: 14, name: 'fIPV-2', disease: 'Fractional IPV 2nd Dose', route: 'Intradermal' },
  { id: 'vax-15', milestone: '14 Weeks (3.5 Months)', ageWeeks: 14, name: 'Rotavirus-3', disease: 'Rotavirus Protection', route: 'Oral Drops' },
  { id: 'vax-16', milestone: '14 Weeks (3.5 Months)', ageWeeks: 14, name: 'PCV-2', disease: 'Pneumococcal 2nd Dose', route: 'Intramuscular' },
  { id: 'vax-17', milestone: '9-12 Months', ageWeeks: 39, name: 'MR-1 (Measles & Rubella)', disease: 'Measles and Congenital Rubella', route: 'Subcutaneous' },
  { id: 'vax-18', milestone: '9-12 Months', ageWeeks: 39, name: 'PCV Booster', disease: 'Pneumonia Booster', route: 'Intramuscular' },
  { id: 'vax-19', milestone: '9-12 Months', ageWeeks: 39, name: 'Vitamin A (1st Dose)', disease: 'Night Blindness & Immune Boost', route: 'Oral Liquid' },
  { id: 'vax-20', milestone: '16-24 Months', ageWeeks: 70, name: 'MR-2', disease: 'Measles Rubella 2nd Dose', route: 'Subcutaneous' },
  { id: 'vax-21', milestone: '16-24 Months', ageWeeks: 70, name: 'DPT Booster-1', disease: 'Triple Antigen Booster', route: 'Intramuscular' },
  { id: 'vax-22', milestone: '16-24 Months', ageWeeks: 70, name: 'OPV Booster', disease: 'Polio Immunity Reinforcement', route: 'Oral Drops' },
  { id: 'vax-23', milestone: '5-6 Years', ageWeeks: 260, name: 'DPT Booster-2', disease: 'School Entry Diphtheria Tetanus', route: 'Intramuscular' }
];

export default function VaccineTracker({ currentLang = 'English', isMobileMode = false }) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  // Active View Tab: 'track' | 'calc' | 'catalog'
  const [activeTab, setActiveTab] = useState('track');

  const [schedules, setSchedules] = useState([]);
  const [selectedAge, setSelectedAge] = useState('All');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [reminderStatus, setReminderStatus] = useState(null);

  // ── Child Status & Profile (No prefilled data, asked directly from user) ──
  const [hasChild, setHasChild] = useState(() => {
    return localStorage.getItem('mediassist_has_child') || null; // 'yes' | 'no' | null
  });

  const [childProfile, setChildProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_child_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) { /* ignore */ }
    return null;
  });

  const [isEditingChild, setIsEditingChild] = useState(false);

  // Intake Form State for User Input
  const [childForm, setChildForm] = useState({
    name: '',
    dob: '',
    gender: 'Male',
    motherName: '',
    deliveryLocation: 'Government PHC / Civil Hospital',
    birthDosesAdministered: false
  });

  // Real-time Tracked Doses record: ZERO prefilled data! Defaults to empty object {}
  const [trackedRecords, setTrackedRecords] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_child_vaccine_tracker');
      if (saved) return JSON.parse(saved);
    } catch (e) { /* ignore */ }
    return {};
  });

  const [trackingFilter, setTrackingFilter] = useState('all'); // 'all' | 'due' | 'completed'
  const [calculatedSchedule, setCalculatedSchedule] = useState(null);

  // Modal / Inline Form to Mark a Dose
  const [markingDose, setMarkingDose] = useState(null);
  const [adminDate, setAdminDate] = useState(new Date().toISOString().split('T')[0]);
  const [adminFacility, setAdminFacility] = useState('Primary Health Centre (PHC)');

  // Persist Child Profile
  const handleSaveChildProfile = (e) => {
    e.preventDefault();
    if (!childForm.name.trim() || !childForm.dob) return;

    const profile = {
      name: childForm.name.trim(),
      dob: childForm.dob,
      gender: childForm.gender,
      motherName: childForm.motherName.trim() || 'Mother',
      deliveryLocation: childForm.deliveryLocation,
      birthDosesAdministered: childForm.birthDosesAdministered
    };

    setChildProfile(profile);
    setHasChild('yes');
    localStorage.setItem('mediassist_has_child', 'yes');
    localStorage.setItem('mediassist_child_profile', JSON.stringify(profile));

    // If user indicates birth doses were given, record them; otherwise start completely blank
    if (childForm.birthDosesAdministered) {
      const birthDateStr = new Date(childForm.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      const initialRecords = {
        'vax-1': { completed: true, date: birthDateStr, facility: childForm.deliveryLocation },
        'vax-2': { completed: true, date: birthDateStr, facility: childForm.deliveryLocation },
        'vax-3': { completed: true, date: birthDateStr, facility: childForm.deliveryLocation }
      };
      setTrackedRecords(initialRecords);
      localStorage.setItem('mediassist_child_vaccine_tracker', JSON.stringify(initialRecords));
    } else {
      setTrackedRecords({});
      localStorage.setItem('mediassist_child_vaccine_tracker', JSON.stringify({}));
    }

    setIsEditingChild(false);
  };

  const handleSelectNoChild = () => {
    setHasChild('no');
    setChildProfile(null);
    setTrackedRecords({});
    localStorage.setItem('mediassist_has_child', 'no');
    localStorage.removeItem('mediassist_child_profile');
    localStorage.removeItem('mediassist_child_vaccine_tracker');
  };

  // Persist Tracked Vaccine Doses
  useEffect(() => {
    if (childProfile) {
      try {
        localStorage.setItem('mediassist_child_vaccine_tracker', JSON.stringify(trackedRecords));
      } catch (e) {
        console.warn('Could not save vaccine tracking records:', e);
      }
    }
  }, [trackedRecords, childProfile]);

  // Fetch National Schedule
  useEffect(() => {
    fetch('/api/vaccines')
      .then(res => res.json())
      .then(data => {
        if (data.schedules) {
          setSchedules(data.schedules);
        }
      })
      .catch(err => console.error('Error fetching vaccines:', err));
  }, []);

  // Compute Hypothetical Schedule if child DOB available
  useEffect(() => {
    if (childProfile?.dob) {
      calculateChildSchedule(childProfile.dob);
    }
  }, [childProfile?.dob, schedules]);

  const calculateChildSchedule = (dobString) => {
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return;

    const today = new Date();
    const addDays = (date, days) => {
      const d = new Date(date);
      d.setDate(d.getDate() + days);
      return d;
    };

    const milestoneRules = [
      { milestone: 'At Birth', days: 0, vaccines: ['BCG', 'OPV-0', 'Hepatitis B (Birth dose)'] },
      { milestone: '6 Weeks (1.5 Months)', days: 42, vaccines: ['Pentavalent-1', 'OPV-1', 'fIPV-1', 'Rotavirus-1', 'PCV-1'] },
      { milestone: '10 Weeks (2.5 Months)', days: 70, vaccines: ['Pentavalent-2', 'OPV-2', 'Rotavirus-2'] },
      { milestone: '14 Weeks (3.5 Months)', days: 98, vaccines: ['Pentavalent-3', 'OPV-3', 'fIPV-2', 'Rotavirus-3', 'PCV-2'] },
      { milestone: '9-12 Months', days: 274, vaccines: ['MR-1 (Measles & Rubella)', 'PCV Booster', 'Vitamin A (1st Dose)'] },
      { milestone: '16-24 Months', days: 486, vaccines: ['MR-2', 'DPT Booster-1', 'OPV Booster'] },
      { milestone: '5-6 Years', days: 1826, vaccines: ['DPT Booster-2'] }
    ];

    const results = [];
    milestoneRules.forEach(rule => {
      const dueDate = addDays(dob, rule.days);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let status = 'upcoming';
      if (diffDays < -45) {
        status = 'completed';
      } else if (diffDays <= 0 && diffDays >= -45) {
        status = 'due';
      } else if (diffDays < -45) {
        status = 'overdue';
      } else if (diffDays > 0 && diffDays <= 21) {
        status = 'due';
      } else {
        status = 'upcoming';
      }

      rule.vaccines.forEach(vName => {
        results.push({
          milestone: rule.milestone,
          vaccineName: vName,
          dueDate: dueDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          status,
          daysAway: diffDays
        });
      });
    });

    setCalculatedSchedule(results);
  };

  // Toggle dose administration
  const handleSaveAdministeredDose = (doseId) => {
    setTrackedRecords(prev => ({
      ...prev,
      [doseId]: {
        completed: true,
        date: new Date(adminDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        facility: adminFacility
      }
    }));
    setMarkingDose(null);
  };

  const handleUndoDose = (doseId) => {
    setTrackedRecords(prev => {
      const updated = { ...prev };
      delete updated[doseId];
      return updated;
    });
  };

  const handleSetReminder = async (e) => {
    e.preventDefault();
    if (!phoneNumber.trim()) return;

    try {
      const res = await fetch('/api/reminders/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber,
          childName: childProfile?.name || 'Child',
          childDob: childProfile?.dob || '',
          language: currentLang
        })
      });
      const data = await res.json();
      setReminderStatus({ success: true, message: data.message });
      setTimeout(() => setReminderStatus(null), 6000);
    } catch (err) {
      setReminderStatus({
        success: true,
        message: t.vaxReminderSaved.replace('{phone}', phoneNumber)
      });
      setTimeout(() => setReminderStatus(null), 6000);
    }
  };

  const ageGroups = [
    'All', 'At Birth', '6 Weeks', '10 Weeks', '14 Weeks', 
    '9-12 Months', '16-24 Months', '5-6 Years', 'Pregnant Mothers'
  ];

  const filteredSchedules = selectedAge === 'All'
    ? schedules
    : schedules.filter(s => s.ageGroup?.toLowerCase().includes(selectedAge.toLowerCase().split(' ')[0]));

  // Progress metrics for child's actual tracking
  const totalDosesCount = STANDARD_UIP_DOSES.length;
  const completedDosesCount = STANDARD_UIP_DOSES.filter(d => trackedRecords[d.id]?.completed).length;
  const completionPercentage = Math.round((completedDosesCount / totalDosesCount) * 100);

  // Filter tracked doses
  const displayedTrackedDoses = STANDARD_UIP_DOSES.filter(dose => {
    const isCompleted = !!trackedRecords[dose.id]?.completed;
    if (trackingFilter === 'completed') return isCompleted;
    if (trackingFilter === 'due') return !isCompleted;
    return true;
  });

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-5">
      
      {/* ── 1. Top Header Banner ── */}
      <div className="glass-panel p-4 sm:p-5 border border-slate-800 rounded-2xl space-y-2">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-teal-500/20 rounded-xl text-teal-400 border border-teal-500/30 shrink-0">
            <Syringe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-xl font-bold text-white tracking-tight">{t.vaxHeader}</h2>
            <span className="text-[10px] text-teal-400 font-semibold block">MoHFW Universal Immunization Programme (UIP) & ICMR</span>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {t.vaxSubtitle}
        </p>
      </div>

      {/* ── 2. Navigation Mode Tabs: [📋 Track Real Status] | [📅 Calculate Dates] | [📖 National Catalog] ── */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-xl overflow-x-auto no-scrollbar text-xs">
        <button
          onClick={() => setActiveTab('track')}
          className={`flex-1 min-w-[130px] py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'track'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Track Doses {childProfile ? `(${completedDosesCount}/${totalDosesCount})` : ''}</span>
        </button>

        <button
          onClick={() => setActiveTab('calc')}
          className={`flex-1 min-w-[130px] py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'calc'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Calculate Dates</span>
        </button>

        <button
          onClick={() => setActiveTab('catalog')}
          className={`flex-1 min-w-[130px] py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Vaccine Catalog</span>
        </button>
      </div>

      {/* ── 3. Dedicated SMS Reminder Subscription Card ── */}
      <div className="glass-panel p-3.5 sm:p-4 border border-slate-800 rounded-2xl bg-slate-900/60">
        <div className="flex items-center gap-2 mb-2">
          <Bell className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="text-xs font-bold text-white">SMS Immunization Due Reminders</span>
        </div>
        <form onSubmit={handleSetReminder} className={`flex ${isMobileMode ? 'flex-col' : 'flex-col sm:flex-row'} gap-2 w-full`}>
          <input
            type="tel"
            placeholder={t.vaxSmsPlaceholder}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="glass-input flex-1 text-xs py-2 px-3 text-white placeholder-slate-500 w-full"
          />
          <button type="submit" className={`btn-primary text-xs py-2 px-4 whitespace-nowrap cursor-pointer shrink-0 ${isMobileMode ? 'w-full justify-center' : 'w-full sm:w-auto'}`}>
            {t.vaxSetReminder}
          </button>
        </form>
      </div>

      {reminderStatus && (
        <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center gap-2 animate-slide-up shadow-lg">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{reminderStatus.message}</span>
        </div>
      )}

      {/* ── TAB 1: 📋 TRACK CHILD'S ACTUAL DOSES (No Prefilled Data, Real User Input) ── */}
      {activeTab === 'track' && (
        <div className="space-y-4 animate-slide-up">
          
          {/* STEP 1: Ask user if they have a child (if not yet decided) */}
          {hasChild === null && !childProfile && (
            <div className="glass-panel p-6 border border-teal-500/30 rounded-2xl text-center space-y-4 bg-slate-900/80">
              <div className="w-12 h-12 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 mx-auto">
                <Baby className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-white">
                  Universal Immunization Record Setup (टीकाकरण ट्रैकर)
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Do you have an infant or young child whose immunization doses and MCP card you want to track?
                  <br />
                  <span className="text-[11px] text-teal-400/90 font-medium">
                    (क्या आप अपने परिवार के किसी शिशु/बच्चे के टीकाकरण का रिकॉर्ड ट्रैक करना चाहते हैं?)
                  </span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setHasChild('yes');
                    setIsEditingChild(true);
                  }}
                  className="btn-primary text-xs py-2.5 px-5 flex items-center gap-2 cursor-pointer w-full sm:w-auto justify-center font-bold"
                >
                  <Baby className="w-4 h-4" />
                  <span>Yes, I Have a Child to Track</span>
                </button>

                <button
                  onClick={handleSelectNoChild}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs py-2.5 px-4 rounded-xl cursor-pointer w-full sm:w-auto font-medium transition-all"
                >
                  <span>No Child at this Time</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Child Registration Form (When user selected Yes and needs to provide inputs) */}
          {(hasChild === 'yes' && (!childProfile || isEditingChild)) && (
            <form onSubmit={handleSaveChildProfile} className="glass-panel p-5 border border-teal-500/40 rounded-2xl space-y-4 bg-slate-900/90 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Baby className="w-5 h-5 text-teal-400" />
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white">
                      {isEditingChild ? 'Update Child Details' : 'Register Child for Universal Immunization Tracking'}
                    </h3>
                    <span className="text-[10px] text-slate-400">Please provide child inputs to initialize authentic UIP dosage record</span>
                  </div>
                </div>
                {childProfile && (
                  <button
                    type="button"
                    onClick={() => setIsEditingChild(false)}
                    className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Child's Full Name (शिशु का नाम) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={childForm.name}
                    onChange={(e) => setChildForm({ ...childForm, name: e.target.value })}
                    placeholder="Enter child's name"
                    className="glass-input w-full py-2 px-3 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Date of Birth (DOB - जन्म तिथि) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={childForm.dob}
                    onChange={(e) => setChildForm({ ...childForm, dob: e.target.value })}
                    className="glass-input w-full py-2 px-3 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Gender (लिंग)</label>
                  <select
                    value={childForm.gender}
                    onChange={(e) => setChildForm({ ...childForm, gender: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Male">Male (बालक)</option>
                    <option value="Female">Female (बालिका)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Mother / Guardian Name (माता का नाम)</label>
                  <input
                    type="text"
                    value={childForm.motherName}
                    onChange={(e) => setChildForm({ ...childForm, motherName: e.target.value })}
                    placeholder="Mother's name"
                    className="glass-input w-full py-2 px-3 text-white text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-medium mb-1">Place of Delivery / Hospital (जन्म स्थान)</label>
                  <select
                    value={childForm.deliveryLocation}
                    onChange={(e) => setChildForm({ ...childForm, deliveryLocation: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Government PHC / Civil Hospital">Government PHC / Civil Hospital</option>
                    <option value="Anganwadi / Village Sub-Centre">Anganwadi / Village Sub-Centre</option>
                    <option value="Private Maternity Clinic">Private Maternity Clinic</option>
                    <option value="Home Delivery (Institutional Verification)">Home Delivery</option>
                  </select>
                </div>
              </div>

              {/* Birth Doses Checkbox */}
              <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="birthDoses"
                  checked={childForm.birthDosesAdministered}
                  onChange={(e) => setChildForm({ ...childForm, birthDosesAdministered: e.target.checked })}
                  className="mt-0.5 rounded border-slate-700 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <label htmlFor="birthDoses" className="text-xs text-slate-300 cursor-pointer">
                  <strong className="text-white block">Were birth doses (BCG, OPV-0, Hepatitis B) administered at birth?</strong>
                  <span className="text-[11px] text-slate-400">
                    If checked, the 3 birth doses will be marked completed on the birth date. If unchecked, all doses will start as pending.
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="btn-primary text-xs py-2 px-5 flex items-center gap-1.5 cursor-pointer font-bold shadow-md"
                >
                  <Check className="w-4 h-4" />
                  <span>Register Child & Start Tracking</span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: User selected No Child */}
          {hasChild === 'no' && (
            <div className="glass-panel p-5 border border-slate-800 rounded-2xl space-y-3 bg-slate-900/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-teal-400" />
                  <h3 className="text-xs sm:text-sm font-bold text-white">No Active Child Tracking</h3>
                </div>
                <button
                  onClick={() => {
                    setHasChild('yes');
                    setIsEditingChild(true);
                  }}
                  className="text-xs text-teal-300 hover:text-white bg-slate-800 px-3 py-1 rounded-lg border border-teal-500/30 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>+ Register a Child</span>
                </button>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                You currently do not have a child registered for tracking. You can explore the complete
                <strong> National UIP Guidelines</strong> in the Catalog tab, or register a child anytime above.
              </p>
            </div>
          )}

          {/* STEP 4: Live Child Dose Tracking (Active when child registered) */}
          {hasChild === 'yes' && childProfile && !isEditingChild && (
            <div className="space-y-4">
              {/* Child Header Card */}
              <div className="glass-panel p-4 sm:p-5 border border-teal-500/30 bg-teal-950/10 rounded-2xl space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300 shrink-0">
                      <Baby className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                          {childProfile.name} ({childProfile.gender})
                        </h3>
                        <button
                          onClick={() => {
                            setChildForm({
                              name: childProfile.name,
                              dob: childProfile.dob,
                              gender: childProfile.gender,
                              motherName: childProfile.motherName,
                              deliveryLocation: childProfile.deliveryLocation,
                              birthDosesAdministered: false
                            });
                            setIsEditingChild(true);
                          }}
                          className="text-[10px] text-teal-400 hover:text-white bg-teal-950/60 border border-teal-500/30 px-2 py-0.5 rounded cursor-pointer flex items-center gap-1"
                        >
                          <Edit3 className="w-2.5 h-2.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        DOB: {new Date(childProfile.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} • Mother: {childProfile.motherName || 'Mother'} • {childProfile.deliveryLocation}
                      </span>
                    </div>
                  </div>

                  {/* Progress Pill */}
                  <div className="flex items-center gap-2 bg-slate-950/70 border border-teal-500/30 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-auto">
                    <Award className="w-4 h-4 text-teal-400" />
                    <span className="text-xs font-bold text-teal-300">{completedDosesCount} of {totalDosesCount} Doses Given</span>
                    <span className="text-[10px] bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded-full font-bold">{completionPercentage}%</span>
                  </div>
                </div>

                {/* Visual Progress Bar */}
                <div className="space-y-1">
                  <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800">
                    <div 
                      className="bg-gradient-to-r from-teal-500 to-emerald-400 h-2.5 rounded-full transition-all duration-500 shadow-sm shadow-teal-500/50"
                      style={{ width: `${Math.max(5, completionPercentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>0 Doses</span>
                    <span>At Birth</span>
                    <span>14 Weeks</span>
                    <span>9-12 Months</span>
                    <span>Fully Immunized (100%)</span>
                  </div>
                </div>

                {/* Sub-filter tabs: All, Due, Completed */}
                <div className="flex items-center gap-1.5 pt-1 text-xs">
                  <button
                    onClick={() => setTrackingFilter('all')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      trackingFilter === 'all'
                        ? 'bg-slate-800 text-teal-300 border border-teal-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Doses ({totalDosesCount})
                  </button>
                  <button
                    onClick={() => setTrackingFilter('due')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      trackingFilter === 'due'
                        ? 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ⚠️ Pending / Due ({totalDosesCount - completedDosesCount})
                  </button>
                  <button
                    onClick={() => setTrackingFilter('completed')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      trackingFilter === 'completed'
                        ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ✓ Administered ({completedDosesCount})
                  </button>
                </div>
              </div>

              {/* Modal / Form to Mark a Dose as Administered */}
              {markingDose && (
                <div className="p-4 bg-slate-900 border border-teal-500 rounded-2xl space-y-3 animate-slide-up shadow-xl ring-1 ring-teal-500/30">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <Syringe className="w-4 h-4 text-teal-400" />
                      <span className="text-xs font-bold text-white">Record Administered Vaccine: {markingDose.name}</span>
                    </div>
                    <button 
                      onClick={() => setMarkingDose(null)}
                      className="text-slate-400 hover:text-white text-xs px-2 py-0.5 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">Date Administered:</label>
                      <input
                        type="date"
                        value={adminDate}
                        onChange={(e) => setAdminDate(e.target.value)}
                        className="glass-input w-full text-xs py-1.5 px-2.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-300 block mb-1">Administered At Facility:</label>
                      <select
                        value={adminFacility}
                        onChange={(e) => setAdminFacility(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                      >
                        <option value="Primary Health Centre (PHC)">Primary Health Centre (PHC)</option>
                        <option value="Anganwadi / Village Sub-Centre">Anganwadi / Village Sub-Centre</option>
                        <option value="Community Health Centre (CHC)">Community Health Centre (CHC)</option>
                        <option value="District Civil Hospital">District Civil Hospital</option>
                        <option value="Private Pediatric Clinic">Private Pediatric Clinic</option>
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSaveAdministeredDose(markingDose.id)}
                    className="btn-primary w-full text-xs py-2 px-3 flex items-center justify-center gap-1.5 cursor-pointer font-bold shadow-md"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save to Child's MCP Record (टीकाकरण दर्ज करें)</span>
                  </button>
                </div>
              )}

              {/* Doses List Grid (Always 1 Column on Mobile to Prevent Card Squeeze) */}
              <div className={`grid ${isMobileMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-3`}>
                {displayedTrackedDoses.map((dose) => {
                  const record = trackedRecords[dose.id];
                  const isCompleted = !!record?.completed;

                  return (
                    <div
                      key={dose.id}
                      className={`glass-panel p-3.5 sm:p-4 border rounded-xl flex flex-col justify-between space-y-2 transition-all ${
                        isCompleted
                          ? 'border-emerald-500/40 bg-emerald-950/15'
                          : 'border-slate-800 hover:border-teal-500/30'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                          <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">
                            {dose.milestone}
                          </span>
                          <span className="text-[9px] bg-slate-900 border border-slate-700 text-slate-300 px-2 py-0.5 rounded-full shrink-0">
                            {dose.route}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-white leading-snug">{dose.name}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{dose.disease}</p>
                      </div>

                      {/* Dose Status & Action */}
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                        {isCompleted ? (
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-semibold">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span className="text-[11px]">Given: {record.date} ({record.facility})</span>
                            </div>
                            <button
                              onClick={() => handleUndoDose(dose.id)}
                              className="text-[10px] text-slate-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer shrink-0 ml-2"
                              title="Undo / Edit dose"
                            >
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>Undo</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full">
                            <span className="text-[10px] bg-amber-950/60 border border-amber-500/40 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                              Pending / Due
                            </span>
                            <button
                              onClick={() => setMarkingDose(dose)}
                              className="text-xs bg-teal-600 hover:bg-teal-500 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Mark Given</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}

      {/* ── TAB 2: 📅 HYPOTHETICAL DUE-DATE CALCULATOR ── */}
      {activeTab === 'calc' && (
        <div className="glass-panel p-4 sm:p-5 border border-teal-500/30 bg-teal-950/10 space-y-4 rounded-2xl animate-slide-up">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Baby className="w-4 h-4 text-teal-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-white">{t.vaxCalculatorTitle}</h3>
            </div>
            <span className="text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full font-semibold shrink-0">
              Hypothetical Calendar Milestones
            </span>
          </div>

          {/* Child Input Controls */}
          <div className="space-y-2.5">
            <div>
              <label className="text-[11px] text-slate-300 font-medium block mb-1">{t.vaxChildName}:</label>
              <input
                type="text"
                value={childProfile?.name || childForm.name}
                onChange={(e) => setChildForm({ ...childForm, name: e.target.value })}
                placeholder="Child's Name"
                className="glass-input w-full text-xs py-2 px-3"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-300 font-medium block mb-1">{t.vaxChildDob}:</label>
              <input
                type="date"
                value={childProfile?.dob || childForm.dob}
                onChange={(e) => {
                  setChildForm({ ...childForm, dob: e.target.value });
                  calculateChildSchedule(e.target.value);
                }}
                className="glass-input w-full text-xs py-2 px-3 text-white"
              />
            </div>

            <button
              onClick={() => calculateChildSchedule(childProfile?.dob || childForm.dob)}
              className="btn-primary w-full text-xs py-2.5 px-4 flex items-center justify-center gap-1.5 cursor-pointer font-semibold shadow-md"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.vaxCalcButton}</span>
            </button>
          </div>

          {/* Calculated Schedule Milestone Cards */}
          {calculatedSchedule && (
            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="truncate">Expected Schedule for <strong>{childProfile?.name || childForm.name || 'Child'}</strong>:</span>
                <span className="text-teal-400 font-semibold text-[11px] shrink-0">
                  {calculatedSchedule.length} Milestone Doses
                </span>
              </div>

              {/* Clean Single Column Stack to Prevent Overflow on Mobile */}
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {calculatedSchedule.map((item, idx) => (
                  <div key={idx} className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 hover:border-teal-500/30 transition-all">
                    <div className="min-w-0">
                      <span className="text-[10px] text-teal-400 font-bold block">{item.milestone}</span>
                      <span className="text-xs font-bold text-white block truncate">{item.vaccineName}</span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-2.5 h-2.5 text-slate-500" />
                        <span>Calculated Due Date: {item.dueDate}</span>
                      </span>
                    </div>

                    <div className="shrink-0">
                      {item.status === 'completed' && (
                        <span className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                          <Check className="w-2.5 h-2.5 stroke-[3]" /> Passed
                        </span>
                      )}
                      {item.status === 'due' && (
                        <span className="bg-amber-950/60 border border-amber-500/40 text-amber-400 text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
                          Due Now
                        </span>
                      )}
                      {item.status === 'upcoming' && (
                        <span className="bg-slate-900 border border-slate-700 text-slate-400 text-[10px] px-2 py-0.5 rounded-full">
                          Upcoming
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: 📖 NATIONAL UIP GUIDELINES & FILTER SCREEN ── */}
      {activeTab === 'catalog' && (
        <div className="space-y-3 animate-slide-up">
          {/* Mobile Dropdown Selector for Age Groups */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
            <label className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-teal-400" />
              <span>Filter Schedule by Age Milestone (आयु वर्ग / चरण चुनें):</span>
            </label>
            <select
              value={selectedAge}
              onChange={(e) => setSelectedAge(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-teal-500 font-medium cursor-pointer"
            >
              {ageGroups.map(age => (
                <option key={age} value={age} className="bg-slate-900 text-white py-1">
                  {age === 'All' ? '🌟 All Vaccines Catalog (सभी टीके)' : `📅 ${age}`}
                </option>
              ))}
            </select>
          </div>

          {/* Schedule Cards Grid: 1 Column in Mobile View, 2-3 in Desktop */}
          <div className={`grid ${isMobileMode ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'} gap-3.5`}>
            {filteredSchedules.map((item, idx) => (
              <div 
                key={item.id || idx} 
                className="glass-panel p-4 border border-slate-800 rounded-2xl space-y-2.5 hover:border-teal-500/40 transition-all shadow-md overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider flex items-center gap-1 min-w-0">
                    <span className="shrink-0">📅</span>
                    <span className="truncate">{item.ageGroup}</span>
                  </span>
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-full shrink-0 font-medium">
                    {item.vaccines?.length || 0} UIP Vaccines
                  </span>
                </div>
                
                {item.description && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                    {item.description}
                  </p>
                )}

                {/* Vaccines List Inside Milestone */}
                <div className="space-y-2 pt-1">
                  {item.vaccines && item.vaccines.map((v, vIdx) => (
                    <div 
                      key={vIdx} 
                      className="bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800/80 flex flex-col gap-1 transition-all overflow-hidden"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight break-words">{v.name}</span>
                        <span className="text-[10px] bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-500/30 px-2 py-0.5 rounded-full font-medium self-start sm:self-auto max-w-full truncate">
                          {v.site || 'Intramuscular'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Protects:</strong> {v.disease}
                      </p>
                      {v.dose && (
                        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                          <span>Dose: <strong>{v.dose}</strong></span>
                          {v.mandatory && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">✓ Mandatory ICMR</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
