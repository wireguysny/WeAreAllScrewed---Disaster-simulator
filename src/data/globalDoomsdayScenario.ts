import { GlobalExchangeArc, HostileAttackScenario } from '../types/simulation';

export const GLOBAL_DOOMSDAY_SCENARIO_ID = 'mother-fcker-global-exchange';

// Real-world strategic launch zones (silo fields, SSBN patrol boxes, mobile ICBM corridors)
const LAUNCH_ZONES = {
  usMinot: { lat: 48.42, lon: -101.36 },
  usMalmstrom: { lat: 47.51, lon: -111.18 },
  usWarren: { lat: 41.15, lon: -104.86 },
  usAtlanticSSBN: { lat: 36.5, lon: -42.0 },
  usPacificSSBN: { lat: 28.0, lon: -152.0 },
  usGuamBomber: { lat: 13.58, lon: 144.92 },
  ukVanguardSSBN: { lat: 57.5, lon: -16.5 },
  frTriomphantSSBN: { lat: 45.8, lon: -8.5 },
  ruDombarovsky: { lat: 51.09, lon: 59.84 },
  ruTatishchevo: { lat: 51.67, lon: 45.57 },
  ruUzhur: { lat: 55.31, lon: 89.83 },
  ruKozelsk: { lat: 54.03, lon: 35.78 },
  ruBarentsSSBN: { lat: 71.5, lon: 36.0 },
  ruOkhotskSSBN: { lat: 53.5, lon: 149.0 },
  cnYumenSilos: { lat: 40.28, lon: 97.04 },
  cnHamiSilos: { lat: 42.82, lon: 93.51 },
  cnOrdosSilos: { lat: 39.61, lon: 109.78 },
  cnHainanSSBN: { lat: 18.21, lon: 109.68 },
  dprkSohae: { lat: 39.66, lon: 124.71 },
  dprkPyongyang: { lat: 39.04, lon: 125.76 },
  inOdishaAgni: { lat: 20.76, lon: 87.08 },
  inArihantSSBN: { lat: 15.8, lon: 84.5 },
  pkSargodha: { lat: 32.08, lon: 72.67 },
  pkKhuzdar: { lat: 27.8, lon: 66.61 },
  ilSdotMicha: { lat: 31.73, lon: 34.93 },
  ilDolphinSub: { lat: 33.4, lon: 31.2 },
  irIsfahan: { lat: 32.65, lon: 51.67 },
  irTabriz: { lat: 38.08, lon: 46.29 },
};

