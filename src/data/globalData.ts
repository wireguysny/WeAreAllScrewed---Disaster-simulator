import {
  CountryDoctrine,
  GlobalCity,
  HostileAttackScenario,
  MeteorComposition,
  SupervolcanoSite,
} from '../types/simulation';

export const GLOBAL_CITIES: GlobalCity[] = [
  // North America
  { id: 'nyc', name: 'New York City', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 40.7128, lon: -74.006, metroPop: 19600000, urbanDensity: 11300, elevationM: 10, strategicRole: 'metro', nearbyRefuges: ['Catskill Highlands, NY', 'Poconos Ridge, PA', 'Litchfield Hills, CT'] },
  { id: 'dc', name: 'Washington, D.C.', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 38.9072, lon: -77.0369, metroPop: 6380000, urbanDensity: 4460, elevationM: 25, strategicRole: 'capital', nearbyRefuges: ['Shenandoah Valley, VA', 'Blue Ridge Foothills, VA', 'Cumberland Plateau, MD'] },
  { id: 'la', name: 'Los Angeles', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 34.0522, lon: -118.2437, metroPop: 12900000, urbanDensity: 3200, elevationM: 89, strategicRole: 'metro', nearbyRefuges: ['Tehachapi Pass, CA', 'Santa Ynez Valley, CA', 'San Gabriel Backcountry, CA'] },
  { id: 'chi', name: 'Chicago', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 41.8781, lon: -87.6298, metroPop: 9450000, urbanDensity: 4600, elevationM: 181, strategicRole: 'metro', nearbyRefuges: ['Driftless Area, WI', 'Galena Uplands, IL', 'Starved Rock Corridor, IL'] },
  { id: 'hou', name: 'Houston', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 29.7604, lon: -95.3698, metroPop: 7340000, urbanDensity: 1400, elevationM: 15, strategicRole: 'port', nearbyRefuges: ['Texas Hill Country', 'Brenham Uplands, TX', 'Sam Houston Forest, TX'] },
  { id: 'sf', name: 'San Francisco', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 37.7749, lon: -122.4194, metroPop: 4620000, urbanDensity: 7200, elevationM: 16, strategicRole: 'metro', nearbyRefuges: ['Mendocino Coast Range, CA', 'Sierra Foothills, CA', 'Big Sur Highlands, CA'] },
  { id: 'sea', name: 'Seattle', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 47.6062, lon: -122.3321, metroPop: 4020000, urbanDensity: 3400, elevationM: 56, strategicRole: 'military', nearbyRefuges: ['Olympic Peninsula West, WA', 'Cascade Foothills, WA', 'San Juan Archipelago, WA'] },
  { id: 'mia', name: 'Miami', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 25.7617, lon: -80.1918, metroPop: 6140000, urbanDensity: 4800, elevationM: 2, strategicRole: 'port', nearbyRefuges: ['Lake Wales Ridge, FL', 'Sebring Highlands, FL', 'Ocala Uplands, FL'] },
  { id: 'den', name: 'Denver', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 39.7392, lon: -104.9903, metroPop: 2980000, urbanDensity: 1850, elevationM: 1609, strategicRole: 'military', nearbyRefuges: ['San Luis Valley, CO', 'Gunnison Basin, CO', 'Roaring Fork Valley, CO'] },
  { id: 'dal', name: 'Dallas', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 32.7767, lon: -96.797, metroPop: 7940000, urbanDensity: 1500, elevationM: 131, strategicRole: 'metro', nearbyRefuges: ['Palo Pinto Hills, TX', 'Arbuckle Mountains, OK', 'Cross Timbers Corridor, TX'] },
  { id: 'atl', name: 'Atlanta', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 33.749, lon: -84.388, metroPop: 6220000, urbanDensity: 1450, elevationM: 320, strategicRole: 'metro', nearbyRefuges: ['North Georgia Blue Ridge', 'Chattahoochee Uplands, GA', 'Lookout Mountain, GA'] },
  { id: 'bos', name: 'Boston', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 42.3601, lon: -71.0589, metroPop: 4900000, urbanDensity: 5400, elevationM: 14, strategicRole: 'metro', nearbyRefuges: ['Berkshire Hills, MA', 'Monadnock Region, NH', 'Green Mountains, VT'] },
  { id: 'phx', name: 'Phoenix', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 33.4484, lon: -112.074, metroPop: 5010000, urbanDensity: 1200, elevationM: 331, strategicRole: 'metro', nearbyRefuges: ['Mogollon Rim, AZ', 'Prescott Highlands, AZ', 'Flagstaff Plateau, AZ'] },
  { id: 'oma', name: 'Omaha (STRATCOM)', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 41.2565, lon: -95.9345, metroPop: 970000, urbanDensity: 1300, elevationM: 332, strategicRole: 'military', nearbyRefuges: ['Loess Hills, IA', 'Sandhills Corridor, NE', 'Flint Hills, KS'] },
  { id: 'hon', name: 'Honolulu', countryCode: 'US', countryName: 'United States', region: 'Oceania', lat: 21.3069, lon: -157.8583, metroPop: 995000, urbanDensity: 2200, elevationM: 6, strategicRole: 'military', nearbyRefuges: ['North Shore Uplands, HI', 'Waianae Valley, HI', 'Koolauloa Ridge, HI'] },
  { id: 'anc', name: 'Anchorage', countryCode: 'US', countryName: 'United States', region: 'North America', lat: 61.2181, lon: -149.9003, metroPop: 398000, urbanDensity: 450, elevationM: 31, strategicRole: 'military', nearbyRefuges: ['Kenai Peninsula Highlands', 'Matanuska-Susitna Valley', 'Talkeetna Range'] },
  { id: 'tor', name: 'Toronto', countryCode: 'CA', countryName: 'Canada', region: 'North America', lat: 43.6532, lon: -79.3832, metroPop: 6400000, urbanDensity: 4400, elevationM: 76, strategicRole: 'metro', nearbyRefuges: ['Algonquin Highlands, ON', 'Bruce Peninsula, ON', 'Muskoka Shield, ON'] },
  { id: 'van', name: 'Vancouver', countryCode: 'CA', countryName: 'Canada', region: 'North America', lat: 49.2827, lon: -123.1207, metroPop: 2640000, urbanDensity: 5400, elevationM: 2, strategicRole: 'port', nearbyRefuges: ['Sunshine Coast, BC', 'Okanagan Interior, BC', 'Vancouver Island West, BC'] },
  { id: 'mtl', name: 'Montreal', countryCode: 'CA', countryName: 'Canada', region: 'North America', lat: 45.5017, lon: -73.5673, metroPop: 4290000, urbanDensity: 4600, elevationM: 36, strategicRole: 'metro', nearbyRefuges: ['Laurentian Shield, QC', 'Eastern Townships, QC', 'Charlevoix Uplands, QC'] },
  { id: 'ott', name: 'Ottawa', countryCode: 'CA', countryName: 'Canada', region: 'North America', lat: 45.4215, lon: -75.6972, metroPop: 1480000, urbanDensity: 1200, elevationM: 70, strategicRole: 'capital', nearbyRefuges: ['Gatineau Hills, QC', 'Lanark Highlands, ON', 'Ottawa Valley West, ON'] },
  { id: 'mex', name: 'Mexico City', countryCode: 'MX', countryName: 'Mexico', region: 'North America', lat: 19.4326, lon: -99.1332, metroPop: 21800000, urbanDensity: 6100, elevationM: 2240, strategicRole: 'capital', nearbyRefuges: ['Sierra Gorda, QRO', 'Valle de Bravo Highlands', 'Sierra Norte de Puebla'] },
  { id: 'gdl', name: 'Guadalajara', countryCode: 'MX', countryName: 'Mexico', region: 'North America', lat: 20.6597, lon: -103.3496, metroPop: 5260000, urbanDensity: 3900, elevationM: 1566, strategicRole: 'metro', nearbyRefuges: ['Tapalpa Sierra', 'Mazamitla Highlands', 'Sierra de Quila'] },
  { id: 'mty', name: 'Monterrey', countryCode: 'MX', countryName: 'Mexico', region: 'North America', lat: 25.6866, lon: -100.3161, metroPop: 5340000, urbanDensity: 3400, elevationM: 540, strategicRole: 'metro', nearbyRefuges: ['Sierra Madre Arteaga', 'Cuatro Cienegas Basin', 'Galeana Highlands'] },

  // Europe
  { id: 'lon', name: 'London', countryCode: 'GB', countryName: 'United Kingdom', region: 'Europe', lat: 51.5074, lon: -0.1278, metroPop: 14250000, urbanDensity: 5700, elevationM: 11, strategicRole: 'capital', nearbyRefuges: ['Cotswold Hills', 'Brecon Beacons, Wales', 'South Downs West'] },
  { id: 'man', name: 'Manchester', countryCode: 'GB', countryName: 'United Kingdom', region: 'Europe', lat: 53.4808, lon: -2.2426, metroPop: 2800000, urbanDensity: 4700, elevationM: 38, strategicRole: 'metro', nearbyRefuges: ['Lake District', 'Snowdonia Highlands', 'Yorkshire Dales'] },
  { id: 'edi', name: 'Edinburgh', countryCode: 'GB', countryName: 'United Kingdom', region: 'Europe', lat: 55.9533, lon: -3.1883, metroPop: 900000, urbanDensity: 2000, elevationM: 47, strategicRole: 'military', nearbyRefuges: ['Scottish Borders', 'Cairngorms National Park', 'Galloway Forest'] },
  { id: 'par', name: 'Paris', countryCode: 'FR', countryName: 'France', region: 'Europe', lat: 48.8566, lon: 2.3522, metroPop: 11100000, urbanDensity: 8200, elevationM: 35, strategicRole: 'capital', nearbyRefuges: ['Morvan Highlands', 'Loire Rural Corridor', 'Perche Hills'] },
  { id: 'lyo', name: 'Lyon', countryCode: 'FR', countryName: 'France', region: 'Europe', lat: 45.764, lon: 4.8357, metroPop: 2320000, urbanDensity: 4200, elevationM: 173, strategicRole: 'metro', nearbyRefuges: ['Massif Central', 'Vercors Plateau', 'Ardèche Uplands'] },
  { id: 'ber', name: 'Berlin', countryCode: 'DE', countryName: 'Germany', region: 'Europe', lat: 52.52, lon: 13.405, metroPop: 6140000, urbanDensity: 4100, elevationM: 34, strategicRole: 'capital', nearbyRefuges: ['Harz Mountains', 'Mecklenburg Lake Plateau', 'Spreewald Rural Zone'] },
  { id: 'mun', name: 'Munich', countryCode: 'DE', countryName: 'Germany', region: 'Europe', lat: 48.1351, lon: 11.582, metroPop: 2900000, urbanDensity: 4800, elevationM: 519, strategicRole: 'metro', nearbyRefuges: ['Bavarian Forest', 'Allgäu Alpine Foothills', 'Tyrolean Valleys'] },
  { id: 'fra', name: 'Frankfurt', countryCode: 'DE', countryName: 'Germany', region: 'Europe', lat: 50.1109, lon: 8.6821, metroPop: 2700000, urbanDensity: 3100, elevationM: 112, strategicRole: 'military', nearbyRefuges: ['Odenwald Forest', 'Hunsrück Uplands', 'Rhön Biosphere'] },
  { id: 'mad', name: 'Madrid', countryCode: 'ES', countryName: 'Spain', region: 'Europe', lat: 40.4168, lon: -3.7038, metroPop: 6700000, urbanDensity: 5400, elevationM: 667, strategicRole: 'capital', nearbyRefuges: ['Sierra de Gredos', 'Serranía de Cuenca', 'Sierra de Guadarrama'] },
  { id: 'bcn', name: 'Barcelona', countryCode: 'ES', countryName: 'Spain', region: 'Europe', lat: 41.3874, lon: 2.1686, metroPop: 5580000, urbanDensity: 8900, elevationM: 12, strategicRole: 'port', nearbyRefuges: ['Catalan Pyrenees', 'Montseny Massif', 'Priorat Hills'] },
  { id: 'rom', name: 'Rome', countryCode: 'IT', countryName: 'Italy', region: 'Europe', lat: 41.9028, lon: 12.4964, metroPop: 4300000, urbanDensity: 2300, elevationM: 21, strategicRole: 'capital', nearbyRefuges: ['Abruzzo Apennines', 'Umbrian Hills', 'Sabine Mountains'] },
  { id: 'mil', name: 'Milan', countryCode: 'IT', countryName: 'Italy', region: 'Europe', lat: 45.4642, lon: 9.19, metroPop: 4900000, urbanDensity: 7500, elevationM: 122, strategicRole: 'metro', nearbyRefuges: ['Valtellina Alps', 'Ligurian Apennines', 'Ossola Valleys'] },
  { id: 'nap', name: 'Naples', countryCode: 'IT', countryName: 'Italy', region: 'Europe', lat: 40.8518, lon: 14.2681, metroPop: 3100000, urbanDensity: 8100, elevationM: 17, strategicRole: 'port', nearbyRefuges: ['Cilento Mountains', 'Irpinia Uplands', 'Basilicata Interior'] },
  { id: 'ams', name: 'Amsterdam', countryCode: 'NL', countryName: 'Netherlands', region: 'Europe', lat: 52.3676, lon: 4.9041, metroPop: 2480000, urbanDensity: 5200, elevationM: -2, strategicRole: 'capital', nearbyRefuges: ['Veluwe Uplands', 'Drenthe Heathlands', 'Ardennes Corridor'] },
  { id: 'bru', name: 'Brussels (NATO HQ)', countryCode: 'BE', countryName: 'Belgium', region: 'Europe', lat: 50.8503, lon: 4.3517, metroPop: 2500000, urbanDensity: 7400, elevationM: 13, strategicRole: 'military', nearbyRefuges: ['Belgian Ardennes', 'Eifel Forest', 'Gaume Uplands'] },
  { id: 'war', name: 'Warsaw', countryCode: 'PL', countryName: 'Poland', region: 'Europe', lat: 52.2297, lon: 21.0122, metroPop: 3100000, urbanDensity: 3500, elevationM: 113, strategicRole: 'capital', nearbyRefuges: ['Świętokrzyskie Mountains', 'Masurian Forests', 'Beskid Foothills'] },
  { id: 'kyi', name: 'Kyiv', countryCode: 'UA', countryName: 'Ukraine', region: 'Europe', lat: 50.4501, lon: 30.5234, metroPop: 3500000, urbanDensity: 3400, elevationM: 179, strategicRole: 'capital', nearbyRefuges: ['Carpathian Foothills', 'Podolian Upland', 'Volyn Forest Belt'] },
  { id: 'sto', name: 'Stockholm', countryCode: 'SE', countryName: 'Sweden', region: 'Europe', lat: 59.3293, lon: 18.0686, metroPop: 2400000, urbanDensity: 4200, elevationM: 28, strategicRole: 'capital', nearbyRefuges: ['Dalarna Highlands', 'Värmland Forests', 'Småland Uplands'] },
  { id: 'osl', name: 'Oslo', countryCode: 'NO', countryName: 'Norway', region: 'Europe', lat: 59.9139, lon: 10.7522, metroPop: 1550000, urbanDensity: 1600, elevationM: 23, strategicRole: 'capital', nearbyRefuges: ['Hardangervidda Plateau', 'Telemark Interior', 'Gudbrandsdalen Valley'] },
  { id: 'zrh', name: 'Zurich', countryCode: 'CH', countryName: 'Switzerland', region: 'Europe', lat: 47.3769, lon: 8.5417, metroPop: 1830000, urbanDensity: 4700, elevationM: 408, strategicRole: 'metro', nearbyRefuges: ['Graubünden Alpine Shelters', 'Bernese Oberland', 'Gotthard Civil Bunkers'] },
  { id: 'vie', name: 'Vienna', countryCode: 'AT', countryName: 'Austria', region: 'Europe', lat: 48.2082, lon: 16.3738, metroPop: 2900000, urbanDensity: 4600, elevationM: 171, strategicRole: 'capital', nearbyRefuges: ['Styrian Alps', 'Waldviertel Highlands', 'Salzkammergut'] },
  { id: 'ath', name: 'Athens', countryCode: 'GR', countryName: 'Greece', region: 'Europe', lat: 37.9838, lon: 23.7275, metroPop: 3750000, urbanDensity: 7500, elevationM: 70, strategicRole: 'capital', nearbyRefuges: ['Peloponnese Arcadia', 'Pindus Mountain Range', 'Euboea North Highlands'] },
  { id: 'ist', name: 'Istanbul', countryCode: 'TR', countryName: 'Turkey', region: 'Europe', lat: 41.0082, lon: 28.9784, metroPop: 15800000, urbanDensity: 7800, elevationM: 40, strategicRole: 'port', nearbyRefuges: ['Bolu Mountain Corridor', 'Kaz Mountains', 'Thrace Strandja Uplands'] },
  { id: 'ank', name: 'Ankara', countryCode: 'TR', countryName: 'Turkey', region: 'Middle East', lat: 39.9334, lon: 32.8597, metroPop: 5750000, urbanDensity: 2500, elevationM: 938, strategicRole: 'capital', nearbyRefuges: ['Cappadocia Subterranean Belt', 'Küre Mountains', 'Taurus Uplands'] },

  // Russia & Eurasia
  { id: 'mow', name: 'Moscow', countryCode: 'RU', countryName: 'Russia', region: 'Eurasia', lat: 55.7558, lon: 37.6173, metroPop: 17100000, urbanDensity: 5100, elevationM: 156, strategicRole: 'capital', nearbyRefuges: ['Valdai Hills', 'Kostroma Forest Belt', 'Central Russian Upland'] },
  { id: 'led', name: 'Saint Petersburg', countryCode: 'RU', countryName: 'Russia', region: 'Eurasia', lat: 59.9343, lon: 30.3351, metroPop: 6100000, urbanDensity: 3900, elevationM: 3, strategicRole: 'port', nearbyRefuges: ['Karelian Taiga', 'Vologda Highlands', 'Novgorod Rural South'] },
  { id: 'ovb', name: 'Novosibirsk', countryCode: 'RU', countryName: 'Russia', region: 'Eurasia', lat: 55.0084, lon: 82.9357, metroPop: 2100000, urbanDensity: 3200, elevationM: 150, strategicRole: 'military', nearbyRefuges: ['Altai Foothills', 'Salair Ridge', 'Kuznetsk Alatau'] },
  { id: 'vvo', name: 'Vladivostok', countryCode: 'RU', countryName: 'Russia', region: 'Eurasia', lat: 43.1155, lon: 131.8855, metroPop: 820000, urbanDensity: 1800, elevationM: 8, strategicRole: 'military', nearbyRefuges: ['Sikhote-Alin Range', 'Ussuri Taiga', 'Khanka Interior'] },
  { id: 'svx', name: 'Yekaterinburg', countryCode: 'RU', countryName: 'Russia', region: 'Eurasia', lat: 56.8389, lon: 60.6057, metroPop: 2200000, urbanDensity: 3100, elevationM: 237, strategicRole: 'military', nearbyRefuges: ['Middle Ural Mountains', 'Chusovaya Valley', 'Southern Ural Shelters'] },

  // East & Southeast Asia
  { id: 'tyo', name: 'Tokyo', countryCode: 'JP', countryName: 'Japan', region: 'East Asia', lat: 35.6762, lon: 139.6503, metroPop: 37400000, urbanDensity: 6350, elevationM: 40, strategicRole: 'capital', nearbyRefuges: ['Nagano Japanese Alps', 'Chichibu Mountain Belt', 'Yamanashi Highland Basin'] },
  { id: 'osa', name: 'Osaka', countryCode: 'JP', countryName: 'Japan', region: 'East Asia', lat: 34.6937, lon: 135.5023, metroPop: 19100000, urbanDensity: 7200, elevationM: 12, strategicRole: 'metro', nearbyRefuges: ['Kii Peninsula Mountains', 'Tamba Highlands', 'Shiga Mountain Corridor'] },
  { id: 'sel', name: 'Seoul', countryCode: 'KR', countryName: 'South Korea', region: 'East Asia', lat: 37.5665, lon: 126.978, metroPop: 25600000, urbanDensity: 10500, elevationM: 38, strategicRole: 'capital', nearbyRefuges: ['Taebaek Mountain Shelters', 'Jirisan Uplands', 'Chungbuk Rural Interior'] },
  { id: 'pus', name: 'Busan', countryCode: 'KR', countryName: 'South Korea', region: 'East Asia', lat: 35.1796, lon: 129.0756, metroPop: 3400000, urbanDensity: 4400, elevationM: 30, strategicRole: 'port', nearbyRefuges: ['Yeongnam Alps', 'Gyeongnam Rural West', 'Sobaek Range'] },
  { id: 'pyg', name: 'Pyongyang', countryCode: 'KP', countryName: 'North Korea', region: 'East Asia', lat: 39.0392, lon: 125.7625, metroPop: 3100000, urbanDensity: 2600, elevationM: 27, strategicRole: 'capital', nearbyRefuges: ['Rangrim Mountain Range', 'Myohyang Highlands', 'Chagang Interior'] },
  { id: 'bjs', name: 'Beijing', countryCode: 'CN', countryName: 'China', region: 'East Asia', lat: 39.9042, lon: 116.4074, metroPop: 21800000, urbanDensity: 5800, elevationM: 43, strategicRole: 'capital', nearbyRefuges: ['Taihang Mountain Belt', 'Yanshan Highlands', 'Zhangjiakou Plateau'] },
  { id: 'sha', name: 'Shanghai', countryCode: 'CN', countryName: 'China', region: 'East Asia', lat: 31.2304, lon: 121.4737, metroPop: 28500000, urbanDensity: 7100, elevationM: 4, strategicRole: 'port', nearbyRefuges: ['Tianmu Mountain Range', 'Anhui Dabie Mountains', 'Huangshan Uplands'] },
  { id: 'szx', name: 'Shenzhen / Hong Kong', countryCode: 'CN', countryName: 'China', region: 'East Asia', lat: 22.5431, lon: 114.0579, metroPop: 25000000, urbanDensity: 8600, elevationM: 18, strategicRole: 'port', nearbyRefuges: ['Nanling Mountain Belt', 'Heyuan Rural Highlands', 'Meizhou Mountain Basin'] },
  { id: 'ctu', name: 'Chengdu', countryCode: 'CN', countryName: 'China', region: 'East Asia', lat: 30.5728, lon: 104.0668, metroPop: 20900000, urbanDensity: 4500, elevationM: 500, strategicRole: 'military', nearbyRefuges: ['Qionglai Mountain Range', 'Western Sichuan Plateau', 'Minshan Corridor'] },
  { id: 'tpe', name: 'Taipei', countryCode: 'TW', countryName: 'Taiwan', region: 'East Asia', lat: 25.033, lon: 121.5654, metroPop: 7050000, urbanDensity: 9600, elevationM: 10, strategicRole: 'capital', nearbyRefuges: ['Central Mountain Range', 'Hualien East Rift', 'Yilan Mountain Valleys'] },
  { id: 'sin', name: 'Singapore', countryCode: 'SG', countryName: 'Singapore', region: 'Southeast Asia', lat: 1.3521, lon: 103.8198, metroPop: 5900000, urbanDensity: 8300, elevationM: 15, strategicRole: 'port', nearbyRefuges: ['Johor Highland Interior', 'MRT Civil Defense Shelters', 'Pahang Mountain Corridor'] },
  { id: 'bkk', name: 'Bangkok', countryCode: 'TH', countryName: 'Thailand', region: 'Southeast Asia', lat: 13.7563, lon: 100.5018, metroPop: 14600000, urbanDensity: 5300, elevationM: 2, strategicRole: 'capital', nearbyRefuges: ['Khao Yai Plateau', 'Kanchanaburi Highlands', 'Phetchabun Range'] },
  { id: 'sgn', name: 'Ho Chi Minh City', countryCode: 'VN', countryName: 'Vietnam', region: 'Southeast Asia', lat: 10.8231, lon: 106.6297, metroPop: 13300000, urbanDensity: 6500, elevationM: 19, strategicRole: 'metro', nearbyRefuges: ['Central Highlands (Da Lat)', 'Cat Tien Upland Forest', 'Bao Loc Plateau'] },
  { id: 'mnl', name: 'Manila', countryCode: 'PH', countryName: 'Philippines', region: 'Southeast Asia', lat: 14.5995, lon: 120.9842, metroPop: 14400000, urbanDensity: 12500, elevationM: 16, strategicRole: 'capital', nearbyRefuges: ['Sierra Madre Highlands', 'Cordillera Mountain Belt', 'Zambales Uplands'] },
  { id: 'jkt', name: 'Jakarta', countryCode: 'ID', countryName: 'Indonesia', region: 'Southeast Asia', lat: -6.2088, lon: 106.8456, metroPop: 31500000, urbanDensity: 11200, elevationM: 8, strategicRole: 'capital', nearbyRefuges: ['Puncak / Priangan Highlands', 'Banten Mountain Interior', 'Bandung Basin Uplands'] },

  // South Asia
  { id: 'del', name: 'New Delhi', countryCode: 'IN', countryName: 'India', region: 'South Asia', lat: 28.6139, lon: 77.209, metroPop: 32900000, urbanDensity: 11300, elevationM: 216, strategicRole: 'capital', nearbyRefuges: ['Aravalli Hills South', 'Uttarakhand Shivalik Foothills', 'Himachal Outer Valleys'] },
  { id: 'bom', name: 'Mumbai', countryCode: 'IN', countryName: 'India', region: 'South Asia', lat: 19.076, lon: 72.8777, metroPop: 21300000, urbanDensity: 14000, elevationM: 14, strategicRole: 'port', nearbyRefuges: ['Western Ghats (Sahyadri)', 'Nashik Plateau', 'Satara Uplands'] },
  { id: 'blr', name: 'Bengaluru', countryCode: 'IN', countryName: 'India', region: 'South Asia', lat: 12.9716, lon: 77.5946, metroPop: 13600000, urbanDensity: 8400, elevationM: 920, strategicRole: 'metro', nearbyRefuges: ['Kodagu Highlands', 'Nilgiri Mountain Belt', 'Chikmagalur Ghats'] },
  { id: 'khi', name: 'Karachi', countryCode: 'PK', countryName: 'Pakistan', region: 'South Asia', lat: 24.8607, lon: 67.0011, metroPop: 17200000, urbanDensity: 9500, elevationM: 10, strategicRole: 'port', nearbyRefuges: ['Kirthar Mountain Range', 'Balochistan Interior', 'Lasbela Uplands'] },
  { id: 'isb', name: 'Islamabad', countryCode: 'PK', countryName: 'Pakistan', region: 'South Asia', lat: 33.6844, lon: 73.0479, metroPop: 4200000, urbanDensity: 3100, elevationM: 540, strategicRole: 'capital', nearbyRefuges: ['Margalla / Murree Hills', 'Swat Valley Corridor', 'Potohar Rural South'] },
  { id: 'dac', name: 'Dhaka', countryCode: 'BD', countryName: 'Bangladesh', region: 'South Asia', lat: 23.8103, lon: 90.4125, metroPop: 23200000, urbanDensity: 14800, elevationM: 4, strategicRole: 'capital', nearbyRefuges: ['Sylhet Hill Tracts', 'Modhupur Upland', 'Chittagong Hill Tracts'] },

  // Middle East
  { id: 'tlv', name: 'Tel Aviv', countryCode: 'IL', countryName: 'Israel', region: 'Middle East', lat: 32.0853, lon: 34.7818, metroPop: 4300000, urbanDensity: 8500, elevationM: 5, strategicRole: 'metro', nearbyRefuges: ['Judean Hills', 'Galilee Highlands', 'Negev Highland Shelters'] },
  { id: 'thr', name: 'Tehran', countryCode: 'IR', countryName: 'Iran', region: 'Middle East', lat: 35.6892, lon: 51.389, metroPop: 15900000, urbanDensity: 7800, elevationM: 1189, strategicRole: 'capital', nearbyRefuges: ['Alborz Mountain Valleys', 'Zagros Foothills', 'Semnan High Plateau'] },
  { id: 'ruh', name: 'Riyadh', countryCode: 'SA', countryName: 'Saudi Arabia', region: 'Middle East', lat: 24.7136, lon: 46.6753, metroPop: 7680000, urbanDensity: 3800, elevationM: 612, strategicRole: 'capital', nearbyRefuges: ['Tuwaiq Escarpment', 'Qassim Rural Plateau', 'Asir Highlands'] },
  { id: 'dxb', name: 'Dubai', countryCode: 'AE', countryName: 'United Arab Emirates', region: 'Middle East', lat: 25.2048, lon: 55.2708, metroPop: 5200000, urbanDensity: 4100, elevationM: 5, strategicRole: 'port', nearbyRefuges: ['Hajar Mountains (Hatta)', 'Al Ain Oasis Foothills', 'Fujairah East Corridor'] },
  { id: 'cai', name: 'Cairo', countryCode: 'EG', countryName: 'Egypt', region: 'Africa', lat: 30.0444, lon: 31.2357, metroPop: 22100000, urbanDensity: 12000, elevationM: 23, strategicRole: 'capital', nearbyRefuges: ['Fayoum Oasis Basin', 'Wadi El Natrun', 'Upper Nile South Corridor'] },

  // Africa
  { id: 'los', name: 'Lagos', countryCode: 'NG', countryName: 'Nigeria', region: 'Africa', lat: 6.5244, lon: 3.3792, metroPop: 15900000, urbanDensity: 11500, elevationM: 41, strategicRole: 'port', nearbyRefuges: ['Ogun Rural Uplands', 'Ekiti Hills', 'Oyo Savanna Corridor'] },
  { id: 'jnb', name: 'Johannesburg', countryCode: 'ZA', countryName: 'South Africa', region: 'Africa', lat: -26.2041, lon: 28.0473, metroPop: 10500000, urbanDensity: 3400, elevationM: 1753, strategicRole: 'metro', nearbyRefuges: ['Magaliesberg Range', 'Drakensberg Foothills', 'Waterberg Biosphere'] },
  { id: 'cpt', name: 'Cape Town', countryCode: 'ZA', countryName: 'South Africa', region: 'Africa', lat: -33.9249, lon: 18.4241, metroPop: 4800000, urbanDensity: 2800, elevationM: 25, strategicRole: 'port', nearbyRefuges: ['Cederberg Mountains', 'Klein Karoo Interior', 'Overberg Highlands'] },
  { id: 'nbo', name: 'Nairobi', countryCode: 'KE', countryName: 'Kenya', region: 'Africa', lat: -1.2921, lon: 36.8219, metroPop: 5320000, urbanDensity: 5400, elevationM: 1795, strategicRole: 'capital', nearbyRefuges: ['Aberdare Highlands', 'Rift Valley Escarpment', 'Mount Kenya Foothills'] },
  { id: 'cas', name: 'Casablanca', countryCode: 'MA', countryName: 'Morocco', region: 'Africa', lat: 33.5731, lon: -7.5898, metroPop: 4300000, urbanDensity: 6200, elevationM: 50, strategicRole: 'port', nearbyRefuges: ['Middle Atlas Foothills', 'High Atlas Valleys', 'Chaouia Rural South'] },

  // South America
  { id: 'sao', name: 'São Paulo', countryCode: 'BR', countryName: 'Brazil', region: 'South America', lat: -23.5505, lon: -46.6333, metroPop: 22400000, urbanDensity: 7800, elevationM: 760, strategicRole: 'metro', nearbyRefuges: ['Serra da Mantiqueira', 'Interior Paulista Uplands', 'Vale do Ribeira Highlands'] },
  { id: 'rio', name: 'Rio de Janeiro', countryCode: 'BR', countryName: 'Brazil', region: 'South America', lat: -22.9068, lon: -43.1729, metroPop: 13600000, urbanDensity: 5500, elevationM: 11, strategicRole: 'port', nearbyRefuges: ['Serra dos Órgãos', 'Petrópolis Highlands', 'Sul Fluminense Interior'] },
  { id: 'bue', name: 'Buenos Aires', countryCode: 'AR', countryName: 'Argentina', region: 'South America', lat: -34.6037, lon: -58.3816, metroPop: 15400000, urbanDensity: 6500, elevationM: 25, strategicRole: 'capital', nearbyRefuges: ['Tandilia Sierra', 'Pampas Rural West', 'Entre Ríos Interior'] },
  { id: 'bog', name: 'Bogotá', countryCode: 'CO', countryName: 'Colombia', region: 'South America', lat: 4.711, lon: -74.0721, metroPop: 11300000, urbanDensity: 8200, elevationM: 2640, strategicRole: 'capital', nearbyRefuges: ['Boyacá Andean Highlands', 'Sumapaz Páramo Edge', 'Eastern Cordillera Valleys'] },
  { id: 'scl', name: 'Santiago', countryCode: 'CL', countryName: 'Chile', region: 'South America', lat: -33.4489, lon: -70.6693, metroPop: 6850000, urbanDensity: 5400, elevationM: 570, strategicRole: 'capital', nearbyRefuges: ['Andean Foothills (Cajón del Maipo)', 'Coastal Cordillera', 'Maule Valley South'] },
  { id: 'lim', name: 'Lima', countryCode: 'PE', countryName: 'Peru', region: 'South America', lat: -12.0464, lon: -77.0428, metroPop: 11200000, urbanDensity: 7600, elevationM: 154, strategicRole: 'capital', nearbyRefuges: ['Central Andes (Huarochirí)', 'Mantaro Valley', 'Lunahuaná Uplands'] },

  // Oceania
  { id: 'syd', name: 'Sydney', countryCode: 'AU', countryName: 'Australia', region: 'Oceania', lat: -33.8688, lon: 151.2093, metroPop: 5310000, urbanDensity: 2400, elevationM: 19, strategicRole: 'metro', nearbyRefuges: ['Blue Mountains', 'Southern Highlands, NSW', 'Central Tablelands, NSW'] },
  { id: 'mel', name: 'Melbourne', countryCode: 'AU', countryName: 'Australia', region: 'Oceania', lat: -37.8136, lon: 144.9631, metroPop: 5150000, urbanDensity: 2200, elevationM: 31, strategicRole: 'metro', nearbyRefuges: ['Yarra Ranges Highlands', 'Macedon Ranges', 'Gippsland Interior'] },
  { id: 'bne', name: 'Brisbane', countryCode: 'AU', countryName: 'Australia', region: 'Oceania', lat: -27.4705, lon: 153.026, metroPop: 2620000, urbanDensity: 1600, elevationM: 28, strategicRole: 'port', nearbyRefuges: ['Toowoomba Great Dividing Range', 'Scenic Rim Uplands', 'Darling Downs'] },
  { id: 'per', name: 'Perth', countryCode: 'AU', countryName: 'Australia', region: 'Oceania', lat: -31.9505, lon: 115.8605, metroPop: 2220000, urbanDensity: 1300, elevationM: 15, strategicRole: 'military', nearbyRefuges: ['Darling Scarp Hills', 'Wheatbelt East', 'Margaret River South'] },
  { id: 'akl', name: 'Auckland', countryCode: 'NZ', countryName: 'New Zealand', region: 'Oceania', lat: -36.8509, lon: 174.7645, metroPop: 1680000, urbanDensity: 1900, elevationM: 26, strategicRole: 'metro', nearbyRefuges: ['Coromandel Ranges', 'Northland Rural Uplands', 'Waikato Foothills'] },
];

