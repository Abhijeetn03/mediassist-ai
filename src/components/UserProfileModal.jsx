import React, { useState, useEffect, useRef } from 'react';
import { 
  User, HeartPulse, MapPin, Phone, Calendar, ShieldCheck, X, Check, 
  Activity, AlertCircle, ArrowRight, UserCheck, MessageSquare 
} from 'lucide-react';

const EMPTY_PROFILE = {
  name: '',
  age: '',
  gender: 'Female',
  phone: '',
  location: '',
  chronicConditions: ['None'],
  specialStatus: 'None', // 'None' | 'Pregnant (1st Trimester)' | 'Pregnant (2nd Trimester)' | 'Pregnant (3rd Trimester)' | 'Lactating Mother'
  bloodGroup: 'B+',
  role: 'patient'
};

const COMMON_CONDITIONS = [
  'None',
  'Diabetes (मधुमेह)',
  'Hypertension / High BP (उच्च रक्तचाप)',
  'Asthma / Respiratory (दमा)',
  'Heart Disease (हृदय रोग)',
  'Thyroid Disorder',
  'Kidney Disease'
];

export default function UserProfileModal({ 
  isOpen, 
  onClose, 
  userProfile, 
  onSaveProfile, 
  currentLang = 'English',
  isFirstTime = false,
  onOpenWhatsApp = null
}) {
  const [formData, setFormData] = useState(userProfile || EMPTY_PROFILE);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const formScrollRef = useRef(null);

  useEffect(() => {
    if (userProfile && userProfile.name) {
      setFormData({
        ...userProfile,
        chronicConditions: userProfile.chronicConditions && userProfile.chronicConditions.length > 0 
          ? userProfile.chronicConditions 
          : ['None']
      });
    } else {
      setFormData(EMPTY_PROFILE);
    }
  }, [userProfile, isOpen]);

  if (!isOpen) return null;

  // Auto-scroll utility on field interaction
  const triggerAutoScroll = () => {
    setTimeout(() => {
      formScrollRef.current?.scrollBy({ top: 85, behavior: 'smooth' });
    }, 120);
  };

  const handleConditionToggle = (condition) => {
    if (condition === 'None') {
      // Toggle None: if already None, keep it or clear; here clicking None exclusively sets None
      setFormData(prev => ({ ...prev, chronicConditions: ['None'] }));
      triggerAutoScroll();
      return;
    }

    setFormData(prev => {
      const current = (prev.chronicConditions || []).filter(c => c !== 'None');
      const updated = current.includes(condition)
        ? current.filter(c => c !== condition)
        : [...current, condition];
      return { 
        ...prev, 
        chronicConditions: updated.length > 0 ? updated : ['None'] 
      };
    });
    triggerAutoScroll();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    onSaveProfile({
      ...formData,
      chronicConditions: formData.chronicConditions.filter(c => c !== 'None')
    });
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 500);
  };

  const handleContinueAsGuest = () => {
    const guestProfile = {
      name: 'Guest Patient',
      age: formData.age || '30',
      gender: formData.gender || 'General',
      phone: '',
      location: formData.location || 'India',
      chronicConditions: (formData.chronicConditions || []).filter(c => c !== 'None'),
      specialStatus: 'None',
      bloodGroup: 'Unknown',
      role: 'guest'
    };
    onSaveProfile(guestProfile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-gradient-to-r from-teal-900/60 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {isFirstTime ? 'Patient Registration (मरीज का पंजीकरण)' : 'Patient Profile & Medical History'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {isFirstTime 
                  ? 'Please provide basic details so AI triage can personalize guidance' 
                  : 'Tailors AI clinical triage to your specific age and health history'}
              </p>
            </div>
          </div>
          {!isFirstTime && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <form ref={formScrollRef} onSubmit={handleSubmit} className="overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs">
          
          {/* Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Full Name (मरीज का नाम) <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter patient's name"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Phone Number (मोबाइल नंबर) <span className="text-slate-500 text-[10px]">(Optional)</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="10-digit mobile for SMS alerts"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Age, Gender & Blood Group */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Age (उम्र) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min="0"
                max="120"
                required
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                placeholder="Years"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Gender (लिंग)</label>
              <select
                value={formData.gender}
                onChange={(e) => {
                  setFormData({ ...formData, gender: e.target.value });
                  triggerAutoScroll();
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-slate-100 focus:outline-none focus:border-teal-500 text-xs cursor-pointer"
              >
                <option value="Female">Female (महिला)</option>
                <option value="Male">Male (पुरुष)</option>
                <option value="Other">Other (अन्य)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Blood Group</label>
              <select
                value={formData.bloodGroup}
                onChange={(e) => {
                  setFormData({ ...formData, bloodGroup: e.target.value });
                  triggerAutoScroll();
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 text-slate-100 focus:outline-none focus:border-teal-500 text-xs cursor-pointer"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map(bg => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Location & Village / District */}
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              Village / District / Town (गाँव / तहसील / ज़िला)
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g. Baramati, Pune / Indore / Shirur"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Maternal / Special Status (Crucial for rural triage) */}
          {formData.gender === 'Female' && (
            <div className="bg-rose-950/30 border border-rose-500/20 rounded-xl p-3">
              <label className="block text-rose-300 font-semibold mb-1">
                Maternal Health Status (मातृ स्वास्थ्य स्थिति)
              </label>
              <select
                value={formData.specialStatus}
                onChange={(e) => {
                  setFormData({ ...formData, specialStatus: e.target.value });
                  triggerAutoScroll();
                }}
                className="w-full bg-slate-950 border border-rose-500/30 rounded-lg px-3 py-2 text-rose-200 focus:outline-none focus:border-rose-400 cursor-pointer"
              >
                <option value="None">None (सामान्य)</option>
                <option value="Pregnant (1st Trimester)">Pregnant - 1st Trimester (गर्भावस्था 1-3 माह)</option>
                <option value="Pregnant (2nd Trimester)">Pregnant - 2nd Trimester (गर्भावस्था 4-6 माह)</option>
                <option value="Pregnant (3rd Trimester)">Pregnant - 3rd Trimester (गर्भावस्था 7-9 माह)</option>
                <option value="Lactating Mother">Lactating Mother (स्तनपान कराने वाली माता)</option>
              </select>
            </div>
          )}

          {/* Pre-existing Chronic Health Conditions */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1.5 flex items-center justify-between">
              <span>Existing Health Conditions (पूर्व बीमारियां)</span>
              <span className="text-[10px] text-teal-400">Select applicable or None</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COMMON_CONDITIONS.map(cond => {
                const isSelected = cond === 'None'
                  ? ((formData.chronicConditions || []).includes('None') || (formData.chronicConditions || []).length === 0)
                  : (formData.chronicConditions || []).includes(cond);

                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => handleConditionToggle(cond)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-950/80 border-teal-500 text-teal-200 ring-1 ring-teal-500/40'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[11px] truncate font-medium">{cond}</span>
                    <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-1.5 ${
                      isSelected ? 'bg-teal-500 border-teal-400 text-slate-950' : 'border-slate-700'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Submit & WhatsApp Helper */}
          <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              {onOpenWhatsApp && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWhatsApp();
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                  title="Try MediAssist on WhatsApp Simulator"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>WhatsApp Helpline</span>
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-2 justify-end">
              {isFirstTime ? (
                <button
                  type="button"
                  onClick={handleContinueAsGuest}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  Skip for Now (Guest)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-teal-600/30 transition-all cursor-pointer"
              >
                {saveSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <span>{isFirstTime ? 'Start Consultation' : 'Save Profile'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