// 92 primary global strategic complexes across every continent & theater
// representing ~4,380 deployed MIRV & theater warheads (~1,520 Mt total yield)
const GLOBAL_INCOMING_TARGETS: Array<{
  id: string;
  label: string;
  lat: number;
  lon: number;
  yieldKt: number;
  burstType: 'surface' | 'airburst';
  targetType: string;
  warheads: number;
}> = [
  // === NORTH AMERICA (US Triad Silos, C2, Naval/Bomber Bases & Major Metros) ===
  { id: 'mf-us-1', label: 'Washington, D.C. / Pentagon (US)', lat: 38.8719, lon: -77.0563, yieldKt: 800, burstType: 'surface', targetType: 'National C2 / Decapitation (12 MIRVs)', warheads: 12 },
  { id: 'mf-us-2', label: 'Offutt AFB / STRATCOM, NE (US)', lat: 41.1183, lon: -95.9125, yieldKt: 800, burstType: 'surface', targetType: 'Nuclear Command Bunker (8 MIRVs)', warheads: 8 },
  { id: 'mf-us-3', label: 'Cheyenne Mountain / NORAD, CO (US)', lat: 38.7442, lon: -104.8466, yieldKt: 800, burstType: 'surface', targetType: 'Hardened Aerospace C2 (10 MIRVs)', warheads: 10 },
  { id: 'mf-us-4', label: 'Malmstrom ICBM Silo Field, MT (US)', lat: 47.507, lon: -111.183, yieldKt: 800, burstType: 'surface', targetType: '150 Minuteman III Silos (300 Warheads)', warheads: 300 },
  { id: 'mf-us-5', label: 'Minot AFB & ICBM Field, ND (US)', lat: 48.4156, lon: -101.3578, yieldKt: 800, burstType: 'surface', targetType: '150 Silos + B-52H Wing (310 Warheads)', warheads: 310 },
  { id: 'mf-us-6', label: 'F.E. Warren ICBM Field, WY (US)', lat: 41.1456, lon: -104.862, yieldKt: 800, burstType: 'surface', targetType: '150 Minuteman III Silos (300 Warheads)', warheads: 300 },
  { id: 'mf-us-7', label: 'Whiteman AFB (B-2 Wing), MO (US)', lat: 38.7303, lon: -93.5479, yieldKt: 500, burstType: 'surface', targetType: 'Stealth Bomber Base (6 MIRVs)', warheads: 6 },
  { id: 'mf-us-8', label: 'Naval Base Kitsap / Bangor, WA (US)', lat: 47.7294, lon: -122.7126, yieldKt: 800, burstType: 'surface', targetType: 'Pacific Ohio SSBN Base (10 MIRVs)', warheads: 10 },
  { id: 'mf-us-9', label: 'Naval Sub Base Kings Bay, GA (US)', lat: 30.7995, lon: -81.5594, yieldKt: 800, burstType: 'surface', targetType: 'Atlantic Ohio SSBN Base (10 MIRVs)', warheads: 10 },
  { id: 'mf-us-10', label: 'Norfolk Naval Base, VA (US)', lat: 36.9467, lon: -76.3016, yieldKt: 500, burstType: 'surface', targetType: 'Atlantic Fleet Carrier HQ (8 MIRVs)', warheads: 8 },
  { id: 'mf-us-11', label: 'New York City Metro (US)', lat: 40.7128, lon: -74.006, yieldKt: 800, burstType: 'airburst', targetType: 'Countervalue Financial Core (14 MIRVs)', warheads: 14 },
  { id: 'mf-us-12', label: 'Los Angeles / San Diego Corridor (US)', lat: 34.0522, lon: -118.2437, yieldKt: 800, burstType: 'airburst', targetType: 'Countervalue & Pacific Fleet (12 MIRVs)', warheads: 12 },
  { id: 'mf-us-13', label: 'Chicago Industrial & Rail Hub (US)', lat: 41.8781, lon: -87.6298, yieldKt: 800, burstType: 'airburst', targetType: 'Countervalue / Logistics (10 MIRVs)', warheads: 10 },
  { id: 'mf-us-14', label: 'Houston / Gulf Refining Corridor (US)', lat: 29.7604, lon: -95.3698, yieldKt: 800, burstType: 'surface', targetType: 'Energy & Petrochemical Core (10 MIRVs)', warheads: 10 },
  { id: 'mf-us-15', label: 'San Francisco Bay / Silicon Valley (US)', lat: 37.7749, lon: -122.4194, yieldKt: 500, burstType: 'airburst', targetType: 'Tech / Port Countervalue (8 MIRVs)', warheads: 8 },
  { id: 'mf-us-16', label: 'Dallas–Fort Worth & Pantex, TX (US)', lat: 32.7767, lon: -96.797, yieldKt: 500, burstType: 'airburst', targetType: 'Defense & Warhead Logistics (8 MIRVs)', warheads: 8 },
  { id: 'mf-us-17', label: 'Boston / Northeast Corridor (US)', lat: 42.3601, lon: -71.0589, yieldKt: 500, burstType: 'airburst', targetType: 'Countervalue Metro (6 MIRVs)', warheads: 6 },
  { id: 'mf-us-18', label: 'Atlanta / Southeast Logistics (US)', lat: 33.749, lon: -84.388, yieldKt: 500, burstType: 'airburst', targetType: 'Transport & C2 Hub (6 MIRVs)', warheads: 6 },
  { id: 'mf-us-19', label: 'Pearl Harbor / INDOPACOM, HI (US)', lat: 21.3445, lon: -157.9749, yieldKt: 500, burstType: 'surface', targetType: 'Pacific Theater HQ (8 MIRVs)', warheads: 8 },
  { id: 'mf-us-20', label: 'Fort Greely GMD Interceptors, AK (US)', lat: 63.972, lon: -145.734, yieldKt: 500, burstType: 'surface', targetType: 'Ballistic Missile Defense (6 MIRVs)', warheads: 6 },
  { id: 'mf-ca-1', label: 'Toronto & Ottawa (Canada / NORAD)', lat: 43.6532, lon: -79.3832, yieldKt: 500, burstType: 'airburst', targetType: 'NORAD Allied Capital & Metro (8 MIRVs)', warheads: 8 },
  { id: 'mf-ca-2', label: 'Halifax / CFB Esquimalt Naval (Canada)', lat: 44.6488, lon: -63.5752, yieldKt: 300, burstType: 'surface', targetType: 'NATO Atlantic Convoy Port (4 MIRVs)', warheads: 4 },

  // === EUROPE & NATO (Plan A Theater + UK/France Deterrents + Strategic Capitals) ===
  { id: 'mf-eu-1', label: 'London / Whitehall & Northwood (UK)', lat: 51.5074, lon: -0.1278, yieldKt: 800, burstType: 'airburst', targetType: 'Nuclear Power Capital & C2 (12 MIRVs)', warheads: 12 },
  { id: 'mf-eu-2', label: 'HMNB Clyde / Faslane (UK)', lat: 56.066, lon: -4.819, yieldKt: 800, burstType: 'surface', targetType: 'Vanguard SSBN Base (8 MIRVs)', warheads: 8 },
  { id: 'mf-eu-3', label: 'Paris / Taverny C2 (France)', lat: 48.8566, lon: 2.3522, yieldKt: 800, burstType: 'airburst', targetType: 'Force de Frappe Capital (12 MIRVs)', warheads: 12 },
  { id: 'mf-eu-4', label: 'Île Longue / Brest SSBN Base (France)', lat: 48.305, lon: -4.506, yieldKt: 800, burstType: 'surface', targetType: 'Triomphant SSBN Base (8 MIRVs)', warheads: 8 },
  { id: 'mf-eu-5', label: 'Brussels / SHAPE NATO HQ (Belgium)', lat: 50.8503, lon: 4.3517, yieldKt: 500, burstType: 'surface', targetType: 'NATO Alliance Command (8 MIRVs)', warheads: 8 },
  { id: 'mf-eu-6', label: 'Ramstein & Büchel Air Bases (Germany)', lat: 49.4369, lon: 7.6003, yieldKt: 300, burstType: 'surface', targetType: 'NATO B61 Nuclear Sharing (10 Warheads)', warheads: 10 },
  { id: 'mf-eu-7', label: 'Berlin & Frankfurt Corridor (Germany)', lat: 52.52, lon: 13.405, yieldKt: 500, burstType: 'airburst', targetType: 'Allied Capital & Logistics (10 MIRVs)', warheads: 10 },
  { id: 'mf-eu-8', label: 'Rotterdam / Volkel NATO Port (Netherlands)', lat: 51.9244, lon: 4.4777, yieldKt: 500, burstType: 'surface', targetType: 'Europe Main Port & B61 Base (8 MIRVs)', warheads: 8 },
  { id: 'mf-eu-9', label: 'Warsaw & Redzikowo Aegis Ashore (Poland)', lat: 52.2297, lon: 21.0122, yieldKt: 500, burstType: 'surface', targetType: 'Eastern Flank C2 & BMD (14 Warheads)', warheads: 14 },
  { id: 'mf-eu-10', label: 'Aviano / Ghedi & Rome (Italy)', lat: 41.9028, lon: 12.4964, yieldKt: 500, burstType: 'surface', targetType: 'NATO B61 & Med Command (10 Warheads)', warheads: 10 },
  { id: 'mf-eu-11', label: 'Madrid & Rota Naval Base (Spain)', lat: 40.4168, lon: -3.7038, yieldKt: 500, burstType: 'airburst', targetType: 'Allied Capital & Aegis Port (6 MIRVs)', warheads: 6 },
  { id: 'mf-eu-12', label: 'Stockholm & Gotland Corridor (Sweden)', lat: 59.3293, lon: 18.0686, yieldKt: 300, burstType: 'airburst', targetType: 'Baltic NATO Chokepoint (6 Warheads)', warheads: 6 },
  { id: 'mf-eu-13', label: 'Helsinki & Arctic Radar Belt (Finland)', lat: 60.1699, lon: 24.9384, yieldKt: 300, burstType: 'surface', targetType: 'NATO Northern Flank (6 Warheads)', warheads: 6 },
  { id: 'mf-eu-14', label: 'Incirlik Air Base & Istanbul (Turkey)', lat: 37.0021, lon: 35.4259, yieldKt: 500, burstType: 'surface', targetType: 'NATO B61 Vault & Bosporus (10 Warheads)', warheads: 10 },
  { id: 'mf-eu-15', label: 'Kyiv & Western Rail Corridor (Ukraine)', lat: 50.4501, lon: 30.5234, yieldKt: 300, burstType: 'surface', targetType: 'Plan A Theater Escalation (12 Warheads)', warheads: 12 },
  { id: 'mf-eu-16', label: 'Deveselu Aegis Ashore & Bucharest (Romania)', lat: 44.4268, lon: 26.1025, yieldKt: 300, burstType: 'surface', targetType: 'Black Sea NATO BMD (6 Warheads)', warheads: 6 },
  { id: 'mf-eu-17', label: 'Keflavik GIUK Gap Base (Iceland)', lat: 63.985, lon: -22.6056, yieldKt: 300, burstType: 'surface', targetType: 'North Atlantic ASW Hub (4 Warheads)', warheads: 4 },

  // === RUSSIA & BELARUS (RVSN Silo Fields, Borei SSBNs, Perimeter Bunkers, Metros) ===
  { id: 'mf-ru-1', label: 'Moscow / Kremlin & Yamantau C2 (Russia)', lat: 55.7558, lon: 37.6173, yieldKt: 475, burstType: 'surface', targetType: 'ABM Ring & National C2 (48 Warheads)', warheads: 48 },
  { id: 'mf-ru-2', label: 'Saint Petersburg & Kronstadt (Russia)', lat: 59.9343, lon: 30.3351, yieldKt: 475, burstType: 'airburst', targetType: 'Baltic Fleet & Countervalue (16 MIRVs)', warheads: 16 },
  { id: 'mf-ru-3', label: 'Gadzhiyevo / Murmansk Northern Fleet (Russia)', lat: 69.255, lon: 33.326, yieldKt: 475, burstType: 'surface', targetType: 'Borei SSBN Bastion (18 MIRVs)', warheads: 18 },
  { id: 'mf-ru-4', label: 'Kaliningrad Exclave (Russia)', lat: 54.7104, lon: 20.4522, yieldKt: 300, burstType: 'surface', targetType: 'Iskander / Plan A Theater (12 Warheads)', warheads: 12 },
  { id: 'mf-ru-5', label: 'Kozelsk ICBM Silo Division (Russia)', lat: 54.033, lon: 35.783, yieldKt: 475, burstType: 'surface', targetType: 'Yars Silo Complex (80 Warheads)', warheads: 80 },
  { id: 'mf-ru-6', label: 'Tatishchevo ICBM Silo Division (Russia)', lat: 51.67, lon: 45.57, yieldKt: 475, burstType: 'surface', targetType: 'Topol-M / Yars Silos (120 Warheads)', warheads: 120 },
  { id: 'mf-ru-7', label: 'Dombarovsky / Yasny Avangard Field (Russia)', lat: 51.09, lon: 59.84, yieldKt: 475, burstType: 'surface', targetType: 'Heavy ICBM / Avangard Silos (110 Warheads)', warheads: 110 },
  { id: 'mf-ru-8', label: 'Uzhur Sarmat Heavy ICBM Field (Russia)', lat: 55.31, lon: 89.83, yieldKt: 475, burstType: 'surface', targetType: 'RS-28 Sarmat Silos (110 Warheads)', warheads: 110 },
  { id: 'mf-ru-9', label: 'Engels-2 Strategic Bomber Base (Russia)', lat: 51.483, lon: 46.203, yieldKt: 475, burstType: 'surface', targetType: 'Tu-160 / Tu-95MS Wing (10 Warheads)', warheads: 10 },
  { id: 'mf-ru-10', label: 'Vilyuchinsk / Kamchatka SSBN Base (Russia)', lat: 52.931, lon: 158.404, yieldKt: 475, burstType: 'surface', targetType: 'Pacific Borei SSBN Base (14 MIRVs)', warheads: 14 },
  { id: 'mf-ru-11', label: 'Vladivostok Pacific Fleet HQ (Russia)', lat: 43.1155, lon: 131.8855, yieldKt: 475, burstType: 'surface', targetType: 'Pacific Naval & Rail Hub (10 MIRVs)', warheads: 10 },
  { id: 'mf-ru-12', label: 'Yekaterinburg / Ural Defense Belt (Russia)', lat: 56.8389, lon: 60.6057, yieldKt: 475, burstType: 'surface', targetType: 'Perimeter / Defense Industry (12 MIRVs)', warheads: 12 },
  { id: 'mf-ru-13', label: 'Novosibirsk & Mobile ICBM Division (Russia)', lat: 55.0084, lon: 82.9357, yieldKt: 475, burstType: 'surface', targetType: 'Siberian Yars & Industry (16 MIRVs)', warheads: 16 },
  { id: 'mf-ru-14', label: 'Nizhny Novgorod / Sarov Nuclear Lab (Russia)', lat: 56.2965, lon: 43.9361, yieldKt: 475, burstType: 'surface', targetType: 'Warhead Assembly & Industry (10 MIRVs)', warheads: 10 },
  { id: 'mf-ru-15', label: 'Sevastopol / Black Sea Fleet (Crimea)', lat: 44.6166, lon: 33.5254, yieldKt: 300, burstType: 'surface', targetType: 'Black Sea Naval Command (8 Warheads)', warheads: 8 },
  { id: 'mf-by-1', label: 'Minsk / Forward Tactical Vaults (Belarus)', lat: 53.9006, lon: 27.559, yieldKt: 300, burstType: 'surface', targetType: 'Joint Russian Nuclear Storage (8 Warheads)', warheads: 8 },

  // === CHINA, EAST ASIA & INDO-PACIFIC (PLARF Silos, Taiwan Strait, Japan, Korea, DPRK, AUKUS) ===
  { id: 'mf-cn-1', label: 'Beijing / Western Hills Bunker (China)', lat: 39.9042, lon: 116.4074, yieldKt: 475, burstType: 'surface', targetType: 'CMC National Command (24 MIRVs)', warheads: 24 },
  { id: 'mf-cn-2', label: 'Yumen Silo Field, Gansu (China)', lat: 40.28, lon: 97.04, yieldKt: 475, burstType: 'surface', targetType: '120 PLARF DF-41 Silos (180 Warheads)', warheads: 180 },
  { id: 'mf-cn-3', label: 'Hami Silo Field, Xinjiang (China)', lat: 42.82, lon: 93.51, yieldKt: 475, burstType: 'surface', targetType: '110 PLARF ICBM Silos (160 Warheads)', warheads: 160 },
  { id: 'mf-cn-4', label: 'Yulin / Ordos Silo Field (China)', lat: 39.61, lon: 109.78, yieldKt: 475, burstType: 'surface', targetType: '90 PLARF ICBM Silos (130 Warheads)', warheads: 130 },
  { id: 'mf-cn-5', label: 'Yulin Naval Base, Hainan (China)', lat: 18.21, lon: 109.68, yieldKt: 475, burstType: 'surface', targetType: 'Type 094 SSBN Tunnel Base (12 MIRVs)', warheads: 12 },
  { id: 'mf-cn-6', label: 'Shanghai / Yangtze Financial Core (China)', lat: 31.2304, lon: 121.4737, yieldKt: 475, burstType: 'airburst', targetType: 'Countervalue & Eastern Fleet (14 MIRVs)', warheads: 14 },
  { id: 'mf-cn-7', label: 'Guangzhou / Shenzhen Pearl Delta (China)', lat: 23.1291, lon: 113.2644, yieldKt: 475, burstType: 'airburst', targetType: 'Southern Industrial Core (12 MIRVs)', warheads: 12 },
  { id: 'mf-cn-8', label: 'Qingdao Northern Fleet HQ (China)', lat: 36.0671, lon: 120.3826, yieldKt: 475, burstType: 'surface', targetType: 'Submarine & Carrier Base (8 MIRVs)', warheads: 8 },
  { id: 'mf-cn-9', label: 'Chongqing / Lop Nur Interior C2 (China)', lat: 29.563, lon: 106.5516, yieldKt: 475, burstType: 'airburst', targetType: 'Inland Defense & Manufacturing (10 MIRVs)', warheads: 10 },
  { id: 'mf-tw-1', label: 'Taipei & Hsinchu Corridor (Taiwan)', lat: 25.033, lon: 121.5654, yieldKt: 300, burstType: 'airburst', targetType: 'Flashpoint Capital & Chip Core (8 Warheads)', warheads: 8 },
  { id: 'mf-kp-1', label: 'Pyongyang & Yongbyon Complex (DPRK)', lat: 39.0392, lon: 125.7625, yieldKt: 475, burstType: 'surface', targetType: 'DPRK Regime C2 & Nuclear Sites (22 Warheads)', warheads: 22 },
  { id: 'mf-kr-1', label: 'Seoul & Camp Humphreys (South Korea)', lat: 37.5665, lon: 126.978, yieldKt: 250, burstType: 'airburst', targetType: 'Allied Capital & USFK HQ (14 Warheads)', warheads: 14 },
  { id: 'mf-jp-1', label: 'Tokyo & Yokosuka 7th Fleet (Japan)', lat: 35.6762, lon: 139.6503, yieldKt: 500, burstType: 'airburst', targetType: 'Allied Capital & US 7th Fleet (14 MIRVs)', warheads: 14 },
  { id: 'mf-jp-2', label: 'Kadena Air Base, Okinawa (Japan)', lat: 26.3556, lon: 127.7679, yieldKt: 300, burstType: 'surface', targetType: 'Indo-Pacific Strike Wing (8 Warheads)', warheads: 8 },
  { id: 'mf-jp-3', label: 'Osaka / Sasebo Naval Corridor (Japan)', lat: 34.6937, lon: 135.5023, yieldKt: 300, burstType: 'airburst', targetType: 'Industrial & Naval Support (6 Warheads)', warheads: 6 },
  { id: 'mf-gu-1', label: 'Andersen AFB & Apra Harbor (Guam)', lat: 13.584, lon: 144.924, yieldKt: 500, burstType: 'surface', targetType: 'Second Island Chain Bomber Hub (8 Warheads)', warheads: 8 },
  { id: 'mf-au-1', label: 'Pine Gap Joint Satellite Facility (Australia)', lat: -23.799, lon: 133.737, yieldKt: 300, burstType: 'surface', targetType: 'SBIRS Missile Warning Node (4 Warheads)', warheads: 4 },
  { id: 'mf-au-2', label: 'Sydney & HMAS Stirling / Perth (Australia)', lat: -33.8688, lon: 151.2093, yieldKt: 300, burstType: 'airburst', targetType: 'AUKUS Fleet & Metro Hub (6 Warheads)', warheads: 6 },
  { id: 'mf-sg-1', label: 'Singapore / Malacca Strait (Singapore)', lat: 1.3521, lon: 103.8198, yieldKt: 300, burstType: 'surface', targetType: 'Global Maritime Chokepoint (4 Warheads)', warheads: 4 },

  // === SOUTH ASIA (Full India–Pakistan Countervalue & Counterforce Exchange) ===
  { id: 'mf-in-1', label: 'New Delhi / National Command (India)', lat: 28.6139, lon: 77.209, yieldKt: 150, burstType: 'airburst', targetType: 'SFC Capital & Countervalue (24 Warheads)', warheads: 24 },
  { id: 'mf-in-2', label: 'Mumbai & BARC Trombay (India)', lat: 19.076, lon: 72.8777, yieldKt: 150, burstType: 'airburst', targetType: 'Financial Core & Nuclear Lab (20 Warheads)', warheads: 20 },
  { id: 'mf-in-3', label: 'Bengaluru & Visakhapatnam SSBN (India)', lat: 17.6868, lon: 83.2185, yieldKt: 150, burstType: 'surface', targetType: 'INS Arihant Base & Aerospace (16 Warheads)', warheads: 16 },
  { id: 'mf-in-4', label: 'Kolkata & Ambala Air Command (India)', lat: 22.5726, lon: 88.3639, yieldKt: 150, burstType: 'airburst', targetType: 'Eastern Metro & Air Base (14 Warheads)', warheads: 14 },
  { id: 'mf-in-5', label: 'Chennai & Kalpakkam Corridor (India)', lat: 13.0827, lon: 80.2707, yieldKt: 100, burstType: 'airburst', targetType: 'Southern Industrial Port (10 Warheads)', warheads: 10 },
  { id: 'mf-pk-1', label: 'Islamabad / Rawalpindi SPD HQ (Pakistan)', lat: 33.6844, lon: 73.0479, yieldKt: 200, burstType: 'surface', targetType: 'Nuclear Command & Capital (22 Warheads)', warheads: 22 },
  { id: 'mf-pk-2', label: 'Karachi Naval & Port Core (Pakistan)', lat: 24.8607, lon: 67.0011, yieldKt: 200, burstType: 'airburst', targetType: 'Primary Port & Countervalue (20 Warheads)', warheads: 20 },
  { id: 'mf-pk-3', label: 'Lahore & Sargodha Missile Base (Pakistan)', lat: 31.5204, lon: 74.3587, yieldKt: 200, burstType: 'surface', targetType: 'Punjab Core & Ballistic Depots (22 Warheads)', warheads: 22 },
  { id: 'mf-pk-4', label: 'Khushab & Kahuta Nuclear Sites (Pakistan)', lat: 32.296, lon: 72.352, yieldKt: 200, burstType: 'surface', targetType: 'Plutonium & Enrichment Complex (12 Warheads)', warheads: 12 },

  // === MIDDLE EAST (Israel–Iran Samson Cascade & Persian Gulf Energy/C2 Chokepoints) ===
  { id: 'mf-il-1', label: 'Tel Aviv / HaKirya & Dimona (Israel)', lat: 32.0853, lon: 34.7818, yieldKt: 150, burstType: 'surface', targetType: 'Defense HQ & Negev Nuclear Site (14 Warheads)', warheads: 14 },
  { id: 'mf-ir-1', label: 'Tehran & Parchin Command (Iran)', lat: 35.6892, lon: 51.389, yieldKt: 200, burstType: 'surface', targetType: 'Regime C2 & Countervalue (18 Warheads)', warheads: 18 },
  { id: 'mf-ir-2', label: 'Natanz / Isfahan & Fordow (Iran)', lat: 33.724, lon: 51.727, yieldKt: 200, burstType: 'surface', targetType: 'Hardened Nuclear Facilities (12 Warheads)', warheads: 12 },
  { id: 'mf-ir-3', label: 'Bandar Abbas / Strait of Hormuz (Iran)', lat: 27.1832, lon: 56.2666, yieldKt: 150, burstType: 'surface', targetType: 'Naval & Energy Chokepoint (8 Warheads)', warheads: 8 },
  { id: 'mf-me-1', label: 'Al Udeid / Doha & Dubai Corridor (Gulf)', lat: 25.1173, lon: 51.315, yieldKt: 200, burstType: 'surface', targetType: 'CENTCOM Forward HQ & Oil Hub (8 Warheads)', warheads: 8 },
  { id: 'mf-me-2', label: 'Riyadh & Abqaiq Energy Core (Saudi Arabia)', lat: 24.7136, lon: 46.6753, yieldKt: 200, burstType: 'surface', targetType: 'Global Oil Processing Core (8 Warheads)', warheads: 8 },
  { id: 'mf-me-3', label: 'Cairo / Suez Canal Chokepoint (Egypt)', lat: 30.0444, lon: 31.2357, yieldKt: 150, burstType: 'surface', targetType: 'Strategic Maritime Chokepoint (6 Warheads)', warheads: 6 },

  // === INDIAN OCEAN & GLOBAL RELAY NODES ===
  { id: 'mf-io-1', label: 'Diego Garcia Joint Strategic Base (BIOT)', lat: -7.3195, lon: 72.4229, yieldKt: 300, burstType: 'surface', targetType: 'Indian Ocean B-2/SSGN Hub (4 Warheads)', warheads: 4 },
];