export const COUNTRY_DOCTRINES: Record<string, CountryDoctrine> = {
  US: {
    countryCode: 'US',
    countryName: 'United States',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Nuclear Posture Review — Strategic Triad & Flexible Response',
    publishedPosture:
      'Maintains an assured second-strike Triad (ICBMs, SSBN submarines, strategic bombers) and retains a Launch-Under-Attack option without a No-First-Use pledge to deter strategic nuclear or extreme non-nuclear attacks on the US and allies.',
    suspectedResponse:
      'Immediate counterforce retaliation against adversary launch silos, command nodes, and military infrastructure within 15–30 minutes via Minuteman III ICBMs and Trident II SLBMs; secondary countervalue escalation if urban centers are struck.',
    retaliationWindow: '10–25 minutes (Launch-Under-Attack / SLBM wave)',
    civilDefenseSystem: 'FEMA Integrated Public Alert & Warning System (IPAWS / WEA)',
    likelyTargetProfile: [
      'ICBM missile fields (MT, WY, ND, NE, CO)',
      'STRATCOM & Pentagon command centers',
      'Naval SSBN bases (Kitsap WA, Kings Bay GA, Norfolk VA)',
      'Major financial, logistics & metropolitan centers',
    ],
    counterforceWarheadKt: 800,
    exchangeYieldKt: 800,
  },
  RU: {
    countryCode: 'RU',
    countryName: 'Russia',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Basic Principles of State Policy on Nuclear Deterrence',
    publishedPosture:
      'Authorizes nuclear response to ballistic missile attack, use of WMD against Russia or allies, attack on critical nuclear C2 infrastructure, or conventional aggression threatening the sovereignty/existence of the state.',
    suspectedResponse:
      'Launch-on-Warning strategic response backed by automated Perimeter ("Dead Hand") continuity architecture, deploying RS-24 Yars, Sarmat ICBMs, Borei-class SLBMs, and theater non-strategic warheads.',
    retaliationWindow: '12–25 minutes (Launch-on-Warning / Perimeter backup)',
    civilDefenseSystem: 'EMERCOM Civil Defense & Deep Metro Bunker Network',
    likelyTargetProfile: [
      'Strategic Rocket Forces bases & mobile ICBM corridors',
      'Moscow A-135 ABM ring & central command',
      'Northern & Pacific Fleet SSBN bases (Murmansk, Vladivostok)',
      'Major industrial & rail transport hubs',
    ],
    counterforceWarheadKt: 475,
    exchangeYieldKt: 300,
  },
  CN: {
    countryCode: 'CN',
    countryName: 'China',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'No-First-Use (NFU) & Assured Minimum Retaliation',
    publishedPosture:
      'Officially maintains an unconditional No-First-Use pledge and commits never to use nuclear weapons against non-nuclear states, while modernizing survivable road-mobile ICBMs, silo fields, and Jin-class SSBNs.',
    suspectedResponse:
      'Transitioning toward Launch-on-Warning early-warning posture; retaliatory DF-41 / DF-5B / JL-3 strikes prioritizing high-value strategic and regional adversary hubs.',
    retaliationWindow: '20–45 minutes (Retaliatory launch cycle)',
    civilDefenseSystem: 'National Civil Air Defense (RF / Underground Shelter Network)',
    likelyTargetProfile: [
      'PLA Rocket Force missile bases & western silo fields',
      'South Sea & North Sea naval bases (Yulin, Qingdao)',
      'Central command & coastal economic corridors',
    ],
    counterforceWarheadKt: 475,
    exchangeYieldKt: 300,
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Continuous-at-Sea Deterrent (CASD) & NATO Article 5',
    publishedPosture:
      'Maintains at least one Vanguard-class Trident II ballistic missile submarine on undetected patrol at all times; deliberately ambiguous on exact thresholds while committed to NATO collective defense.',
    suspectedResponse:
      'Independent Prime Ministerial launch authorization (or sealed "Letters of Last Resort" if UK C2 is destroyed) alongside full NATO Article 5 coordinated nuclear response.',
    retaliationWindow: '15–40 minutes (SLBM patrol + NATO response)',
    civilDefenseSystem: 'UK Emergency Alerts & Local Resilience Forums',
    likelyTargetProfile: [
      'HMNB Clyde (Faslane) & Coulport nuclear warhead depot',
      'London Whitehall & defense C2 nodes',
      'RAF airbases & North Sea energy infrastructure',
    ],
    counterforceWarheadKt: 800,
    exchangeYieldKt: 500,
  },
  FR: {
    countryCode: 'FR',
    countryName: 'France',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Force de Dissuasion — Vital Interests & Ultimatum Warning',
    publishedPosture:
      'Strictly defensive deterrence protecting France’s "vital interests" (with a European dimension). Uniquely retains an explicit "final warning" (ultimatum) airborne nuclear strike option before strategic SSBN retaliation.',
    suspectedResponse:
      'Single non-repeatable ASMP-A air-launched tactical warning shot to restore deterrence, followed by Triomphant-class M51 SLBM full strategic strike if aggression persists.',
    retaliationWindow: '15–35 minutes (Submarine & Rafale airborne posture)',
    civilDefenseSystem: 'FR-Alert & ORSEC National Civil Protection',
    likelyTargetProfile: [
      'Île Longue SSBN base (Brest) & Saint-Dizier airbase',
      'Paris command & communications infrastructure',
      'Mediterranean naval base (Toulon)',
    ],
    counterforceWarheadKt: 800,
    exchangeYieldKt: 500,
  },
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Credible Minimum Deterrence & Massive Retaliation',
    publishedPosture:
      'Maintains a No-First-Use policy with a published caveat reserving nuclear retaliation against biological or chemical attacks; pledges "massive retaliation" designed to inflict unacceptable damage.',
    suspectedResponse:
      'Strategic Forces Command deploys Agni-series road/rail mobile ballistic missiles, Mirage/Rafale strike squadrons, and Arihant-class SSBNs against adversary military and urban-industrial centers.',
    retaliationWindow: '20–60 minutes (Dispersed canisterized response)',
    civilDefenseSystem: 'NDMA National Disaster & Cell Broadcast Alert System',
    likelyTargetProfile: [
      'National Capital Region & command centers',
      'Naval bases (Mumbai, Visakhapatnam) & air commands',
      'Major metropolitan industrial centers',
    ],
    counterforceWarheadKt: 150,
    exchangeYieldKt: 150,
  },
  PK: {
    countryCode: 'PK',
    countryName: 'Pakistan',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Full-Spectrum Deterrence (First-Use Option)',
    publishedPosture:
      'Rejects No-First-Use to offset conventional asymmetry; maintains strategic, operational, and battlefield tactical nuclear systems (Nasr, Shaheen, Babur) aimed at spatial, military, economic, or political red lines.',
    suspectedResponse:
      'Low-yield tactical nuclear deployment against advancing conventional forces, escalating rapidly to medium-range Shaheen ballistic strikes on major regional hubs.',
    retaliationWindow: '15–45 minutes (Strategic Plans Division dispersal)',
    civilDefenseSystem: 'NDMA Pakistan & Civil Defense Directorate',
    likelyTargetProfile: [
      'Strategic Plans Division & Rawalpindi/Islamabad command',
      'Major airbases & naval port of Karachi',
      'Armored & missile garrison corridors',
    ],
    counterforceWarheadKt: 150,
    exchangeYieldKt: 100,
  },
  IL: {
    countryCode: 'IL',
    countryName: 'Israel',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: 'Policy of Deliberate Ambiguity (Amimut)',
    publishedPosture:
      'Neither confirms nor denies possession of nuclear weapons, stating Israel will not be the first to introduce them to the Middle East; widely assessed to maintain a triad (Jericho missiles, aircraft, Dolphin submarines).',
    suspectedResponse:
      'Last-resort existential deterrence ("Samson Option") alongside overwhelming conventional preemption and layered Arrow / David’s Sling missile defense interception.',
    retaliationWindow: '10–30 minutes (High-readiness missile defense & strike)',
    civilDefenseSystem: 'Home Front Command (Pikud HaOref) & Mandatory Mamad Shelters',
    likelyTargetProfile: [
      'Tel Aviv metropolitan & Kirya defense headquarters',
      'Negev airbases & strategic facilities',
      'Haifa port & energy infrastructure',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 100,
  },
  KP: {
    countryCode: 'KP',
    countryName: 'North Korea',
    nuclearStatus: 'Nuclear Weapons State',
    doctrineName: '2022 Nuclear Forces Law — Preemptive & Automatic Retaliation',
    publishedPosture:
      'Legally codifies preemptive nuclear strikes if an attack on leadership or strategic assets is judged imminent, plus automatic retaliation if national command is decapitated.',
    suspectedResponse:
      'Immediate regional ballistic missile barrage (Hwasong / KN-23) targeting South Korean, Japanese, and US Pacific bases, plus long-range ICBM launches.',
    retaliationWindow: '10–25 minutes (Solid-fuel & mobile TEL launches)',
    civilDefenseSystem: 'State Civil Defense & Underground Tunnel Network',
    likelyTargetProfile: [
      'Pyongyang command & missile assembly facilities',
      'Mobile TEL launch corridors & nuclear research sites',
      'Coastal naval & artillery hubs',
    ],
    counterforceWarheadKt: 300,
    exchangeYieldKt: 100,
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    nuclearStatus: 'NATO Nuclear Umbrella',
    doctrineName: 'NATO Article 5 & Nuclear Sharing Posture',
    publishedPosture:
      'Non-nuclear signatory under the NPT participating in NATO Nuclear Sharing (hosting US B61 tactical gravity bombs at Büchel Air Base under dual-key authorization).',
    suspectedResponse:
      'Invokes NATO Article 5 collective defense; coordinated US/UK/French strategic deterrence response alongside German Tornado/F-35 nuclear-sharing sortie readiness.',
    retaliationWindow: '15–45 minutes (NATO integrated response)',
    civilDefenseSystem: 'BBK NINA App, Cell Broadcast & Sirenenwarnsystem',
    likelyTargetProfile: [
      'Ramstein & Büchel NATO airbases',
      'Frankfurt logistics & Rhine-Main transit nodes',
      'Berlin government district & North Sea ports',
    ],
    counterforceWarheadKt: 500,
    exchangeYieldKt: 500,
  },
  JP: {
    countryCode: 'JP',
    countryName: 'Japan',
    nuclearStatus: 'Extended Nuclear Deterrence',
    doctrineName: 'Three Non-Nuclear Principles & US-Japan Extended Deterrence',
    publishedPosture:
      'Does not possess, produce, or permit nuclear weapons on Japanese soil; relies formally on the US Nuclear Umbrella and bilateral Mutual Defense Treaty plus Aegis/PAC-3 ballistic missile defense.',
    suspectedResponse:
      'Ballistic missile interception via Aegis destroyers & PAC-3 batteries, triggering immediate US Pacific Command conventional and nuclear retaliatory response.',
    retaliationWindow: '15–30 minutes (Missile defense + US Indo-Pacific response)',
    civilDefenseSystem: 'J-Alert Nationwide Satellite Emergency Warning System',
    likelyTargetProfile: [
      'Yokosuka, Kadena & Misawa joint naval/air bases',
      'Tokyo metropolitan & government command',
      'Industrial ports (Osaka-Kobe, Nagoya)',
    ],
    counterforceWarheadKt: 300,
    exchangeYieldKt: 300,
  },
  KR: {
    countryCode: 'KR',
    countryName: 'South Korea',
    nuclearStatus: 'Extended Nuclear Deterrence',
    doctrineName: 'Washington Declaration & Three-Axis Deterrence System',
    publishedPosture:
      'Relies on US extended nuclear deterrence (Nuclear Consultative Group) paired with indigenous Kill Chain preemption, KAMD missile defense, and KMPR massive conventional retaliation.',
    suspectedResponse:
      'Massive conventional precision strike on launch sites plus joint US strategic bomber / SSBN nuclear retaliation under the Mutual Defense Treaty.',
    retaliationWindow: '5–20 minutes (Immediate KAMD + allied response)',
    civilDefenseSystem: 'CBS Emergency Text System & 17,000+ Subway Civil Shelters',
    likelyTargetProfile: [
      'Seoul Capital Area & command headquarters',
      'Osan, Pyeongtaek (Camp Humphreys) & Busan port',
      'Industrial manufacturing corridors',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 150,
  },
  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    nuclearStatus: 'Extended Nuclear Deterrence',
    doctrineName: 'ANZUS Extended Deterrence & AUKUS Strategic Partnership',
    publishedPosture:
      'Non-nuclear state under the NPT & Treaty of Rarotonga; relies on US extended nuclear deterrence while hosting critical Pine Gap intelligence & submarine support facilities.',
    suspectedResponse:
      'Triggers ANZUS collective defense consultation and allied Indo-Pacific strategic retaliation; priority focus on continental fallout & supply-chain continuity.',
    retaliationWindow: '30–60 minutes (Allied Indo-Pacific response)',
    civilDefenseSystem: 'Australian Warning System & Emergency Alert SMS',
    likelyTargetProfile: [
      'Pine Gap (Alice Springs) & Harold E. Holt comms station',
      'HMAS Stirling (Perth) & Darwin northern staging bases',
      'Sydney / Melbourne economic & port centers',
    ],
    counterforceWarheadKt: 500,
    exchangeYieldKt: 500,
  },
  CA: {
    countryCode: 'CA',
    countryName: 'Canada',
    nuclearStatus: 'NATO Nuclear Umbrella',
    doctrineName: 'NORAD Aerospace Defense & NATO Article 5 Umbrella',
    publishedPosture:
      'Non-nuclear state tightly integrated with US missile warning and continental defense via NORAD and protected by NATO Article 5 nuclear deterrence.',
    suspectedResponse:
      'Immediate NORAD continental defense activation and unified US/NATO strategic nuclear retaliation; major domestic risk from cross-border fallout from northern US ICBM fields.',
    retaliationWindow: '15–30 minutes (NORAD / NATO unified response)',
    civilDefenseSystem: 'Alert Ready National Public Alerting System',
    likelyTargetProfile: [
      'NORAD North Bay & Arctic radar sites',
      'Halifax & Esquimalt naval bases',
      'Cross-border fallout corridors from US northern silos',
    ],
    counterforceWarheadKt: 500,
    exchangeYieldKt: 500,
  },
  PL: {
    countryCode: 'PL',
    countryName: 'Poland',
    nuclearStatus: 'NATO Nuclear Umbrella',
    doctrineName: 'NATO Eastern Flank Article 5 Collective Deterrence',
    publishedPosture:
      'Frontline NATO member protected by Article 5 nuclear umbrella and hosting Aegis Ashore missile defense at Redzikowo.',
    suspectedResponse:
      'Immediate Article 5 invocation triggering NATO integrated air/missile defense and allied US/UK/French nuclear deterrence posture.',
    retaliationWindow: '15–35 minutes (NATO Article 5 activation)',
    civilDefenseSystem: 'RCB Alert SMS & Civil Protection Sirens',
    likelyTargetProfile: [
      'Redzikowo Aegis Ashore & Rzeszów logistics hub',
      'Warsaw government & command center',
      'Baltic ports (Gdańsk / Gdynia)',
    ],
    counterforceWarheadKt: 300,
    exchangeYieldKt: 500,
  },
  UA: {
    countryCode: 'UA',
    countryName: 'Ukraine',
    nuclearStatus: 'Non-Nuclear State',
    doctrineName: 'Non-Nuclear State — Civil Defense & Allied Conventional Deterrence',
    publishedPosture:
      'Relinquished inherited Soviet arsenal in 1994 under the Budapest Memorandum; relies on integrated air defense, extensive hardened metro/bomb shelters, and international partner deterrence.',
    suspectedResponse:
      'No domestic nuclear retaliation; triggers acute international crisis response, allied conventional escalation, and nationwide radiation shelter protocols.',
    retaliationWindow: 'No domestic nuclear launch (Allied diplomatic/conventional response)',
    civilDefenseSystem: 'Air Raid Alert Network & Deep Metro Shelter System',
    likelyTargetProfile: [
      'Kyiv government & energy grid nodes',
      'Military airfields & rail logistics corridors',
      'Black Sea port infrastructure',
    ],
    counterforceWarheadKt: 50,
    exchangeYieldKt: 100,
  },
  IT: {
    countryCode: 'IT',
    countryName: 'Italy',
    nuclearStatus: 'NATO Nuclear Umbrella',
    doctrineName: 'NATO Nuclear Sharing & Mediterranean Collective Defense',
    publishedPosture:
      'Participates in NATO nuclear sharing (Aviano and Ghedi airbases) under dual-key US/NATO authorization.',
    suspectedResponse:
      'Invokes NATO Article 5; integrated Mediterranean naval & allied nuclear deterrent response.',
    retaliationWindow: '15–45 minutes (NATO unified response)',
    civilDefenseSystem: 'IT-Alert Public Warning & Protezione Civile',
    likelyTargetProfile: [
      'Aviano & Ghedi NATO airbases',
      'Naples NATO Allied Joint Force Command',
      'Rome capital & northern industrial corridor',
    ],
    counterforceWarheadKt: 500,
    exchangeYieldKt: 500,
  },
  TR: {
    countryCode: 'TR',
    countryName: 'Turkey',
    nuclearStatus: 'NATO Nuclear Umbrella',
    doctrineName: 'NATO Strategic Deterrence & Forward Airbase Posture',
    publishedPosture:
      'NATO member hosting US B61 tactical weapons at Incirlik Air Base; protected under NATO Article 5 collective defense.',
    suspectedResponse:
      'Article 5 NATO consultation and allied strategic deterrence response alongside national conventional air defense.',
    retaliationWindow: '20–45 minutes (NATO consultation & alert)',
    civilDefenseSystem: 'AFAD Disaster & Emergency Management System',
    likelyTargetProfile: [
      'Incirlik Air Base & Kürecik radar station',
      'Bosphorus maritime corridor (Istanbul)',
      'Ankara national command center',
    ],
    counterforceWarheadKt: 300,
    exchangeYieldKt: 500,
  },
  BR: {
    countryCode: 'BR',
    countryName: 'Brazil',
    nuclearStatus: 'Nuclear-Weapon-Free Zone',
    doctrineName: 'Treaty of Tlatelolco — Latin America Nuclear-Weapon-Free Zone',
    publishedPosture:
      'Constitutionally restricts nuclear technology strictly to peaceful uses; party to the Treaty of Tlatelolco prohibiting nuclear weapons across Latin America and the Caribbean.',
    suspectedResponse:
      'No nuclear retaliation; immediate national civil defense mobilization, Southern Hemisphere fallout monitoring, and agricultural/supply-chain stabilization.',
    retaliationWindow: 'Non-nuclear posture (Civil defense & diplomatic response)',
    civilDefenseSystem: 'Defesa Civil Nacional & Cell Broadcast Alerta',
    likelyTargetProfile: [
      'Low direct strategic target priority',
      'Primary risk: global nuclear winter & supply shock',
      'Regional economic hubs if targeted directly',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 300,
  },
  MX: {
    countryCode: 'MX',
    countryName: 'Mexico',
    nuclearStatus: 'Nuclear-Weapon-Free Zone',
    doctrineName: 'Treaty of Tlatelolco — Regional Neutrality & Civil Protection',
    publishedPosture:
      'Founding architect of the Treaty of Tlatelolco; maintains strict non-nuclear neutrality while facing secondary transboundary fallout risks from North American exchanges.',
    suspectedResponse:
      'No nuclear retaliation; activates Plan DN-III-E military disaster relief, border fallout containment, and emergency shelter mobilization.',
    retaliationWindow: 'Non-nuclear posture (Plan DN-III-E civil relief)',
    civilDefenseSystem: 'SINAPROC & SASMEX Emergency Alert Network',
    likelyTargetProfile: [
      'Low direct strategic target priority',
      'Cross-border fallout & EMP/grid spillover from US strikes',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 300,
  },
  ZA: {
    countryCode: 'ZA',
    countryName: 'South Africa',
    nuclearStatus: 'Nuclear-Weapon-Free Zone',
    doctrineName: 'Treaty of Pelindaba — African Nuclear-Weapon-Free Zone',
    publishedPosture:
      'Only nation in history to voluntarily dismantle an indigenous nuclear arsenal; signatory to the Treaty of Pelindaba keeping Africa nuclear-weapon-free.',
    suspectedResponse:
      'No nuclear retaliation; Southern Hemisphere strategic shelter corridor with lower immediate fallout during Northern Hemisphere exchanges, though vulnerable to global climate cooling.',
    retaliationWindow: 'Non-nuclear posture (Civil disaster management)',
    civilDefenseSystem: 'NDMC National Disaster Management Centre',
    likelyTargetProfile: [
      'Minimal strategic nuclear target risk',
      'Primary global threat: stratospheric cooling & trade collapse',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 300,
  },
  NZ: {
    countryCode: 'NZ',
    countryName: 'New Zealand',
    nuclearStatus: 'Nuclear-Weapon-Free Zone',
    doctrineName: 'Nuclear Free Zone Act (1987) & Treaty of Rarotonga',
    publishedPosture:
      'Legally prohibits nuclear weapons and nuclear-powered vessels in New Zealand territory; geographically isolated from Northern Hemisphere strategic fallout corridors.',
    suspectedResponse:
      'No nuclear retaliation; activates National Emergency Management Agency (NEMA) for maritime supply isolation and nuclear-winter food resilience.',
    retaliationWindow: 'Non-nuclear posture (Civil continuity)',
    civilDefenseSystem: 'NEMA Emergency Mobile Alert',
    likelyTargetProfile: [
      'Virtually zero direct nuclear target probability',
      'High volcanic (Taupo) & global trade disruption exposure',
    ],
    counterforceWarheadKt: 100,
    exchangeYieldKt: 150,
  },
};

export const DEFAULT_DOCTRINE: CountryDoctrine = {
  countryCode: 'GLB',
  countryName: 'Non-Nuclear Sovereign State',
  nuclearStatus: 'Non-Nuclear State',
  doctrineName: 'NPT Non-Nuclear State — Civil Defense & Fallout Continuity',
  publishedPosture:
    'Party to the Nuclear Non-Proliferation Treaty (NPT) without indigenous nuclear weapons. National survival depends on early-warning alerts, fallout sheltering, and regional supply-chain resilience.',
  suspectedResponse:
    'No domestic nuclear retaliation; activates national civil protection authorities, radiation monitoring networks, and crosswind shelter-in-place directives.',
  retaliationWindow: 'Non-nuclear posture (Civil emergency mobilization)',
  civilDefenseSystem: 'National Civil Protection & Emergency Broadcast Network',
  likelyTargetProfile: [
    'Primary urban population & port hubs (if directly targeted)',
    'Transboundary upper-atmosphere fallout from regional strikes',
    'Secondary global climate & food-system disruption',
  ],
  counterforceWarheadKt: 150,
  exchangeYieldKt: 300,
};

export const NUCLEAR_WARHEAD_PRESETS = [
  { id: 'tactical-15', name: '15 kt — Hiroshima / Tactical', yieldKt: 15, burstType: 'airburst' as const },
  { id: 'w76-100', name: '100 kt — W76 Trident SLBM', yieldKt: 100, burstType: 'airburst' as const },
  { id: 'w87-300', name: '300 kt — W87 Minuteman ICBM', yieldKt: 300, burstType: 'surface' as const },
  { id: 'topol-800', name: '800 kt — RS-24 / Topol-M', yieldKt: 800, burstType: 'surface' as const },
  { id: 'b83-1200', name: '1.2 Mt — B83 Strategic Bomb', yieldKt: 1200, burstType: 'surface' as const },
  { id: 'df5-5000', name: '5 Mt — DF-5B Heavy ICBM', yieldKt: 5000, burstType: 'surface' as const },
  { id: 'tsar-50000', name: '50 Mt — Tsar Bomba Class', yieldKt: 50000, burstType: 'airburst' as const },
];

export const METEOR_PRESETS: Array<{
  id: string;
  name: string;
  diameterM: number;
  velocityKmS: number;
  angleDeg: number;
  composition: MeteorComposition;
  summary: string;
}> = [
  {
    id: 'chelyabinsk',
    name: 'Chelyabinsk Class (20 m)',
    diameterM: 20,
    velocityKmS: 19,
    angleDeg: 20,
    composition: 'dense-rock',
    summary: 'High-altitude airburst shattering windows across a metropolitan basin.',
  },
  {
    id: 'tunguska',
    name: 'Tunguska Class (65 m)',
    diameterM: 65,
    velocityKmS: 17,
    angleDeg: 35,
    composition: 'porous-rock',
    summary: 'Multi-megaton airburst flattening 2,000 km² of structures and forest.',
  },
  {
    id: 'city-killer',
    name: '2024 YR4 / City-Killer (150 m)',
    diameterM: 150,
    velocityKmS: 20,
    angleDeg: 45,
    composition: 'dense-rock',
    summary: 'Surface cratering event destroying a major metro area and triggering severe seismic shock.',
  },
  {
    id: 'apophis',
    name: 'Apophis Class (370 m)',
    diameterM: 370,
    velocityKmS: 18,
    angleDeg: 45,
    composition: 'dense-rock',
    summary: 'Regional catastrophe (~1,000 Mt) with multi-hundred-kilometer blast and ejecta devastation.',
  },
  {
    id: 'global-1km',
    name: '1 km Iron Impactor',
    diameterM: 1000,
    velocityKmS: 22,
    angleDeg: 45,
    composition: 'iron',
    summary: 'Continental devastation and multi-year stratospheric impact winter.',
  },
  {
    id: 'chicxulub',
    name: 'Chicxulub Extinction (10 km)',
    diameterM: 10000,
    velocityKmS: 20,
    angleDeg: 60,
    composition: 'dense-rock',
    summary: 'Planetary mass-extinction event igniting global firestorms and decade-long winter.',
  },
];

export const SUPERVOLCANO_SITES: SupervolcanoSite[] = [
  {
    id: 'yellowstone',
    name: 'Yellowstone Caldera',
    country: 'United States',
    lat: 44.428,
    lon: -110.5885,
    vei: 8,
    ashVolumeKm3: 1000,
    lastMajorEruption: '640,000 years ago (Lava Creek)',
    pyroclasticRadiusKm: 110,
    notes: 'Blankets central North America in roof-collapsing tephra and cools global climate by ~4–6°C.',
  },
  {
    id: 'campi-flegrei',
    name: 'Campi Flegrei',
    country: 'Italy',
    lat: 40.827,
    lon: 14.139,
    vei: 7,
    ashVolumeKm3: 300,
    lastMajorEruption: '39,000 years ago (Campanian Ignimbrite)',
    pyroclasticRadiusKm: 65,
    notes: 'Directly adjacent to Naples; severe Mediterranean and Eastern European tephra fallout.',
  },
  {
    id: 'toba',
    name: 'Lake Toba Caldera',
    country: 'Indonesia',
    lat: 2.6845,
    lon: 98.8756,
    vei: 8,
    ashVolumeKm3: 2800,
    lastMajorEruption: '74,000 years ago (Youngest Toba Tuff)',
    pyroclasticRadiusKm: 140,
    notes: 'Largest Quaternary super-eruption on Earth; massive ash blanket across the Indian Ocean and South Asia.',
  },
  {
    id: 'taupo',
    name: 'Taupō Volcanic Zone',
    country: 'New Zealand',
    lat: -38.809,
    lon: 175.908,
    vei: 8,
    ashVolumeKm3: 1170,
    lastMajorEruption: '26,500 years ago (Oruanui)',
    pyroclasticRadiusKm: 105,
    notes: 'Devastates North Island New Zealand and drives Southern Hemisphere stratospheric sulfate veil.',
  },
  {
    id: 'aira',
    name: 'Aira / Kikai Caldera',
    country: 'Japan',
    lat: 31.65,
    lon: 130.7,
    vei: 7,
    ashVolumeKm3: 450,
    lastMajorEruption: '7,300 years ago (Akahoya)',
    pyroclasticRadiusKm: 80,
    notes: 'Pyroclastic flows across Kyushu and jet-stream ash transport across Honshu and the Pacific.',
  },
  {
    id: 'long-valley',
    name: 'Long Valley Caldera',
    country: 'United States',
    lat: 37.7,
    lon: -118.87,
    vei: 7,
    ashVolumeKm3: 600,
    lastMajorEruption: '760,000 years ago (Bishop Tuff)',
    pyroclasticRadiusKm: 85,
    notes: 'Eastern Sierra super-eruption sending deep abrasive ash across California, Nevada, and the Plains.',
  },
  {
    id: 'tambora',
    name: 'Mount Tambora',
    country: 'Indonesia',
    lat: -8.25,
    lon: 118.0,
    vei: 7,
    ashVolumeKm3: 160,
    lastMajorEruption: '1815 (Year Without a Summer)',
    pyroclasticRadiusKm: 55,
    notes: 'Historic VEI-7 eruption causing global crop failures and severe Northern Hemisphere cooling.',
  },
  {
    id: 'santorini',
    name: 'Santorini / Kolumbo',
    country: 'Greece',
    lat: 36.404,
    lon: 25.396,
    vei: 7,
    ashVolumeKm3: 100,
    lastMajorEruption: '~1600 BCE (Minoan Eruption)',
    pyroclasticRadiusKm: 45,
    notes: 'Aegean caldera collapse triggering Eastern Mediterranean tsunamis and heavy regional tephra.',
  },
];

export function getCountryDoctrine(countryCode: string): CountryDoctrine {
  return COUNTRY_DOCTRINES[countryCode] ?? DEFAULT_DOCTRINE;
}

const US_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'us-ru-counterforce',
    countryCode: 'US',
    title: 'Russian Counterforce First Strike',
    aggressorName: 'Russian Strategic Rocket Forces',
    aggressorOrigin: { lat: 54.0, lon: 48.0 },
    defenderOrigin: { lat: 41.25, lon: -95.93 },
    likelihoodLabel: 'Primary Strategic Threat',
    triggerSummary:
      'High-yield surface bursts aimed at neutralizing US ICBM silo fields, STRATCOM command, and SSBN naval bases before launch.',
    incomingTargets: [
      { id: 'us-cf-1', label: 'Malmstrom AFB ICBM Field, MT', lat: 47.505, lon: -111.183, yieldKt: 800, burstType: 'surface', targetType: 'ICBM Silo Complex' },
      { id: 'us-cf-2', label: 'Minot AFB ICBM Field, ND', lat: 48.415, lon: -101.358, yieldKt: 800, burstType: 'surface', targetType: 'ICBM & Bomber Base' },
      { id: 'us-cf-3', label: 'F.E. Warren ICBM Field, WY/CO', lat: 41.145, lon: -104.867, yieldKt: 800, burstType: 'surface', targetType: 'ICBM Silo Complex' },
      { id: 'us-cf-4', label: 'Offutt AFB (STRATCOM), NE', lat: 41.118, lon: -95.912, yieldKt: 800, burstType: 'surface', targetType: 'Nuclear C2 HQ' },
      { id: 'us-cf-5', label: 'Pentagon / Washington, D.C.', lat: 38.871, lon: -77.056, yieldKt: 800, burstType: 'surface', targetType: 'National Command' },
      { id: 'us-cf-6', label: 'Naval Base Kitsap (Seattle), WA', lat: 47.721, lon: -122.711, yieldKt: 500, burstType: 'surface', targetType: 'Pacific SSBN Base' },
      { id: 'us-cf-7', label: 'Kings Bay Submarine Base, GA', lat: 30.796, lon: -81.559, yieldKt: 500, burstType: 'surface', targetType: 'Atlantic SSBN Base' },
      { id: 'us-cf-8', label: 'Norfolk Naval Station, VA', lat: 36.946, lon: -76.329, yieldKt: 500, burstType: 'surface', targetType: 'Atlantic Fleet HQ' },
      { id: 'us-cf-9', label: 'Whiteman AFB (B-2 Wing), MO', lat: 38.73, lon: -93.548, yieldKt: 800, burstType: 'surface', targetType: 'Stealth Bomber Wing' },
    ],
    responseHeadline: 'US Launch-Under-Attack Triad Counterforce Salvo',
    responseTimeline: 'T+10 to T+25 minutes (Minuteman III + Ohio-class Trident II)',
    responseDescription:
      'Early-warning satellites (SBIRS) confirm launch within 90 seconds. The US launches Minuteman III ICBMs from silos before impact alongside submerged Trident II SLBMs targeting Russian missile divisions, C2 bunkers, and Arctic/Pacific submarine bases.',
    responseTargets: [
      { id: 'us-rsp-1', label: 'Moscow / A-135 C2 Ring', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 475, deliverySystem: 'Trident II W88 SLBM', targetType: 'Central C2' },
      { id: 'us-rsp-2', label: 'Gadzhiyevo / Murmansk SSBN Base', country: 'Russia', lat: 69.255, lon: 33.32, yieldKt: 475, deliverySystem: 'Trident II W88 SLBM', targetType: 'Northern Fleet SSBN' },
      { id: 'us-rsp-3', label: 'Engels-2 Strategic Bomber Base', country: 'Russia', lat: 51.481, lon: 46.203, yieldKt: 300, deliverySystem: 'Minuteman III W87', targetType: 'Long-Range Aviation' },
      { id: 'us-rsp-4', label: 'Dombarovsky ICBM Division', country: 'Russia', lat: 50.76, lon: 59.54, yieldKt: 475, deliverySystem: 'Minuteman III W87', targetType: 'Heavy ICBM Silos' },
      { id: 'us-rsp-5', label: 'Novosibirsk Rocket Forces Base', country: 'Russia', lat: 55.0084, lon: 82.9357, yieldKt: 300, deliverySystem: 'Minuteman III W87', targetType: 'Mobile ICBM Division' },
      { id: 'us-rsp-6', label: 'Vilyuchinsk / Vladivostok Fleet', country: 'Russia', lat: 43.1155, lon: 131.8855, yieldKt: 475, deliverySystem: 'Pacific Trident II SLBM', targetType: 'Pacific Fleet Hub' },
    ],
    globalCoolingC: -2.4,
  },
  {
    id: 'us-ru-full-exchange',
    countryCode: 'US',
    title: 'Full Strategic Countervalue Exchange',
    aggressorName: 'Russian Strategic Nuclear Forces',
    aggressorOrigin: { lat: 56.5, lon: 44.0 },
    defenderOrigin: { lat: 38.9, lon: -77.04 },
    likelihoodLabel: 'Escalated Crisis Scenario',
    triggerSummary:
      'All-out strategic exchange targeting major US population centers, financial hubs, energy grids, ports, and military command simultaneously.',
    incomingTargets: [
      { id: 'us-fe-1', label: 'New York City Metro', lat: 40.7128, lon: -74.006, yieldKt: 800, burstType: 'airburst', targetType: 'Financial & Metro Hub' },
      { id: 'us-fe-2', label: 'Washington, D.C.', lat: 38.9072, lon: -77.0369, yieldKt: 800, burstType: 'surface', targetType: 'National Capital' },
      { id: 'us-fe-3', label: 'Los Angeles Basin', lat: 34.0522, lon: -118.2437, yieldKt: 800, burstType: 'airburst', targetType: 'Port & Metro Core' },
      { id: 'us-fe-4', label: 'Chicago Metro', lat: 41.8781, lon: -87.6298, yieldKt: 800, burstType: 'airburst', targetType: 'Rail & Industrial Hub' },
      { id: 'us-fe-5', label: 'Houston Energy Corridor', lat: 29.7604, lon: -95.3698, yieldKt: 800, burstType: 'surface', targetType: 'Refining & Port Hub' },
      { id: 'us-fe-6', label: 'San Francisco Bay Area', lat: 37.7749, lon: -122.4194, yieldKt: 500, burstType: 'airburst', targetType: 'Tech & Port Hub' },
      { id: 'us-fe-7', label: 'Seattle / Puget Sound', lat: 47.6062, lon: -122.3321, yieldKt: 500, burstType: 'surface', targetType: 'Naval & Aerospace' },
      { id: 'us-fe-8', label: 'Dallas–Fort Worth', lat: 32.7767, lon: -96.797, yieldKt: 500, burstType: 'airburst', targetType: 'Logistics & Metro' },
      { id: 'us-fe-9', label: 'Atlanta Metro', lat: 33.749, lon: -84.388, yieldKt: 500, burstType: 'airburst', targetType: 'Transport Hub' },
      { id: 'us-fe-10', label: 'Boston Metro', lat: 42.3601, lon: -71.0589, yieldKt: 500, burstType: 'airburst', targetType: 'Northeast Corridor' },
    ],
    responseHeadline: 'Full US & NATO Assured Destruction Countervalue Strike',
    responseTimeline: 'T+15 to T+45 minutes (Full Triad + NATO SLBM Wave)',
    responseDescription:
      'United States STRATCOM executes full SIOP/OPLAN strategic retaliation with UK and French allied forces, striking Russian political leadership, industrial corridors, energy export ports, and major urban centers.',
    responseTargets: [
      { id: 'us-fe-r1', label: 'Moscow Metropolitan Area', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 475, deliverySystem: 'Trident II W88', targetType: 'Capital & C2' },
      { id: 'us-fe-r2', label: 'Saint Petersburg', country: 'Russia', lat: 59.9343, lon: 30.3351, yieldKt: 475, deliverySystem: 'Trident II W88', targetType: 'Baltic Port & Metro' },
      { id: 'us-fe-r3', label: 'Yekaterinburg Industrial Hub', country: 'Russia', lat: 56.8389, lon: 60.6057, yieldKt: 300, deliverySystem: 'Minuteman III W87', targetType: 'Defense Industry' },
      { id: 'us-fe-r4', label: 'Novosibirsk', country: 'Russia', lat: 55.0084, lon: 82.9357, yieldKt: 300, deliverySystem: 'Minuteman III W87', targetType: 'Siberian Hub' },
      { id: 'us-fe-r5', label: 'Vladivostok', country: 'Russia', lat: 43.1155, lon: 131.8855, yieldKt: 475, deliverySystem: 'Pacific SLBM', targetType: 'Pacific Port' },
      { id: 'us-fe-r6', label: 'Nizhny Novgorod', country: 'Russia', lat: 56.2965, lon: 43.9361, yieldKt: 300, deliverySystem: 'B-2 / ALCM', targetType: 'Industrial Corridor' },
    ],
    globalCoolingC: -7.5,
  },
  {
    id: 'us-pacific-escalation',
    countryCode: 'US',
    title: 'Indo-Pacific Strike (China / DPRK)',
    aggressorName: 'PLA Rocket Force / DPRK Strategic Force',
    aggressorOrigin: { lat: 39.2, lon: 118.0 },
    defenderOrigin: { lat: 21.35, lon: -157.95 },
    likelihoodLabel: 'Indo-Pacific Theater Crisis',
    triggerSummary:
      'Pacific theater escalation striking US Indo-Pacific naval bases, missile-defense interceptors, and West Coast logistics hubs.',
    incomingTargets: [
      { id: 'us-pac-1', label: 'Pearl Harbor / Honolulu, HI', lat: 21.3445, lon: -157.9749, yieldKt: 500, burstType: 'surface', targetType: 'INDOPACOM HQ' },
      { id: 'us-pac-2', label: 'Fort Greely / Anchorage, AK', lat: 61.2181, lon: -149.9003, yieldKt: 500, burstType: 'surface', targetType: 'GMD Interceptor Base' },
      { id: 'us-pac-3', label: 'Naval Base Kitsap / Seattle, WA', lat: 47.6062, lon: -122.3321, yieldKt: 500, burstType: 'surface', targetType: 'Pacific SSBN Base' },
      { id: 'us-pac-4', label: 'San Diego / Los Angeles Corridor', lat: 34.0522, lon: -118.2437, yieldKt: 500, burstType: 'airburst', targetType: 'Pacific Fleet Logistics' },
      { id: 'us-pac-5', label: 'San Francisco Bay / Travis AFB', lat: 37.7749, lon: -122.4194, yieldKt: 300, burstType: 'airburst', targetType: 'Airlift & Port Hub' },
    ],
    responseHeadline: 'US Pacific Triad & Allied Extended Deterrence Retaliation',
    responseTimeline: 'T+15 to T+30 minutes (Pacific SSBNs + B-2 / B-52 Strike)',
    responseDescription:
      'Pacific Ohio-class submarines launch Trident II missiles at adversary missile garrisons, submarine bases, and command nodes in coordination with Japan, South Korea, and Australia.',
    responseTargets: [
      { id: 'us-pac-r1', label: 'Beijing Central Military Command', country: 'China', lat: 39.9042, lon: 116.4074, yieldKt: 475, deliverySystem: 'Trident II SLBM', targetType: 'Strategic C2' },
      { id: 'us-pac-r2', label: 'Yulin SSBN Base (Hainan)', country: 'China', lat: 18.22, lon: 109.54, yieldKt: 475, deliverySystem: 'Trident II SLBM', targetType: 'South Sea SSBN Base' },
      { id: 'us-pac-r3', label: 'Qingdao North Sea Fleet Base', country: 'China', lat: 36.067, lon: 120.382, yieldKt: 300, deliverySystem: 'Trident II SLBM', targetType: 'Naval HQ' },
      { id: 'us-pac-r4', label: 'Pyongyang Command & Launch Nodes', country: 'North Korea', lat: 39.0392, lon: 125.7625, yieldKt: 100, deliverySystem: 'W76-2 / B-2', targetType: 'Strategic C2' },
      { id: 'us-pac-r5', label: 'Shanghai Coastal Logistics', country: 'China', lat: 31.2304, lon: 121.4737, yieldKt: 300, deliverySystem: 'Trident II SLBM', targetType: 'Port & Fleet Hub' },
    ],
    globalCoolingC: -3.1,
  },
];

const UK_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'gb-ru-deterrent',
    countryCode: 'GB',
    title: 'Russian Strike on UK Deterrent & NATO Nodes',
    aggressorName: 'Russian Strategic Forces',
    aggressorOrigin: { lat: 57.5, lon: 36.0 },
    defenderOrigin: { lat: 56.06, lon: -4.82 },
    likelihoodLabel: 'Primary Strategic Threat',
    triggerSummary:
      'Targeted nuclear strike on Britain’s submarine base at Faslane, Whitehall C2, RAF airfields, and London infrastructure.',
    incomingTargets: [
      { id: 'gb-1', label: 'HMNB Clyde (Faslane) & Coulport', lat: 56.064, lon: -4.819, yieldKt: 800, burstType: 'surface', targetType: 'Trident SSBN Base' },
      { id: 'gb-2', label: 'London / Whitehall & Northwood HQ', lat: 51.5074, lon: -0.1278, yieldKt: 800, burstType: 'airburst', targetType: 'National Capital & C2' },
      { id: 'gb-3', label: 'RAF Lakenheath / Mildenhall', lat: 52.409, lon: 0.561, yieldKt: 500, burstType: 'surface', targetType: 'USAF/NATO Nuclear Airbase' },
      { id: 'gb-4', label: 'Manchester / Northwest Industrial', lat: 53.4808, lon: -2.2426, yieldKt: 500, burstType: 'airburst', targetType: 'Regional Metro' },
      { id: 'gb-5', label: 'Edinburgh / Rosyth Corridor', lat: 55.9533, lon: -3.1883, yieldKt: 500, burstType: 'surface', targetType: 'Naval & Capital Hub' },
    ],
    responseHeadline: 'UK Continuous-at-Sea Deterrent (CASD) + NATO Article 5 Launch',
    responseTimeline: 'T+15 to T+35 minutes (Patrolling Vanguard SSBN + NATO Triad)',
    responseDescription:
      'Because at least one Royal Navy Vanguard-class submarine is undetected at sea, the UK retains assured second-strike capability (via Prime Ministerial order or sealed Letters of Last Resort) alongside full NATO Article 5 retaliation.',
    responseTargets: [
      { id: 'gb-r1', label: 'Moscow Command & Defense Ring', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 100, deliverySystem: 'UK Trident II D5 (MIRV)', targetType: 'Central C2' },
      { id: 'gb-r2', label: 'Saint Petersburg / Kronstadt', country: 'Russia', lat: 59.9343, lon: 30.3351, yieldKt: 100, deliverySystem: 'UK Trident II D5', targetType: 'Baltic Fleet & Metro' },
      { id: 'gb-r3', label: 'Murmansk / Severomorsk', country: 'Russia', lat: 69.07, lon: 33.42, yieldKt: 475, deliverySystem: 'NATO Trident II', targetType: 'Northern Fleet HQ' },
      { id: 'gb-r4', label: 'Kaliningrad Missile Enclave', country: 'Russia', lat: 54.71, lon: 20.45, yieldKt: 300, deliverySystem: 'NATO Dual-Key / SLBM', targetType: 'Forward Iskander Base' },
    ],
    globalCoolingC: -4.2,
  },
];

