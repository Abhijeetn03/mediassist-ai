import React, { useState, useEffect } from 'react';
import { 
  Building2, MapPin, PhoneCall, Clock, ShieldCheck, Search, 
  Navigation, Hospital, Stethoscope, RefreshCw, Crosshair, Award, CheckCircle,
  ExternalLink, Compass, AlertCircle
} from 'lucide-react';
import { TRANSLATIONS } from '../utils/translations';

// Accurate Haversine distance calculator in kilometers
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

// Comprehensive Regional Indian States & Cities Registry
export const REGIONAL_PRESETS = [
  { id: 'live-gps', name: '📍 Real-Time Device GPS (Auto-Detect)', coords: null, group: 'Live Geolocation' },
  // Delhi NCR
  { id: 'delhi-central', name: 'New Delhi & Central (AIIMS, RML, LNJP)', coords: { lat: 28.6139, lon: 77.2090 }, group: 'Delhi NCR' },
  { id: 'delhi-south', name: 'South Delhi (Safdarjung, Mehrauli, Saket)', coords: { lat: 28.5244, lon: 77.1855 }, group: 'Delhi NCR' },
  { id: 'delhi-north', name: 'North Delhi (Civil Lines, Alipur, Jahangirpuri)', coords: { lat: 28.7041, lon: 77.1025 }, group: 'Delhi NCR' },
  { id: 'delhi-west', name: 'West Delhi (DDU Hospital, Najafgarh)', coords: { lat: 28.6219, lon: 77.0878 }, group: 'Delhi NCR' },
  { id: 'delhi-east', name: 'East Delhi & Shahdara (GTB Hospital, LBS)', coords: { lat: 28.6692, lon: 77.2954 }, group: 'Delhi NCR' },
  // Karnataka
  { id: 'bangalore', name: 'Bengaluru Urban & Rural (Victoria, Bowring, KC General)', coords: { lat: 12.9716, lon: 77.5946 }, group: 'Karnataka' },
  { id: 'mysuru', name: 'Mysuru (KR Hospital, Cheluvamba)', coords: { lat: 12.2958, lon: 76.6394 }, group: 'Karnataka' },
  { id: 'hubballi', name: 'Hubballi-Dharwad (KIMS Medical College)', coords: { lat: 15.3647, lon: 75.1240 }, group: 'Karnataka' },
  { id: 'mangaluru', name: 'Mangaluru (Wenlock District Hospital)', coords: { lat: 12.9141, lon: 74.8560 }, group: 'Karnataka' },
  // Maharashtra
  { id: 'mumbai', name: 'Mumbai Suburban & Thane (KEM, Sion, Cooper)', coords: { lat: 19.0760, lon: 72.8777 }, group: 'Maharashtra' },
  { id: 'pune', name: 'Pune & Pimpri-Chinchwad (Sassoon, YCM)', coords: { lat: 18.5204, lon: 73.8567 }, group: 'Maharashtra' },
  { id: 'nagpur', name: 'Nagpur (GMC Nagpur, AIIMS Nagpur)', coords: { lat: 21.1458, lon: 79.0882 }, group: 'Maharashtra' },
  // Gujarat
  { id: 'ahmedabad', name: 'Ahmedabad (Civil Hospital Asarwa, SVP)', coords: { lat: 23.0225, lon: 72.5714 }, group: 'Gujarat' },
  { id: 'surat', name: 'Surat (New Civil Hospital, SMIMER)', coords: { lat: 21.1702, lon: 72.8311 }, group: 'Gujarat' },
  { id: 'vadodara', name: 'Vadodara (SSG Hospital & Medical College)', coords: { lat: 22.3072, lon: 73.1812 }, group: 'Gujarat' },
  // Bihar
  { id: 'patna', name: 'Patna & Danapur (AIIMS Patna, PMCH, IGIMS, NMCH)', coords: { lat: 25.5941, lon: 85.1376 }, group: 'Bihar' },
  { id: 'gaya', name: 'Gaya (ANMMCH Hospital)', coords: { lat: 24.7914, lon: 85.0002 }, group: 'Bihar' },
  { id: 'muzaffarpur', name: 'Muzaffarpur (SKMCH)', coords: { lat: 26.1209, lon: 85.3647 }, group: 'Bihar' },
  // Uttar Pradesh
  { id: 'lucknow', name: 'Lucknow (KGMU, SGPGI, RMLIMS, Balrampur)', coords: { lat: 26.8467, lon: 80.9462 }, group: 'Uttar Pradesh' },
  { id: 'varanasi', name: 'Varanasi (IMS BHU, Sir Sunderlal Hospital)', coords: { lat: 25.3176, lon: 82.9739 }, group: 'Uttar Pradesh' },
  { id: 'kanpur', name: 'Kanpur (GSVM Medical College, Hallet LLR)', coords: { lat: 26.4499, lon: 80.3319 }, group: 'Uttar Pradesh' },
  { id: 'noida', name: 'Noida & Greater Noida (District Combined Hospital)', coords: { lat: 28.5355, lon: 77.3910 }, group: 'Uttar Pradesh' },
  // West Bengal
  { id: 'kolkata', name: 'Kolkata (SSKM, Medical College Kolkata, NRS)', coords: { lat: 22.5726, lon: 88.3639 }, group: 'West Bengal' },
  { id: 'siliguri', name: 'Siliguri & North Bengal (NBMCH)', coords: { lat: 26.7271, lon: 88.3953 }, group: 'West Bengal' },
  // Tamil Nadu
  { id: 'chennai', name: 'Chennai (Rajiv Gandhi General, Stanley, Kilpauk)', coords: { lat: 13.0827, lon: 80.2707 }, group: 'Tamil Nadu' },
  { id: 'coimbatore', name: 'Coimbatore (CMCH Government Medical College)', coords: { lat: 11.0168, lon: 76.9558 }, group: 'Tamil Nadu' },
  // Telangana & Andhra Pradesh
  { id: 'hyderabad', name: 'Hyderabad & Secunderabad (Osmania, Gandhi, NIMS)', coords: { lat: 17.3850, lon: 78.4867 }, group: 'Telangana & AP' },
  { id: 'visakhapatnam', name: 'Visakhapatnam (King George Hospital KGH)', coords: { lat: 17.6868, lon: 83.2185 }, group: 'Telangana & AP' },
  // Rajasthan
  { id: 'jaipur', name: 'Jaipur (SMS Hospital, JK Lon, Mahila Chikitsalaya)', coords: { lat: 26.9124, lon: 75.7873 }, group: 'Rajasthan' },
  { id: 'alwar', name: 'Alwar (Rajiv Gandhi General Hospital, Rampur PHC)', coords: { lat: 27.5530, lon: 76.6346 }, group: 'Rajasthan' },
  // Madhya Pradesh
  { id: 'bhopal', name: 'Bhopal (AIIMS Bhopal, Hamidia Hospital)', coords: { lat: 23.2599, lon: 77.4126 }, group: 'Madhya Pradesh' },
  { id: 'indore', name: 'Indore (MY Hospital, MGM Medical College)', coords: { lat: 22.7196, lon: 75.8577 }, group: 'Madhya Pradesh' },
  // Kerala
  { id: 'thiruvananthapuram', name: 'Thiruvananthapuram (Govt Medical College TVM)', coords: { lat: 8.5241, lon: 76.9366 }, group: 'Kerala' },
  { id: 'kochi', name: 'Kochi & Ernakulam (General Hospital Ernakulam)', coords: { lat: 9.9312, lon: 76.2673 }, group: 'Kerala' },
  // Punjab & Chandigarh
  { id: 'chandigarh', name: 'Chandigarh (PGIMER, GMCH Sector 32)', coords: { lat: 30.7333, lon: 76.7794 }, group: 'Punjab & Haryana' },
  { id: 'amritsar', name: 'Amritsar (Guru Nanak Dev Hospital & GMC)', coords: { lat: 31.6340, lon: 74.8723 }, group: 'Punjab & Haryana' },
  // East & North East
  { id: 'bhubaneswar', name: 'Bhubaneswar & Cuttack (AIIMS BBSR, Capital)', coords: { lat: 20.2961, lon: 85.8245 }, group: 'East & North-East' },
  { id: 'guwahati', name: 'Guwahati (Gauhati Medical College GMCH)', coords: { lat: 26.1445, lon: 91.7362 }, group: 'East & North-East' }
];