// Multi-faction intercontinental & theater ballistic trajectories across all 4 escalation waves
const GLOBAL_EXCHANGE_ARCS: GlobalExchangeArc[] = [
  // === WAVE 1: NATO–Russia Theater & Counterforce Opening (T+0 to T+15 min) ===
  { id: 'arc-w1-1', from: LAUNCH_ZONES.ruKozelsk, to: { lat: 52.23, lon: 21.01 }, faction: 'russia', wave: 1, label: 'Iskander / Kinzhal → Warsaw & Redzikowo', deliverySystem: 'RS-24 / Iskander-M', warheads: 14, yieldKt: 500 },
  { id: 'arc-w1-2', from: LAUNCH_ZONES.ruKozelsk, to: { lat: 49.44, lon: 7.6 }, faction: 'russia', wave: 1, label: 'Theater Salvo → Ramstein & Büchel', deliverySystem: 'RS-24 Yars', warheads: 10, yieldKt: 300 },
  { id: 'arc-w1-3', from: LAUNCH_ZONES.ruBarentsSSBN, to: { lat: 50.85, lon: 4.35 }, faction: 'russia', wave: 1, label: 'Borei SLBM → Brussels NATO HQ', deliverySystem: 'RSM-56 Bulava', warheads: 8, yieldKt: 500 },
  { id: 'arc-w1-4', from: LAUNCH_ZONES.ruBarentsSSBN, to: { lat: 56.07, lon: -4.82 }, faction: 'russia', wave: 1, label: 'Borei SLBM → HMNB Clyde', deliverySystem: 'RSM-56 Bulava', warheads: 8, yieldKt: 800 },
  { id: 'arc-w1-5', from: LAUNCH_ZONES.ruBarentsSSBN, to: { lat: 38.87, lon: -77.06 }, faction: 'russia', wave: 1, label: 'Depressed-Trajectory SLBM → Pentagon / DC', deliverySystem: 'RSM-56 Bulava', warheads: 12, yieldKt: 800 },
  { id: 'arc-w1-6', from: LAUNCH_ZONES.usAtlanticSSBN, to: { lat: 55.76, lon: 37.62 }, faction: 'us-nato', wave: 1, label: 'Trident II Counterforce → Moscow C2', deliverySystem: 'Trident II D5 (W88)', warheads: 24, yieldKt: 475 },
  { id: 'arc-w1-7', from: LAUNCH_ZONES.usAtlanticSSBN, to: { lat: 69.26, lon: 33.33 }, faction: 'us-nato', wave: 1, label: 'Trident II → Gadzhiyevo Northern Fleet', deliverySystem: 'Trident II D5 (W88)', warheads: 18, yieldKt: 475 },
  { id: 'arc-w1-8', from: LAUNCH_ZONES.ukVanguardSSBN, to: { lat: 55.76, lon: 37.62 }, faction: 'uk-france', wave: 1, label: 'UK Vanguard Trident II → Moscow', deliverySystem: 'UK Trident II', warheads: 24, yieldKt: 100 },
  { id: 'arc-w1-9', from: LAUNCH_ZONES.frTriomphantSSBN, to: { lat: 59.93, lon: 30.34 }, faction: 'uk-france', wave: 1, label: 'French M51 SLBM → St. Petersburg & Baltic', deliverySystem: 'M51.2 SLBM', warheads: 16, yieldKt: 100 },

  // === WAVE 2: Full US–Russia–NATO Strategic Triad & Perimeter Exchange (T+15 to T+45 min) ===
  { id: 'arc-w2-1', from: LAUNCH_ZONES.ruDombarovsky, to: { lat: 47.51, lon: -111.18 }, faction: 'russia', wave: 2, label: 'Sarmat / Avangard → Malmstrom Silos', deliverySystem: 'RS-28 Sarmat MIRV', warheads: 300, yieldKt: 800 },
  { id: 'arc-w2-2', from: LAUNCH_ZONES.ruTatishchevo, to: { lat: 48.42, lon: -101.36 }, faction: 'russia', wave: 2, label: 'RVSN Counterforce → Minot Silos & B-52', deliverySystem: 'RS-24 Yars MIRV', warheads: 310, yieldKt: 800 },
  { id: 'arc-w2-3', from: LAUNCH_ZONES.ruUzhur, to: { lat: 41.15, lon: -104.86 }, faction: 'russia', wave: 2, label: 'RS-28 Sarmat → F.E. Warren Silos', deliverySystem: 'RS-28 Sarmat MIRV', warheads: 300, yieldKt: 800 },
  { id: 'arc-w2-4', from: LAUNCH_ZONES.ruDombarovsky, to: { lat: 41.12, lon: -95.91 }, faction: 'russia', wave: 2, label: 'Counterforce → Offutt STRATCOM', deliverySystem: 'RS-28 Sarmat', warheads: 8, yieldKt: 800 },
  { id: 'arc-w2-5', from: LAUNCH_ZONES.ruUzhur, to: { lat: 38.74, lon: -104.85 }, faction: 'russia', wave: 2, label: 'Counterforce → Cheyenne Mountain', deliverySystem: 'RS-28 Sarmat', warheads: 10, yieldKt: 800 },
  { id: 'arc-w2-6', from: LAUNCH_ZONES.ruTatishchevo, to: { lat: 40.71, lon: -74.01 }, faction: 'russia', wave: 2, label: 'Countervalue → New York Metro', deliverySystem: 'RS-24 Yars MIRV', warheads: 14, yieldKt: 800 },
  { id: 'arc-w2-7', from: LAUNCH_ZONES.ruOkhotskSSBN, to: { lat: 34.05, lon: -118.24 }, faction: 'russia', wave: 2, label: 'Pacific Borei → Los Angeles Basin', deliverySystem: 'RSM-56 Bulava', warheads: 12, yieldKt: 800 },
  { id: 'arc-w2-8', from: LAUNCH_ZONES.ruOkhotskSSBN, to: { lat: 47.73, lon: -122.71 }, faction: 'russia', wave: 2, label: 'Pacific Borei → Bangor SSBN Base', deliverySystem: 'RSM-56 Bulava', warheads: 10, yieldKt: 800 },
  { id: 'arc-w2-9', from: LAUNCH_ZONES.ruBarentsSSBN, to: { lat: 30.8, lon: -81.56 }, faction: 'russia', wave: 2, label: 'Northern Borei → Kings Bay SSBN Base', deliverySystem: 'RSM-56 Bulava', warheads: 10, yieldKt: 800 },
  { id: 'arc-w2-10', from: LAUNCH_ZONES.ruTatishchevo, to: { lat: 41.88, lon: -87.63 }, faction: 'russia', wave: 2, label: 'Countervalue → Chicago Hub', deliverySystem: 'RS-24 Yars MIRV', warheads: 10, yieldKt: 800 },
  { id: 'arc-w2-11', from: LAUNCH_ZONES.ruDombarovsky, to: { lat: 29.76, lon: -95.37 }, faction: 'russia', wave: 2, label: 'Countervalue → Houston Energy Core', deliverySystem: 'RS-28 Sarmat', warheads: 10, yieldKt: 800 },
  { id: 'arc-w2-12', from: LAUNCH_ZONES.ruKozelsk, to: { lat: 51.51, lon: -0.13 }, faction: 'russia', wave: 2, label: 'Strategic Salvo → London', deliverySystem: 'RS-24 Yars MIRV', warheads: 12, yieldKt: 800 },
  { id: 'arc-w2-13', from: LAUNCH_ZONES.ruKozelsk, to: { lat: 48.86, lon: 2.35 }, faction: 'russia', wave: 2, label: 'Strategic Salvo → Paris', deliverySystem: 'RS-24 Yars MIRV', warheads: 12, yieldKt: 800 },
  { id: 'arc-w2-14', from: LAUNCH_ZONES.ruKozelsk, to: { lat: 52.52, lon: 13.41 }, faction: 'russia', wave: 2, label: 'Strategic Salvo → Berlin', deliverySystem: 'RS-24 Yars MIRV', warheads: 10, yieldKt: 500 },
  { id: 'arc-w2-15', from: LAUNCH_ZONES.ruTatishchevo, to: { lat: 41.9, lon: 12.5 }, faction: 'russia', wave: 2, label: 'Strategic Salvo → Rome & Aviano', deliverySystem: 'RS-24 Yars', warheads: 10, yieldKt: 500 },
  { id: 'arc-w2-16', from: LAUNCH_ZONES.ruTatishchevo, to: { lat: 37.0, lon: 35.43 }, faction: 'russia', wave: 2, label: 'Black Sea Salvo → Incirlik / Bosporus', deliverySystem: 'Iskander / Yars', warheads: 10, yieldKt: 500 },
  { id: 'arc-w2-17', from: LAUNCH_ZONES.usMinot, to: { lat: 51.67, lon: 45.57 }, faction: 'us-nato', wave: 2, label: 'Minuteman III → Tatishchevo Silos', deliverySystem: 'LGM-30G Minuteman III', warheads: 120, yieldKt: 300 },
  { id: 'arc-w2-18', from: LAUNCH_ZONES.usMalmstrom, to: { lat: 51.09, lon: 59.84 }, faction: 'us-nato', wave: 2, label: 'Minuteman III → Dombarovsky Silos', deliverySystem: 'LGM-30G Minuteman III', warheads: 110, yieldKt: 300 },
  { id: 'arc-w2-19', from: LAUNCH_ZONES.usWarren, to: { lat: 55.31, lon: 89.83 }, faction: 'us-nato', wave: 2, label: 'Minuteman III → Uzhur Sarmat Field', deliverySystem: 'LGM-30G Minuteman III', warheads: 110, yieldKt: 300 },
  { id: 'arc-w2-20', from: LAUNCH_ZONES.usAtlanticSSBN, to: { lat: 54.03, lon: 35.78 }, faction: 'us-nato', wave: 2, label: 'Trident II → Kozelsk Silo Field', deliverySystem: 'Trident II D5 (W88)', warheads: 80, yieldKt: 475 },
  { id: 'arc-w2-21', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 52.93, lon: 158.4 }, faction: 'us-nato', wave: 2, label: 'Pacific Trident II → Vilyuchinsk SSBN', deliverySystem: 'Trident II D5 (W88)', warheads: 14, yieldKt: 475 },
  { id: 'arc-w2-22', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 43.12, lon: 131.89 }, faction: 'us-nato', wave: 2, label: 'Pacific Trident II → Vladivostok', deliverySystem: 'Trident II D5', warheads: 10, yieldKt: 475 },
  { id: 'arc-w2-23', from: LAUNCH_ZONES.frTriomphantSSBN, to: { lat: 56.84, lon: 60.61 }, faction: 'uk-france', wave: 2, label: 'French M51 → Ural Defense Belt', deliverySystem: 'M51.2 SLBM', warheads: 12, yieldKt: 100 },
  { id: 'arc-w2-24', from: LAUNCH_ZONES.ukVanguardSSBN, to: { lat: 56.3, lon: 43.94 }, faction: 'uk-france', wave: 2, label: 'UK Vanguard → Nizhny Novgorod / Sarov', deliverySystem: 'UK Trident II', warheads: 10, yieldKt: 100 },

  // === WAVE 3: Indo-Pacific, China, DPRK, South Asia & Middle East Cascade (T+45 to T+90 min) ===
  { id: 'arc-w3-1', from: LAUNCH_ZONES.cnYumenSilos, to: { lat: 37.77, lon: -122.42 }, faction: 'china', wave: 3, label: 'DF-41 MIRV → San Francisco & West Coast', deliverySystem: 'DF-41 ICBM', warheads: 16, yieldKt: 500 },
  { id: 'arc-w3-2', from: LAUNCH_ZONES.cnHamiSilos, to: { lat: 21.34, lon: -157.97 }, faction: 'china', wave: 3, label: 'DF-41 → Pearl Harbor / INDOPACOM', deliverySystem: 'DF-41 ICBM', warheads: 8, yieldKt: 500 },
  { id: 'arc-w3-3', from: LAUNCH_ZONES.cnOrdosSilos, to: { lat: 13.58, lon: 144.92 }, faction: 'china', wave: 3, label: 'DF-26 Guam Killer → Andersen AFB', deliverySystem: 'DF-26 IRBM', warheads: 8, yieldKt: 500 },
  { id: 'arc-w3-4', from: LAUNCH_ZONES.cnOrdosSilos, to: { lat: 35.68, lon: 139.65 }, faction: 'china', wave: 3, label: 'DF-26 → Tokyo & Yokosuka 7th Fleet', deliverySystem: 'DF-26 IRBM', warheads: 14, yieldKt: 500 },
  { id: 'arc-w3-5', from: LAUNCH_ZONES.cnHainanSSBN, to: { lat: -23.8, lon: 133.74 }, faction: 'china', wave: 3, label: 'JL-3 SLBM → Pine Gap & AUKUS', deliverySystem: 'JL-3 SLBM', warheads: 10, yieldKt: 300 },
  { id: 'arc-w3-6', from: LAUNCH_ZONES.cnHainanSSBN, to: { lat: 25.03, lon: 121.57 }, faction: 'china', wave: 3, label: 'Theater Salvo → Taipei', deliverySystem: 'DF-17 / DF-21', warheads: 8, yieldKt: 300 },
  { id: 'arc-w3-7', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 39.9, lon: 116.41 }, faction: 'us-nato', wave: 3, label: 'Pacific Trident II → Beijing CMC', deliverySystem: 'Trident II D5 (W88)', warheads: 24, yieldKt: 475 },
  { id: 'arc-w3-8', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 40.28, lon: 97.04 }, faction: 'us-nato', wave: 3, label: 'US Counterforce → Yumen & Hami Silos', deliverySystem: 'Trident II / Minuteman III', warheads: 340, yieldKt: 475 },
  { id: 'arc-w3-9', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 31.23, lon: 121.47 }, faction: 'us-nato', wave: 3, label: 'Pacific Trident II → Shanghai & Qingdao', deliverySystem: 'Trident II D5', warheads: 22, yieldKt: 475 },
  { id: 'arc-w3-10', from: LAUNCH_ZONES.usGuamBomber, to: { lat: 18.21, lon: 109.68 }, faction: 'us-nato', wave: 3, label: 'B-2 / Trident → Hainan SSBN Base', deliverySystem: 'AGM-181 / Trident II', warheads: 12, yieldKt: 475 },
  { id: 'arc-w3-11', from: LAUNCH_ZONES.dprkSohae, to: { lat: 37.57, lon: 126.98 }, faction: 'dprk', wave: 3, label: 'DPRK Theater Salvo → Seoul & USFK', deliverySystem: 'KN-23 / Hwasong-12', warheads: 14, yieldKt: 250 },
  { id: 'arc-w3-12', from: LAUNCH_ZONES.dprkPyongyang, to: { lat: 35.68, lon: 139.65 }, faction: 'dprk', wave: 3, label: 'Hwasong-18 → Tokyo & Okinawa', deliverySystem: 'Hwasong-18 ICBM', warheads: 8, yieldKt: 250 },
  { id: 'arc-w3-13', from: LAUNCH_ZONES.usPacificSSBN, to: { lat: 39.04, lon: 125.76 }, faction: 'us-nato', wave: 3, label: 'Allied Counterforce → Pyongyang & Yongbyon', deliverySystem: 'Trident II D5', warheads: 22, yieldKt: 475 },

  // === WAVE 4: South Asian & Middle East Full Regional Nuclear Exchanges ===
  { id: 'arc-w4-1', from: LAUNCH_ZONES.pkSargodha, to: { lat: 28.61, lon: 77.21 }, faction: 'pakistan', wave: 4, label: 'Shaheen-III → New Delhi', deliverySystem: 'Shaheen-III MRBM', warheads: 24, yieldKt: 150 },
  { id: 'arc-w4-2', from: LAUNCH_ZONES.pkKhuzdar, to: { lat: 19.08, lon: 72.88 }, faction: 'pakistan', wave: 4, label: 'Shaheen-III → Mumbai', deliverySystem: 'Shaheen-III MRBM', warheads: 20, yieldKt: 150 },
  { id: 'arc-w4-3', from: LAUNCH_ZONES.pkSargodha, to: { lat: 22.57, lon: 88.36 }, faction: 'pakistan', wave: 4, label: 'Ababeel MIRV → Kolkata & Eastern Bases', deliverySystem: 'Ababeel MIRV', warheads: 14, yieldKt: 150 },
  { id: 'arc-w4-4', from: LAUNCH_ZONES.inOdishaAgni, to: { lat: 33.68, lon: 73.05 }, faction: 'india', wave: 4, label: 'Agni-IV/V → Islamabad / Rawalpindi', deliverySystem: 'Agni-V MIRV', warheads: 22, yieldKt: 200 },
  { id: 'arc-w4-5', from: LAUNCH_ZONES.inArihantSSBN, to: { lat: 24.86, lon: 67.0 }, faction: 'india', wave: 4, label: 'INS Arihant K-4 → Karachi', deliverySystem: 'K-4 SLBM', warheads: 20, yieldKt: 200 },
  { id: 'arc-w4-6', from: LAUNCH_ZONES.inOdishaAgni, to: { lat: 31.52, lon: 74.36 }, faction: 'india', wave: 4, label: 'Agni-III → Lahore & Sargodha', deliverySystem: 'Agni-III', warheads: 22, yieldKt: 200 },
  { id: 'arc-w4-7', from: LAUNCH_ZONES.inOdishaAgni, to: { lat: 29.56, lon: 106.55 }, faction: 'india', wave: 4, label: 'Agni-V Northern Deterrence → Western China', deliverySystem: 'Agni-V MIRV', warheads: 10, yieldKt: 200 },
  { id: 'arc-w4-8', from: LAUNCH_ZONES.irIsfahan, to: { lat: 32.09, lon: 34.78 }, faction: 'iran-coalition', wave: 4, label: 'Ballistic Mass Salvo → Tel Aviv & Negev', deliverySystem: 'Khorramshahr / Fattah', warheads: 14, yieldKt: 150 },
  { id: 'arc-w4-9', from: LAUNCH_ZONES.irTabriz, to: { lat: 25.12, lon: 51.32 }, faction: 'iran-coalition', wave: 4, label: 'Regional Salvo → Al Udeid & Gulf Energy', deliverySystem: 'Sejjil / Shahab', warheads: 16, yieldKt: 150 },
  { id: 'arc-w4-10', from: LAUNCH_ZONES.ilSdotMicha, to: { lat: 35.69, lon: 51.39 }, faction: 'israel', wave: 4, label: 'Jericho III (Samson) → Tehran', deliverySystem: 'Jericho III ICBM', warheads: 18, yieldKt: 200 },
  { id: 'arc-w4-11', from: LAUNCH_ZONES.ilDolphinSub, to: { lat: 33.72, lon: 51.73 }, faction: 'israel', wave: 4, label: 'Dolphin Sub Cruise → Natanz / Isfahan', deliverySystem: 'Popeye Turbo SLCM', warheads: 12, yieldKt: 200 },
  { id: 'arc-w4-12', from: LAUNCH_ZONES.ilDolphinSub, to: { lat: 27.18, lon: 56.27 }, faction: 'israel', wave: 4, label: 'Dolphin Sub → Bandar Abbas', deliverySystem: 'Popeye Turbo SLCM', warheads: 8, yieldKt: 150 },
  { id: 'arc-w4-13', from: LAUNCH_ZONES.cnHainanSSBN, to: { lat: -7.32, lon: 72.42 }, faction: 'china', wave: 4, label: 'DF-26 / JL-3 → Diego Garcia Base', deliverySystem: 'JL-3 SLBM', warheads: 4, yieldKt: 300 },
];