const EU_NATO_SCENARIOS = (countryCode: string, countryName: string, city: GlobalCity): HostileAttackScenario[] => [
  {
    id: `${countryCode.toLowerCase()}-nato-ru-theater`,
    countryCode,
    title: `Russian Counterforce Strike on ${countryName} & NATO Hubs`,
    aggressorName: 'Russian Strategic & Aerospace Forces',
    aggressorOrigin: { lat: 54.71, lon: 20.45 },
    defenderOrigin: { lat: city.lat, lon: city.lon },
    likelihoodLabel: 'Primary NATO Eastern/Central Threat',
    triggerSummary:
      'Iskander-M and strategic ballistic strikes against NATO nuclear-sharing airbases, alliance headquarters, logistics ports, and national command centers.',
    incomingTargets: [
      { id: 'eu-1', label: `${city.name} Metropolitan Core`, lat: city.lat, lon: city.lon, yieldKt: 500, burstType: 'airburst', targetType: 'Primary Urban / C2' },
      { id: 'eu-2', label: 'Brussels (NATO Headquarters)', lat: 50.8503, lon: 4.3517, yieldKt: 500, burstType: 'surface', targetType: 'Alliance C2' },
      { id: 'eu-3', label: 'Ramstein & Büchel Airbases, DE', lat: 49.97, lon: 7.12, yieldKt: 500, burstType: 'surface', targetType: 'NATO Nuclear Sharing' },
      { id: 'eu-4', label: 'Berlin Command & Grid', lat: 52.52, lon: 13.405, yieldKt: 500, burstType: 'airburst', targetType: 'Capital Hub' },
      { id: 'eu-5', label: 'Warsaw / Rzeszów Corridor, PL', lat: 52.2297, lon: 21.0122, yieldKt: 300, burstType: 'surface', targetType: 'Eastern Flank Logistics' },
      { id: 'eu-6', label: 'Paris / Île-de-France, FR', lat: 48.8566, lon: 2.3522, yieldKt: 800, burstType: 'airburst', targetType: 'Nuclear State Capital' },
      { id: 'eu-7', label: 'Aviano / Naples NATO Command, IT', lat: 41.9028, lon: 12.4964, yieldKt: 500, burstType: 'surface', targetType: 'Southern Flank C2' },
    ],
    responseHeadline: `${countryName} Invokes NATO Article 5 — Allied Nuclear Retaliation`,
    responseTimeline: 'T+15 to T+40 minutes (French Force de Frappe + UK/US SLBMs)',
    responseDescription:
      'An attack on any NATO ally triggers immediate Article 5 collective defense. France activates airborne ASMP-A and Triomphant-class M51 SLBMs alongside US and UK Trident II submarine launches against Russian launch bases and command hubs.',
    responseTargets: [
      { id: 'eu-r1', label: 'Kaliningrad Missile Garrison', country: 'Russia', lat: 54.71, lon: 20.45, yieldKt: 300, deliverySystem: 'French ASMP-A / NATO', targetType: 'Forward Launch Hub' },
      { id: 'eu-r2', label: 'Moscow Command & Defense Ring', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 475, deliverySystem: 'NATO Trident II / M51', targetType: 'Central C2' },
      { id: 'eu-r3', label: 'Saint Petersburg Naval Hub', country: 'Russia', lat: 59.9343, lon: 30.3351, yieldKt: 300, deliverySystem: 'French M51 / UK D5', targetType: 'Baltic Fleet HQ' },
      { id: 'eu-r4', label: 'Murmansk / Kola SSBN Complex', country: 'Russia', lat: 69.07, lon: 33.42, yieldKt: 475, deliverySystem: 'US/UK Trident II', targetType: 'Northern Fleet' },
      { id: 'eu-r5', label: 'Engels Strategic Airbase', country: 'Russia', lat: 51.48, lon: 46.2, yieldKt: 300, deliverySystem: 'NATO Strategic Salvo', targetType: 'Bomber Wing' },
    ],
    globalCoolingC: -4.8,
  },
];

