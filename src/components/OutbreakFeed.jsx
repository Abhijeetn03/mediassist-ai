import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, ShieldAlert, Radio, MapPin, RefreshCw, CheckCircle, Filter, Compass } from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';

const REGIONAL_OUTBREAK_FILTERS = [
  { id: 'All', label: 'All India (सभी राज्य)' },
  { id: 'Delhi NCR', label: 'Delhi NCR' },
  { id: 'Karnataka', label: 'Karnataka (कर्नाटक)' },
  { id: 'Maharashtra', label: 'Maharashtra (महाराष्ट्र)' },
  { id: 'Bihar', label: 'Bihar (बिहार)' },
  { id: 'Rajasthan', label: 'Rajasthan (राजस्थान)' },
  { id: 'Uttar Pradesh', label: 'Uttar Pradesh (उत्तर प्रदेश)' },
  { id: 'Kerala', label: 'Kerala (केरल)' }
];

export default function OutbreakFeed({ currentLang = 'English', isMobileMode = false }) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  const [alerts, setAlerts] = useState([]);
  const [selectedRisk, setSelectedRisk] = useState('All');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState('Live connected');
  const [surveillanceWeek, setSurveillanceWeek] = useState('Epidemiological Week 48');
  const [syncBanner, setSyncBanner] = useState(false);

  // Fetch Outbreak Alerts with live query parameters
  const loadAlerts = useCallback((manualSync = false) => {
    if (manualSync) {
      setIsRefreshing(true);
    }

    const queryParams = new URLSearchParams();
    if (selectedRisk !== 'All') queryParams.append('risk_level', selectedRisk);
    if (selectedRegion !== 'All') queryParams.append('state', selectedRegion);

    fetch(`/api/outbreaks?${queryParams.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (data.alerts) {
          setAlerts(data.alerts);
        }
        if (data.surveillanceWeek) {
          setSurveillanceWeek(data.surveillanceWeek);
        }
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLastRefreshed(`Updated at ${timeStr}`);
        if (manualSync) {
          setSyncBanner(true);
          setTimeout(() => setSyncBanner(false), 4000);
        }
      })
      .catch(err => console.error('Error fetching outbreak alerts:', err))
      .finally(() => {
        setIsLoading(false);
        setIsRefreshing(false);
      });
  }, [selectedRisk, selectedRegion]);

  // Initial load & whenever filters change
  useEffect(() => {
    loadAlerts(false);
  }, [loadAlerts]);

  // Automated Background Polling every 60 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      loadAlerts(false);
    }, 60000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadAlerts(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadAlerts]);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-6">
      
      {/* Header Banner - Responsive and Beautiful Typography */}
      <div className="glass-panel p-4 sm:p-5 border border-slate-800 flex flex-col gap-3 rounded-2xl">
        <div className="w-full">
          {/* Title & Live Badge Row */}
          <div className="flex items-start justify-between gap-2.5 mb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 shrink-0">
                <Radio className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
              </div>
              <h2 className="text-base sm:text-lg md:text-xl font-bold text-white tracking-tight leading-snug">
                {t.outbreakHeader}
              </h2>
            </div>
            
            <div className="flex items-center gap-1.5 text-[10px] bg-slate-900/90 border border-slate-800 px-2.5 py-1 rounded-full text-slate-300 shrink-0 self-start mt-0.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              <span>{t.outbreakLiveBadge}</span>
            </div>
          </div>
          
          {/* Full Width Subtitle Description - Guaranteed 100% Width */}
          <p className="text-xs text-slate-300/90 w-full block leading-relaxed mb-3">
            {t.outbreakSubtitle}
          </p>

          {/* Action Row: Sync Button & Live Timestamp */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 flex-wrap">
            <button
              onClick={() => loadAlerts(true)}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 text-[11px] bg-slate-900 hover:bg-slate-800 text-teal-300 hover:text-white border border-teal-500/40 px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer shadow-sm disabled:opacity-50"
              title="Click to refresh live epidemiological signals from IDSP"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-teal-400' : 'text-teal-400'}`} />
              <span>{isRefreshing ? 'Syncing...' : 'Sync IDSP Feeds'}</span>
            </button>

            <span className="text-[10px] text-teal-400 font-mono">
              {surveillanceWeek} • {lastRefreshed}
            </span>
          </div>
        </div>
      </div>

      {/* Sync Confirmation Toast */}
      {syncBanner && (
        <div className="p-2.5 bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs rounded-xl flex items-center justify-between animate-slide-up shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Surveillance feed successfully synchronized with latest IDSP & NCDC epidemiological nodes.</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono">Live</span>
        </div>
      )}

      {/* Filter Controls: Stacked on Mobile, Flex on Desktop */}
      <div className={`flex flex-col ${isMobileMode ? 'gap-2' : 'sm:flex-row sm:items-center sm:justify-between gap-2.5'}`}>
        
        {/* State / Region Quick Filter */}
        <div className={`flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-2 rounded-xl text-xs ${isMobileMode ? 'w-full' : 'sm:w-auto'}`}>
          <Compass className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="text-slate-400 text-[11px] font-medium shrink-0">Region:</span>
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer flex-1"
          >
            {REGIONAL_OUTBREAK_FILTERS.map(rf => (
              <option key={rf.id} value={rf.id} className="bg-slate-950 text-white py-1">
                {rf.label}
              </option>
            ))}
          </select>
        </div>

        {/* Risk Level Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {['All', 'HIGH', 'MEDIUM'].map((level) => (
            <button
              key={level}
              onClick={() => setSelectedRisk(level)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl font-medium transition-all cursor-pointer shrink-0 ${
                selectedRisk === level
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 font-semibold'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {level === 'All' ? 'All Alerts' : `${level} Risk`}
            </button>
          ))}
        </div>

      </div>

      {isLoading ? (
        <div className="text-center py-10 text-slate-400 text-xs">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-400" />
          <p>Fetching real-time outbreak surveillance signals from IDSP...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="glass-panel p-8 text-center border border-slate-800 rounded-2xl text-slate-400 text-xs space-y-2">
          <ShieldAlert className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
          <h4 className="font-bold text-white text-sm">No Active Disease Alerts Reported for Selected Region</h4>
          <p className="max-w-md mx-auto text-slate-400">
            Standard community surveillance active. Routine preventive hygiene and vector control recommended.
          </p>
          <button
            onClick={() => { setSelectedRisk('All'); setSelectedRegion('All'); }}
            className="mt-2 text-teal-400 hover:underline cursor-pointer"
          >
            Reset Filters to View All India Alerts
          </button>
        </div>
      ) : (
        <div className={`grid ${isMobileMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'} gap-4`}>
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`glass-panel p-4 sm:p-5 border flex flex-col justify-between space-y-3.5 transition-all rounded-2xl ${
                alert.risk_level === 'HIGH'
                  ? 'border-rose-500/40 bg-rose-950/20 shadow-lg shadow-rose-950/30'
                  : 'border-amber-500/30 bg-amber-950/10'
              }`}
            >
              <div>
                {/* Header Tag */}
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className="font-bold text-white text-base leading-snug">{alert.disease}</span>
                  {alert.risk_level === 'HIGH' ? (
                    <span className="badge-emergency text-[10px] animate-pulse shrink-0">HIGH ALERT</span>
                  ) : (
                    <span className="badge-warning text-[10px] shrink-0">ADVISORY</span>
                  )}
                </div>

                {/* Region & Source */}
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span className="truncate">{alert.state_region}</span>
                  <span>•</span>
                  <span>{alert.updated_at}</span>
                </div>

                {/* Key Symptoms to Watch */}
                <div className="mb-2.5">
                  <span className="text-[11px] font-semibold text-slate-300 block mb-1">Warning Symptoms:</span>
                  <div className="flex flex-wrap gap-1">
                    {(alert.symptoms_to_watch || ['High Fever', 'Joint Pain']).map((sym, idx) => (
                      <span key={idx} className="bg-slate-900/90 text-teal-300 text-[10px] px-2 py-0.5 rounded border border-teal-500/20">
                        {sym}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Prevention Guidelines */}
                <p className="text-xs text-slate-300/90 leading-relaxed bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80">
                  {alert.advisory}
                </p>
              </div>

              <div className="text-[10px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800">
                <span>Source: Integrated Disease Surveillance (IDSP)</span>
                <span className="text-teal-400 font-semibold">{alert.cases_reported || 'Active Alert'}</span>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