export const GLOBAL_DOOMSDAY_SCENARIO: HostileAttackScenario = {
  id: GLOBAL_DOOMSDAY_SCENARIO_ID,
  countryCode: 'GLOBAL',
  title: 'Mother F@#ker Scenario — Full Global Nuclear Exchange',
  aggressorName: 'All 9 Nuclear Powers + NATO & Regional Coalitions (Full Mobilization)',
  aggressorOrigin: { lat: 55.75, lon: 37.62 },
  defenderOrigin: { lat: 38.87, lon: -77.05 },
  likelihoodLabel: 'PLANETARY ALL-OUT WAR-GAME',
  triggerSummary:
    'Worst-case multi-theater global cascade modeled on Princeton "Plan A", US SIOP/OPLAN, Russian Perimeter ("Dead Hand"), FAS Nuclear Notebook arsenals, and Robock/Toon/Xia nuclear winter studies — committing every deployed nuclear triad, SSBN patrol, silo field, and regional arsenal simultaneously.',
  incomingTargets: GLOBAL_INCOMING_TARGETS.map((t) => ({
    id: t.id,
    label: t.label,
    lat: t.lat,
    lon: t.lon,
    yieldKt: t.yieldKt,
    burstType: t.burstType,
    targetType: t.targetType,
  })),
  responseHeadline: 'Global Launch-Under-Attack & Automated Retaliation (All Triads Expended)',
  responseTimeline: 'T+0m Theater Flashpoint · T+18m ICBM/SLBM Launch-on-Warning · T+45m Global Cascade · T+72h Planetary Fallout',
  responseDescription:
    'Every nuclear-armed state executes full strategic and theater launch protocols before command links fail: US/NATO Triad (Minuteman III, Ohio SSBNs, B-2/B-52, B61 sharing), UK Vanguard & French Triomphant deterrents, Russian RVSN silo/mobile forces + Borei SSBNs + Perimeter automated relay, China PLARF silo fields + Type 094 SSBNs, DPRK Hwasong salvos, full India–Pakistan countervalue exchange, and Israel–Iran Middle East escalation.',
  responseTargets: [
    { id: 'mf-resp-1', label: 'Moscow / Kremlin & Yamantau C2', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 475, deliverySystem: 'US/UK Trident II', targetType: 'C2 & ABM Ring' },
    { id: 'mf-resp-2', label: 'Dombarovsky & Uzhur Heavy Silos', country: 'Russia', lat: 51.09, lon: 59.84, yieldKt: 475, deliverySystem: 'Minuteman III / W88', targetType: 'RVSN Silo Fields' },
    { id: 'mf-resp-3', label: 'Yumen & Hami PLARF Silo Fields', country: 'China', lat: 40.28, lon: 97.04, yieldKt: 475, deliverySystem: 'Pacific Trident II', targetType: 'PLARF ICBM Silos' },
    { id: 'mf-resp-4', label: 'Beijing CMC & Shanghai Core', country: 'China', lat: 39.9042, lon: 116.4074, yieldKt: 475, deliverySystem: 'Trident II / B-2', targetType: 'Command & Metro' },
    { id: 'mf-resp-5', label: 'Pyongyang & Yongbyon Complex', country: 'North Korea', lat: 39.0392, lon: 125.7625, yieldKt: 475, deliverySystem: 'US Pacific Triad', targetType: 'Regime & Nuclear' },
    { id: 'mf-resp-6', label: 'Islamabad & Karachi Counterstrike', country: 'Pakistan', lat: 33.6844, lon: 73.0479, yieldKt: 200, deliverySystem: 'Agni-V / INS Arihant', targetType: 'SPD Command & Port' },
    { id: 'mf-resp-7', label: 'Tehran & Natanz Escalation', country: 'Iran', lat: 35.6892, lon: 51.389, yieldKt: 200, deliverySystem: 'Jericho III / Dolphin', targetType: 'Samson Retaliation' },
  ],
  globalCoolingC: -10.2,
  isGlobalAllOut: true,
  exchangeArcs: GLOBAL_EXCHANGE_ARCS,
  globalEventMeta: {
    totalWarheadsDeployed: 4380,
    totalMegatons: 1520,
    sootTg: 150,
    nuclearWinterFamineRisk: '5.0+ Billion at Severe Famine Risk (2-Year Crop Collapse)',
    participatingPowers: [
      {
        name: 'United States & NATO',
        arsenalCommitted: '~1,770 Strategic + ~100 B61 Theater Warheads',
        primaryAssets: '400 Minuteman III · 14 Ohio SSBNs (Trident II) · B-2/B-52 · NATO B61 Sharing',
        faction: 'us-nato',
      },
      {
        name: 'Russian Federation',
        arsenalCommitted: '~1,710 Strategic + ~500 Non-Strategic Warheads',
        primaryAssets: 'RS-28 Sarmat · RS-24 Yars · Borei SSBNs (Bulava) · Tu-160 · Perimeter ("Dead Hand")',
        faction: 'russia',
      },
      {
        name: 'China (PLARF)',
        arsenalCommitted: '~500–600 Deployed Warheads',
        primaryAssets: 'Yumen/Hami/Ordos DF-41 Silos · DF-26 IRBM · Type 094 SSBN (JL-3) · H-6N',
        faction: 'china',
      },
      {
        name: 'United Kingdom & France',
        arsenalCommitted: '~410 Combined Strategic Warheads',
        primaryAssets: 'UK Vanguard SSBN (Trident II) · French Triomphant SSBN (M51) & Rafale ASMP-A',
        faction: 'uk-france',
      },
      {
        name: 'India & Pakistan',
        arsenalCommitted: '~340 Combined Regional Warheads',
        primaryAssets: 'Agni-III/V · INS Arihant (K-4) · Shaheen-III · Ababeel MIRV · Babur',
        faction: 'india',
      },
      {
        name: 'Israel, DPRK & Iran Theater',
        arsenalCommitted: '~140 Nuclear + Mass Ballistic Salvos',
        primaryAssets: 'Jericho III · Dolphin Subs · Hwasong-17/18 · Khorramshahr/Fattah Salvos',
        faction: 'israel',
      },
    ],
    phases: [
      {
        wave: 1,
        window: 'T+0 to T+15 min',
        title: 'Wave 1: European Theater Break & Early Warning Blindness',
        summary:
          'Modeled on Princeton "Plan A": tactical strikes in Eastern Europe & NATO B61 bases trigger immediate counterforce SLBM launches from the Barents Sea and North Atlantic against capitals, C2 bunkers, and early-warning radars.',
        warheadsCommitted: 420,
        actors: 'NATO · Russia · UK · France',
      },
      {
        wave: 2,
        window: 'T+15 to T+45 min',
        title: 'Wave 2: Full US–Russia Triad & "Dead Hand" Counterforce/Countervalue',
        summary:
          'Launch-on-Warning commits Minuteman III, Sarmat/Yars, and Ohio/Borei SSBNs. Double-tapping 750+ hardened ICBM silos creates massive surface-burst fallout belts across the US Midwest and Russian Steppe while countervalue MIRVs flatten major metros.',
        warheadsCommitted: 2680,
        actors: 'US STRATCOM · Russian RVSN · NATO Allies',
      },
      {
        wave: 3,
        window: 'T+45 to T+90 min',
        title: 'Wave 3: Indo-Pacific, South Asia & Middle East Chain Cascade',
        summary:
          'With global satellites blinded and early warning degraded, crisis instability cascades across the Taiwan Strait, Korean Peninsula, Kashmir, and Persian Gulf — committing Chinese, DPRK, Indian, Pakistani, Israeli, and Iranian strategic assets.',
        warheadsCommitted: 1280,
        actors: 'China · US INDOPACOM · DPRK · India · Pakistan · Israel · Iran',
      },
      {
        wave: 4,
        window: 'T+2h to 24 Months',
        title: 'Wave 4: Stratospheric Soot Injection & Planetary Nuclear Winter',
        summary:
          'Urban firestorms loft ~150 Tg of black carbon soot into the stratosphere (Robock, Toon & Xia, Nature Food 2022), plunging global land temperatures by ~10.2 °C, destroying 50–75% of ozone, and collapsing global food harvests for 2–5 years.',
        warheadsCommitted: 0,
        actors: 'Entire Planet (Northern & Southern Hemispheres)',
      },
    ],
    sourcesSummary:
      'Synthesized from Princeton Science & Global Security "Plan A" (2019), FAS Nuclear Notebook (2025/2026), FEMA NAPB-90 target sets, Robock/Toon/Xia Nature Food global nuclear winter modeling (2022), and declassified SIOP/OPLAN & Perimeter escalation literature.',
  },
};