const RU_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'ru-nato-counterforce',
    countryCode: 'RU',
    title: 'US & NATO Counterforce Strategic Strike',
    aggressorName: 'US STRATCOM & Allied NATO Forces',
    aggressorOrigin: { lat: 56.0, lon: -20.0 },
    defenderOrigin: { lat: 55.75, lon: 37.62 },
    likelihoodLabel: 'Primary Strategic Threat',
    triggerSummary:
      'High-accuracy SLBM and ICBM strikes targeting Russian C2 nodes, Northern/Pacific SSBN bases, and Strategic Rocket Force divisions.',
    incomingTargets: [
      { id: 'ru-1', label: 'Moscow & Central C2 Bunkers', lat: 55.7558, lon: 37.6173, yieldKt: 475, burstType: 'surface', targetType: 'National Command' },
      { id: 'ru-2', label: 'Saint Petersburg / Baltic Fleet', lat: 59.9343, lon: 30.3351, yieldKt: 475, burstType: 'surface', targetType: 'Naval & Industrial' },
      { id: 'ru-3', label: 'Murmansk / Severomorsk SSBN', lat: 69.07, lon: 33.42, yieldKt: 475, burstType: 'surface', targetType: 'Northern Fleet' },
      { id: 'ru-4', label: 'Yekaterinburg / Ural Defense Belt', lat: 56.8389, lon: 60.6057, yieldKt: 300, burstType: 'surface', targetType: 'Industrial & C2' },
      { id: 'ru-5', label: 'Novosibirsk ICBM Division', lat: 55.0084, lon: 82.9357, yieldKt: 300, burstType: 'surface', targetType: 'Rocket Forces' },
      { id: 'ru-6', label: 'Vladivostok Pacific Fleet HQ', lat: 43.1155, lon: 131.8855, yieldKt: 475, burstType: 'surface', targetType: 'Pacific Fleet' },
    ],
    responseHeadline: 'Russian Launch-on-Warning & Perimeter Strategic Retaliation',
    responseTimeline: 'T+12 to T+25 minutes (RS-24 Yars, Sarmat & Borei SSBNs)',
    responseDescription:
      'Voronezh early-warning radars trigger Launch-on-Warning authorization (with Perimeter continuity backup), launching heavy MIRVed ICBMs and Borei-class SLBMs at US and NATO military and capital hubs.',
    responseTargets: [
      { id: 'ru-r1', label: 'Washington, D.C. / Pentagon', country: 'United States', lat: 38.9072, lon: -77.0369, yieldKt: 800, deliverySystem: 'RS-28 Sarmat / Yars', targetType: 'US National C2' },
      { id: 'ru-r2', label: 'Offutt AFB (STRATCOM), NE', country: 'United States', lat: 41.2565, lon: -95.9345, yieldKt: 800, deliverySystem: 'RS-24 Yars', targetType: 'Strategic Command' },
      { id: 'ru-r3', label: 'New York City', country: 'United States', lat: 40.7128, lon: -74.006, yieldKt: 800, deliverySystem: 'Bulava SLBM', targetType: 'Economic Hub' },
      { id: 'ru-r4', label: 'London / Faslane', country: 'United Kingdom', lat: 51.5074, lon: -0.1278, yieldKt: 800, deliverySystem: 'RS-24 Yars', targetType: 'NATO Nuclear State' },
      { id: 'ru-r5', label: 'Brussels / Ramstein', country: 'Belgium / Germany', lat: 50.8503, lon: 4.3517, yieldKt: 500, deliverySystem: 'Iskander / Yars', targetType: 'NATO HQ & Airbases' },
    ],
    globalCoolingC: -6.8,
  },
];