export default function ClinicLocator({ currentLang = 'English', isMobileMode = false, userProfile = null }) {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.English;

  // Initial location resolution based on userProfile or Bangalore default
  const getInitialSetup = () => {
    const loc = (userProfile?.location || '').toLowerCase();
    if (loc.includes('bangalore') || loc.includes('bengaluru') || loc.includes('karnataka')) {
      return { preset: 'bangalore', coords: { lat: 12.9716, lon: 77.5946 } };
    }
    if (loc.includes('patna') || loc.includes('bihar')) {
      return { preset: 'patna', coords: { lat: 25.5941, lon: 85.1376 } };
    }
    if (loc.includes('ahmedabad') || loc.includes('gujarat')) {
      return { preset: 'ahmedabad', coords: { lat: 23.0225, lon: 72.5714 } };
    }
    if (loc.includes('delhi')) {
      return { preset: 'delhi', coords: { lat: 28.6139, lon: 77.2090 } };
    }
    if (loc.includes('pune') || loc.includes('maharashtra')) {
      return { preset: 'pune', coords: { lat: 18.5204, lon: 73.8567 } };
    }
    return { preset: 'bangalore', coords: { lat: 12.9716, lon: 77.5946 } };
  };

  const initialSetup = getInitialSetup();
  const [clinics, setClinics] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedRegionPreset, setSelectedRegionPreset] = useState(initialSetup.preset);
  const [isLoading, setIsLoading] = useState(true);

  // Live GPS Geolocation State
  const [userCoords, setUserCoords] = useState(initialSetup.coords);
  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [isGpsActive, setIsGpsActive] = useState(false);

  // Dynamic nearby clinics fetcher based on active coordinates
  const fetchNearbyHospitals = (coords) => {
    if (!coords) return;
    setIsLoading(true);
    fetch(`/api/clinics/nearby?lat=${coords.lat}&lon=${coords.lon}`)
      .then(res => res.json())
      .then(data => {
        if (data.clinics && data.clinics.length > 0) {
          setClinics(data.clinics);
        }
      })
      .catch(err => {
        console.warn('Nearby dynamic fetch fallback to full list:', err);
        fetch('/api/clinics')
          .then(res => res.json())
          .then(allData => {
            if (allData.clinics) setClinics(allData.clinics);
          });
      })
      .finally(() => setIsLoading(false));
  };

  // 1. Initial Load: Fetch nearby clinics for default/profile location
  useEffect(() => {
    if (userCoords) {
      fetchNearbyHospitals(userCoords);
    } else {
      fetch('/api/clinics')
        .then(res => res.json())
        .then(data => {
          if (data.clinics) setClinics(data.clinics);
        })
        .finally(() => setIsLoading(false));
    }
  }, []);

  // 2. Proactive Auto-Detection of GPS on mount
  useEffect(() => {
    requestLiveGps(false);
  }, []);

  const requestLiveGps = (userInitiated = true) => {
    if (!navigator.geolocation) {
      if (userInitiated) {
        setLocationMessage('GPS Geolocation is not supported by your browser.');
      }
      return;
    }

    setIsLocating(true);
    if (userInitiated) {
      setLocationMessage('Acquiring real-time device GPS coordinates from satellite / network...');
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude
        };
        setUserCoords(coords);
        setIsGpsActive(true);
        setIsLocating(false);
        setSelectedRegionPreset('live-gps');
        setLocationMessage(`Live GPS Connected: [${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}]. Dynamically loading nearby hospitals!`);
        fetchNearbyHospitals(coords);
        setTimeout(() => setLocationMessage(''), 7000);
      },
      (error) => {
        setIsLocating(false);
        console.log('Geolocation query:', error.message);
        if (userInitiated) {
          if (error.code === 1) {
            setLocationMessage('Location permission denied. Showing health centres for selected region.');
          } else {
            const fallback = initialSetup.coords;
            setUserCoords(fallback);
            setSelectedRegionPreset(initialSetup.preset);
            setLocationMessage(`Simulated location set to ${initialSetup.preset}. Showing nearest health centres.`);
            fetchNearbyHospitals(fallback);
          }
          setTimeout(() => setLocationMessage(''), 7000);
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  };

  // Handle region preset selection
  const handleRegionPresetChange = (presetId) => {
    setSelectedRegionPreset(presetId);
    if (presetId === 'live-gps') {
      requestLiveGps(true);
    } else {
      const match = REGIONAL_PRESETS.find(p => p.id === presetId);
      if (match && match.coords) {
        setUserCoords(match.coords);
        setIsGpsActive(false);
        setLocationMessage(`Location set to ${match.name}. Dynamically loading nearby health centres!`);
        fetchNearbyHospitals(match.coords);
        setTimeout(() => setLocationMessage(''), 6000);
      }
    }
  };

  const types = ['All', 'PHC', 'CHC', 'Urban PHC', 'Sub-Centre', 'District Hospital'];

  // Process clinics with live distances and dynamic sorting
  const processedClinics = clinics.map(c => {
    let distanceKm = null;
    if (userCoords && c.latitude && c.longitude) {
      distanceKm = calculateHaversineDistance(userCoords.lat, userCoords.lon, c.latitude, c.longitude);
    }
    return {
      ...c,
      liveDistance: distanceKm
    };
  });

  // Sort by live distance if coordinates are present
  if (userCoords) {
    processedClinics.sort((a, b) => {
      if (a.liveDistance === null) return 1;
      if (b.liveDistance === null) return -1;
      return a.liveDistance - b.liveDistance;
    });
  }

  // Determine active state/group to restrain other states until nothing is available
  const currentPreset = REGIONAL_PRESETS.find(p => p.id === selectedRegionPreset);
  let activeState = currentPreset?.group || 'Delhi NCR';
  if (selectedRegionPreset.startsWith('delhi')) activeState = 'Delhi NCR';

  // Restrain showing other states' PHCs: strictly enforce nearby radius (within 65 km)
  const locallyRestrainedClinics = (!searchQuery.trim())
    ? processedClinics.filter(c => {
        // If distance is known, strictly require within 65 km (prevents showing other states)
        if (c.liveDistance !== null) return c.liveDistance <= 65;
        if (c.state && (c.state.toLowerCase().includes(activeState.toLowerCase()) || activeState.toLowerCase().includes(c.state.toLowerCase()))) return true;
        if (c.district && c.district.toLowerCase().includes(activeState.toLowerCase())) return true;
        return false;
      })
    : processedClinics;

  // Use restrained pool if at least 1 clinic available, never dump distant states
  const displayPool = locallyRestrainedClinics.length > 0 ? locallyRestrainedClinics : processedClinics;

  const filteredClinics = displayPool.filter(c => {
    const term = searchQuery.toLowerCase();
    const matchesSearch = 
      (c.name && c.name.toLowerCase().includes(term)) ||
      (c.district && c.district.toLowerCase().includes(term)) ||
      (c.state && c.state.toLowerCase().includes(term)) ||
      (c.type && c.type.toLowerCase().includes(term));

    const matchesType = selectedType === 'All' || (c.type && c.type.toLowerCase().includes(selectedType.toLowerCase()));
    return matchesSearch && matchesType;
  });

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-6">
      
      {/* Search & Location Bar */}
      <div className="glass-panel p-4 sm:p-5 md:p-6 border border-slate-800 flex flex-col gap-3.5 sm:gap-4 rounded-2xl">
        <div className={`flex ${isMobileMode ? 'flex-col gap-3' : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'}`}>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-teal-400 shrink-0" />
              <h2 className="text-lg sm:text-2xl font-bold text-white tracking-tight">{t.clinicHeader}</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              {t.clinicSubtitle}
            </p>
          </div>

          {/* GPS Location Button */}
          <button
            onClick={() => requestLiveGps(true)}
            disabled={isLocating}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer ${
              isMobileMode ? 'w-full' : 'w-full sm:w-auto shrink-0'
            } ${
              isGpsActive
                ? 'bg-emerald-950/80 border border-emerald-500 text-emerald-300 ring-1 ring-emerald-500/50'
                : 'bg-teal-600 hover:bg-teal-500 text-white shadow-teal-600/30'
            }`}
          >
            {isLocating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Crosshair className="w-4 h-4" />
            )}
            <span>{isGpsActive ? 'Live GPS Active' : '📍 Auto-Detect My GPS'}</span>
          </button>
        </div>

        {/* Dynamic Location Quick Selector Dropdown with Grouped States */}
        <div className="flex flex-col gap-2 bg-slate-900/80 border border-slate-800 p-3 rounded-xl">
          <div className="flex items-center gap-1.5 text-xs text-teal-300 font-semibold shrink-0">
            <Compass className="w-4 h-4 text-teal-400" />
            <span>Select District / Location (स्थान चुनें):</span>
          </div>
          <select
            value={selectedRegionPreset}
            onChange={(e) => handleRegionPresetChange(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg py-2 px-3 text-xs text-white font-medium cursor-pointer focus:outline-none focus:border-teal-500"
          >
            {Array.from(new Set(REGIONAL_PRESETS.map(p => p.group))).map(grp => (
              <optgroup key={grp} label={`── ${grp} ──`} className="bg-slate-900 text-teal-400 font-bold">
                {REGIONAL_PRESETS.filter(p => p.group === grp).map(preset => (
                  <option key={preset.id} value={preset.id} className="bg-slate-950 text-white font-normal py-1">
                    {preset.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Location Status Alert Bar */}
        {locationMessage && (
          <div className="p-2.5 bg-slate-900 border border-teal-500/40 text-teal-300 text-xs rounded-xl flex items-center gap-2 animate-slide-up shadow-sm">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{locationMessage}</span>
          </div>
        )}

        {/* Search Input Bar with Guaranteed Non-Overlapping Icon */}
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder={t.clinicSearchPlaceholder || 'Search block, village, or PHC name...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
            className="glass-input w-full text-xs py-2.5 pr-3 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Facility Type Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {types.map((type) => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer shrink-0 ${
              selectedType === type
                ? 'bg-teal-600 text-white shadow-md'
                : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
        <span className="text-[11px] text-slate-400 ml-auto hidden sm:inline shrink-0">
          {filteredClinics.length} Health Centres Available
        </span>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-slate-400 text-xs">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-400" />
          <p>Locating registered Primary Health Centres...</p>
        </div>
      ) : (
        /* Clinic Cards Grid: 1 Column in Mobile View, 2 Columns in Desktop */
        <div className={`grid ${isMobileMode ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'} gap-4`}>
          {filteredClinics.map((clinic, index) => {
            const isNearest = userCoords && index === 0 && clinic.liveDistance !== null;
            return (
              <div 
                key={clinic.id} 
                className={`glass-panel p-4 sm:p-5 border flex flex-col justify-between space-y-3.5 transition-all rounded-2xl ${
                  isNearest 
                    ? 'border-emerald-500/70 bg-emerald-950/20 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/50' 
                    : 'border-slate-800 hover:border-teal-500/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider block">
                          {clinic.type}
                        </span>
                        {isNearest && (
                          <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                            <Award className="w-2.5 h-2.5 text-emerald-400" /> Nearest Facility to You
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white leading-snug">{clinic.name}</h3>
                    </div>

                    {clinic.emergency_available ? (
                      <span className="bg-rose-950/70 border border-rose-500/40 text-rose-300 text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 animate-pulse">
                        24/7 SOS
                      </span>
                    ) : (
                      <span className="bg-slate-900 border border-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded-full shrink-0">
                        Standard OPD
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">
                      {clinic.district} {clinic.state ? `, ${clinic.state}` : ''}
                      <strong className="text-teal-300 ml-1.5">
                        • {clinic.liveDistance !== null ? `${clinic.liveDistance} km away` : clinic.distance || 'Nearby'}
                      </strong>
                    </span>
                  </div>

                  {/* Medical Facilities List */}
                  {clinic.facilities && (
                    <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 mb-2 space-y-1">
                      <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider block">Available Services:</span>
                      <ul className="text-[11px] text-slate-300 space-y-0.5">
                        {(Array.isArray(clinic.facilities) ? clinic.facilities.slice(0, 3) : []).map((fac, idx) => (
                          <li key={idx} className="flex items-center gap-1 truncate">
                            <span className="w-1 h-1 rounded-full bg-teal-400 shrink-0" />
                            <span>{fac}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950/40 p-2 rounded-xl border border-slate-800/60">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Duty Doctors</span>
                      <span className="text-slate-200 font-semibold">{clinic.doctors_available || 2} Available</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Bed Capacity</span>
                      <span className="text-slate-200 font-semibold">{clinic.beds_total || 6} Beds</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons: Direct Call & Live Google Maps Navigation */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                  <a
                    href={`tel:${clinic.contact || clinic.phone || '108'}`}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all font-medium cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-teal-400" />
                    <span>Call Centre</span>
                  </a>
                  <a
                    href={
                      userCoords
                        ? `https://www.google.com/maps/dir/?api=1&origin=${userCoords.lat},${userCoords.lon}&destination=${clinic.latitude},${clinic.longitude}`
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic.name + ' ' + (clinic.district || ''))}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 btn-primary text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all font-medium cursor-pointer shadow-md"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Directions</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