export const GLOBAL_DOOMSDAY_WARHEAD_MAP: Record<string, number> = Object.fromEntries(
  GLOBAL_INCOMING_TARGETS.map((t) => [t.id, t.warheads])
);

const WAVE_1_IDS = new Set([
  'mf-us-1',
  'mf-eu-2',
  'mf-eu-5',
  'mf-eu-6',
  'mf-eu-9',
  'mf-eu-14',
  'mf-eu-15',
  'mf-eu-16',
  'mf-eu-17',
  'mf-ru-1',
  'mf-ru-2',
  'mf-ru-3',
  'mf-ru-4',
  'mf-ru-15',
  'mf-by-1',
]);

export const GLOBAL_DOOMSDAY_WAVE_MAP: Record<
  string,
  { wave: 1 | 2 | 3 | 4; launchHr: number; detonationHr: number }
> = Object.fromEntries(
  GLOBAL_INCOMING_TARGETS.map((t, idx) => {
    const jitter = (idx % 9) * 0.018;
    if (WAVE_1_IDS.has(t.id)) {
      return [t.id, { wave: 1 as const, launchHr: 0.02, detonationHr: +(0.12 + jitter * 0.8).toFixed(3) }];
    }
    if (
      t.id.startsWith('mf-us-') ||
      t.id.startsWith('mf-ca-') ||
      t.id.startsWith('mf-eu-') ||
      t.id.startsWith('mf-ru-')
    ) {
      return [t.id, { wave: 2 as const, launchHr: 0.26, detonationHr: +(0.45 + jitter * 1.6).toFixed(3) }];
    }
    if (
      t.id.startsWith('mf-cn-') ||
      t.id.startsWith('mf-tw-') ||
      t.id.startsWith('mf-kp-') ||
      t.id.startsWith('mf-kr-') ||
      t.id.startsWith('mf-jp-') ||
      t.id.startsWith('mf-gu-') ||
      t.id.startsWith('mf-au-') ||
      t.id.startsWith('mf-sg-')
    ) {
      return [t.id, { wave: 3 as const, launchHr: 0.72, detonationHr: +(0.95 + jitter * 2.2).toFixed(3) }];
    }
    // South Asia, Middle East & Indian Ocean cascade
    return [t.id, { wave: 4 as const, launchHr: 1.32, detonationHr: +(1.5 + jitter * 2.2).toFixed(3) }];
  })
);