const CN_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'cn-us-pacific-strike',
    countryCode: 'CN',
    title: 'US Indo-Pacific Counterforce & Fleet Strike',
    aggressorName: 'US INDOPACOM & Strategic Command',
    aggressorOrigin: { lat: 21.3, lon: 145.0 },
    defenderOrigin: { lat: 39.9, lon: 116.4 },
    likelihoodLabel: 'Primary Indo-Pacific Crisis',
    triggerSummary:
      'Submarine and bomber strikes targeting PLA Rocket Force missile fields, coastal naval bases, and command infrastructure.',
    incomingTargets: [
      { id: 'cn-1', label: 'Beijing Central Command', lat: 39.9042, lon: 116.4074, yieldKt: 475, burstType: 'surface', targetType: 'Central C2' },
      { id: 'cn-2', label: 'Shanghai East Sea Fleet Hub', lat: 31.2304, lon: 121.4737, yieldKt: 300, burstType: 'airburst', targetType: 'Port & Industrial' },
      { id: 'cn-3', label: 'Shenzhen / South Sea Corridor', lat: 22.5431, lon: 114.0579, yieldKt: 300, burstType: 'airburst', targetType: 'Economic & Naval' },
      { id: 'cn-4', label: 'Yulin SSBN Base (Hainan)', lat: 18.22, lon: 109.54, yieldKt: 475, burstType: 'surface', targetType: 'Submarine Base' },
      { id: 'cn-5', label: 'Chengdu Western Command', lat: 30.5728, lon: 104.0668, yieldKt: 300, burstType: 'surface', targetType: 'Interior Military Hub' },
    ],
    responseHeadline: 'PLA Rocket Force Assured Retaliation (Post-NFU Trigger)',
    responseTimeline: 'T+20 to T+45 minutes (DF-41 Road-Mobile + Jin-Class JL-3)',
    responseDescription:
      'Under China’s No-First-Use doctrine, confirmed nuclear detonation on Chinese territory immediately unlocks survivable DF-41 ICBMs, DF-5B silos, and JL-3 submarine launches targeting adversary Pacific bases and homeland hubs.',
    responseTargets: [
      { id: 'cn-r1', label: 'Guam (Andersen AFB / Apra)', country: 'United States', lat: 13.58, lon: 144.92, yieldKt: 500, deliverySystem: 'DF-26 IRBM', targetType: 'Forward Bomber Base' },
      { id: 'cn-r2', label: 'Honolulu / Pearl Harbor', country: 'United States', lat: 21.3069, lon: -157.8583, yieldKt: 500, deliverySystem: 'DF-41 / JL-3', targetType: 'INDOPACOM HQ' },
      { id: 'cn-r3', label: 'Yokosuka / Tokyo Bay', country: 'Japan', lat: 35.6762, lon: 139.6503, yieldKt: 300, deliverySystem: 'DF-26 IRBM', targetType: '7th Fleet HQ' },
      { id: 'cn-r4', label: 'Los Angeles / Seattle', country: 'United States', lat: 34.0522, lon: -118.2437, yieldKt: 500, deliverySystem: 'DF-41 ICBM', targetType: 'US West Coast Hub' },
      { id: 'cn-r5', label: 'Washington, D.C.', country: 'United States', lat: 38.9072, lon: -77.0369, yieldKt: 500, deliverySystem: 'DF-5B / DF-41', targetType: 'National Command' },
    ],
    globalCoolingC: -4.5,
  },
];

