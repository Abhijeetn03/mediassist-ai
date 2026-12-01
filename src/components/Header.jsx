import React from 'react';
import { HeartPulse, Globe, Sparkles, MessageSquare, Wifi, WifiOff, User, Settings2, Sun, Moon } from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';

export default function Header({
  currentLang,
  setCurrentLang,
  activeTab,
  setActiveTab,
  onOpenWhatsApp,
  isOfflineMode,
  setIsOfflineMode,
  userProfile,
  onOpenProfile,
  theme = 'dark',
  onToggleTheme,
  isElderlyAutoLight = false
}) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  const languages = [
    { code: 'English', label: 'English' },
    { code: 'Hindi', label: 'हिंदी (Hindi)' },
    { code: 'Marathi', label: 'मराठी (Marathi)' },
    { code: 'Tamil', label: 'தமிழ் (Tamil)' },
    { code: 'Telugu', label: 'తెలుగు (Telugu)' },
    { code: 'Bengali', label: 'বাংলা (Bengali)' }
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 px-3 sm:px-6 py-2.5 backdrop-blur-md bg-slate-950/90 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Left: Brand & Logo */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-teal-500 to-blue-500 p-0.5 shadow-md shadow-teal-500/20 flex items-center justify-center shrink-0">
            <div className="h-full w-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <HeartPulse className="h-4.5 w-4.5 text-teal-400 animate-pulse" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">{t.appTitle}</h1>
              <span className="hidden xs:flex bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[9px] px-1.5 py-0.5 rounded-full font-semibold items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" /> ICMR
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate hidden sm:block">{t.appSubtitle}</p>
          </div>
        </div>

        {/* Middle: Desktop Navigation Tabs (Hidden on mobile, mobile has bottom bar) */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs font-medium">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {t.tabChat}
          </button>

          <button
            onClick={() => setActiveTab('vaccines')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'vaccines'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {t.tabVaccines}
          </button>

          <button
            onClick={() => setActiveTab('outbreaks')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'outbreaks'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {t.tabOutbreaks}
          </button>

          <button
            onClick={() => setActiveTab('clinics')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'clinics'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30 font-semibold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {t.tabClinics}
          </button>
        </nav>

        {/* Right: User Profile, Language & Quick Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          
          {/* Active Patient Profile Pill */}
          <button
            onClick={onOpenProfile}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-teal-500/30 text-teal-300 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer shadow-sm"
            title="Click to view or edit patient medical profile"
          >
            <div className="w-5 h-5 rounded-full bg-teal-500/20 flex items-center justify-center text-teal-400">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="text-left hidden xs:block">
              <span className="font-semibold block text-[11px] leading-tight truncate max-w-[100px] sm:max-w-[130px] text-slate-900 dark:text-white">
                {userProfile?.name && userProfile.name !== 'Guest Patient' ? userProfile.name : 'Register Patient'}
              </span>
              <span className="text-[9px] text-teal-700 dark:text-teal-300 font-semibold block leading-tight">
                {userProfile?.age && userProfile.name !== 'Guest Patient' ? `${userProfile.age}y • ${userProfile.gender?.charAt(0) || ''}` : 'Set Profile'}
              </span>
            </div>
            <Settings2 className="w-3 h-3 text-slate-400 hidden sm:block ml-0.5" />
          </button>

          {/* Language Selector */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-700/60 rounded-xl px-2 py-1.5 text-xs">
            <Globe className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <select
              value={currentLang}
              onChange={(e) => setCurrentLang(e.target.value)}
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer text-xs pr-1"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900 text-white">
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Theme Toggle Button (Supports Auto Senior Mode >30 & Device Settings) */}
          <button
            onClick={onToggleTheme}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
              theme === 'light'
                ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-800'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700/60 text-slate-300 hover:text-white'
            }`}
            title={
              isElderlyAutoLight
                ? 'High-Contrast Light Mode automatically enabled for age > 30 (Click to toggle)'
                : `Switch to ${theme === 'light' ? 'Dark Mode' : 'Light Mode'}`
            }
          >
            {theme === 'light' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                <span className="hidden sm:inline text-[11px] font-semibold">
                  {isElderlyAutoLight ? 'Senior 30+' : 'Light'}
                </span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline text-[11px]">Dark</span>
              </>
            )}
          </button>

          {/* Quick WhatsApp Bot Opener */}
          <button
            onClick={onOpenWhatsApp}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-2.5 sm:px-3 py-1.5 rounded-xl font-medium shadow-sm transition-all cursor-pointer"
            title="Open WhatsApp Triage Simulation"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t.openWhatsApp}</span>
          </button>

        </div>

      </div>
    </header>
  );
}
