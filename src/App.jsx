import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ChatTriage from './components/ChatTriage';
import VaccineTracker from './components/VaccineTracker';
import OutbreakFeed from './components/OutbreakFeed';
import ClinicLocator from './components/ClinicLocator';
import WhatsAppSimulator from './components/WhatsAppSimulator';
import UserProfileModal from './components/UserProfileModal';
import { TRANSLATIONS } from './utils/translations';
import { 
  Smartphone, Monitor, Sparkles, Wifi, WifiOff, MessageSquare, 
  Syringe, AlertTriangle, Building2, User 
} from 'lucide-react';

export default function App() {
  const [currentLang, setCurrentLang] = useState('English');
  const [activeTab, setActiveTab] = useState('chat');
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [devicePreview, setDevicePreview] = useState(false); // false = fluid view, true = phone frame preview on desktop
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Screen Width Listener for Responsive Breakpoints
  const [isSmallScreen, setIsSmallScreen] = useState(() => 
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsSmallScreen(window.innerWidth < 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Determine if mobile layout rules should strictly apply
  const isMobileMode = devicePreview || isSmallScreen;

  // Persistent User Profile (null on first-time startup)
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_patient_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // ─── Theme Management (Senior Accessibility > 30 & System Settings) ───
  const [theme, setTheme] = useState(() => {
    // 1. Manual preference overrides if explicitly set
    const manualTheme = localStorage.getItem('mediassist_theme_preference');
    if (manualTheme === 'light' || manualTheme === 'dark') {
      return manualTheme;
    }

    // 2. Elderly / Senior accessibility check (Age > 30)
    try {
      const savedProfile = localStorage.getItem('mediassist_patient_profile');
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.age && Number(parsed.age) > 30) {
          return 'light'; // Automatically enable high-contrast light mode for seniors
        }
      }
    } catch { /* ignore */ }

    // 3. Device configuration / OS system settings
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    return 'dark';
  });

  // Track if current light theme is auto-enabled for elderly age > 30
  const isElderlyAutoLight = Boolean(
    theme === 'light' && 
    userProfile?.age && 
    Number(userProfile.age) > 30 &&
    !localStorage.getItem('mediassist_theme_preference')
  );

  // Apply theme to HTML and Body
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('theme-light', 'light');
      document.body.classList.remove('bg-[#070a12]', 'text-slate-100');
      document.body.classList.add('theme-light', 'bg-slate-50', 'text-slate-900');
    } else {
      root.classList.remove('theme-light', 'light');
      root.classList.add('dark');
      document.body.classList.remove('theme-light', 'bg-slate-50', 'text-slate-900');
      document.body.classList.add('bg-[#070a12]', 'text-slate-100');
    }
  }, [theme]);

  // Listen to OS system settings change in real-time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    const handleSystemThemeChange = (e) => {
      const manualPref = localStorage.getItem('mediassist_theme_preference');
      // If no manual preference and age <= 30, adapt to OS system theme changes
      if (!manualPref && (!userProfile?.age || Number(userProfile.age) <= 30)) {
        setTheme(e.matches ? 'light' : 'dark');
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, [userProfile?.age]);

  // Automatically prompt registration on first-time app startup
  const [isProfileOpen, setIsProfileOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_patient_profile');
      return !saved; // Open modal on first launch if no profile exists
    } catch {
      return true;
    }
  });

  const [isFirstTimeOnboarding, setIsFirstTimeOnboarding] = useState(() => {
    try {
      const saved = localStorage.getItem('mediassist_patient_profile');
      return !saved;
    } catch {
      return true;
    }
  });

  const handleSaveProfile = (updated) => {
    setUserProfile(updated);
    setIsFirstTimeOnboarding(false);
    try {
      localStorage.setItem('mediassist_patient_profile', JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not save profile to localStorage:', e);
    }

    // Auto-switch to Light Mode if age > 30 and no manual preference has been locked
    const manualPref = localStorage.getItem('mediassist_theme_preference');
    if (!manualPref && updated.age && Number(updated.age) > 30) {
      setTheme('light');
    }
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('mediassist_theme_preference', nextTheme);
  };

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  return (
    <div className={`min-h-screen flex flex-col justify-between selection:bg-teal-500 selection:text-slate-950 ${theme === 'light' ? 'theme-light bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'} overflow-x-hidden`}>
      
      {/* Top Header */}
      <div>
        <Header
          currentLang={currentLang}
          setCurrentLang={setCurrentLang}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenWhatsApp={() => setIsWhatsAppOpen(true)}
          isOfflineMode={isOfflineMode}
          setIsOfflineMode={setIsOfflineMode}
          userProfile={userProfile}
          onOpenProfile={() => {
            setIsFirstTimeOnboarding(false);
            setIsProfileOpen(true);
          }}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isElderlyAutoLight={isElderlyAutoLight}
        />

        {/* Operational Bar: Offline Edge Indicator + Device Frame Toggle */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 my-2.5 flex items-center justify-between gap-2 flex-wrap">
          
          <div className="flex items-center gap-2">
            {/* Interactive Badge */}
            <div className="flex items-center gap-1.5 text-[11px] text-teal-400 bg-teal-950/40 border border-teal-500/20 px-2.5 py-1 rounded-full font-medium">
              <Sparkles className="w-3 h-3 text-teal-400" />
              <span>{t.interactiveScaffold}</span>
            </div>

            {/* Offline 2G Toggle Button */}
            <button
              onClick={() => setIsOfflineMode(prev => !prev)}
              className={`flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                isOfflineMode
                  ? 'bg-amber-950/70 border-amber-500 text-amber-300 shadow-sm shadow-amber-950/50'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
              title="Click to toggle zero-connectivity 2G mode"
            >
              {isOfflineMode ? (
                <>
                  <WifiOff className="w-3 h-3 text-amber-400 animate-pulse" />
                  <span className="font-semibold">{t.offlineBadge}</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span>{t.onlineBadge}</span>
                </>
              )}
            </button>
          </div>

          {/* Desktop Simulator Toggle (Visible on wide screens) */}
          <div className="hidden md:flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px]">
            <button
              onClick={() => setDevicePreview(false)}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer ${
                !devicePreview ? 'bg-teal-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3 h-3" /> Full Fluid View
            </button>
            <button
              onClick={() => setDevicePreview(true)}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer ${
                devicePreview ? 'bg-teal-600 text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3 h-3" /> Phone Frame Demo
            </button>
          </div>

        </div>

        {/* Main Content Area */}
        <main className="px-2.5 sm:px-6 pb-24 md:pb-12 max-w-7xl mx-auto w-full">
          {devicePreview ? (
            /* Desktop Phone Frame Preview Mode (Strict Single-Column Mobile Rendering) */
            <div className="flex justify-center my-2">
              <div className={`w-full max-w-[420px] ${theme === 'light' ? 'bg-slate-100 border-slate-300' : 'bg-slate-950 border-slate-800'} border-[8px] rounded-[2.5rem] shadow-2xl overflow-hidden relative`}>
                {/* Speaker Notch */}
                <div className={`w-32 h-3.5 ${theme === 'light' ? 'bg-slate-300' : 'bg-slate-900'} mx-auto rounded-b-xl flex items-center justify-center gap-2 pt-0.5`}>
                  <div className={`w-8 h-1 ${theme === 'light' ? 'bg-slate-400' : 'bg-slate-700'} rounded-full`} />
                </div>
                <div className={`px-4 py-1 flex items-center justify-between text-[10px] ${theme === 'light' ? 'text-slate-600 border-slate-200' : 'text-slate-400 border-slate-900'} font-mono border-b`}>
                  <span>09:41 AM</span>
                  <span className="text-emerald-500 font-bold">5G • 100% 🔋</span>
                </div>
                <div className={`h-[680px] overflow-y-auto p-2.5 ${theme === 'light' ? 'bg-slate-50' : 'bg-slate-950'}`}>
                  {activeTab === 'chat' && (
                    <ChatTriage 
                      currentLang={currentLang} 
                      isOfflineMode={isOfflineMode} 
                      userProfile={userProfile}
                      onOpenProfile={() => setIsProfileOpen(true)}
                      isMobileMode={true}
                    />
                  )}
                  {activeTab === 'vaccines' && <VaccineTracker currentLang={currentLang} isMobileMode={true} />}
                  {activeTab === 'outbreaks' && <OutbreakFeed currentLang={currentLang} isMobileMode={true} />}
                  {activeTab === 'clinics' && <ClinicLocator currentLang={currentLang} isMobileMode={true} userProfile={userProfile} />}
                </div>
              </div>
            </div>
          ) : (
            /* Pure Fluid Responsive Viewport (Mobile, Tablet & Desktop) */
            <div className="w-full">
              {activeTab === 'chat' && (
                <ChatTriage 
                  currentLang={currentLang} 
                  isOfflineMode={isOfflineMode} 
                  userProfile={userProfile}
                  onOpenProfile={() => setIsProfileOpen(true)}
                  isMobileMode={isMobileMode}
                />
              )}
              {activeTab === 'vaccines' && <VaccineTracker currentLang={currentLang} isMobileMode={isMobileMode} />}
              {activeTab === 'outbreaks' && <OutbreakFeed currentLang={currentLang} isMobileMode={isMobileMode} />}
              {activeTab === 'clinics' && <ClinicLocator currentLang={currentLang} isMobileMode={isMobileMode} userProfile={userProfile} />}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 py-1.5 px-3 flex md:hidden items-center justify-around shadow-2xl">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'chat' ? 'text-teal-400 font-bold bg-teal-950/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[10px]">{currentLang === 'Hindi' ? 'लक्षण जांच' : 'AI Triage'}</span>
        </button>

        <button
          onClick={() => setActiveTab('vaccines')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'vaccines' ? 'text-teal-400 font-bold bg-teal-950/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Syringe className="w-4 h-4" />
          <span className="text-[10px]">{currentLang === 'Hindi' ? 'टीकाकरण' : 'Vaccine'}</span>
        </button>

        <button
          onClick={() => setActiveTab('outbreaks')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'outbreaks' ? 'text-teal-400 font-bold bg-teal-950/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span className="text-[10px]">{currentLang === 'Hindi' ? 'महामारी' : 'Alerts'}</span>
        </button>

        <button
          onClick={() => setActiveTab('clinics')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'clinics' ? 'text-teal-400 font-bold bg-teal-950/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span className="text-[10px]">{currentLang === 'Hindi' ? 'अस्पताल' : 'Clinics'}</span>
        </button>

        <button
          onClick={() => {
            setIsFirstTimeOnboarding(false);
            setIsProfileOpen(true);
          }}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-teal-400 hover:text-teal-300 transition-all cursor-pointer"
        >
          <User className="w-4 h-4" />
          <span className="text-[10px]">{userProfile?.name ? userProfile.name.split(' ')[0] : 'Register'}</span>
        </button>
      </nav>

      {/* User Profile Registration / Onboarding Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userProfile={userProfile}
        onSaveProfile={handleSaveProfile}
        currentLang={currentLang}
        isFirstTime={isFirstTimeOnboarding}
        onOpenWhatsApp={() => setIsWhatsAppOpen(true)}
      />

      {/* WhatsApp Modal Simulator */}
      <WhatsAppSimulator
        isOpen={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        currentLang={currentLang}
      />

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-900 bg-slate-950/90 py-3 px-4 text-center text-xs text-slate-500">
        <p className="max-w-4xl mx-auto">
          <strong>MediAssist AI</strong> — Open Public Digital Health Infrastructure for Bharat • Aligned with MoHFW & ICMR Telemedicine Guidelines • Entry TRL 4 Validated Lab Prototype
        </p>
      </footer>

    </div>
  );
}