const IN_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'in-pk-escalation',
    countryCode: 'IN',
    title: 'Pakistani Full-Spectrum Nuclear Escalation',
    aggressorName: 'Pakistan Strategic Plans Division',
    aggressorOrigin: { lat: 33.68, lon: 73.04 },
    defenderOrigin: { lat: 28.61, lon: 77.21 },
    likelihoodLabel: 'Primary Regional Threat',
    triggerSummary:
      'Shaheen-II/III ballistic strikes targeting India’s capital, western port logistics, and southern defense-tech corridors.',
    incomingTargets: [
      { id: 'in-1', label: 'New Delhi / National Capital Region', lat: 28.6139, lon: 77.209, yieldKt: 150, burstType: 'airburst', targetType: 'National C2 & Metro' },
      { id: 'in-2', label: 'Mumbai Naval & Financial Hub', lat: 19.076, lon: 72.8777, yieldKt: 150, burstType: 'airburst', targetType: 'Western Naval Command' },
      { id: 'in-3', label: 'Bengaluru Aerospace Corridor', lat: 12.9716, lon: 77.5946, yieldKt: 100, burstType: 'airburst', targetType: 'Defense & Tech Hub' },
      { id: 'in-4', label: 'Ambala / Western Air Command', lat: 30.37, lon: 76.78, yieldKt: 100, burstType: 'surface', targetType: 'Strategic Airbase' },
    ],
    responseHeadline: 'Indian Strategic Forces Command — Massive Retaliation',
    responseTimeline: 'T+20 to T+50 minutes (Agni-III/V Mobile + Arihant SSBN)',
    responseDescription:
      'India’s published nuclear doctrine mandates massive retaliation designed to inflict unacceptable damage using canisterized Agni missiles, nuclear-capable aircraft, and sea-based Arihant assets.',
    responseTargets: [
      { id: 'in-r1', label: 'Islamabad / Rawalpindi GHQ', country: 'Pakistan', lat: 33.6844, lon: 73.0479, yieldKt: 150, deliverySystem: 'Agni-III / Rafale', targetType: 'Military & Political C2' },
      { id: 'in-r2', label: 'Karachi Naval & Port Hub', country: 'Pakistan', lat: 24.8607, lon: 67.0011, yieldKt: 150, deliverySystem: 'Arihant SLBM / Agni', targetType: 'Primary Seaport' },
      { id: 'in-r3', label: 'Sargodha Missile & Air Complex', country: 'Pakistan', lat: 32.08, lon: 72.67, yieldKt: 100, deliverySystem: 'Prithvi / Agni-II', targetType: 'Strategic Airbase' },
      { id: 'in-r4', label: 'Lahore Industrial Corridor', country: 'Pakistan', lat: 31.5204, lon: 74.3587, yieldKt: 150, deliverySystem: 'Agni-II', targetType: 'Economic Hub' },
    ],
    globalCoolingC: -3.4,
  },
];

const PK_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'pk-in-retaliation',
    countryCode: 'PK',
    title: 'Indian Strategic Counter-Strike',
    aggressorName: 'Indian Strategic Forces Command',
    aggressorOrigin: { lat: 28.61, lon: 77.21 },
    defenderOrigin: { lat: 33.68, lon: 73.04 },
    likelihoodLabel: 'Primary Regional Threat',
    triggerSummary:
      'High-readiness Agni ballistic missile strikes on command headquarters, airbases, and coastal naval assets.',
    incomingTargets: [
      { id: 'pk-1', label: 'Islamabad / Rawalpindi C2', lat: 33.6844, lon: 73.0479, yieldKt: 150, burstType: 'surface', targetType: 'National Command' },
      { id: 'pk-2', label: 'Karachi Naval & Economic Hub', lat: 24.8607, lon: 67.0011, yieldKt: 150, burstType: 'airburst', targetType: 'Primary Port' },
      { id: 'pk-3', label: 'Lahore Corridor', lat: 31.52, lon: 74.36, yieldKt: 100, burstType: 'airburst', targetType: 'Metro & Logistics' },
    ],
    responseHeadline: 'Pakistani Full-Spectrum Deterrence Salvo',
    responseTimeline: 'T+15 to T+40 minutes (Shaheen-III / Babur / Nasr)',
    responseDescription:
      'Dispersed road-mobile Shaheen ballistic missiles and Babur cruise launchers execute countervalue and counterforce strikes across major Indian capitals and western military commands.',
    responseTargets: [
      { id: 'pk-r1', label: 'New Delhi', country: 'India', lat: 28.6139, lon: 77.209, yieldKt: 150, deliverySystem: 'Shaheen-III MRBM', targetType: 'National Capital' },
      { id: 'pk-r2', label: 'Mumbai', country: 'India', lat: 19.076, lon: 72.8777, yieldKt: 150, deliverySystem: 'Shaheen-II', targetType: 'Financial & Naval Hub' },
      { id: 'pk-r3', label: 'Bengaluru', country: 'India', lat: 12.9716, lon: 77.5946, yieldKt: 100, deliverySystem: 'Shaheen-III', targetType: 'Defense Corridor' },
    ],
    globalCoolingC: -3.4,
  },
];

const JP_KR_SCENARIOS = (countryCode: string, countryName: string): HostileAttackScenario[] => [
  {
    id: `${countryCode.toLowerCase()}-dprk-barrage`,
    countryCode,
    title: 'DPRK Regional Ballistic Missile Strike',
    aggressorName: 'North Korean Missile Administration',
    aggressorOrigin: { lat: 39.04, lon: 125.76 },
    defenderOrigin: countryCode === 'JP' ? { lat: 35.67, lon: 139.65 } : { lat: 37.56, lon: 126.97 },
    likelihoodLabel: 'Primary Regional Threat',
    triggerSummary:
      'Solid-fuel Hwasong / Pukguksong ballistic missile salvo targeting capitals, allied US bases, and port hubs.',
    incomingTargets:
      countryCode === 'JP'
        ? [
            { id: 'jp-1', label: 'Tokyo / Yokosuka Naval Base', lat: 35.6762, lon: 139.6503, yieldKt: 150, burstType: 'airburst', targetType: 'Capital & 7th Fleet' },
            { id: 'jp-2', label: 'Osaka–Kobe Industrial Basin', lat: 34.6937, lon: 135.5023, yieldKt: 100, burstType: 'airburst', targetType: 'Economic Hub' },
            { id: 'jp-3', label: 'Kadena Air Base (Okinawa)', lat: 26.355, lon: 127.767, yieldKt: 150, burstType: 'surface', targetType: 'Allied Airpower Hub' },
            { id: 'jp-4', label: 'Misawa / Sasebo Bases', lat: 40.703, lon: 141.368, yieldKt: 100, burstType: 'surface', targetType: 'Northern Airbase' },
          ]
        : [
            { id: 'kr-1', label: 'Seoul Capital Area', lat: 37.5665, lon: 126.978, yieldKt: 100, burstType: 'airburst', targetType: 'Capital & C2' },
            { id: 'kr-2', label: 'Pyeongtaek (Camp Humphreys) / Osan', lat: 36.966, lon: 127.032, yieldKt: 100, burstType: 'surface', targetType: 'Joint US-ROK Base' },
            { id: 'kr-3', label: 'Busan Port & Naval Command', lat: 35.1796, lon: 129.0756, yieldKt: 100, burstType: 'surface', targetType: 'Logistics Seaport' },
          ],
    responseHeadline: `${countryName} Missile Defense + US Extended Nuclear Deterrence`,
    responseTimeline: 'T+5 to T+25 minutes (Aegis/KAMD Intercept + US Pacific Retaliation)',
    responseDescription:
      'Aegis SM-3 and PAC-3 batteries engage incoming warheads while triggering immediate US-allied counterforce retaliation against DPRK command bunkers, nuclear facilities, and mobile launch complexes.',
    responseTargets: [
      { id: 'ea-r1', label: 'Pyongyang Central Command', country: 'North Korea', lat: 39.0392, lon: 125.7625, yieldKt: 100, deliverySystem: 'US Trident II / B-2 + Precision', targetType: 'Regime C2' },
      { id: 'ea-r2', label: 'Yongbyon Nuclear Complex', country: 'North Korea', lat: 39.796, lon: 125.754, yieldKt: 100, deliverySystem: 'Allied Counterforce', targetType: 'Nuclear Production' },
      { id: 'ea-r3', label: 'Sinpo Submarine & Wonsan Base', country: 'North Korea', lat: 40.03, lon: 128.19, yieldKt: 100, deliverySystem: 'US Pacific SLBM', targetType: 'SLBM & TEL Hub' },
    ],
    globalCoolingC: -1.6,
  },
];

const IL_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'il-regional-strike',
    countryCode: 'IL',
    title: 'Regional Strategic Ballistic Escalation',
    aggressorName: 'Hostile Regional Ballistic Command',
    aggressorOrigin: { lat: 35.68, lon: 51.39 },
    defenderOrigin: { lat: 32.08, lon: 34.78 },
    likelihoodLabel: 'Existential Escalation Scenario',
    triggerSummary:
      'High-intensity ballistic barrage aimed at central Israel, Haifa port, and Negev airbases.',
    incomingTargets: [
      { id: 'il-1', label: 'Tel Aviv / Kirya Defense HQ', lat: 32.0853, lon: 34.7818, yieldKt: 100, burstType: 'airburst', targetType: 'Metro & C2' },
      { id: 'il-2', label: 'Haifa Port & Energy Grid', lat: 32.794, lon: 34.9896, yieldKt: 100, burstType: 'surface', targetType: 'Northern Port' },
      { id: 'il-3', label: 'Nevatim / Negev Airbases', lat: 31.208, lon: 35.012, yieldKt: 100, burstType: 'surface', targetType: 'Strategic Airbase' },
    ],
    responseHeadline: 'Arrow-3 Interception + Suspected Strategic Deterrence Response',
    responseTimeline: 'T+10 to T+30 minutes (Jericho Ballistic / Dolphin Submarines)',
    responseDescription:
      'Multi-tier Arrow-3 and David’s Sling interceptors engage incoming threats while suspected Israeli strategic forces retaliate against adversary nuclear, missile, and command centers.',
    responseTargets: [
      { id: 'il-r1', label: 'Tehran Strategic C2', country: 'Iran', lat: 35.6892, lon: 51.389, yieldKt: 150, deliverySystem: 'Jericho III / Dolphin Cruise', targetType: 'Central Command' },
      { id: 'il-r2', label: 'Natanz & Isfahan Nuclear Belt', country: 'Iran', lat: 33.72, lon: 51.72, yieldKt: 100, deliverySystem: 'Strategic Counterforce', targetType: 'Nuclear Infrastructure' },
      { id: 'il-r3', label: 'Bandar Abbas Naval Command', country: 'Iran', lat: 27.18, lon: 56.28, yieldKt: 100, deliverySystem: 'Sea-Launched Cruise', targetType: 'Naval Hub' },
    ],
    globalCoolingC: -1.4,
  },
];

const AU_SCENARIOS: HostileAttackScenario[] = [
  {
    id: 'au-pacific-nodes',
    countryCode: 'AU',
    title: 'Indo-Pacific Strategic & Intelligence Node Strike',
    aggressorName: 'Hostile Indo-Pacific Strategic Force',
    aggressorOrigin: { lat: 22.0, lon: 112.0 },
    defenderOrigin: { lat: -33.86, lon: 151.21 },
    likelihoodLabel: 'Primary ANZUS Escalation Scenario',
    triggerSummary:
      'Long-range strikes aimed at disabling joint US-Australian satellite intelligence, submarine ports, and northern staging bases.',
    incomingTargets: [
      { id: 'au-1', label: 'Pine Gap (Alice Springs)', lat: -23.799, lon: 133.737, yieldKt: 500, burstType: 'surface', targetType: 'Satellite Early Warning' },
      { id: 'au-2', label: 'HMAS Stirling / Perth', lat: -31.9505, lon: 115.8605, yieldKt: 500, burstType: 'surface', targetType: 'AUKUS Submarine Base' },
      { id: 'au-3', label: 'Darwin / RAAF Tindal', lat: -12.463, lon: 130.845, yieldKt: 300, burstType: 'surface', targetType: 'Northern Bomber Staging' },
      { id: 'au-4', label: 'Sydney Fleet Base East', lat: -33.8688, lon: 151.2093, yieldKt: 500, burstType: 'airburst', targetType: 'Naval & Economic Hub' },
    ],
    responseHeadline: 'ANZUS Activation & Allied US Indo-Pacific Nuclear Retaliation',
    responseTimeline: 'T+25 to T+50 minutes (US Pacific SSBNs + Allied Strike)',
    responseDescription:
      'Australia invokes ANZUS collective defense under the US nuclear umbrella; allied Pacific submarines and strategic aircraft strike adversary launch complexes and fleet headquarters while domestic emergency services manage continental continuity.',
    responseTargets: [
      { id: 'au-r1', label: 'Yulin SSBN Base (South Sea)', country: 'Adversary Naval Hub', lat: 18.22, lon: 109.54, yieldKt: 475, deliverySystem: 'Allied US Trident II', targetType: 'Submarine Base' },
      { id: 'au-r2', label: 'Mainland Strategic C2', country: 'Adversary Command', lat: 39.9042, lon: 116.4074, yieldKt: 475, deliverySystem: 'Allied US Trident II', targetType: 'Central Command' },
      { id: 'au-r3', label: 'Coastal Fleet Logistics', country: 'Adversary Port', lat: 31.2304, lon: 121.4737, yieldKt: 300, deliverySystem: 'Allied Strategic Strike', targetType: 'Naval Hub' },
    ],
    globalCoolingC: -2.9,
  },
];

export function getHostileScenariosForCountry(
  countryCode: string,
  nearestCity: GlobalCity
): HostileAttackScenario[] {
  if (countryCode === 'US') return US_SCENARIOS;
  if (countryCode === 'GB') return UK_SCENARIOS;
  if (countryCode === 'RU') return RU_SCENARIOS;
  if (countryCode === 'CN') return CN_SCENARIOS;
  if (countryCode === 'IN') return IN_SCENARIOS;
  if (countryCode === 'PK') return PK_SCENARIOS;
  if (countryCode === 'JP' || countryCode === 'KR') {
    return JP_KR_SCENARIOS(countryCode, nearestCity.countryName);
  }
  if (countryCode === 'IL') return IL_SCENARIOS;
  if (countryCode === 'AU') return AU_SCENARIOS;

  if (['DE', 'FR', 'PL', 'IT', 'ES', 'NL', 'BE', 'TR', 'NO', 'SE', 'GR'].includes(countryCode)) {
    return EU_NATO_SCENARIOS(countryCode, nearestCity.countryName, nearestCity);
  }

  if (countryCode === 'CA') {
    return [
      {
        id: 'ca-norad-exchange',
        countryCode: 'CA',
        title: 'Russian Strategic Strike on NORAD & North America',
        aggressorName: 'Russian Strategic Rocket Forces',
        aggressorOrigin: { lat: 60.0, lon: 40.0 },
        defenderOrigin: { lat: 45.42, lon: -75.69 },
        likelihoodLabel: 'Primary NORAD / NATO Threat',
        triggerSummary:
          'Strikes targeting NORAD aerospace defense nodes, Canadian ports, and adjacent US northern ICBM silos whose fallout sweeps north.',
        incomingTargets: [
          { id: 'ca-1', label: 'Ottawa National Command', lat: 45.4215, lon: -75.6972, yieldKt: 500, burstType: 'airburst', targetType: 'Capital & C2' },
          { id: 'ca-2', label: 'Toronto Industrial & Grid Hub', lat: 43.6532, lon: -79.3832, yieldKt: 500, burstType: 'airburst', targetType: 'Metro Core' },
          { id: 'ca-3', label: 'North Bay NORAD Complex', lat: 46.309, lon: -79.46, yieldKt: 500, burstType: 'surface', targetType: 'Aerospace Defense' },
          { id: 'ca-4', label: 'Halifax Atlantic Naval Base', lat: 44.648, lon: -63.575, yieldKt: 500, burstType: 'surface', targetType: 'NATO Atlantic Port' },
          { id: 'ca-5', label: 'Vancouver / Esquimalt Naval', lat: 49.2827, lon: -123.1207, yieldKt: 500, burstType: 'surface', targetType: 'Pacific Port' },
          { id: 'ca-6', label: 'Minot AFB (Cross-Border Fallout)', lat: 48.415, lon: -101.358, yieldKt: 800, burstType: 'surface', targetType: 'US Silo Spillover' },
        ],
        responseHeadline: 'NORAD Continental Defense & Unified NATO Article 5 Retaliation',
        responseTimeline: 'T+15 to T+30 minutes (Unified US / NATO Triad Launch)',
        responseDescription:
          'Canada is non-nuclear and defends under NORAD and NATO Article 5; confirmed attacks trigger immediate unified US, UK, and French nuclear retaliation against Russian launch complexes and northern fleet bases.',
        responseTargets: [
          { id: 'ca-r1', label: 'Moscow Command Ring', country: 'Russia', lat: 55.7558, lon: 37.6173, yieldKt: 475, deliverySystem: 'NATO Trident II', targetType: 'Central C2' },
          { id: 'ca-r2', label: 'Murmansk Arctic Fleet', country: 'Russia', lat: 69.07, lon: 33.42, yieldKt: 475, deliverySystem: 'NATO Trident II', targetType: 'Northern Fleet' },
          { id: 'ca-r3', label: 'Engels Strategic Airbase', country: 'Russia', lat: 51.48, lon: 46.2, yieldKt: 300, deliverySystem: 'Allied ICBM', targetType: 'Bomber Wing' },
        ],
        globalCoolingC: -5.2,
      },
    ];
  }

  // Dynamic fallback for Ukraine, Iran, DPRK, Brazil, Mexico, South Africa, NZ, and all other nations
  const domesticCities = GLOBAL_CITIES.filter((c) => c.countryCode === countryCode);
  const targets = (domesticCities.length > 0 ? domesticCities : [nearestCity]).slice(0, 4).map((c, idx) => ({
    id: `dyn-t-${c.id}`,
    label: `${c.name} (${c.strategicRole === 'capital' ? 'Capital' : 'Strategic Hub'})`,
    lat: c.lat,
    lon: c.lon,
    yieldKt: idx === 0 ? 300 : 150,
    burstType: idx === 0 ? ('surface' as const) : ('airburst' as const),
    targetType: c.strategicRole === 'capital' ? 'National Command' : 'Major Metro / Port',
  }));

  const doctrine = getCountryDoctrine(countryCode);
  const isNonNuclear =
    doctrine.nuclearStatus === 'Non-Nuclear State' ||
    doctrine.nuclearStatus === 'Nuclear-Weapon-Free Zone';

  return [
    {
      id: `${countryCode.toLowerCase()}-regional-crisis`,
      countryCode,
      title: `Hostile Strategic Strike on ${nearestCity.countryName}`,
      aggressorName: countryCode === 'UA' ? 'Russian Tactical Nuclear Forces' : 'Hostile Nuclear Adversary',
      aggressorOrigin: countryCode === 'UA' ? { lat: 51.5, lon: 39.2 } : { lat: 55.0, lon: 45.0 },
      defenderOrigin: { lat: nearestCity.lat, lon: nearestCity.lon },
      likelihoodLabel: 'Country-Specific Contingency',
      triggerSummary: `Targeted strikes against primary command, port, and metropolitan hubs in ${nearestCity.countryName}.`,
      incomingTargets: targets,
      responseHeadline: isNonNuclear
        ? `${nearestCity.countryName} Civil Defense & International Emergency Mobilization`
        : `${nearestCity.countryName} Strategic Retaliatory Response`,
      responseTimeline: doctrine.retaliationWindow,
      responseDescription: doctrine.suspectedResponse,
      responseTargets: isNonNuclear
        ? []
        : [
            {
              id: 'dyn-r-1',
              label: 'Adversary Strategic C2 Node',
              country: 'Hostile State',
              lat: nearestCity.lat > 0 ? 37.5 : 35.0,
              lon: nearestCity.lon > 0 ? 127.0 : -77.0,
              yieldKt: 150,
              deliverySystem: 'Ballistic Retaliatory Force',
              targetType: 'Military C2',
            },
          ],
      globalCoolingC: -1.8,
    },
    {
      id: `${countryCode.toLowerCase()}-global-spillover`,
      countryCode,
      title: 'Global Superpower Exchange (Indirect Spillover)',
      aggressorName: 'Northern Hemisphere Nuclear Exchange',
      aggressorOrigin: { lat: 55.75, lon: 37.62 },
      defenderOrigin: { lat: 38.9, lon: -77.04 },
      likelihoodLabel: 'Global Fallout & Winter Risk',
      triggerSummary:
        'Direct exchange between major nuclear powers with transboundary fallout, satellite/GPS loss, trade collapse, and multi-year stratospheric cooling.',
      incomingTargets: [
        { id: 'glb-1', label: 'Washington, D.C.', lat: 38.9072, lon: -77.0369, yieldKt: 800, burstType: 'surface', targetType: 'Superpower C2' },
        { id: 'glb-2', label: 'Moscow', lat: 55.7558, lon: 37.6173, yieldKt: 475, burstType: 'surface', targetType: 'Superpower C2' },
        { id: 'glb-3', label: 'London', lat: 51.5074, lon: -0.1278, yieldKt: 800, burstType: 'airburst', targetType: 'Allied Capital' },
        { id: 'glb-4', label: 'Beijing', lat: 39.9042, lon: 116.4074, yieldKt: 475, burstType: 'surface', targetType: 'Superpower C2' },
      ],
      responseHeadline: `${nearestCity.countryName} National Continuity & Climate Crisis Protocol`,
      responseTimeline: 'T+1h Civil Alert · T+30d Agricultural & Supply Rationing',
      responseDescription: `No direct nuclear launch from ${nearestCity.countryName}. National authorities activate ${doctrine.civilDefenseSystem}, secure grain/water reserves, and prepare for a projected -6.5°C nuclear winter cooling shock.`,
      responseTargets: [],
      globalCoolingC: -6.5,
    },
  ];
}

