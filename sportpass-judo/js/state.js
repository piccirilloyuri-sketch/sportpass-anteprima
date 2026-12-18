/* ==========================================================================
   SportPass - Judo | Stato Globale, Tabelle Pesi M/F, Helper UI & Bootstrap
   ========================================================================== */

const APP_STATE = {
  societaList: [],
  gareList: [],
  atleta: {
    loggedIn: false,
    email: '',
    data: null
  },
  maestro: {
    loggedIn: false,
    email: '',
    societa: null,
    squadra: [],
    staff: [],
    invii: [],
    filtroKpi: 'TUTTI',
    subtab: 'squadra',
    expandedIds: {},
    editIds: {},
    selectedEventId: ''
  },
  organizzatore: {
    loggedIn: false,
    email: '',
    gare: [],
    iscrizioni: [],
    staffEvento: [],
    tecnici: [],
    modificheCount: 0,
    limiteModifiche: 3,
    selectedEventId: '',
    colConfigOpen: true,
    subtab: 'iscrizioni',
    giornoGaraFilter: 'TUTTI'
  },
  staffGara: {
    active: false,
    fromOrganizzatore: false,
    staff: null,
    evento: null,
    iscrizioni: [],
    riepilogo: null,
    selectedIscrizioneId: '',
    listFilter: 'TUTTI'
  },
  diario: {
    mode: 'atleta',
    logsAtleta: [],
    noteMaestro: []
  },
  fotoAtletaBase64: '',
  exportColsMaestro: [
    { key: 'cognome', label: 'Cognome', enabled: true },
    { key: 'nome', label: 'Nome', enabled: true },
    { key: 'anno', label: 'Anno', enabled: true },
    { key: 'fascia', label: 'Classe', enabled: true },
    { key: 'sesso', label: 'Sesso', enabled: true },
    { key: 'cintura', label: 'Cintura', enabled: true },
    { key: 'peso', label: 'Categoria Peso', enabled: true },
    { key: 'societa', label: 'Società', enabled: true },
    { key: 'tessera', label: 'N. Tessera', enabled: true },
    { key: 'scadCert', label: 'Scad. Certificato', enabled: true },
    { key: 'scadTess', label: 'Scad. Tessera', enabled: false },
    { key: 'convocato', label: 'Convocato', enabled: true },
    { key: 'quota', label: 'Quota', enabled: false }
  ],
  exportColsOrg: [
    { key: 'societa', label: 'Società', enabled: true },
    { key: 'cognome', label: 'Cognome', enabled: true },
    { key: 'nome', label: 'Nome', enabled: true },
    { key: 'anno', label: 'Anno', enabled: true },
    { key: 'fascia', label: 'Classe', enabled: true },
    { key: 'sesso', label: 'Sesso', enabled: true },
    { key: 'cintura', label: 'Cintura', enabled: true },
    { key: 'peso', label: 'Categoria Peso', enabled: true },
    { key: 'evento', label: 'Evento', enabled: true },
    { key: 'turno', label: 'Turno', enabled: true },
    { key: 'tessera', label: 'N. Tessera', enabled: true },
    { key: 'idFederale', label: 'ID Federale / IJF', enabled: false },
    { key: 'stato', label: 'Stato', enabled: true }
  ],
  activeSection: 'sec-atleta',
  lastSectionBeforeDiario: 'sec-atleta'
};

function spGetActiveSportId_() {
  return (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo';
}

/* Tabelle Categorie Peso Judo Maschili e Femminili (dai Bambini ai Master - FIJLKAM / IJF) */
const PESI_JUDO_M = {
  Bambini: ['-18 kg', '-21 kg', '-24 kg', '-27 kg', '-30 kg', '-34 kg', '+34 kg'],
  Fanciulli: ['-21 kg', '-24 kg', '-27 kg', '-30 kg', '-34 kg', '-38 kg', '-42 kg', '+42 kg'],
  Ragazzi: ['-27 kg', '-30 kg', '-34 kg', '-38 kg', '-42 kg', '-46 kg', '-50 kg', '-55 kg', '+55 kg'],
  'Esordienti A': ['-36 kg', '-40 kg', '-45 kg', '-50 kg', '-55 kg', '-60 kg', '-66 kg', '+66 kg'],
  'Esordienti B': ['-38 kg', '-42 kg', '-46 kg', '-50 kg', '-55 kg', '-60 kg', '-66 kg', '-73 kg', '-81 kg', '+81 kg'],
  Esordienti: ['-38 kg', '-42 kg', '-46 kg', '-50 kg', '-55 kg', '-60 kg', '-66 kg', '-73 kg', '-81 kg', '+81 kg'],
  Cadetti: ['-50 kg', '-55 kg', '-60 kg', '-66 kg', '-73 kg', '-81 kg', '-90 kg', '+90 kg'],
  Juniores: ['-60 kg', '-66 kg', '-73 kg', '-81 kg', '-90 kg', '-100 kg', '+100 kg'],
  Seniores: ['-60 kg', '-66 kg', '-73 kg', '-81 kg', '-90 kg', '-100 kg', '+100 kg'],
  Master: ['-60 kg', '-66 kg', '-73 kg', '-81 kg', '-90 kg', '-100 kg', '+100 kg'],
  Giovanili: ['-18 kg', '-21 kg', '-24 kg', '-27 kg', '-30 kg', '-34 kg', '-38 kg', '-42 kg', '-46 kg', '-50 kg', '+50 kg']
};

const PESI_JUDO_F = {
  Bambini: ['-18 kg', '-20 kg', '-22 kg', '-25 kg', '-28 kg', '-32 kg', '+32 kg'],
  Fanciulli: ['-20 kg', '-22 kg', '-25 kg', '-28 kg', '-32 kg', '-36 kg', '-40 kg', '+40 kg'],
  Ragazzi: ['-25 kg', '-28 kg', '-32 kg', '-36 kg', '-40 kg', '-44 kg', '-48 kg', '-52 kg', '+52 kg'],
  'Esordienti A': ['-32 kg', '-36 kg', '-40 kg', '-44 kg', '-48 kg', '-52 kg', '-57 kg', '+57 kg'],
  'Esordienti B': ['-36 kg', '-40 kg', '-44 kg', '-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '+70 kg'],
  Esordienti: ['-36 kg', '-40 kg', '-44 kg', '-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '+70 kg'],
  Cadetti: ['-40 kg', '-44 kg', '-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '+70 kg'],
  Juniores: ['-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '-78 kg', '+78 kg'],
  Seniores: ['-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '-78 kg', '+78 kg'],
  Master: ['-48 kg', '-52 kg', '-57 kg', '-63 kg', '-70 kg', '-78 kg', '+78 kg'],
  Giovanili: ['-18 kg', '-20 kg', '-22 kg', '-25 kg', '-28 kg', '-32 kg', '-36 kg', '-40 kg', '-44 kg', '-48 kg', '+48 kg']
};

const NAZIONALITA_LIST = [
  { code: 'ITA', iso2: 'IT', flag: '🇮🇹', label: 'Italia' },
  { code: 'AFG', iso2: 'AF', flag: '🇦🇫', label: 'Afghanistan' },
  { code: 'ALB', iso2: 'AL', flag: '🇦🇱', label: 'Albania' },
  { code: 'ALG', iso2: 'DZ', flag: '🇩🇿', label: 'Algeria' },
  { code: 'AND', iso2: 'AD', flag: '🇦🇩', label: 'Andorra' },
  { code: 'ANG', iso2: 'AO', flag: '🇦🇴', label: 'Angola' },
  { code: 'KSA', iso2: 'SA', flag: '🇸🇦', label: 'Arabia Saudita' },
  { code: 'ARG', iso2: 'AR', flag: '🇦🇷', label: 'Argentina' },
  { code: 'ARM', iso2: 'AM', flag: '🇦🇲', label: 'Armenia' },
  { code: 'AUS', iso2: 'AU', flag: '🇦🇺', label: 'Australia' },
  { code: 'AUT', iso2: 'AT', flag: '🇦🇹', label: 'Austria' },
  { code: 'AZE', iso2: 'AZ', flag: '🇦🇿', label: 'Azerbaigian' },
  { code: 'BEL', iso2: 'BE', flag: '🇧🇪', label: 'Belgio' },
  { code: 'BLR', iso2: 'BY', flag: '🇧🇾', label: 'Bielorussia' },
  { code: 'BOL', iso2: 'BO', flag: '🇧🇴', label: 'Bolivia' },
  { code: 'BIH', iso2: 'BA', flag: '🇧🇦', label: 'Bosnia ed Erzegovina' },
  { code: 'BRA', iso2: 'BR', flag: '🇧🇷', label: 'Brasile' },
  { code: 'BUL', iso2: 'BG', flag: '🇧🇬', label: 'Bulgaria' },
  { code: 'CMR', iso2: 'CM', flag: '🇨🇲', label: 'Camerun' },
  { code: 'CAN', iso2: 'CA', flag: '🇨🇦', label: 'Canada' },
  { code: 'CHI', iso2: 'CL', flag: '🇨🇱', label: 'Cile' },
  { code: 'CHN', iso2: 'CN', flag: '🇨🇳', label: 'Cina' },
  { code: 'CYP', iso2: 'CY', flag: '🇨🇾', label: 'Cipro' },
  { code: 'COL', iso2: 'CO', flag: '🇨🇴', label: 'Colombia' },
  { code: 'PRK', iso2: 'KP', flag: '🇰🇵', label: 'Corea del Nord' },
  { code: 'KOR', iso2: 'KR', flag: '🇰🇷', label: 'Corea del Sud' },
  { code: 'CIV', iso2: 'CI', flag: '🇨🇮', label: 'Costa d\'Avorio' },
  { code: 'CRC', iso2: 'CR', flag: '🇨🇷', label: 'Costa Rica' },
  { code: 'CRO', iso2: 'HR', flag: '🇭🇷', label: 'Croazia' },
  { code: 'CUB', iso2: 'CU', flag: '🇨🇺', label: 'Cuba' },
  { code: 'DEN', iso2: 'DK', flag: '🇩🇰', label: 'Danimarca' },
  { code: 'ECU', iso2: 'EC', flag: '🇪🇨', label: 'Ecuador' },
  { code: 'EGY', iso2: 'EG', flag: '🇪🇬', label: 'Egitto' },
  { code: 'UAE', iso2: 'AE', flag: '🇦🇪', label: 'Emirati Arabi Uniti' },
  { code: 'EST', iso2: 'EE', flag: '🇪🇪', label: 'Estonia' },
  { code: 'ETH', iso2: 'ET', flag: '🇪🇹', label: 'Etiopia' },
  { code: 'PHI', iso2: 'PH', flag: '🇵🇭', label: 'Filippine' },
  { code: 'FIN', iso2: 'FI', flag: '🇫🇮', label: 'Finlandia' },
  { code: 'FRA', iso2: 'FR', flag: '🇫🇷', label: 'Francia' },
  { code: 'GAB', iso2: 'GA', flag: '🇬🇦', label: 'Gabon' },
  { code: 'GEO', iso2: 'GE', flag: '🇬🇪', label: 'Georgia' },
  { code: 'GER', iso2: 'DE', flag: '🇩🇪', label: 'Germania' },
  { code: 'GHA', iso2: 'GH', flag: '🇬🇭', label: 'Ghana' },
  { code: 'JPN', iso2: 'JP', flag: '🇯🇵', label: 'Giappone' },
  { code: 'JOR', iso2: 'JO', flag: '🇯🇴', label: 'Giordania' },
  { code: 'GRE', iso2: 'GR', flag: '🇬🇷', label: 'Grecia' },
  { code: 'GUA', iso2: 'GT', flag: '🇬🇹', label: 'Guatemala' },
  { code: 'GUI', iso2: 'GN', flag: '🇬🇳', label: 'Guinea' },
  { code: 'HKG', iso2: 'HK', flag: '🇭🇰', label: 'Hong Kong' },
  { code: 'IND', iso2: 'IN', flag: '🇮🇳', label: 'India' },
  { code: 'INA', iso2: 'ID', flag: '🇮🇩', label: 'Indonesia' },
  { code: 'IRI', iso2: 'IR', flag: '🇮🇷', label: 'Iran' },
  { code: 'IRQ', iso2: 'IQ', flag: '🇮🇶', label: 'Iraq' },
  { code: 'IRL', iso2: 'IE', flag: '🇮🇪', label: 'Irlanda' },
  { code: 'ISL', iso2: 'IS', flag: '🇮🇸', label: 'Islanda' },
  { code: 'ISR', iso2: 'IL', flag: '🇮🇱', label: 'Israele' },
  { code: 'KAZ', iso2: 'KZ', flag: '🇰🇿', label: 'Kazakistan' },
  { code: 'KEN', iso2: 'KE', flag: '🇰🇪', label: 'Kenya' },
  { code: 'KGZ', iso2: 'KG', flag: '🇰🇬', label: 'Kirghizistan' },
  { code: 'KOS', iso2: 'XK', flag: '🇽🇰', label: 'Kosovo' },
  { code: 'KUW', iso2: 'KW', flag: '🇰🇼', label: 'Kuwait' },
  { code: 'LAT', iso2: 'LV', flag: '🇱🇻', label: 'Lettonia' },
  { code: 'LBN', iso2: 'LB', flag: '🇱🇧', label: 'Libano' },
  { code: 'LBA', iso2: 'LY', flag: '🇱🇾', label: 'Libia' },
  { code: 'LIE', iso2: 'LI', flag: '🇱🇮', label: 'Liechtenstein' },
  { code: 'LTU', iso2: 'LT', flag: '🇱🇹', label: 'Lituania' },
  { code: 'LUX', iso2: 'LU', flag: '🇱🇺', label: 'Lussemburgo' },
  { code: 'MKD', iso2: 'MK', flag: '🇲🇰', label: 'Macedonia del Nord' },
  { code: 'MAS', iso2: 'MY', flag: '🇲🇾', label: 'Malesia' },
  { code: 'MLT', iso2: 'MT', flag: '🇲🇹', label: 'Malta' },
  { code: 'MAR', iso2: 'MA', flag: '🇲🇦', label: 'Marocco' },
  { code: 'MEX', iso2: 'MX', flag: '🇲🇽', label: 'Messico' },
  { code: 'MDA', iso2: 'MD', flag: '🇲🇩', label: 'Moldavia' },
  { code: 'MON', iso2: 'MC', flag: '🇲🇨', label: 'Monaco' },
  { code: 'MGL', iso2: 'MN', flag: '🇲🇳', label: 'Mongolia' },
  { code: 'MNE', iso2: 'ME', flag: '🇲🇪', label: 'Montenegro' },
  { code: 'NGR', iso2: 'NG', flag: '🇳🇬', label: 'Nigeria' },
  { code: 'NOR', iso2: 'NO', flag: '🇳🇴', label: 'Norvegia' },
  { code: 'NZL', iso2: 'NZ', flag: '🇳🇿', label: 'Nuova Zelanda' },
  { code: 'NED', iso2: 'NL', flag: '🇳🇱', label: 'Paesi Bassi' },
  { code: 'PAK', iso2: 'PK', flag: '🇵🇰', label: 'Pakistan' },
  { code: 'PAN', iso2: 'PA', flag: '🇵🇦', label: 'Panama' },
  { code: 'PAR', iso2: 'PY', flag: '🇵🇾', label: 'Paraguay' },
  { code: 'PER', iso2: 'PE', flag: '🇵🇪', label: 'Perù' },
  { code: 'POL', iso2: 'PL', flag: '🇵🇱', label: 'Polonia' },
  { code: 'POR', iso2: 'PT', flag: '🇵🇹', label: 'Portogallo' },
  { code: 'PUR', iso2: 'PR', flag: '🇵🇷', label: 'Porto Rico' },
  { code: 'QAT', iso2: 'QA', flag: '🇶🇦', label: 'Qatar' },
  { code: 'GBR', iso2: 'GB', flag: '🇬🇧', label: 'Regno Unito' },
  { code: 'CZE', iso2: 'CZ', flag: '🇨🇿', label: 'Repubblica Ceca' },
  { code: 'DOM', iso2: 'DO', flag: '🇩🇴', label: 'Repubblica Dominicana' },
  { code: 'ROU', iso2: 'RO', flag: '🇷🇴', label: 'Romania' },
  { code: 'RUS', iso2: 'RU', flag: '🇷🇺', label: 'Russia' },
  { code: 'SMR', iso2: 'SM', flag: '🇸🇲', label: 'San Marino' },
  { code: 'SEN', iso2: 'SN', flag: '🇸🇳', label: 'Senegal' },
  { code: 'SRB', iso2: 'RS', flag: '🇷🇸', label: 'Serbia' },
  { code: 'SGP', iso2: 'SG', flag: '🇸🇬', label: 'Singapore' },
  { code: 'SVK', iso2: 'SK', flag: '🇸🇰', label: 'Slovacchia' },
  { code: 'SLO', iso2: 'SI', flag: '🇸🇮', label: 'Slovenia' },
  { code: 'ESP', iso2: 'ES', flag: '🇪🇸', label: 'Spagna' },
  { code: 'USA', iso2: 'US', flag: '🇺🇸', label: 'Stati Uniti' },
  { code: 'RSA', iso2: 'ZA', flag: '🇿🇦', label: 'Sudafrica' },
  { code: 'SWE', iso2: 'SE', flag: '🇸🇪', label: 'Svezia' },
  { code: 'SUI', iso2: 'CH', flag: '🇨🇭', label: 'Svizzera' },
  { code: 'TJK', iso2: 'TJ', flag: '🇹🇯', label: 'Tagikistan' },
  { code: 'TPE', iso2: 'TW', flag: '🇹🇼', label: 'Taiwan' },
  { code: 'THA', iso2: 'TH', flag: '🇹🇭', label: 'Thailandia' },
  { code: 'TUN', iso2: 'TN', flag: '🇹🇳', label: 'Tunisia' },
  { code: 'TUR', iso2: 'TR', flag: '🇹🇷', label: 'Turchia' },
  { code: 'TKM', iso2: 'TM', flag: '🇹🇲', label: 'Turkmenistan' },
  { code: 'UKR', iso2: 'UA', flag: '🇺🇦', label: 'Ucraina' },
  { code: 'HUN', iso2: 'HU', flag: '🇭🇺', label: 'Ungheria' },
  { code: 'URU', iso2: 'UY', flag: '🇺🇾', label: 'Uruguay' },
  { code: 'UZB', iso2: 'UZ', flag: '🇺🇿', label: 'Uzbekistan' },
  { code: 'VEN', iso2: 'VE', flag: '🇻🇪', label: 'Venezuela' },
  { code: 'VIE', iso2: 'VN', flag: '🇻🇳', label: 'Vietnam' }
];

function popolaSelectNazionalita_(selectId, selectedVal) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const prev = selectedVal !== undefined ? selectedVal : (sel.value || 'ITA');
  const italia = NAZIONALITA_LIST.find((n) => n.code === 'ITA');
  const altriPaesi = NAZIONALITA_LIST
    .filter((n) => n.code !== 'ITA')
    .sort((a, b) => a.label.localeCompare(b.label, 'it'));

  sel.innerHTML = '';

  if (italia) {
    const optIta = document.createElement('option');
    optIta.value = italia.code;
    optIta.textContent = `${italia.flag} ${italia.label} (${italia.code})`;
    sel.appendChild(optIta);
  }

  const grp = document.createElement('optgroup');
  grp.label = 'Tutti i Paesi (A–Z)';
  altriPaesi.forEach((n) => {
    const opt = document.createElement('option');
    opt.value = n.code;
    opt.textContent = `${n.flag} ${n.label} (${n.code})`;
    grp.appendChild(opt);
  });
  sel.appendChild(grp);

  const optAltro = document.createElement('option');
  optAltro.value = 'ALTRO';
  optAltro.textContent = '🏳️ Altra (compila a mano)';
  sel.appendChild(optAltro);

  const hasPrev = Array.from(sel.options).some((o) => o.value === prev);
  sel.value = hasPrev ? prev : 'ITA';
}

const FLAG_SVG_SPECS_ = {
  ITA: ['v3', '#009246', '#FFFFFF', '#CE2B37'],
  FRA: ['v3', '#002395', '#FFFFFF', '#ED2939'],
  BEL: ['v3', '#111827', '#FAE042', '#ED2939'],
  IRL: ['v3', '#169B62', '#FFFFFF', '#FF883E'],
  ROU: ['v3', '#002B7F', '#FCD116', '#CE1126'],
  MDA: ['v3', '#0046AE', '#FFD200', '#CC092F', '#9A6B2F'],
  AND: ['v3', '#10069F', '#FEDD00', '#D50032', '#9A6B2F'],
  MEX: ['v3', '#006847', '#FFFFFF', '#CE1126', '#7C5A2B'],
  PER: ['v3', '#D91023', '#FFFFFF', '#D91023'],
  GUA: ['v3', '#4997D0', '#FFFFFF', '#4997D0', '#5E8A42'],
  SEN: ['v3', '#00853F', '#FDEF42', '#E31B23', '#00853F'],
  CMR: ['v3', '#007A5E', '#CE1126', '#FCD116', '#FCD116'],
  NGR: ['v3', '#008751', '#FFFFFF', '#008751'],
  CIV: ['v3', '#F77F00', '#FFFFFF', '#009E60'],
  GUI: ['v3', '#CE1126', '#FCD116', '#009460'],
  AFG: ['v3', '#111827', '#D32011', '#007A36'],
  GER: ['h3', '#111827', '#DD0000', '#FFCE00'],
  NED: ['h3', '#AE1C28', '#FFFFFF', '#21468B'],
  LUX: ['h3', '#EA141D', '#FFFFFF', '#51ADDA'],
  AUT: ['h3', '#ED2939', '#FFFFFF', '#ED2939'],
  HUN: ['h3', '#CD2A3E', '#FFFFFF', '#436F4D'],
  BUL: ['h3', '#FFFFFF', '#00966E', '#D62612'],
  RUS: ['h3', '#FFFFFF', '#0039A6', '#D52B1E'],
  EST: ['h3', '#0072CE', '#111827', '#FFFFFF'],
  LTU: ['h3', '#FDB913', '#006A44', '#C1272D'],
  LAT: ['h3', '#9E3039', '#FFFFFF', '#9E3039'],
  ARM: ['h3', '#D90012', '#0033A0', '#F2A800'],
  AZE: ['h3', '#00B5E2', '#EF3340', '#509E2F', '#FFFFFF'],
  UZB: ['h3', '#0099B5', '#FFFFFF', '#1EB53A'],
  TJK: ['h3', '#CC0000', '#FFFFFF', '#006600', '#F8C300'],
  ARG: ['h3', '#75AADB', '#FFFFFF', '#75AADB', '#F6B40E'],
  BOL: ['h3', '#D52B1E', '#F9E300', '#007934'],
  COL: ['h3', '#FCD116', '#003893', '#CE1126'],
  ECU: ['h3', '#FFD100', '#034EA2', '#ED1C24', '#8B5E34'],
  VEN: ['h3', '#CF142B', '#00247D', '#FFCC00'],
  PAR: ['h3', '#D52B1E', '#FFFFFF', '#0038A8', '#E5B80B'],
  EGY: ['h3', '#CE1126', '#FFFFFF', '#111827', '#C09300'],
  IRQ: ['h3', '#CE1126', '#FFFFFF', '#111827', '#007A3D'],
  IRI: ['h3', '#239F40', '#FFFFFF', '#DA0000', '#DA0000'],
  IND: ['h3', '#FF9933', '#FFFFFF', '#138808', '#000080'],
  GAB: ['h3', '#009E60', '#FCD116', '#3A75C4'],
  GHA: ['h3', '#CE1126', '#FCD116', '#006B3F', '#111827'],
  ETH: ['h3', '#078930', '#FCDD09', '#DA121A', '#0F47AF'],
  KEN: ['h3', '#111827', '#BB0000', '#006600', '#FFFFFF'],
  LBA: ['h3', '#E70013', '#111827', '#239E46', '#FFFFFF'],
  CRO: ['h3', '#FF0000', '#FFFFFF', '#171796', '#D91023'],
  SLO: ['h3', '#FFFFFF', '#005DA4', '#ED1C24', '#005DA4'],
  SVK: ['h3', '#FFFFFF', '#0B4EA2', '#EE1C25', '#EE1C25'],
  SRB: ['h3', '#C6363C', '#0C4076', '#FFFFFF', '#E5B80B'],
  LBN: ['h3', '#ED1C24', '#FFFFFF', '#ED1C24', '#00A651'],
  CRC: ['h3', '#002B7F', '#CE1126', '#002B7F'],
  THA: ['h3', '#A51931', '#2D2A4A', '#A51931'],
  PRK: ['h3', '#024FA2', '#ED1C27', '#024FA2', '#FFFFFF'],
  POL: ['h2', '#FFFFFF', '#DC143C'],
  UKR: ['h2', '#005BBB', '#FFD500'],
  INA: ['h2', '#CE1126', '#FFFFFF'],
  MON: ['h2', '#CE1126', '#FFFFFF'],
  SGP: ['h2', '#EF3340', '#FFFFFF'],
  SMR: ['h2', '#FFFFFF', '#5EB6E4', '#2E7D32'],
  LIE: ['h2', '#002B7F', '#CE1126'],
  ANG: ['h2', '#CC092F', '#111827', '#FFCB00'],
  POR: ['v2', '#006600', '#FF0000', '#FFCC00'],
  MLT: ['v2', '#FFFFFF', '#CF142B'],
  ALG: ['v2', '#006233', '#FFFFFF', '#D21034'],
  PAK: ['v2', '#FFFFFF', '#01411C', '#FFFFFF'],
  BLR: ['h2', '#C8313E', '#4AA657'],
  JPN: ['disc', '#FFFFFF', '#BC002D'],
  KOR: ['kor'],
  TUR: ['disc', '#E30A17', '#FFFFFF'],
  TUN: ['disc', '#E70013', '#FFFFFF', '#E70013'],
  MAR: ['disc', '#C1272D', '#006233'],
  VIE: ['disc', '#DA251D', '#FFCD00'],
  CHN: ['canton', '#DE2910', '#DE2910', '#DE2910', '#FFDE00'],
  HKG: ['disc', '#DE2910', '#FFFFFF'],
  KAZ: ['disc', '#00AFCA', '#FEC50C'],
  KGZ: ['disc', '#E8112D', '#FFEF00'],
  KSA: ['disc', '#006C35', '#FFFFFF'],
  TKM: ['v2', '#D22630', '#00843D', '#FFFFFF'],
  MGL: ['v3', '#C4272F', '#015197', '#C4272F', '#F9CF02'],
  ALB: ['disc', '#E41E20', '#111827'],
  MNE: ['disc', '#C40308', '#D4AF37'],
  CYP: ['disc', '#FFFFFF', '#D57800'],
  MKD: ['disc', '#D20000', '#FFE600'],
  KOS: ['disc', '#244AA5', '#D0A650'],
  BIH: ['v2', '#002395', '#FECB00', '#FFFFFF'],
  ESP: ['esp'],
  CAN: ['can'],
  SUI: ['sui'],
  GBR: ['gbr'],
  USA: ['usa'],
  BRA: ['bra'],
  ISR: ['isr'],
  GEO: ['geo'],
  GRE: ['gre'],
  SWE: ['nordic', '#006AA7', '#FECC00'],
  DEN: ['nordic', '#C60C30', '#FFFFFF'],
  NOR: ['nordic', '#BA0C2F', '#00205B', '#FFFFFF'],
  FIN: ['nordic', '#FFFFFF', '#003580'],
  ISL: ['nordic', '#02529C', '#DC1E35', '#FFFFFF'],
  CZE: ['tri', '#FFFFFF', '#D7141A', '#11457E'],
  PHI: ['tri', '#0038A8', '#CE1126', '#FFFFFF'],
  CUB: ['tri', '#002A8F', '#FFFFFF', '#CF142B'],
  PUR: ['tri', '#ED0000', '#FFFFFF', '#0050F0'],
  JOR: ['tri', '#111827', '#007A3D', '#CE1126', '#FFFFFF'],
  KUW: ['tri', '#007A3D', '#CE1126', '#111827', '#FFFFFF'],
  UAE: ['uae'],
  QAT: ['v2', '#FFFFFF', '#8A1538'],
  RSA: ['rsa'],
  CHI: ['canton', '#FFFFFF', '#D52B1E', '#0039A6', '#FFFFFF'],
  TPE: ['canton', '#FE0000', '#FE0000', '#000095', '#FFFFFF'],
  URU: ['canton', '#FFFFFF', '#0038A8', '#FFFFFF', '#FCD116'],
  MAS: ['canton', '#CC0001', '#FFFFFF', '#010066', '#FFCC00'],
  AUS: ['canton', '#00008B', '#00008B', '#012169', '#FFFFFF'],
  NZL: ['canton', '#00247D', '#00247D', '#012169', '#CC142B'],
  DOM: ['dom'],
  PAN: ['pan']
};

function renderFlagSvgHtml_(codeOrInfo, extraClass) {
  const rawCode = typeof codeOrInfo === 'object' && codeOrInfo
    ? (codeOrInfo.code || codeOrInfo.iso2 || 'ITA')
    : (codeOrInfo || 'ITA');
  const norm = String(rawCode).trim().toUpperCase();
  const entry = NAZIONALITA_LIST.find((n) => n.code === norm || (n.iso2 && n.iso2 === norm));
  const key = entry ? entry.code : norm;
  const spec = FLAG_SVG_SPECS_[key];
  const cls = extraClass ? `flag-svg ${extraClass}` : 'flag-svg';

  let body = '';
  if (!spec) {
    body = `
      <rect width="24" height="16" fill="#1E293B"/>
      <rect x="0" y="0" width="24" height="5.33" fill="#334155"/>
      <circle cx="12" cy="8" r="3.4" fill="none" stroke="#94A3B8" stroke-width="1.3"/>
      <line x1="8.6" y1="8" x2="15.4" y2="8" stroke="#94A3B8" stroke-width="1"/>
      <line x1="12" y1="4.6" x2="12" y2="11.4" stroke="#94A3B8" stroke-width="1"/>`;
  } else {
    const type = spec[0];
    if (type === 'v3') {
      body = `<rect x="0" y="0" width="8" height="16" fill="${spec[1]}"/><rect x="8" y="0" width="8" height="16" fill="${spec[2]}"/><rect x="16" y="0" width="8" height="16" fill="${spec[3]}"/>` +
        (spec[4] ? `<circle cx="12" cy="8" r="2.1" fill="${spec[4]}"/>` : '');
    } else if (type === 'h3') {
      body = `<rect x="0" y="0" width="24" height="5.34" fill="${spec[1]}"/><rect x="0" y="5.33" width="24" height="5.34" fill="${spec[2]}"/><rect x="0" y="10.66" width="24" height="5.34" fill="${spec[3]}"/>` +
        (spec[4] ? `<circle cx="12" cy="8" r="1.9" fill="${spec[4]}"/>` : '');
    } else if (type === 'h2') {
      body = `<rect x="0" y="0" width="24" height="8" fill="${spec[1]}"/><rect x="0" y="8" width="24" height="8" fill="${spec[2]}"/>` +
        (spec[3] ? `<circle cx="12" cy="8" r="2.1" fill="${spec[3]}"/>` : '');
    } else if (type === 'v2') {
      body = `<rect x="0" y="0" width="10" height="16" fill="${spec[1]}"/><rect x="10" y="0" width="14" height="16" fill="${spec[2]}"/>` +
        (spec[3] ? `<circle cx="10" cy="8" r="2.3" fill="${spec[3]}"/>` : '');
    } else if (type === 'disc') {
      body = `<rect width="24" height="16" fill="${spec[1]}"/><circle cx="12" cy="8" r="4.2" fill="${spec[2]}"/>` +
        (spec[3] ? `<circle cx="12" cy="8" r="2.1" fill="${spec[3]}"/>` : '');
    } else if (type === 'esp') {
      body = `<rect width="24" height="16" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/><circle cx="7.5" cy="8" r="2" fill="#AA151B"/>`;
    } else if (type === 'can') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><rect width="6" height="16" fill="#FF0000"/><rect x="18" width="6" height="16" fill="#FF0000"/><polygon points="12,4.2 14.8,8.5 12,11.8 9.2,8.5" fill="#FF0000"/>`;
    } else if (type === 'sui') {
      body = `<rect width="24" height="16" fill="#FF0000"/><rect x="10.2" y="3.5" width="3.6" height="9" fill="#FFFFFF"/><rect x="7.5" y="6.2" width="9" height="3.6" fill="#FFFFFF"/>`;
    } else if (type === 'gbr') {
      body = `<rect width="24" height="16" fill="#012169"/><path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" stroke-width="3.2"/><path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" stroke-width="1.4"/><path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" stroke-width="4.6"/><path d="M12,0 V16 M0,8 H24" stroke="#C8102E" stroke-width="2.6"/>`;
    } else if (type === 'usa') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#B22234"/><rect y="4.6" width="24" height="2.3" fill="#B22234"/><rect y="9.2" width="24" height="2.3" fill="#B22234"/><rect y="13.7" width="24" height="2.3" fill="#B22234"/><rect width="10.5" height="8.5" fill="#3C3B6E"/><circle cx="3.2" cy="2.8" r="0.8" fill="#FFFFFF"/><circle cx="7.2" cy="2.8" r="0.8" fill="#FFFFFF"/><circle cx="5.2" cy="5.6" r="0.8" fill="#FFFFFF"/>`;
    } else if (type === 'bra') {
      body = `<rect width="24" height="16" fill="#009C3B"/><polygon points="12,2 21.5,8 12,14 2.5,8" fill="#FFDF00"/><circle cx="12" cy="8" r="3.4" fill="#002776"/><path d="M9,7.6 Q12,6.4 15,8.4" fill="none" stroke="#FFFFFF" stroke-width="0.9"/>`;
    } else if (type === 'kor') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><path d="M12,4 A4,4 0 0,1 12,12 A2,2 0 0,1 12,8 A2,2 0 0,0 12,4" fill="#CD2E3A"/><path d="M12,12 A4,4 0 0,1 12,4 A2,2 0 0,1 12,8 A2,2 0 0,0 12,12" fill="#0047A0"/><line x1="4" y1="3.5" x2="6.5" y2="5.5" stroke="#111827" stroke-width="1.2"/><line x1="17.5" y1="5.5" x2="20" y2="3.5" stroke="#111827" stroke-width="1.2"/><line x1="4" y1="12.5" x2="6.5" y2="10.5" stroke="#111827" stroke-width="1.2"/><line x1="17.5" y1="10.5" x2="20" y2="12.5" stroke="#111827" stroke-width="1.2"/>`;
    } else if (type === 'isr') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><rect y="2" width="24" height="2.2" fill="#0038B8"/><rect y="11.8" width="24" height="2.2" fill="#0038B8"/><polygon points="12,5.2 14.5,9.6 9.5,9.6" fill="none" stroke="#0038B8" stroke-width="0.9"/><polygon points="12,10.8 14.5,6.4 9.5,6.4" fill="none" stroke="#0038B8" stroke-width="0.9"/>`;
    } else if (type === 'geo') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><path d="M12,0 V16 M0,8 H24" stroke="#FF0000" stroke-width="3.2"/><rect x="4.5" y="2.5" width="2" height="2" fill="#FF0000"/><rect x="17.5" y="2.5" width="2" height="2" fill="#FF0000"/><rect x="4.5" y="11.5" width="2" height="2" fill="#FF0000"/><rect x="17.5" y="11.5" width="2" height="2" fill="#FF0000"/>`;
    } else if (type === 'gre') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><rect y="0" width="24" height="2.3" fill="#0D5EAF"/><rect y="4.6" width="24" height="2.3" fill="#0D5EAF"/><rect y="9.2" width="24" height="2.3" fill="#0D5EAF"/><rect y="13.7" width="24" height="2.3" fill="#0D5EAF"/><rect width="9.5" height="9.2" fill="#0D5EAF"/><path d="M4.75,0 V9.2 M0,4.6 H9.5" stroke="#FFFFFF" stroke-width="1.8"/>`;
    } else if (type === 'nordic') {
      body = `<rect width="24" height="16" fill="${spec[1]}"/>` +
        (spec[3] ? `<path d="M8.5,0 V16 M0,8 H24" stroke="${spec[3]}" stroke-width="4.2"/>` : '') +
        `<path d="M8.5,0 V16 M0,8 H24" stroke="${spec[2]}" stroke-width="2.4"/>`;
    } else if (type === 'tri') {
      body = `<rect x="0" y="0" width="24" height="8" fill="${spec[1]}"/><rect x="0" y="8" width="24" height="8" fill="${spec[2]}"/>` +
        (spec[4] ? `<rect x="0" y="5.4" width="24" height="5.2" fill="${spec[4]}"/>` : '') +
        `<polygon points="0,0 10.5,8 0,16" fill="${spec[3]}"/>`;
    } else if (type === 'uae') {
      body = `<rect x="6" y="0" width="18" height="5.34" fill="#00732F"/><rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF"/><rect x="6" y="10.66" width="18" height="5.34" fill="#111827"/><rect x="0" y="0" width="6.5" height="16" fill="#FF0000"/>`;
    } else if (type === 'rsa') {
      body = `<rect x="0" y="0" width="24" height="8" fill="#E03C31"/><rect x="0" y="8" width="24" height="8" fill="#001489"/><path d="M0,0 L10,8 L0,16 M10,8 H24" fill="none" stroke="#FFFFFF" stroke-width="4.4"/><path d="M0,0 L10,8 L0,16 M10,8 H24" fill="none" stroke="#007749" stroke-width="2.6"/><polygon points="0,2.5 6.8,8 0,13.5" fill="#111827" stroke="#FFB81C" stroke-width="1"/>`;
    } else if (type === 'canton') {
      body = `<rect x="0" y="0" width="24" height="8" fill="${spec[1]}"/><rect x="0" y="8" width="24" height="8" fill="${spec[2]}"/><rect x="0" y="0" width="10.5" height="8.5" fill="${spec[3]}"/><circle cx="5.2" cy="4.2" r="2.1" fill="${spec[4]}"/>`;
    } else if (type === 'dom') {
      body = `<rect x="0" y="0" width="12" height="8" fill="#002D62"/><rect x="12" y="0" width="12" height="8" fill="#CE1126"/><rect x="0" y="8" width="12" height="8" fill="#CE1126"/><rect x="12" y="8" width="12" height="8" fill="#002D62"/><path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" stroke-width="2.8"/>`;
    } else if (type === 'pan') {
      body = `<rect width="24" height="16" fill="#FFFFFF"/><rect x="12" y="0" width="12" height="8" fill="#DA121A"/><rect x="0" y="8" width="12" height="8" fill="#072357"/><circle cx="6" cy="4" r="1.8" fill="#072357"/><circle cx="18" cy="12" r="1.8" fill="#DA121A"/>`;
    }
  }

  return `<svg class="${cls}" viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" focusable="false">${body}</svg>`;
}

let _globalMsgTimer = null;
let _toastTimer = null;

function escHtml_(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showGlobalMsg(msg, type, autoHideMs) {
  const el = document.getElementById('globalMsg');
  if (!el) return;
  if (_globalMsgTimer) {
    clearTimeout(_globalMsgTimer);
    _globalMsgTimer = null;
  }
  if (!msg) {
    el.textContent = '';
    el.className = 'global-msg hidden';
    return;
  }
  const kind = type || 'info';
  el.textContent = msg;
  el.className = 'global-msg ' + kind;
  el.classList.remove('hidden');

  const timeout = typeof autoHideMs === 'number' ? autoHideMs : 4500;
  if (timeout > 0) {
    _globalMsgTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, timeout);
  }
}

function showToast(msg, durationMs) {
  const el = document.getElementById('quickToast');
  if (!el || !msg) return;
  if (_toastTimer) {
    clearTimeout(_toastTimer);
    _toastTimer = null;
  }
  el.textContent = msg;
  el.classList.add('show');
  _toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, durationMs || 2400);
}

function setBtnBusy(btnOrId, isBusy, busyText) {
  const btn = typeof btnOrId === 'string' ? document.getElementById(btnOrId) : btnOrId;
  if (!btn) return;
  if (isBusy) {
    if (!btn.dataset.origText) {
      btn.dataset.origText = btn.textContent;
    }
    btn.disabled = true;
    if (busyText) btn.textContent = busyText;
  } else {
    btn.disabled = false;
    if (btn.dataset.origText) {
      btn.textContent = btn.dataset.origText;
    }
  }
}

function toggleThemeMode(forceState) {
  const isDark = typeof forceState === 'boolean'
    ? forceState
    : !document.body.classList.contains('dark-mode');

  document.body.classList.toggle('dark-mode', isDark);
  document.body.classList.toggle('theme-dark', isDark);
  try {
    localStorage.setItem('sp_theme', isDark ? 'dark' : 'light');
  } catch (e) {}

  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.innerHTML = isDark
      ? '<svg class="theme-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
      : '<svg class="theme-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  }
}

function setAccentColor(colorHex) {
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(colorHex || '') ? colorHex : '#0A84FF';
  document.documentElement.style.setProperty('--soc-accent', validHex);
}

function updateHeaderRoleBadge_(text) {
  const badge = document.getElementById('headerRoleBadge');
  if (badge) badge.textContent = text;
  if (typeof spUpdateBackupUiIndicators_ === 'function') spUpdateBackupUiIndicators_();
}

function syncResponsiveWideShell_(sectionId) {
  const sec = sectionId || APP_STATE.activeSection || 'sec-atleta';
  const isWide = sec === 'sec-atleta' || sec === 'sec-maestro' || sec === 'sec-organizzatore';
  document.body.classList.toggle('sp-wide-shell', isWide);
}

function switchTab(target) {
  if (typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_();
  }
  if (typeof chiudiDojoQuestView === 'function') {
    chiudiDojoQuestView({ restoreCard: false });
  }
  const sections = ['sec-atleta', 'sec-maestro', 'sec-organizzatore', 'sec-nuovaSoc', 'sec-diarioIsolato', 'sec-staffGara'];
  const isHome = target === 'home' || !target;
  const resolvedSection = isHome ? 'sec-atleta' : (target.startsWith('sec-') ? target : 'sec-' + target);

  if (resolvedSection !== 'sec-staffGara' && typeof fermaFotocameraQrStaff_ === 'function') {
    fermaFotocameraQrStaff_();
  }

  if (resolvedSection !== 'sec-diarioIsolato' && resolvedSection !== 'sec-staffGara') {
    APP_STATE.lastSectionBeforeDiario = APP_STATE.activeSection || 'sec-atleta';
  }
  APP_STATE.activeSection = resolvedSection;
  syncResponsiveWideShell_(resolvedSection);

  sections.forEach((secId) => {
    const el = document.getElementById(secId);
    if (!el) return;
    if (secId === resolvedSection) {
      el.classList.remove('hidden');
      el.style.display = '';
    } else {
      el.classList.add('hidden');
      el.style.display = 'none';
    }
  });

  if (resolvedSection === 'sec-atleta') {
    const landing = document.getElementById('atlLandingView');
    const card = document.getElementById('atleta-form-card');
    if (isHome) {
      if (landing) landing.classList.remove('hidden');
      if (card) card.classList.add('hidden');
      updateHeaderRoleBadge_(APP_STATE.atleta.loggedIn ? 'Atleta' : 'Ospite');
    } else {
      if (landing) landing.classList.add('hidden');
      if (card) card.classList.remove('hidden');
      updateHeaderRoleBadge_('Atleta');
      if (typeof aggiornaAccessoDiarioAtleta_ === 'function') aggiornaAccessoDiarioAtleta_();
      if (APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
        aggiornaServiziGiornoGaraAtleta_();
      }
    }
  } else if (resolvedSection === 'sec-maestro') {
    updateHeaderRoleBadge_('Tecnico');
  } else if (resolvedSection === 'sec-organizzatore') {
    updateHeaderRoleBadge_('Organizzatore');
    if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
      ricaricaDatiOrganizzatore();
    }
  } else if (resolvedSection === 'sec-nuovaSoc') {
    updateHeaderRoleBadge_('Nuova ASD');
  } else if (resolvedSection === 'sec-diarioIsolato') {
    updateHeaderRoleBadge_('Diario Judo');
  } else if (resolvedSection === 'sec-staffGara') {
    updateHeaderRoleBadge_('Staff Gara');
  }

  const navKey = isHome ? 'home' : resolvedSection.replace(/^sec-/, '');
  document.querySelectorAll('.bottom-nav .nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === navKey);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function apriSezioneAtletaDiretta(mode) {
  switchTab('sec-atleta');
  const landing = document.getElementById('atlLandingView');
  const card = document.getElementById('atleta-form-card');
  if (landing) landing.classList.add('hidden');
  if (card) card.classList.remove('hidden');

  const isAtlAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  if (isAtlAuth) {
    mostraBoxLoginAtleta(false);
  } else if (mode === 'login') {
    mostraBoxLoginAtleta(true);
  } else if (mode === 'register') {
    mostraBoxLoginAtleta(false);
  }
  if (typeof aggiornaAccessoDiarioAtleta_ === 'function') aggiornaAccessoDiarioAtleta_();
}

function mostraBoxLoginAtleta(show) {
  const box = document.getElementById('atlLoginFormBox');
  if (!box) return;
  const shouldShow = typeof show === 'boolean' ? show : box.classList.contains('hidden');
  box.classList.toggle('hidden', !shouldShow);
}

function logoutAtleta() {
  if (typeof chiudiDojoQuestView === 'function') {
    chiudiDojoQuestView({ restoreCard: false });
  }
  APP_STATE.atleta = { loggedIn: false, email: '', data: null };
  APP_STATE.fotoAtletaBase64 = '';
  try { localStorage.removeItem('sp_session_atleta'); } catch (e) {}

  const form = document.getElementById('atletaForm');
  if (form) form.reset();

  const socResults = document.getElementById('atlSocietaResults');
  if (socResults) socResults.classList.add('hidden');

  const banner = document.getElementById('atlStatusBanner');
  if (banner) banner.classList.add('hidden');

  const passport = document.getElementById('atlPassportFrame');
  if (passport) passport.classList.add('hidden');

  mostraBoxLoginAtleta(false);
  setAccentColor('#0A84FF');
  onCambioAnnoAtleta();
  if (typeof aggiornaVisibilitaNazionalitaCustom_ === 'function') aggiornaVisibilitaNazionalitaCustom_();
  if (typeof aggiornaPreviewAtleta === 'function') aggiornaPreviewAtleta();
  if (typeof aggiornaAccessoDiarioAtleta_ === 'function') aggiornaAccessoDiarioAtleta_();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast('Sessione atleta terminata.');
}

function estraiAnnoDaData_(val) {
  if (val === null || val === undefined) return NaN;
  const s = String(val).trim();
  if (!s) return NaN;
  const isoMatch = s.match(/^(\d{4})/);
  if (isoMatch) return parseInt(isoMatch[1], 10);
  const itMatch = s.match(/(\d{4})$/);
  if (itMatch) return parseInt(itMatch[1], 10);
  return parseInt(s, 10);
}

function calcolaFasciaJudo_(dataOAnno) {
  const y = estraiAnnoDaData_(dataOAnno);
  if (!y || isNaN(y)) return '';
  const curYear = new Date().getFullYear();
  const age = curYear - y;
  if (age < 8) return 'Bambini';
  if (age <= 9) return 'Fanciulli';
  if (age <= 11) return 'Ragazzi';
  if (age === 12) return 'Esordienti A';
  if (age <= 14) return 'Esordienti B';
  if (age <= 17) return 'Cadetti';
  if (age <= 20) return 'Juniores';
  if (age <= 34) return 'Seniores';
  return 'Master';
}

function popolaAnniNascita() {
  const dataEl = document.getElementById('atlDataNascita');
  if (dataEl && dataEl.type === 'date') {
    const todayIso = new Date().toISOString().slice(0, 10);
    dataEl.min = '1940-01-01';
    dataEl.max = todayIso;
  }

  const el = document.getElementById('atlAnno');
  if (!el) return;
  const curYear = new Date().getFullYear();
  const minYear = 1945;
  const maxYear = curYear - 4;

  if (el.tagName === 'SELECT') {
    const prev = el.value;
    el.innerHTML = '<option value="">Seleziona anno</option>';
    for (let y = maxYear; y >= minYear; y--) {
      const opt = document.createElement('option');
      opt.value = String(y);
      opt.textContent = String(y);
      el.appendChild(opt);
    }
    if (prev) el.value = prev;
  } else {
    el.min = String(minYear);
    el.max = String(maxYear);
    let dl = document.getElementById('atlAnnoDatalist');
    if (!dl) {
      dl = document.createElement('datalist');
      dl.id = 'atlAnnoDatalist';
      el.insertAdjacentElement('afterend', dl);
      el.setAttribute('list', 'atlAnnoDatalist');
    }
    let opts = '';
    for (let y = maxYear; y >= curYear - 35; y--) {
      opts += '<option value="' + y + '"></option>';
    }
    dl.innerHTML = opts;
  }
}

function onCambioAnnoAtleta() {
  const dataEl = document.getElementById('atlDataNascita');
  const annoEl = document.getElementById('atlAnno');
  const fasciaEl = document.getElementById('atlFascia');
  if (!fasciaEl) return;

  const rawVal = (dataEl && dataEl.value) ? dataEl.value : (annoEl ? annoEl.value : '');
  const fascia = calcolaFasciaJudo_(rawVal);
  fasciaEl.value = fascia;
  popolaCategoriePesoPerSesso();
}

function getListaPesiPerFascia_(sesso, fascia) {
  const normSesso = String(sesso || 'M').trim().toUpperCase() === 'F' ? 'F' : 'M';
  const map = normSesso === 'F' ? PESI_JUDO_F : PESI_JUDO_M;
  if (!fascia) return map.Seniores;
  if (map[fascia]) return map[fascia];
  if (fascia.indexOf('Esordienti') === 0) return map.Esordienti;
  return map.Seniores;
}

function popolaCategoriePesoPerSesso(sessoOverride, fasciaOverride, selectedVal) {
  const sessoEl = document.getElementById('atlSesso');
  const fasciaEl = document.getElementById('atlFascia');
  const pesoEl = document.getElementById('atlPeso');
  if (!pesoEl) return;

  const sesso = sessoOverride || (sessoEl ? sessoEl.value : 'M') || 'M';
  const fascia = fasciaOverride || (fasciaEl ? fasciaEl.value : '');
  const prevVal = selectedVal !== undefined ? selectedVal : pesoEl.value;
  const list = getListaPesiPerFascia_(sesso, fascia);

  pesoEl.innerHTML = '';
  list.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    pesoEl.appendChild(opt);
  });

  if (prevVal && list.includes(prevVal)) {
    pesoEl.value = prevVal;
  }
}

function popolaSelectSocieta(selectedValue) {
  const sel = document.getElementById('atlSocieta');
  if (!sel) return;
  const prev = selectedValue !== undefined ? selectedValue : sel.value;

  sel.innerHTML = '<option value="">Seleziona società</option>';
  (APP_STATE.societaList || []).forEach((soc) => {
    const opt = document.createElement('option');
    opt.value = soc.nome;
    opt.textContent = soc.nome + (soc.ente ? ' (' + soc.ente + ')' : '');
    sel.appendChild(opt);
  });

  if (prev) sel.value = prev;
}

const CLUB_JOIN_REQUESTS_KEY_ = 'sp_club_join_requests_v1';

function loadClubJoinRequests_() {
  const raw = typeof spSafeGetStorage_ === 'function'
    ? spSafeGetStorage_(CLUB_JOIN_REQUESTS_KEY_)
    : (() => { try { return localStorage.getItem(CLUB_JOIN_REQUESTS_KEY_); } catch (e) { return null; } })();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((r) => r && typeof r === 'object' && !Array.isArray(r))
      : [];
  } catch (e) {
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      spQuarantineCorruptedStorage_(CLUB_JOIN_REQUESTS_KEY_, raw);
    }
    return [];
  }
}

function saveClubJoinRequests_(list) {
  const clean = Array.isArray(list)
    ? list.filter((r) => r && typeof r === 'object' && !Array.isArray(r))
    : [];
  const serialized = JSON.stringify(clean);
  if (typeof spSafeSetStorage_ === 'function') {
    spSafeSetStorage_(CLUB_JOIN_REQUESTS_KEY_, serialized);
  } else {
    try { localStorage.setItem(CLUB_JOIN_REQUESTS_KEY_, serialized); } catch (e) {}
  }
  if (typeof spRecordAutoSnapshot_ === 'function') {
    spRecordAutoSnapshot_('Aggiornamento richieste società');
  }
}

function upsertClubJoinRequest_(req) {
  if (!req || !req.tipo || !req.societa) return null;
  const list = loadClubJoinRequests_();
  const normSoc = String(req.societa).trim().toLowerCase();
  const normEmail = String(req.email || '').trim().toLowerCase();
  const idx = list.findIndex((r) =>
    r.tipo === req.tipo &&
    String(r.societa || '').trim().toLowerCase() === normSoc &&
    (
      (req.atletaId && r.atletaId === req.atletaId) ||
      (req.tecnicoId && r.tecnicoId === req.tecnicoId) ||
      (normEmail && String(r.email || '').trim().toLowerCase() === normEmail)
    )
  );
  const entry = Object.assign({
    id: (idx >= 0 && list[idx].id) || ('req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
    stato: 'IN_ATTESA',
    dataRichiesta: new Date().toISOString().slice(0, 10)
  }, idx >= 0 ? list[idx] : {}, req, {
    stato: req.stato || 'IN_ATTESA',
    dataRichiesta: new Date().toISOString().slice(0, 10)
  });
  if (idx >= 0) {
    list[idx] = entry;
  } else {
    list.unshift(entry);
  }
  saveClubJoinRequests_(list);
  return entry;
}

function updateClubJoinRequestStatus_(reqId, nextStatus) {
  const targetId = String(reqId || '').trim();
  if (!targetId) return null;
  const list = loadClubJoinRequests_();
  const idx = list.findIndex((r) => r && String(r.id || '').trim() === targetId);
  if (idx < 0) return null;
  list[idx].stato = nextStatus;
  list[idx].dataAggiornamento = new Date().toISOString().slice(0, 10);
  saveClubJoinRequests_(list);
  return list[idx];
}

function updateMatchingClubJoinRequests_(societaNome, tipo, matcher, nextStatus) {
  const normSoc = String(societaNome || '').trim().toLowerCase();
  if (!normSoc || !nextStatus) return 0;
  const list = loadClubJoinRequests_();
  const today = new Date().toISOString().slice(0, 10);
  let updatedCount = 0;

  list.forEach((r) => {
    if (!r) return;
    if (tipo && r.tipo !== tipo) return;
    if (String(r.societa || '').trim().toLowerCase() !== normSoc) return;
    if (typeof matcher === 'function' && matcher(r)) {
      if (r.stato !== nextStatus) {
        r.stato = nextStatus;
        r.dataAggiornamento = today;
      }
      updatedCount += 1;
    }
  });

  if (updatedCount > 0) {
    saveClubJoinRequests_(list);
  }
  return updatedCount;
}

function getPendingClubRequests_(societaNome, tipo) {
  const normSoc = String(societaNome || '').trim().toLowerCase();
  if (!normSoc) return [];
  return loadClubJoinRequests_().filter((r) =>
    r &&
    r.stato === 'IN_ATTESA' &&
    (!tipo || r.tipo === tipo) &&
    String(r.societa || '').trim().toLowerCase() === normSoc
  );
}

function getLatestRequesterJoinRequest_(tipo, emailOrId) {
  const key = String(emailOrId || '').trim().toLowerCase();
  if (!key) return null;
  return loadClubJoinRequests_().find((r) =>
    r &&
    r.tipo === tipo &&
    (
      String(r.email || '').trim().toLowerCase() === key ||
      String(r.atletaId || '').trim().toLowerCase() === key ||
      String(r.tecnicoId || '').trim().toLowerCase() === key
    )
  ) || null;
}

function normChiaveIscrizione_(val) {
  return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getEventoKeyIscrizione_(itemOrInv) {
  if (!itemOrInv) return '';
  const evId = normChiaveIscrizione_(itemOrInv.eventoId);
  if (evId) return 'id:' + evId;
  const evTitolo = normChiaveIscrizione_(itemOrInv.eventoTitolo || itemOrInv.evento);
  return evTitolo ? 'title:' + evTitolo : '';
}

function getAtletaKeysIscrizione_(item) {
  if (!item) return { idKey: '', nameKey: '' };
  const rawAid = String(item.atletaId || '').trim();
  const rawId = String(item.id || '').trim();
  const resolvedAid = rawAid || (rawId && !rawId.startsWith('isc-') ? rawId : '');
  const idKey = normChiaveIscrizione_(resolvedAid);
  const c = normChiaveIscrizione_(item.cognome);
  const n = normChiaveIscrizione_(item.nome);
  const nameKey = (c || n) ? `${c}|${n}` : '';
  return { idKey, nameKey };
}

function getScoreIscrizione_(item) {
  if (!item) return 0;
  let score = 0;
  if (item.richiestaPendente && item.richiestaPendente.stato === 'IN_ATTESA') score += 100;
  if (item.stato === 'Ritirato') score += 50;
  if (item.variazione || item.variazioneTipo === 'MODIFICA_DATI' || item.variazioneTipo === 'RITIRO') score += 30;
  if (item.accreditato) score += 25;
  if (item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '') score += 25;
  if (item.stato === 'Confermato') score += 10;
  ['atletaId', 'tessera', 'idFederale', 'peso', 'fascia', 'cintura', 'anno', 'societa'].forEach((k) => {
    if (String(item[k] || '').trim()) score += 1;
  });
  return score;
}

function mergeIscrizionePreferita_(existing, candidate) {
  if (!existing) return candidate;
  if (!candidate) return existing;
  const keepCandidate = getScoreIscrizione_(candidate) > getScoreIscrizione_(existing);
  const primary = keepCandidate ? candidate : existing;
  const secondary = keepCandidate ? existing : candidate;
  const merged = Object.assign({}, secondary, primary);
  ['atletaId', 'tessera', 'idFederale', 'peso', 'fascia', 'cintura', 'anno', 'sesso', 'societa'].forEach((k) => {
    if (!String(merged[k] || '').trim() && String(secondary[k] || '').trim()) {
      merged[k] = secondary[k];
    }
  });
  if (!merged.accreditato && secondary.accreditato) {
    ['accreditato', 'accreditoDataOra', 'accreditoOperatore', 'accreditoPagamentoOk', 'accreditoDocOk', 'accreditoNota'].forEach((k) => {
      if (secondary[k] !== undefined) merged[k] = secondary[k];
    });
  }
  const hasPrimaryPeso = merged.pesoUfficialeKg !== undefined && merged.pesoUfficialeKg !== null && merged.pesoUfficialeKg !== '';
  const hasSecondaryPeso = secondary.pesoUfficialeKg !== undefined && secondary.pesoUfficialeKg !== null && secondary.pesoUfficialeKg !== '';
  if (!hasPrimaryPeso && hasSecondaryPeso) {
    ['pesoUfficialeKg', 'pesoEsito', 'pesoScartoKg', 'pesoDataOra', 'pesoOperatore', 'pesoNota'].forEach((k) => {
      if (secondary[k] !== undefined) merged[k] = secondary[k];
    });
  }
  if (!merged.richiestaPendente && secondary.richiestaPendente && secondary.richiestaPendente.stato === 'IN_ATTESA') {
    merged.richiestaPendente = secondary.richiestaPendente;
  }
  return merged;
}

function valutaPesoUfficialeGara_(pesoKg, catStr) {
  const num = Math.round(Number(pesoKg) * 100) / 100;
  const raw = String(catStr || '').trim();
  const fmtKg = (v) => {
    const abs = Math.abs(Math.round(Number(v) * 100) / 100);
    const r1 = Math.round(abs * 10) / 10;
    return Math.abs(abs - r1) > 0.001 ? abs.toFixed(2) : r1.toFixed(1);
  };

  if (!isFinite(num) || num <= 0) {
    return {
      ok: false,
      esito: '',
      scartoKg: null,
      limit: null,
      cls: 'is-neutral',
      label: 'DA PESARE',
      detail: raw ? `Categoria iscritta: ${raw}` : 'Categoria peso non impostata',
      hasCategoryLimit: false
    };
  }

  const m = raw.match(/^([+-])\s*(\d+(?:[.,]\d+)?)/);
  if (!m) {
    return {
      ok: true,
      esito: 'IN_PESO',
      scartoKg: 0,
      limit: null,
      cls: 'is-ok',
      label: 'IN PESO',
      detail: raw ? `Peso rilevato ${fmtKg(num)} kg · Cat. ${raw}` : `Peso rilevato ${fmtKg(num)} kg (nessun limite categoria)`,
      hasCategoryLimit: false
    };
  }

  const sign = m[1];
  const limit = parseFloat(m[2].replace(',', '.'));
  const diff = Math.round((num - limit) * 100) / 100;

  if (sign === '-') {
    if (diff <= 0) {
      return {
        ok: true,
        esito: 'IN_PESO',
        scartoKg: diff,
        limit,
        cls: 'is-ok',
        label: 'IN PESO',
        detail: diff === 0
          ? `Al limite esatto (${fmtKg(num)} / ${fmtKg(limit)} kg) · Cat. ${raw}`
          : `Margine -${fmtKg(diff)} kg sotto il limite (${fmtKg(limit)} kg) · Cat. ${raw}`,
        hasCategoryLimit: true
      };
    }
    return {
      ok: true,
      esito: 'FUORI_PESO',
      scartoKg: diff,
      limit,
      cls: 'is-over',
      label: 'FUORI PESO',
      detail: `+${fmtKg(diff)} kg oltre il limite di ${fmtKg(limit)} kg · Cat. ${raw}`,
      hasCategoryLimit: true
    };
  }

  // Categoria aperta / massimi (es. +90 kg, +78 kg)
  if (diff > 0) {
    return {
      ok: true,
      esito: 'IN_PESO',
      scartoKg: diff,
      limit,
      cls: 'is-ok',
      label: 'IN PESO',
      detail: `+${fmtKg(diff)} kg oltre la soglia di ${fmtKg(limit)} kg · Cat. ${raw}`,
      hasCategoryLimit: true
    };
  }
  return {
    ok: true,
    esito: 'FUORI_PESO',
    scartoKg: diff,
    limit,
    cls: 'is-over',
    label: 'FUORI PESO',
    detail: diff === 0
      ? `Sulla soglia minima (${fmtKg(limit)} kg, richiesto >${fmtKg(limit)} kg) · Cat. ${raw}`
      : `-${fmtKg(diff)} kg sotto la soglia minima (${fmtKg(limit)} kg) · Cat. ${raw}`,
    hasCategoryLimit: true
  };
}

function dedupeIscrizioniList_(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const result = [];
  const idIndex = new Map();
  const nameIndex = new Map();

  list.forEach((raw) => {
    if (!raw || typeof raw !== 'object') return;
    const evKey = getEventoKeyIscrizione_(raw);
    const { idKey, nameKey } = getAtletaKeysIscrizione_(raw);
    if (!idKey && !nameKey) return;

    const fullIdKey = idKey ? `${evKey}::id::${idKey}` : '';
    const fullNameKey = nameKey ? `${evKey}::name::${nameKey}` : '';

    let existingIdx = -1;
    if (fullIdKey && idIndex.has(fullIdKey)) {
      existingIdx = idIndex.get(fullIdKey);
    } else if (fullNameKey && nameIndex.has(fullNameKey)) {
      existingIdx = nameIndex.get(fullNameKey);
    }

    if (existingIdx >= 0) {
      result[existingIdx] = mergeIscrizionePreferita_(result[existingIdx], raw);
      const mergedKeys = getAtletaKeysIscrizione_(result[existingIdx]);
      if (mergedKeys.idKey) idIndex.set(`${evKey}::id::${mergedKeys.idKey}`, existingIdx);
      if (mergedKeys.nameKey) nameIndex.set(`${evKey}::name::${mergedKeys.nameKey}`, existingIdx);
      if (fullIdKey) idIndex.set(fullIdKey, existingIdx);
      if (fullNameKey) nameIndex.set(fullNameKey, existingIdx);
    } else {
      const nextIdx = result.length;
      result.push(Object.assign({}, raw));
      if (fullIdKey) idIndex.set(fullIdKey, nextIdx);
      if (fullNameKey) nameIndex.set(fullNameKey, nextIdx);
    }
  });

  return result;
}

function dedupeInviiList_(inviiList, notificheList) {
  if (!Array.isArray(inviiList) || !inviiList.length) return [];

  const groupMap = new Map();
  const mergedInvii = [];
  const invIdRemap = new Map();

  inviiList.forEach((inv) => {
    if (!inv || typeof inv !== 'object') return;
    const evKey = getEventoKeyIscrizione_(inv);
    const socKey = normChiaveIscrizione_(inv.societa);
    const groupKey = `${evKey}::soc::${socKey}`;

    if (groupMap.has(groupKey)) {
      const target = groupMap.get(groupKey);
      if (inv.id && target.id && inv.id !== target.id) {
        invIdRemap.set(inv.id, target.id);
      }
      target.atleti = (target.atleti || []).concat(Array.isArray(inv.atleti) ? inv.atleti : []);
      const tecSet = new Set([...(target.tecnici || []), ...(inv.tecnici || [])].filter(Boolean));
      target.tecnici = Array.from(tecSet);
      if (!target.turnoStage && inv.turnoStage) target.turnoStage = inv.turnoStage;
      if (inv.dataInvio && (!target.dataInvio || String(inv.dataInvio) > String(target.dataInvio))) {
        target.dataInvio = inv.dataInvio;
      }
      if (!target.eventoTitolo && inv.eventoTitolo) target.eventoTitolo = inv.eventoTitolo;
    } else {
      const copy = Object.assign({}, inv, {
        tecnici: Array.isArray(inv.tecnici) ? Array.from(new Set(inv.tecnici.filter(Boolean))) : [],
        atleti: Array.isArray(inv.atleti) ? inv.atleti.slice() : []
      });
      groupMap.set(groupKey, copy);
      mergedInvii.push(copy);
    }
  });

  const seenById = new Map();
  const seenByName = new Map();

  mergedInvii.forEach((inv) => {
    const evKey = getEventoKeyIscrizione_(inv);
    const cleanAtleti = [];

    (inv.atleti || []).forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const { idKey, nameKey } = getAtletaKeysIscrizione_(raw);
      if (!idKey && !nameKey) return;

      const fullIdKey = idKey ? `${evKey}::id::${idKey}` : '';
      const fullNameKey = nameKey ? `${evKey}::name::${nameKey}` : '';

      const existingRef = (fullIdKey && seenById.get(fullIdKey)) ||
        (fullNameKey && seenByName.get(fullNameKey)) ||
        null;

      if (existingRef) {
        const merged = mergeIscrizionePreferita_(existingRef.arr[existingRef.idx], raw);
        existingRef.arr[existingRef.idx] = merged;
        if (fullIdKey) seenById.set(fullIdKey, existingRef);
        if (fullNameKey) seenByName.set(fullNameKey, existingRef);
      } else {
        const idx = cleanAtleti.length;
        cleanAtleti.push(Object.assign({}, raw));
        const ref = { arr: cleanAtleti, idx };
        if (fullIdKey) seenById.set(fullIdKey, ref);
        if (fullNameKey) seenByName.set(fullNameKey, ref);
      }
    });

    inv.atleti = cleanAtleti;
  });

  if (Array.isArray(notificheList) && invIdRemap.size > 0) {
    notificheList.forEach((n) => {
      if (n && n.invioId && invIdRemap.has(n.invioId)) {
        n.invioId = invIdRemap.get(n.invioId);
      }
    });
  }

  return mergedInvii.filter((inv) => Array.isArray(inv.atleti) && inv.atleti.length > 0);
}

function getEnteSelectValore_(selectId, customId) {
  const sel = document.getElementById(selectId);
  if (!sel) return '';
  if (sel.value === 'ALTRO') {
    return (document.getElementById(customId)?.value || '').trim();
  }
  return String(sel.value || '').trim();
}

function aggiornaVisibilitaEnteCustom_(selectId, customId) {
  const sel = document.getElementById(selectId);
  const customInp = document.getElementById(customId);
  if (!sel || !customInp) return;
  const isAltro = sel.value === 'ALTRO';
  customInp.classList.toggle('hidden', !isAltro);
  if (!isAltro) customInp.value = '';
}

function impostaEnteSelectInForm_(selectId, customId, valore) {
  const sel = document.getElementById(selectId);
  const customInp = document.getElementById(customId);
  if (!sel) return;
  const clean = String(valore || 'FIJLKAM').trim() || 'FIJLKAM';
  const match = Array.from(sel.options).find((o) => o.value !== 'ALTRO' && o.value.toLowerCase() === clean.toLowerCase());
  if (match) {
    sel.value = match.value;
    if (customInp) {
      customInp.value = '';
      customInp.classList.add('hidden');
    }
  } else {
    sel.value = 'ALTRO';
    if (customInp) {
      customInp.value = clean;
      customInp.classList.remove('hidden');
    }
  }
}

function registraNuovaSocieta_(event) {
  if (event) event.preventDefault();
  const nome = (document.getElementById('nsNome')?.value || '').trim();
  const ente = getEnteSelectValore_('nsEnte', 'nsEnteCustom') || 'FIJLKAM';
  const codAff = (document.getElementById('nsCodAff')?.value || '').trim();
  const referente = (document.getElementById('nsReferente')?.value || '').trim();
  const email = (document.getElementById('nsEmail')?.value || '').trim();
  const pass = (document.getElementById('nsPass')?.value || '').trim();
  const contatto = (document.getElementById('nsContatto')?.value || '').trim();

  if (!nome || !referente || !email || !pass) {
    showGlobalMsg('Compila tutti i campi obbligatori della società.', 'warn');
    return;
  }
  if (typeof spValidateGdprConsents_ === 'function' && !spValidateGdprConsents_('ns')) {
    return;
  }

  const btn = document.getElementById('btnRegistraSoc');
  setBtnBusy(btn, true, 'Registrazione...');

  callServer('apiRegistraSocieta', { nome, ente, codAff, referente, email, pass, contatto })
    .then((res) => {
      if (res && res.societaList) {
        APP_STATE.societaList = res.societaList;
        popolaSelectSocieta(nome);
      }
      const form = document.getElementById('nuovaSocForm');
      if (form) form.reset();
      aggiornaVisibilitaEnteCustom_('nsEnte', 'nsEnteCustom');
      showGlobalMsg('Società "' + nome + '" registrata! Ora puoi accedere come Tecnico.', 'ok');
      showToast('Società registrata!');
      switchTab('sec-maestro');
    })
    .catch((err) => {
      showGlobalMsg(err.message || 'Errore registrazione società.', 'err');
    })
    .finally(() => {
      setBtnBusy(btn, false);
    });
}

function initCommonListeners_() {
  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) themeBtn.addEventListener('click', () => toggleThemeMode());

  const brandBtn = document.getElementById('brandHomeBtn');
  if (brandBtn) {
    brandBtn.addEventListener('click', () => {
      document.querySelectorAll('.modal-backdrop.open, .modal-backdrop.active').forEach((m) => {
        m.classList.remove('open', 'active');
      });
      switchTab('home');
    });
  }

  initQuickTestAccess_();

  document.querySelectorAll('.bottom-nav .nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.nav));
  });

  document.querySelectorAll('.role-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.dataset.role;
      if (role === 'atleta') {
        APP_STATE.atleta = { loggedIn: false, email: null, data: null };
        apriSezioneAtletaDiretta('login');
      } else if (role === 'maestro') {
        APP_STATE.maestro.loggedIn = false;
        switchTab('sec-maestro');
        if (typeof mostraVistaAuthTecnico_ === 'function') mostraVistaAuthTecnico_('login');
      } else if (role === 'organizzatore') {
        APP_STATE.organizzatore.loggedIn = false;
        switchTab('sec-organizzatore');
        if (typeof mostraVistaAuthOrganizzatore_ === 'function') mostraVistaAuthOrganizzatore_('login');
      }
    });
  });

  const btnOpenPricing = document.getElementById('btnOpenPricing');
  if (btnOpenPricing) {
    btnOpenPricing.addEventListener('click', () => {
      const m = document.getElementById('pricingModal');
      if (m) m.classList.add('open');
    });
  }

  const btnClosePricing = document.getElementById('btnClosePricing');
  if (btnClosePricing) {
    btnClosePricing.addEventListener('click', () => {
      const m = document.getElementById('pricingModal');
      if (m) m.classList.remove('open');
    });
  }

  const pricingModal = document.getElementById('pricingModal');
  if (pricingModal) {
    pricingModal.addEventListener('click', (e) => {
      if (e.target === pricingModal) pricingModal.classList.remove('open');
    });
  }

  spInitLegalAndAuthUi_();

  const btnGoNuovaSoc = document.getElementById('btnGoNuovaSoc');
  if (btnGoNuovaSoc) btnGoNuovaSoc.addEventListener('click', () => switchTab('sec-nuovaSoc'));

  const btnOpenStaffMode = document.getElementById('btnOpenStaffGaraMode');
  if (btnOpenStaffMode) {
    btnOpenStaffMode.addEventListener('click', () => {
      if (typeof apriVistaAccessoStaffGara_ === 'function') {
        apriVistaAccessoStaffGara_();
      } else {
        switchTab('sec-staffGara');
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (!e || !e.key) return;
    if (e.key === 'sportpass_judo_local_db_v1' || e.key === 'sp_eventi_extra_meta_v1') {
      if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
        ricaricaDatiOrganizzatore();
      }
      if (APP_STATE.staffGara && APP_STATE.staffGara.active && typeof ricaricaDatiPostazioneStaff_ === 'function') {
        ricaricaDatiPostazioneStaff_(true);
      }
      if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
        aggiornaServiziGiornoGaraAtleta_();
      }
    }
  });

  const btnNsBack = document.getElementById('btnNsBack');
  if (btnNsBack) btnNsBack.addEventListener('click', () => switchTab('home'));

  const nuovaSocForm = document.getElementById('nuovaSocForm');
  if (nuovaSocForm) nuovaSocForm.addEventListener('submit', registraNuovaSocieta_);

  document.getElementById('nsEnte')?.addEventListener('change', () => {
    aggiornaVisibilitaEnteCustom_('nsEnte', 'nsEnteCustom');
  });
  aggiornaVisibilitaEnteCustom_('nsEnte', 'nsEnteCustom');

  if (typeof initBackupAndPalmaresListeners_ === 'function') {
    initBackupAndPalmaresListeners_();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    const savedTheme = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_('sp_theme')
      : localStorage.getItem('sp_theme');
    if (savedTheme === 'dark') toggleThemeMode(true);
  } catch (e) {}

  try {
    initCommonListeners_();
    syncResponsiveWideShell_(APP_STATE.activeSection);
    popolaAnniNascita();
    popolaCategoriePesoPerSesso();
    popolaSelectSocieta();
    popolaSelectNazionalita_('atlNazionalita');
    popolaSelectNazionalita_('tecNazionalita');
  } catch (err) {
    console.error('[INIT] Errore setup comune:', err);
  }

  try { if (typeof initAtletaListeners_ === 'function') initAtletaListeners_(); } catch (err) { console.error('[INIT] initAtletaListeners_:', err); }
  try { if (typeof initMaestroListeners_ === 'function') initMaestroListeners_(); } catch (err) { console.error('[INIT] initMaestroListeners_:', err); }
  try { if (typeof initOrganizzatoreListeners_ === 'function') initOrganizzatoreListeners_(); } catch (err) { console.error('[INIT] initOrganizzatoreListeners_:', err); }
  try { if (typeof initDiarioListeners_ === 'function') initDiarioListeners_(); } catch (err) { console.error('[INIT] initDiarioListeners_:', err); }
  try { if (typeof initDojoQuestListeners_ === 'function') initDojoQuestListeners_(); } catch (err) { console.error('[INIT] initDojoQuestListeners_:', err); }

  const metaPromise = typeof apiGetPublicMeta === 'function'
    ? apiGetPublicMeta()
    : Promise.resolve();

  metaPromise.finally(() => {
    if (typeof ensureInitialBackupSnapshot_ === 'function') {
      ensureInitialBackupSnapshot_();
    }
  });
});

/* ==========================================================================
   SISTEMA DIFESE ANTI-BUG STORAGE, BACKUP VERSIONATI & RIPRISTINO RAPIDO
   ========================================================================== */

const SP_BACKUP_SNAPSHOTS_KEY_ = 'sp_backup_snapshots_v1';
const SP_CORRUPTED_QUARANTINE_KEY_ = 'sp_corrupted_quarantine_v1';
const SP_MAX_VERSIONED_SNAPSHOTS_ = 5;
const SP_MAX_SNAPSHOTS_BYTES_ = 850000;

const SP_MANAGED_STORE_KEYS_ = {
  localDb: 'sportpass_judo_local_db_v1',
  tecniciProfiles: 'sp_tecnici_profiles_v1',
  pesateAtleti: 'sp_pesate_atleti_v1',
  clubJoinRequests: 'sp_club_join_requests_v1',
  eventiExtraMeta: 'sp_eventi_extra_meta_v1',
  atlPregaraChecklist: 'sp_atl_pregara_checklist_v1'
};

const _spMemStorageFallback_ = new Map();
let _spStorageQuotaWarned_ = false;
let _spAutoSnapshotTimer_ = null;
let _spPendingAutoLabel_ = '';
let _spPendingRestoreCandidate_ = null;
let _spBackupListenersBound_ = false;

function spIsQuotaError_(err) {
  if (!err) return false;
  const name = String(err.name || '');
  const code = Number(err.code || 0);
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014 ||
    /quota/i.test(String(err.message || ''))
  );
}

function spSafeGetStorage_(key) {
  const k = String(key || '');
  if (!k) return null;
  try {
    const val = localStorage.getItem(k);
    if (val !== null) return val;
  } catch (e) {}
  return _spMemStorageFallback_.has(k) ? _spMemStorageFallback_.get(k) : null;
}

function spTrimOldSnapshotsForQuota_(keepCount) {
  try {
    const raw = localStorage.getItem(SP_BACKUP_SNAPSHOTS_KEY_);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.snapshots) || !parsed.snapshots.length) {
      localStorage.removeItem(SP_BACKUP_SNAPSHOTS_KEY_);
      return true;
    }
    const maxKeep = Math.max(0, Number(keepCount) || 0);
    if (maxKeep === 0) {
      localStorage.removeItem(SP_BACKUP_SNAPSHOTS_KEY_);
      return true;
    }
    parsed.snapshots = parsed.snapshots.slice(0, maxKeep).map((snap, idx) =>
      idx === 0 ? snap : spCompactSnapshotMedia_(snap)
    );
    localStorage.setItem(SP_BACKUP_SNAPSHOTS_KEY_, JSON.stringify(parsed));
    return true;
  } catch (e) {
    try { localStorage.removeItem(SP_BACKUP_SNAPSHOTS_KEY_); } catch (_) {}
    return true;
  }
}

function spSafeSetStorage_(key, valueStr) {
  const k = String(key || '');
  if (!k) return { ok: false, error: 'Chiave storage mancante' };
  const str = typeof valueStr === 'string' ? valueStr : JSON.stringify(valueStr);
  _spMemStorageFallback_.set(k, str);

  try {
    localStorage.setItem(k, str);
    return { ok: true, quotaTrimmed: false };
  } catch (err) {
    if (spIsQuotaError_(err) && k !== SP_BACKUP_SNAPSHOTS_KEY_) {
      spTrimOldSnapshotsForQuota_(1);
      try {
        localStorage.setItem(k, str);
        return { ok: true, quotaTrimmed: true };
      } catch (err2) {
        spTrimOldSnapshotsForQuota_(0);
        try {
          localStorage.setItem(k, str);
          return { ok: true, quotaTrimmed: true };
        } catch (err3) {}
      }
    }
    if (!_spStorageQuotaWarned_ && typeof showGlobalMsg === 'function') {
      _spStorageQuotaWarned_ = true;
      showGlobalMsg('Spazio di memoria locale quasi esaurito: esporta un Backup JSON per sicurezza.', 'warn', 7000);
    }
    return { ok: false, fallbackMemory: true, error: String((err && err.message) || 'Errore scrittura storage') };
  }
}

function spSafeParseJson_(raw, fallbackValue, expectedType) {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { ok: true, empty: true, value: fallbackValue };
  }
  try {
    const parsed = JSON.parse(raw);
    if (expectedType === 'object') {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'Atteso oggetto JSON valido.', value: fallbackValue };
      }
    } else if (expectedType === 'array') {
      if (!Array.isArray(parsed)) {
        return { ok: false, error: 'Atteso elenco JSON valido.', value: fallbackValue };
      }
    }
    return { ok: true, empty: false, value: parsed };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || 'JSON non valido'), value: fallbackValue };
  }
}

function spQuarantineCorruptedStorage_(key, rawContent) {
  try {
    const snippet = String(rawContent || '').slice(0, 1800);
    const meta = JSON.stringify({
      key: String(key || ''),
      detectedAt: new Date().toISOString(),
      sample: snippet
    });
    localStorage.setItem(SP_CORRUPTED_QUARANTINE_KEY_, meta);
  } catch (e) {}
}

function spFastHash_(str) {
  const s = String(str || '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function spStripHeavyDataUrisInValue_(val) {
  if (typeof val === 'string') {
    return val.startsWith('data:image/') && val.length > 512 ? '' : val;
  }
  if (Array.isArray(val)) {
    return val.map(spStripHeavyDataUrisInValue_);
  }
  if (val && typeof val === 'object') {
    const copy = {};
    Object.keys(val).forEach((k) => {
      copy[k] = spStripHeavyDataUrisInValue_(val[k]);
    });
    return copy;
  }
  return val;
}

function spCompactSnapshotMedia_(snap) {
  if (!snap || typeof snap !== 'object' || !snap.stores) return snap;
  const compactStores = spStripHeavyDataUrisInValue_(snap.stores);
  const approxBytes = JSON.stringify(compactStores).length;
  return Object.assign({}, snap, {
    stores: compactStores,
    mediaCompacted: true,
    sizeBytes: approxBytes
  });
}

function spSanitizePalmaresEntry_(raw, idxFallback) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const titolo = String(raw.titolo || '').trim();
  if (!titolo) return null;
  const allowedScopes = ['ATLETA', 'TECNICO', 'SOCIETA'];
  const scope = allowedScopes.includes(String(raw.scope || '').toUpperCase())
    ? String(raw.scope).toUpperCase()
    : 'ATLETA';
  const rawData = String(raw.data || '').trim();
  const validData = /^\d{4}-\d{2}-\d{2}$/.test(rawData) ? rawData : '';
  let anno = String(raw.anno || '').trim();
  if (!/^\d{4}$/.test(anno)) {
    anno = validData ? validData.slice(0, 4) : String(new Date().getFullYear());
  }
  return {
    id: String(raw.id || '').trim() || ('palm-rec-' + (idxFallback || 0) + '-' + Date.now().toString(36)),
    scope,
    ownerId: String(raw.ownerId || '').trim(),
    ownerEmail: String(raw.ownerEmail || '').trim().toLowerCase(),
    ownerSocietaId: String(raw.ownerSocietaId || '').trim(),
    ownerSocieta: String(raw.ownerSocieta || '').trim(),
    ownerLabel: String(raw.ownerLabel || '').trim(),
    tipoMerito: String(raw.tipoMerito || 'MERITO').trim().toUpperCase(),
    anno,
    data: validData,
    titolo: titolo.slice(0, 160),
    categoria: String(raw.categoria || '').trim().slice(0, 120),
    risultato: String(raw.risultato || '').trim().slice(0, 140),
    note: String(raw.note || '').trim().slice(0, 260),
    createdAt: String(raw.createdAt || new Date().toISOString())
  };
}

function spReadBackupEnvelope_() {
  const raw = spSafeGetStorage_(SP_BACKUP_SNAPSHOTS_KEY_);
  const parsed = spSafeParseJson_(raw, null, 'object');
  if (!parsed.ok || !parsed.value) {
    return { nextVersion: 1, snapshots: [] };
  }
  const env = parsed.value;
  const list = Array.isArray(env.snapshots)
    ? env.snapshots.filter((s) => s && typeof s === 'object' && s.id && s.stores && typeof s.stores === 'object')
    : [];
  const maxVer = list.reduce((m, s) => Math.max(m, Number(s.version) || 0), 0);
  const nextVersion = Math.max(Number(env.nextVersion) || 1, maxVer + 1);
  return { nextVersion, snapshots: list };
}

function spWriteBackupEnvelope_(envelope) {
  if (!envelope || !Array.isArray(envelope.snapshots)) return false;
  let list = envelope.snapshots.slice(0, SP_MAX_VERSIONED_SNAPSHOTS_);
  let payloadStr = JSON.stringify({ nextVersion: envelope.nextVersion || 1, snapshots: list });

  // Compattazione progressiva se supera il budget storage per non appesantire localStorage
  if (payloadStr.length > SP_MAX_SNAPSHOTS_BYTES_) {
    list = list.map((s, idx) => (idx >= 2 ? spCompactSnapshotMedia_(s) : s));
    payloadStr = JSON.stringify({ nextVersion: envelope.nextVersion || 1, snapshots: list });
  }
  while (payloadStr.length > SP_MAX_SNAPSHOTS_BYTES_ && list.length > 2) {
    list.pop();
    payloadStr = JSON.stringify({ nextVersion: envelope.nextVersion || 1, snapshots: list });
  }
  if (payloadStr.length > SP_MAX_SNAPSHOTS_BYTES_ && list.length > 1) {
    list = list.map((s, idx) => (idx >= 1 ? spCompactSnapshotMedia_(s) : s));
    payloadStr = JSON.stringify({ nextVersion: envelope.nextVersion || 1, snapshots: list });
  }

  try {
    localStorage.setItem(SP_BACKUP_SNAPSHOTS_KEY_, payloadStr);
    _spMemStorageFallback_.set(SP_BACKUP_SNAPSHOTS_KEY_, payloadStr);
    return true;
  } catch (err) {
    if (spIsQuotaError_(err)) {
      const minimal = list.slice(0, 2).map(spCompactSnapshotMedia_);
      try {
        const minStr = JSON.stringify({ nextVersion: envelope.nextVersion || 1, snapshots: minimal });
        localStorage.setItem(SP_BACKUP_SNAPSHOTS_KEY_, minStr);
        _spMemStorageFallback_.set(SP_BACKUP_SNAPSHOTS_KEY_, minStr);
        return true;
      } catch (_) {}
    }
    return false;
  }
}

function spRecoverStoreFromLatestSnapshot_(storeProp) {
  const env = spReadBackupEnvelope_();
  for (let i = 0; i < env.snapshots.length; i++) {
    const snap = env.snapshots[i];
    if (snap && snap.stores && snap.stores[storeProp] !== undefined && snap.stores[storeProp] !== null) {
      try {
        return JSON.parse(JSON.stringify(snap.stores[storeProp]));
      } catch (e) {}
    }
  }
  return null;
}

function spRecoverDbFromLatestSnapshot_() {
  const db = spRecoverStoreFromLatestSnapshot_('localDb');
  return (db && typeof db === 'object' && !Array.isArray(db)) ? db : null;
}

function spCollectCurrentStoresSnapshot_() {
  let localDb = null;
  const rawDb = spSafeGetStorage_(SP_MANAGED_STORE_KEYS_.localDb);
  const parsedDb = spSafeParseJson_(rawDb, null, 'object');
  if (parsedDb.ok && parsedDb.value) {
    const san = typeof sanitizeLocalDb_ === 'function' ? sanitizeLocalDb_(parsedDb.value) : { db: parsedDb.value };
    localDb = san && san.db ? san.db : parsedDb.value;
  } else if (typeof getDefaultLocalDb_ === 'function') {
    localDb = getDefaultLocalDb_();
  } else {
    localDb = {};
  }

  const readArr = (key) => {
    const res = spSafeParseJson_(spSafeGetStorage_(key), [], 'array');
    return res.ok && Array.isArray(res.value)
      ? res.value.filter((x) => x && typeof x === 'object' && !Array.isArray(x))
      : [];
  };
  const readObj = (key) => {
    const res = spSafeParseJson_(spSafeGetStorage_(key), {}, 'object');
    return res.ok && res.value && typeof res.value === 'object' && !Array.isArray(res.value)
      ? res.value
      : {};
  };

  return {
    localDb,
    tecniciProfiles: readArr(SP_MANAGED_STORE_KEYS_.tecniciProfiles),
    pesateAtleti: readArr(SP_MANAGED_STORE_KEYS_.pesateAtleti),
    clubJoinRequests: readArr(SP_MANAGED_STORE_KEYS_.clubJoinRequests),
    eventiExtraMeta: readObj(SP_MANAGED_STORE_KEYS_.eventiExtraMeta),
    atlPregaraChecklist: readObj(SP_MANAGED_STORE_KEYS_.atlPregaraChecklist)
  };
}

function spComputeStoresSummary_(stores) {
  const st = stores && typeof stores === 'object' ? stores : {};
  const db = st.localDb && typeof st.localDb === 'object' ? st.localDb : {};
  const countArr = (a) => (Array.isArray(a) ? a.length : 0);
  return {
    societa: countArr(db.societaList),
    atleti: countArr(db.atletiList),
    tecnici: countArr(st.tecniciProfiles),
    eventi: countArr(db.gareList),
    palmares: countArr(db.palmaresList),
    diarioPesate: countArr(db.diarioAtleta) + countArr(db.taccuinoMaestro) + countArr(st.pesateAtleti)
  };
}

function spRecordSnapshotNow_(label, kind) {
  const mode = kind || 'auto';
  const stores = spCollectCurrentStoresSnapshot_();
  let serializedStores = '';
  try {
    serializedStores = JSON.stringify(stores);
  } catch (e) {
    return null;
  }
  const hash = spFastHash_(serializedStores);
  const env = spReadBackupEnvelope_();

  if (mode === 'auto' && env.snapshots.length > 0 && env.snapshots[0].hash === hash) {
    return env.snapshots[0];
  }

  const version = env.nextVersion;
  const snapshot = {
    id: 'snap-v' + version + '-' + Date.now().toString(36),
    version,
    kind: mode,
    label: String(label || (mode === 'manual' ? 'Snapshot manuale' : 'Salvataggio automatico')).slice(0, 90),
    createdAt: new Date().toISOString(),
    hash,
    sizeBytes: serializedStores.length,
    summary: spComputeStoresSummary_(stores),
    stores
  };

  env.snapshots.unshift(snapshot);
  env.nextVersion = version + 1;
  spWriteBackupEnvelope_(env);
  spUpdateBackupUiIndicators_();
  return snapshot;
}

function spRecordAutoSnapshot_(label) {
  _spPendingAutoLabel_ = String(label || _spPendingAutoLabel_ || 'Salvataggio automatico');
  if (_spAutoSnapshotTimer_) {
    clearTimeout(_spAutoSnapshotTimer_);
  }
  _spAutoSnapshotTimer_ = setTimeout(() => {
    const lbl = _spPendingAutoLabel_ || 'Salvataggio automatico';
    _spAutoSnapshotTimer_ = null;
    _spPendingAutoLabel_ = '';
    spRecordSnapshotNow_(lbl, 'auto');
  }, 180);
}

function spFlushPendingAutoSnapshot_() {
  if (_spAutoSnapshotTimer_) {
    clearTimeout(_spAutoSnapshotTimer_);
    _spAutoSnapshotTimer_ = null;
    const lbl = _spPendingAutoLabel_ || 'Salvataggio automatico';
    _spPendingAutoLabel_ = '';
    spRecordSnapshotNow_(lbl, 'auto');
  }
}

function ensureInitialBackupSnapshot_() {
  const env = spReadBackupEnvelope_();
  if (!env.snapshots.length) {
    spRecordSnapshotNow_('Snapshot iniziale automatico', 'auto');
  } else {
    spUpdateBackupUiIndicators_();
  }
}

function spFormatDateTimeIt_(iso) {
  if (!iso) return '--/--/---- --:--';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function spFormatBytesShort_(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

function spTriggerBlobDownload_(content, mimeType, fileName) {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 350);
    return true;
  } catch (err) {
    if (typeof showGlobalMsg === 'function') {
      showGlobalMsg('Impossibile avviare il download del file sul browser.', 'err');
    }
    return false;
  }
}

function spEsportaBackupJsonCompleto_() {
  spFlushPendingAutoSnapshot_();
  const stores = spCollectCurrentStoresSnapshot_();
  const summary = spComputeStoresSummary_(stores);
  const storesJson = JSON.stringify(stores);
  const checksum = spFastHash_(storesJson);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;

  const backupDoc = {
    app: 'SportPass-Judo',
    format: 'sportpass-backup-v2',
    schemaVersion: 2,
    createdAt: now.toISOString(),
    checksum,
    summary,
    theme: spSafeGetStorage_('sp_theme') || 'light',
    stores
  };

  const pretty = JSON.stringify(backupDoc, null, 2);
  const fileName = `SportPass_Judo_Backup_${stamp}.json`;
  if (spTriggerBlobDownload_(pretty, 'application/json;charset=utf-8', fileName)) {
    spSetBackupPanelFeedback_(`Backup JSON esportato correttamente (${fileName}).`, 'ok');
    showToast('Backup JSON scaricato!');
  }
}

function spValidaENormalizzaBackupImportato_(rawText, fileName) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Il file selezionato è vuoto o non leggibile.' };
  }
  const parsedRes = spSafeParseJson_(rawText, null, 'object');
  if (!parsedRes.ok || !parsedRes.value) {
    return {
      ok: false,
      error: 'File di backup non valido: JSON corrotto o struttura non leggibile.'
    };
  }

  const root = parsedRes.value;
  let candidateStores = null;
  let createdAt = '';
  let checksumWarn = '';

  const hasEnvelopeStores = Boolean(root.stores && typeof root.stores === 'object' && !Array.isArray(root.stores));
  const looksLikeRawDb = Boolean(
    !hasEnvelopeStores && (
      Array.isArray(root.societaList) ||
      Array.isArray(root.atletiList) ||
      Array.isArray(root.gareList) ||
      Array.isArray(root.palmaresList)
    )
  );

  if (!hasEnvelopeStores && !looksLikeRawDb) {
    return {
      ok: false,
      error: 'Formato file non riconosciuto: seleziona un backup JSON valido di SportPass - Judo.'
    };
  }

  if (hasEnvelopeStores) {
    if (root.app && String(root.app) !== 'SportPass-Judo') {
      return {
        ok: false,
        error: `Questo file appartiene a "${String(root.app)}" e non è compatibile con SportPass - Judo.`
      };
    }
    const rawSt = root.stores;
    if (rawSt.localDb !== undefined && (!rawSt.localDb || typeof rawSt.localDb !== 'object' || Array.isArray(rawSt.localDb))) {
      return { ok: false, error: 'Archivio principale (localDb) mancante o corrotto nel file di backup.' };
    }
    const arrayStoreNames = ['tecniciProfiles', 'pesateAtleti', 'clubJoinRequests'];
    for (let i = 0; i < arrayStoreNames.length; i++) {
      const k = arrayStoreNames[i];
      if (rawSt[k] !== undefined && !Array.isArray(rawSt[k])) {
        return { ok: false, error: `Sezione "${k}" corrotta nel file di backup (atteso elenco).` };
      }
    }
    const mapStoreNames = ['eventiExtraMeta', 'atlPregaraChecklist'];
    for (let i = 0; i < mapStoreNames.length; i++) {
      const k = mapStoreNames[i];
      if (rawSt[k] !== undefined && (!rawSt[k] || typeof rawSt[k] !== 'object' || Array.isArray(rawSt[k]))) {
        return { ok: false, error: `Sezione "${k}" corrotta nel file di backup (attesa mappa).` };
      }
    }

    if (root.checksum) {
      const computed = spFastHash_(JSON.stringify(rawSt));
      if (String(root.checksum) !== computed) {
        checksumWarn = 'Nota: il contenuto del file differisce dal checksum originale; tutti i record sono stati verificati e sanificati.';
      }
    }
    createdAt = String(root.createdAt || '');
    candidateStores = rawSt;
  } else {
    candidateStores = { localDb: root };
  }

  const dbCopy = JSON.parse(JSON.stringify(candidateStores.localDb || (typeof getDefaultLocalDb_ === 'function' ? getDefaultLocalDb_() : {})));
  const sanDbRes = typeof sanitizeLocalDb_ === 'function' ? sanitizeLocalDb_(dbCopy) : { db: dbCopy };
  if (!sanDbRes || !sanDbRes.db) {
    return { ok: false, error: 'Impossibile validare i dati principali del backup.' };
  }

  const cleanArr = (arr) => (Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : []);
  const cleanMap = (obj) => (obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {});

  const normalizedStores = {
    localDb: sanDbRes.db,
    tecniciProfiles: cleanArr(candidateStores.tecniciProfiles),
    pesateAtleti: cleanArr(candidateStores.pesateAtleti),
    clubJoinRequests: cleanArr(candidateStores.clubJoinRequests),
    eventiExtraMeta: cleanMap(candidateStores.eventiExtraMeta),
    atlPregaraChecklist: cleanMap(candidateStores.atlPregaraChecklist)
  };

  return {
    ok: true,
    sourceType: 'file',
    sourceLabel: fileName ? `File: ${fileName}` : 'File JSON importato',
    createdAt,
    warning: checksumWarn,
    summary: spComputeStoresSummary_(normalizedStores),
    stores: normalizedStores
  };
}

function spSetBackupPanelFeedback_(msg, kind) {
  const box = document.getElementById('backupAlertBox');
  if (!box) return;
  if (!msg) {
    box.textContent = '';
    box.className = 'backup-alert-box hidden';
    return;
  }
  box.textContent = msg;
  box.className = 'backup-alert-box is-' + (kind || 'info');
  box.classList.remove('hidden');
}

function spMostraConfermaRipristino_(candidate) {
  const confirmBox = document.getElementById('backupConfirmBox');
  const detailEl = document.getElementById('backupConfirmDetail');
  if (!confirmBox || !detailEl) return;

  if (!candidate) {
    _spPendingRestoreCandidate_ = null;
    confirmBox.classList.add('hidden');
    detailEl.innerHTML = '';
    return;
  }

  _spPendingRestoreCandidate_ = candidate;
  const s = candidate.summary || {};
  const whenTxt = candidate.createdAt ? ` · Data: ${spFormatDateTimeIt_(candidate.createdAt)}` : '';

  detailEl.innerHTML = `
    <div class="backup-confirm-source"><strong>${escHtml_(candidate.sourceLabel || 'Backup selezionato')}</strong>${escHtml_(whenTxt)}</div>
    <div class="backup-confirm-counts">
      <span>🏛️ ${Number(s.societa) || 0} società</span>
      <span>🥋 ${Number(s.atleti) || 0} atleti</span>
      <span>📋 ${Number(s.tecnici) || 0} tecnici</span>
      <span>🏆 ${Number(s.eventi) || 0} eventi</span>
      <span>🎖️ ${Number(s.palmares) || 0} voci palmares</span>
    </div>
    ${candidate.warning ? `<div class="backup-confirm-warn">${escHtml_(candidate.warning)}</div>` : ''}
    <div class="backup-confirm-note">Prima del ripristino verrà salvato automaticamente uno snapshot di sicurezza dei dati attuali.</div>
  `;
  confirmBox.classList.remove('hidden');
  confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function spRehydrateAppAfterRestore_() {
  const stores = spCollectCurrentStoresSnapshot_();
  const db = stores.localDb || {};

  APP_STATE.societaList = Array.isArray(db.societaList) ? db.societaList : [];
  APP_STATE.gareList = typeof hydrateEventiWithExtraMeta_ === 'function'
    ? hydrateEventiWithExtraMeta_(Array.isArray(db.gareList) ? db.gareList : [])
    : (Array.isArray(db.gareList) ? db.gareList : []);

  if (typeof popolaSelectSocieta === 'function') popolaSelectSocieta();

  // Ricarica Atleta se loggato
  if (APP_STATE.atleta && APP_STATE.atleta.loggedIn) {
    const curEm = String(APP_STATE.atleta.email || (APP_STATE.atleta.data && APP_STATE.atleta.data.email) || '').trim().toLowerCase();
    const curId = String((APP_STATE.atleta.data && APP_STATE.atleta.data.id) || '').trim();
    const foundAtl = (db.atletiList || []).find((a) =>
      a && (
        (curId && String(a.id || '') === curId) ||
        (curEm && String(a.email || '').trim().toLowerCase() === curEm)
      )
    );
    if (foundAtl) {
      APP_STATE.atleta.data = foundAtl;
      APP_STATE.atleta.email = foundAtl.email;
      if (typeof caricaAtletaInForm === 'function') caricaAtletaInForm(foundAtl);
    } else if (typeof logoutAtleta === 'function') {
      logoutAtleta();
    }
  }

  // Ricarica Tecnico / Società se loggato
  if (APP_STATE.maestro && APP_STATE.maestro.loggedIn) {
    const curTecEm = String(APP_STATE.maestro.email || (APP_STATE.maestro.profile && APP_STATE.maestro.profile.email) || '').trim().toLowerCase();
    const foundTec = (stores.tecniciProfiles || []).find((p) => p && String(p.email || '').trim().toLowerCase() === curTecEm);
    if (foundTec && typeof attivaSessioneTecnico_ === 'function') {
      attivaSessioneTecnico_(foundTec);
    } else if (APP_STATE.maestro.societa && typeof ricaricaSquadraMaestro === 'function') {
      ricaricaSquadraMaestro();
    } else if (!foundTec && typeof logoutMaestro === 'function') {
      logoutMaestro();
    }
  }

  // Ricarica Organizzatore se loggato
  if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
    ricaricaDatiOrganizzatore();
  }

  // Ricarica Diario / Pesate e Palmares di tutti i ruoli
  if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
  if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
  spRefreshAllVisiblePalmares_();
}

function spApplicaRipristinoConfermato_() {
  const cand = _spPendingRestoreCandidate_;
  if (!cand || !cand.stores) return;

  spFlushPendingAutoSnapshot_();
  spRecordSnapshotNow_('Pre-ripristino di sicurezza', 'safety');

  const st = cand.stores;
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.localDb, JSON.stringify(st.localDb || {}));
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.tecniciProfiles, JSON.stringify(st.tecniciProfiles || []));
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.pesateAtleti, JSON.stringify(st.pesateAtleti || []));
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.clubJoinRequests, JSON.stringify(st.clubJoinRequests || []));
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.eventiExtraMeta, JSON.stringify(st.eventiExtraMeta || {}));
  spSafeSetStorage_(SP_MANAGED_STORE_KEYS_.atlPregaraChecklist, JSON.stringify(st.atlPregaraChecklist || {}));

  spRecordSnapshotNow_(`Ripristinato (${cand.sourceLabel || 'Backup'})`, 'manual');
  spMostraConfermaRipristino_(null);
  spRehydrateAppAfterRestore_();
  spRenderBackupPanel_();
  spSetBackupPanelFeedback_('Dati ripristinati con successo e verificati!', 'ok');
  showGlobalMsg('Backup ripristinato con successo!', 'ok');
  showToast('Ripristino completato!');
}

function spUpdateBackupUiIndicators_() {
  const maeLogged = Boolean(APP_STATE.maestro && APP_STATE.maestro.loggedIn);
  const orgLogged = Boolean(APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn);
  const maeBtn = document.getElementById('btnMaeOpenBackupPanel');
  const orgBtn = document.getElementById('btnOrgOpenBackupPanel');
  if (maeBtn) maeBtn.classList.toggle('hidden', !maeLogged);
  if (orgBtn) orgBtn.classList.toggle('hidden', !orgLogged);

  const headerSecBtn = document.getElementById('btnHeaderSecurity');
  if (headerSecBtn) {
    const badgeEl = document.getElementById('headerRoleBadge');
    const isOspite = !badgeEl || badgeEl.textContent.trim() === 'Ospite';
    const landingEl = document.getElementById('atlLandingView');
    const sec = APP_STATE.activeSection || 'sec-atleta';
    const isLandingVisible = Boolean(landingEl && !landingEl.classList.contains('hidden') && sec === 'sec-atleta');
    const isLoggedProfile =
      sec === 'sec-atleta' ? Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn) :
      sec === 'sec-maestro' ? maeLogged :
      sec === 'sec-organizzatore' ? orgLogged :
      false;
    headerSecBtn.classList.toggle('hidden', !isLoggedProfile || isOspite || isLandingVisible);
  }
}

function spRenderBackupPanel_() {
  spUpdateBackupUiIndicators_();
  const statusEl = document.getElementById('backupStatusMeta');
  const currentStatsEl = document.getElementById('backupCurrentStats');
  const listEl = document.getElementById('backupSnapshotsList');
  if (!listEl) return;

  const currentStores = spCollectCurrentStoresSnapshot_();
  const curSum = spComputeStoresSummary_(currentStores);
  const env = spReadBackupEnvelope_();

  if (statusEl) {
    const latest = env.snapshots[0];
    statusEl.textContent = latest
      ? `● Protezione attiva · Ultimo salvataggio: ${spFormatDateTimeIt_(latest.createdAt)} (${env.snapshots.length}/${SP_MAX_VERSIONED_SNAPSHOTS_} versioni)`
      : '● Protezione attiva · Nessuno snapshot ancora registrato';
  }

  if (currentStatsEl) {
    currentStatsEl.innerHTML = `
      <span class="backup-stat-chip"><svg class="sp-backup-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18"/><path d="M5 10v8"/><path d="M9 10v8"/><path d="M15 10v8"/><path d="M19 10v8"/><path d="M3 20h18"/><path d="M12 4l9 6H3l9-6z"/></svg><strong>${curSum.societa}</strong> Società</span>
      <span class="backup-stat-chip"><svg class="sp-backup-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg><strong>${curSum.atleti}</strong> Atleti</span>
      <span class="backup-stat-chip"><svg class="sp-backup-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg><strong>${curSum.tecnici}</strong> Tecnici</span>
      <span class="backup-stat-chip"><svg class="sp-backup-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M4 10h16"/></svg><strong>${curSum.eventi}</strong> Eventi</span>
      <span class="backup-stat-chip"><svg class="sp-backup-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M9 13.5L8 21l4-2 4 2-1-7.5"/></svg><strong>${curSum.palmares}</strong> Palmares</span>
    `;
  }

  if (!env.snapshots.length) {
    listEl.innerHTML = '<p class="muted" style="margin:0;">Nessuno snapshot recente salvato. Premi "Salva Snapshot Ora" per crearne uno.</p>';
    return;
  }

  listEl.innerHTML = env.snapshots.map((snap, idx) => {
    const s = snap.summary || {};
    const kindLabel = snap.kind === 'manual'
      ? 'Manuale'
      : (snap.kind === 'safety' ? 'Sicurezza' : 'Auto');
    const kindCls = snap.kind === 'manual'
      ? 'is-manual'
      : (snap.kind === 'safety' ? 'is-safety' : 'is-auto');
    return `
      <div class="backup-snap-row${idx === 0 ? ' is-latest' : ''}">
        <div class="backup-snap-info">
          <div class="backup-snap-head">
            <span class="backup-ver-pill">v${Number(snap.version) || (env.snapshots.length - idx)}</span>
            <span class="backup-kind-pill ${kindCls}">${escHtml_(kindLabel)}</span>
            <span class="backup-snap-title">${escHtml_(snap.label || 'Snapshot')}</span>
          </div>
          <div class="backup-snap-meta">
            ${escHtml_(spFormatDateTimeIt_(snap.createdAt))} · ${escHtml_(spFormatBytesShort_(snap.sizeBytes))}
          </div>
          <div class="backup-snap-counts">
            ${Number(s.societa) || 0} soc · ${Number(s.atleti) || 0} atl · ${Number(s.tecnici) || 0} tec · ${Number(s.eventi) || 0} ev · ${Number(s.palmares) || 0} meriti
          </div>
        </div>
        <div class="backup-snap-actions">
          <button type="button" class="btn btn-secondary btn-sm js-backup-restore-snap" data-snap-id="${escHtml_(snap.id)}">Ripristina</button>
        </div>
      </div>
    `;
  }).join('');
}

function apriPannelloBackup_() {
  spFlushPendingAutoSnapshot_();
  ensureInitialBackupSnapshot_();
  spSetBackupPanelFeedback_('', '');
  spMostraConfermaRipristino_(null);
  spRenderBackupPanel_();
  const modal = document.getElementById('backupModal');
  if (modal) modal.classList.add('open');
}

function chiudiPannelloBackup_() {
  spMostraConfermaRipristino_(null);
  const modal = document.getElementById('backupModal');
  if (modal) modal.classList.remove('open');
}

function onImportBackupFileChange_(event) {
  const input = event && event.target ? event.target : null;
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;

  if (file.size > 15 * 1024 * 1024) {
    const msg = 'File troppo grande (oltre 15 MB): seleziona un file di backup JSON valido.';
    spSetBackupPanelFeedback_(msg, 'err');
    showGlobalMsg(msg, 'err');
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onerror = () => {
    const msg = 'Errore durante la lettura del file selezionato.';
    spSetBackupPanelFeedback_(msg, 'err');
    showGlobalMsg(msg, 'err');
    input.value = '';
  };
  reader.onload = (ev) => {
    const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
    const check = spValidaENormalizzaBackupImportato_(text, file.name);
    input.value = '';
    if (!check.ok) {
      spMostraConfermaRipristino_(null);
      spSetBackupPanelFeedback_(check.error, 'err');
      showGlobalMsg(check.error, 'err');
      return;
    }
    spSetBackupPanelFeedback_('File di backup verificato correttamente. Conferma qui sotto per applicare il ripristino.', 'info');
    spMostraConfermaRipristino_(check);
  };
  reader.readAsText(file, 'UTF-8');
}

/* ==========================================================================
   TACCUINO VITTORIE & MERITI SPORTIVI (ATLETA, TECNICO/MAESTRO, SOCIETÀ)
   ========================================================================== */

const SP_PALMARES_SCOPE_CONFIG_ = {
  ATLETA: {
    prefix: 'atl',
    roleTitle: 'Atleta',
    docTitle: 'Curriculum Sportivo & Palmares Atleta',
    emptyText: 'Nessuna vittoria, piazzamento o merito sportivo registrato. Usa "+ Aggiungi voce" per iniziare il tuo palmares.',
    tipi: [
      { code: 'ORO', icon: '', label: '1° Posto / Medaglia d\'Oro', rank: 1, group: 'oro' },
      { code: 'ARGENTO', icon: '', label: '2° Posto / Medaglia d\'Argento', rank: 2, group: 'podio' },
      { code: 'BRONZO', icon: '', label: '3° Posto / Medaglia di Bronzo', rank: 3, group: 'podio' },
      { code: 'TITOLO', icon: '', label: 'Titolo / Campione', rank: 1, group: 'oro' },
      { code: 'PIAZZAMENTO', icon: '', label: 'Piazzamento / Finale', rank: 4, group: 'podio' },
      { code: 'GRADO', icon: '', label: 'Passaggio Grado / Cintura', rank: 5, group: 'merito' },
      { code: 'MERITO', icon: '', label: 'Convocazione / Merito Sportivo', rank: 5, group: 'merito' }
    ]
  },
  TECNICO: {
    prefix: 'tec',
    roleTitle: 'Tecnico / Maestro',
    docTitle: 'Curriculum Tecnico, Qualifiche & Risultati Sportivi',
    emptyText: 'Nessuna qualifica, grado o risultato tecnico registrato. Usa "+ Aggiungi merito" per comporre il tuo curriculum.',
    tipi: [
      { code: 'QUALIFICA', icon: '', label: 'Qualifica / Abilitazione Tecnica', rank: 1, group: 'qualifica' },
      { code: 'GRADO', icon: '', label: 'Grado Dan / Promozione', rank: 2, group: 'qualifica' },
      { code: 'RISULTATO_TECNICO', icon: '', label: 'Risultato Tecnico / Di Squadra', rank: 1, group: 'squadra' },
      { code: 'TITOLO', icon: '', label: 'Titolo / Podio Atleta Seguìto', rank: 2, group: 'squadra' },
      { code: 'INCARICO', icon: '', label: 'Incarico Federale / Docenza / Stage', rank: 3, group: 'merito' },
      { code: 'MERITO', icon: '', label: 'Benemerenza / Merito Sportivo', rank: 3, group: 'merito' }
    ]
  },
  SOCIETA: {
    prefix: 'soc',
    roleTitle: 'Società Sportiva',
    docTitle: 'Palmares Ufficiale & Meriti Sportivi della Società',
    emptyText: 'Nessun trofeo, piazzamento o benemerenza registrata per la società attiva. Usa "+ Aggiungi trofeo / merito".',
    tipi: [
      { code: 'TROFEO_SOC', icon: '', label: '1ª Società Classificata / Trofeo', rank: 1, group: 'trofeo' },
      { code: 'PODIO_SOC', icon: '', label: 'Podio Classifica Società (2ª / 3ª)', rank: 2, group: 'podio' },
      { code: 'TITOLO', icon: '', label: 'Titolo Nazionale / Regionale Club', rank: 1, group: 'trofeo' },
      { code: 'BENEMERENZA', icon: '', label: 'Benemerenza CONI / Federale', rank: 3, group: 'merito' },
      { code: 'EVENTO_CLUB', icon: '', label: 'Manifestazione / Traguardo Storico', rank: 4, group: 'merito' },
      { code: 'MERITO', icon: '', label: 'Merito Sportivo Societario', rank: 4, group: 'merito' }
    ]
  }
};

const _spPalmaresState_ = {
  ATLETA: { items: [], confirmDeleteId: '', editingId: '' },
  TECNICO: { items: [], confirmDeleteId: '', editingId: '' },
  SOCIETA: { items: [], confirmDeleteId: '', editingId: '' },
  previewScope: 'ATLETA'
};

function spGetPalmaresOwnerContext_(scope) {
  const sc = String(scope || '').toUpperCase();
  if (sc === 'ATLETA') {
    const atl = (APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data) ? APP_STATE.atleta.data : null;
    if (!atl) return null;
    const fullName = `${atl.cognome || ''} ${atl.nome || ''}`.trim() || 'Atleta';
    return {
      scope: 'ATLETA',
      ownerId: String(atl.id || '').trim(),
      ownerEmail: String(atl.email || APP_STATE.atleta.email || '').trim().toLowerCase(),
      ownerSocieta: String(atl.societa || '').trim(),
      ownerSocietaId: '',
      ownerLabel: fullName,
      ownerImage: String((APP_STATE && APP_STATE.fotoAtletaBase64) || atl.foto || '').trim(),
      ownerImageIsLogo: false,
      defaultCategoria: [atl.fascia, atl.peso].filter(Boolean).join(' '),
      metaLines: [
        { label: 'Atleta', value: fullName },
        { label: 'Classe & Peso', value: [atl.fascia, atl.peso].filter(Boolean).join(' · ') || 'N/D' },
        { label: 'Cintura / Grado', value: atl.cintura || 'N/D' },
        { label: 'Società', value: atl.societa || 'Individuale / Non specificata' },
        { label: 'Tessera / ID Fed.', value: [atl.tessera, atl.idFederale].filter(Boolean).join(' · ') || (atl.id || 'N/D') },
        { label: 'Nazionalità & Nascita', value: [atl.nazionalita || 'ITA', atl.dataNascita ? spFormatIsoDateIt_(atl.dataNascita) : (atl.anno || '')].filter(Boolean).join(' · ') }
      ]
    };
  }

  if (sc === 'TECNICO') {
    if (!APP_STATE.maestro || !APP_STATE.maestro.loggedIn) return null;
    const prof = APP_STATE.maestro.profile || null;
    const soc = APP_STATE.maestro.societa || (prof && prof.societaCollegata) || null;
    const fullName = prof
      ? (`${prof.nome || ''} ${prof.cognome || ''}`.trim() || 'Tecnico')
      : ((soc && soc.referente) || 'Tecnico SportPass');
    const email = String((prof && prof.email) || APP_STATE.maestro.email || (soc && soc.email) || '').trim().toLowerCase();
    return {
      scope: 'TECNICO',
      ownerId: String((prof && prof.id) || '').trim(),
      ownerEmail: email,
      ownerSocieta: String((soc && soc.nome) || '').trim(),
      ownerSocietaId: String((soc && soc.id) || '').trim(),
      ownerLabel: fullName,
      ownerImage: String((prof && prof.foto) || '').trim(),
      ownerImageIsLogo: false,
      defaultCategoria: [prof && prof.qualifica, prof && prof.cintura].filter(Boolean).join(' · '),
      metaLines: [
        { label: 'Tecnico / Maestro', value: fullName },
        { label: 'Qualifica Tecnica', value: (prof && prof.qualifica) || 'Tecnico Judo' },
        { label: 'Grado / Cintura', value: (prof && prof.cintura) || 'Cintura Nera' },
        { label: 'Società Collegata', value: (soc && soc.nome) ? `${soc.nome}${soc.ruolo ? ' (' + soc.ruolo + ')' : ''}` : 'Profilo Tecnico Individuale' },
        { label: 'Tessera / Codice', value: (prof && prof.tessera) || (prof && prof.id) || 'N/D' },
        { label: 'Email / Riferimento', value: email || 'N/D' }
      ]
    };
  }

  if (sc === 'SOCIETA') {
    const soc = (APP_STATE.maestro && APP_STATE.maestro.loggedIn && APP_STATE.maestro.societa) ? APP_STATE.maestro.societa : null;
    if (!soc || !soc.nome) return null;
    return {
      scope: 'SOCIETA',
      ownerId: String(soc.id || '').trim(),
      ownerSocietaId: String(soc.id || '').trim(),
      ownerSocieta: String(soc.nome || '').trim(),
      ownerEmail: String(soc.email || APP_STATE.maestro.email || '').trim().toLowerCase(),
      ownerLabel: String(soc.nome || '').trim(),
      ownerImage: String(soc.logo || '').trim(),
      ownerImageIsLogo: true,
      defaultCategoria: 'Classifica Generale Società',
      metaLines: [
        { label: 'Denominazione Società', value: soc.nome },
        { label: 'Ente / Federazione', value: [soc.ente || 'FIJLKAM', soc.codAff ? 'Cod. ' + soc.codAff : ''].filter(Boolean).join(' · ') },
        { label: 'Referente / Dir. Tecnico', value: soc.referente || (APP_STATE.maestro.profile ? `${APP_STATE.maestro.profile.nome || ''} ${APP_STATE.maestro.profile.cognome || ''}`.trim() : 'N/D') },
        { label: 'Città / Sede', value: soc.citta || 'N/D' },
        { label: 'Contatti', value: [soc.email, soc.contatto].filter(Boolean).join(' · ') || 'N/D' }
      ]
    };
  }

  return null;
}

function spFormatIsoDateIt_(isoDate) {
  const s = String(isoDate || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

function spGetTipoMeritoMeta_(scope, code) {
  const cfg = SP_PALMARES_SCOPE_CONFIG_[scope] || SP_PALMARES_SCOPE_CONFIG_.ATLETA;
  const norm = String(code || '').trim().toUpperCase();
  const found = cfg.tipi.find((t) => t.code === norm);
  if (found) return found;
  return { code: norm || 'MERITO', icon: '🏅', label: norm || 'Merito Sportivo', rank: 5, group: 'merito' };
}

function spPopolaSelectTipiPalmares_(scope) {
  const cfg = SP_PALMARES_SCOPE_CONFIG_[scope];
  if (!cfg) return;
  const sel = document.getElementById(`${cfg.prefix}PalmTipo`);
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = cfg.tipi
    .map((t) => `<option value="${escHtml_(t.code)}">${escHtml_(t.icon ? `${t.icon} ${t.label}` : t.label)}</option>`)
    .join('');
  if (prev && cfg.tipi.some((t) => t.code === prev)) {
    sel.value = prev;
  }
}

function spOrdinaVociPalmares_(items, sortMode, scope) {
  const mode = String(sortMode || 'RECENTI').toUpperCase();
  const list = Array.isArray(items) ? items.slice() : [];
  const getSortDateKey = (x) => {
    if (x.data && /^\d{4}-\d{2}-\d{2}$/.test(x.data)) return x.data;
    const y = /^\d{4}$/.test(String(x.anno || '')) ? x.anno : '0000';
    return `${y}-00-00`;
  };
  return list.sort((a, b) => {
    if (mode === 'RILEVANZA') {
      const ra = spGetTipoMeritoMeta_(scope, a.tipoMerito).rank;
      const rb = spGetTipoMeritoMeta_(scope, b.tipoMerito).rank;
      if (ra !== rb) return ra - rb;
    }
    const ka = getSortDateKey(a);
    const kb = getSortDateKey(b);
    if (ka !== kb) {
      return mode === 'MENO_RECENTI' ? ka.localeCompare(kb) : kb.localeCompare(ka);
    }
    const ca = String(a.createdAt || '');
    const cb = String(b.createdAt || '');
    return mode === 'MENO_RECENTI' ? ca.localeCompare(cb) : cb.localeCompare(ca);
  });
}

function spGetPalmaresStatIconSvg_(iconKey) {
  const attrs = 'class="palmares-stat-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  if (iconKey === 'trophy') {
    return `<svg ${attrs}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;
  }
  if (iconKey === 'medal') {
    return `<svg ${attrs}><path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><circle cx="12" cy="17" r="5"/></svg>`;
  }
  if (iconKey === 'award') {
    return `<svg ${attrs}><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`;
  }
  if (iconKey === 'cap') {
    return `<svg ${attrs}><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`;
  }
  return `<svg ${attrs}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
}

function spCalcolaStatistichePalmares_(scope, items) {
  const list = Array.isArray(items) ? items : [];
  if (scope === 'ATLETA') {
    let oriTitoli = 0;
    let podi = 0;
    let meriti = 0;
    list.forEach((x) => {
      const g = spGetTipoMeritoMeta_(scope, x.tipoMerito).group;
      if (g === 'oro') { oriTitoli++; podi++; }
      else if (g === 'podio') podi++;
      else meriti++;
    });
    return [
      { iconKey: 'medal', label: 'Ori / Titoli', val: oriTitoli },
      { iconKey: 'award', label: 'Podi & Finali', val: podi },
      { iconKey: 'star', label: 'Gradi & Meriti', val: meriti }
    ];
  }
  if (scope === 'TECNICO') {
    let qual = 0;
    let ris = 0;
    let mer = 0;
    list.forEach((x) => {
      const g = spGetTipoMeritoMeta_(scope, x.tipoMerito).group;
      if (g === 'qualifica') qual++;
      else if (g === 'squadra') ris++;
      else mer++;
    });
    return [
      { iconKey: 'cap', label: 'Qualifiche & Dan', val: qual },
      { iconKey: 'trophy', label: 'Risultati Tecnici', val: ris },
      { iconKey: 'star', label: 'Incarichi & Meriti', val: mer }
    ];
  }
  let trofei = 0;
  let podiSoc = 0;
  let benem = 0;
  list.forEach((x) => {
    const g = spGetTipoMeritoMeta_(scope, x.tipoMerito).group;
    if (g === 'trofeo') trofei++;
    else if (g === 'podio') podiSoc++;
    else benem++;
  });
  return [
    { iconKey: 'trophy', label: 'Trofei & Titoli', val: trofei },
    { iconKey: 'medal', label: 'Podi Società', val: podiSoc },
    { iconKey: 'star', label: 'Benemerenze', val: benem }
  ];
}

function spCaricaPalmaresScope_(scope) {
  const sc = String(scope || '').toUpperCase();
  const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
  if (!cfg) return Promise.resolve([]);
  const ctx = spGetPalmaresOwnerContext_(sc);
  if (!ctx) {
    _spPalmaresState_[sc].items = [];
    spRenderPalmaresScope_(sc);
    return Promise.resolve([]);
  }
  if (typeof callServer !== 'function') return Promise.resolve([]);
  return callServer('apiGetPalmares', {
    scope: sc,
    ownerId: ctx.ownerId,
    ownerEmail: ctx.ownerEmail,
    ownerSocietaId: ctx.ownerSocietaId,
    ownerSocieta: ctx.ownerSocieta
  })
    .then((res) => {
      _spPalmaresState_[sc].items = Array.isArray(res && res.items) ? res.items : [];
      spRenderPalmaresScope_(sc);
      return _spPalmaresState_[sc].items;
    })
    .catch(() => {
      spRenderPalmaresScope_(sc);
      return _spPalmaresState_[sc].items;
    });
}

function spRefreshAllVisiblePalmares_() {
  if (APP_STATE.atleta && APP_STATE.atleta.loggedIn) spCaricaPalmaresScope_('ATLETA');
  if (APP_STATE.maestro && APP_STATE.maestro.loggedIn) {
    spCaricaPalmaresScope_('TECNICO');
    if (APP_STATE.maestro.societa) spCaricaPalmaresScope_('SOCIETA');
    else spRenderPalmaresScope_('SOCIETA');
  }
}

function spToggleFormPalmares_(scope, forceOpen, editEntry) {
  const sc = String(scope || '').toUpperCase();
  const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
  if (!cfg) return;
  const p = cfg.prefix;
  const wrap = document.getElementById(`${p}PalmaresFormWrap`);
  const toggleBtn = document.getElementById(`btn${p.charAt(0).toUpperCase() + p.slice(1)}TogglePalmaresForm`);
  if (!wrap) return;

  spPopolaSelectTipiPalmares_(sc);
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : wrap.classList.contains('hidden');
  wrap.classList.toggle('hidden', !willOpen);
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

  const annoEl = document.getElementById(`${p}PalmAnno`);
  const dataEl = document.getElementById(`${p}PalmData`);
  const tipoEl = document.getElementById(`${p}PalmTipo`);
  const titEl = document.getElementById(`${p}PalmTitolo`);
  const catEl = document.getElementById(`${p}PalmCategoria`);
  const risEl = document.getElementById(`${p}PalmRisultato`);
  const noteEl = document.getElementById(`${p}PalmNote`);
  const saveBtn = document.getElementById(`btn${p.charAt(0).toUpperCase() + p.slice(1)}SalvaPalmares`);

  if (!willOpen) {
    _spPalmaresState_[sc].editingId = '';
    if (saveBtn) saveBtn.textContent = 'Salva';
    return;
  }

  if (editEntry && editEntry.id) {
    _spPalmaresState_[sc].editingId = editEntry.id;
    if (tipoEl) tipoEl.value = editEntry.tipoMerito || cfg.tipi[0].code;
    if (annoEl) annoEl.value = editEntry.anno || String(new Date().getFullYear());
    if (dataEl) dataEl.value = editEntry.data || '';
    if (titEl) titEl.value = editEntry.titolo || '';
    if (catEl) catEl.value = editEntry.categoria || '';
    if (risEl) risEl.value = editEntry.risultato || '';
    if (noteEl) noteEl.value = editEntry.note || '';
    if (saveBtn) saveBtn.textContent = 'Aggiorna Voce';
  } else {
    _spPalmaresState_[sc].editingId = '';
    const ctx = spGetPalmaresOwnerContext_(sc);
    if (tipoEl) tipoEl.value = cfg.tipi[0].code;
    if (annoEl) annoEl.value = String(new Date().getFullYear());
    if (dataEl) dataEl.value = '';
    if (titEl) titEl.value = '';
    if (catEl) catEl.value = (ctx && ctx.defaultCategoria) || '';
    if (risEl) risEl.value = '';
    if (noteEl) noteEl.value = '';
    if (saveBtn) saveBtn.textContent = 'Salva';
  }

  if (titEl) titEl.focus();
}

function spSalvaVocePalmaresForm_(scope, event) {
  if (event) event.preventDefault();
  const sc = String(scope || '').toUpperCase();
  const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
  if (!cfg) return;
  const ctx = spGetPalmaresOwnerContext_(sc);
  if (!ctx) {
    showGlobalMsg('Accedi prima al profilo o collega una società per salvare.', 'warn');
    return;
  }

  const p = cfg.prefix;
  const val = (suffix) => (document.getElementById(`${p}${suffix}`)?.value || '').trim();
  const tipoMerito = val('PalmTipo') || cfg.tipi[0].code;
  const rawData = val('PalmData');
  let anno = val('PalmAnno');
  if (!/^\d{4}$/.test(anno)) {
    anno = /^\d{4}-\d{2}-\d{2}$/.test(rawData) ? rawData.slice(0, 4) : String(new Date().getFullYear());
  }
  const annoNum = parseInt(anno, 10);
  if (isNaN(annoNum) || annoNum < 1945 || annoNum > 2100) {
    showGlobalMsg('Inserisci un anno valido (es. ' + new Date().getFullYear() + ').', 'warn');
    return;
  }

  const titolo = val('PalmTitolo');
  if (!titolo) {
    showGlobalMsg('Inserisci il titolo dell\'evento, gara, qualifica o merito.', 'warn');
    document.getElementById(`${p}PalmTitolo`)?.focus();
    return;
  }

  const metaTipo = spGetTipoMeritoMeta_(sc, tipoMerito);
  const categoria = val('PalmCategoria');
  const risultato = val('PalmRisultato') || metaTipo.label;
  const note = val('PalmNote');
  const editingId = _spPalmaresState_[sc].editingId || '';

  const saveBtn = document.getElementById(`btn${p.charAt(0).toUpperCase() + p.slice(1)}SalvaPalmares`);
  setBtnBusy(saveBtn, true, 'Salvataggio...');

  callServer('apiSalvaVocePalmares', {
    id: editingId || undefined,
    scope: sc,
    ownerId: ctx.ownerId,
    ownerEmail: ctx.ownerEmail,
    ownerSocietaId: ctx.ownerSocietaId,
    ownerSocieta: ctx.ownerSocieta,
    ownerLabel: ctx.ownerLabel,
    tipoMerito,
    anno: String(annoNum),
    data: rawData,
    titolo,
    categoria,
    risultato,
    note
  })
    .then((res) => {
      _spPalmaresState_[sc].items = Array.isArray(res && res.items) ? res.items : _spPalmaresState_[sc].items;
      _spPalmaresState_[sc].editingId = '';
      _spPalmaresState_[sc].confirmDeleteId = '';
      spToggleFormPalmares_(sc, false);
      spRenderPalmaresScope_(sc);
      showToast(editingId ? 'Voce aggiornata nel Palmares!' : 'Voce aggiunta al Palmares!');
    })
    .catch((err) => {
      showGlobalMsg((err && err.message) || 'Errore salvataggio voce Palmares.', 'err');
    })
    .finally(() => {
      setBtnBusy(saveBtn, false);
    });
}

function spEliminaVocePalmaresConfermata_(scope, entryId) {
  const sc = String(scope || '').toUpperCase();
  const targetId = String(entryId || '').trim();
  if (!targetId) return;
  const ctx = spGetPalmaresOwnerContext_(sc);

  callServer('apiEliminaVocePalmares', {
    id: targetId,
    scope: sc,
    ownerId: ctx ? ctx.ownerId : '',
    ownerEmail: ctx ? ctx.ownerEmail : '',
    ownerSocietaId: ctx ? ctx.ownerSocietaId : '',
    ownerSocieta: ctx ? ctx.ownerSocieta : ''
  })
    .then((res) => {
      _spPalmaresState_[sc].confirmDeleteId = '';
      if (Array.isArray(res && res.items)) {
        _spPalmaresState_[sc].items = res.items;
      } else {
        _spPalmaresState_[sc].items = (_spPalmaresState_[sc].items || []).filter((x) => String(x.id || '') !== targetId);
      }
      spRenderPalmaresScope_(sc);
      showToast('Voce rimossa.');
    })
    .catch((err) => {
      showGlobalMsg((err && err.message) || 'Errore rimozione voce.', 'err');
    });
}

function spRenderPalmaresScope_(scope) {
  const sc = String(scope || '').toUpperCase();
  const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
  if (!cfg) return;
  const p = cfg.prefix;

  spPopolaSelectTipiPalmares_(sc);

  const countBadge = document.getElementById(`${p}PalmaresCountBadge`);
  const statsRow = document.getElementById(`${p}PalmaresStatsRow`);
  const listEl = document.getElementById(`${p}PalmaresList`);
  const sortEl = document.getElementById(`${p}PalmaresSort`);
  if (!listEl) return;

  if (sc === 'SOCIETA') {
    const clubNameEl = document.getElementById('socPalmaresClubName');
    const soc = APP_STATE.maestro && APP_STATE.maestro.societa;
    if (clubNameEl) {
      clubNameEl.textContent = (soc && soc.nome) ? `Palmares Ufficiale ${soc.nome}` : 'Palmares Ufficiale Società';
    }
  }
  if (sc === 'TECNICO') {
    const goSocBtn = document.getElementById('btnTecGoSocPalmares');
    const hasSoc = Boolean(APP_STATE.maestro && APP_STATE.maestro.societa && APP_STATE.maestro.societa.nome);
    if (goSocBtn) goSocBtn.classList.toggle('hidden', !hasSoc);
  }

  const rawItems = _spPalmaresState_[sc].items || [];
  const sortMode = sortEl ? sortEl.value : 'RECENTI';
  const sorted = spOrdinaVociPalmares_(rawItems, sortMode, sc);

  if (countBadge) {
    countBadge.textContent = sorted.length === 1 ? '1 voce' : `${sorted.length} voci`;
  }

  if (statsRow) {
    const stats = spCalcolaStatistichePalmares_(sc, sorted);
    statsRow.innerHTML = stats.map((st) => `
      <div class="palmares-stat-tile">
        <span class="palmares-stat-val">${spGetPalmaresStatIconSvg_(st.iconKey)}<span>${Number(st.val) || 0}</span></span>
        <span class="palmares-stat-lbl">${escHtml_(st.label)}</span>
      </div>
    `).join('');
  }

  if (!sorted.length) {
    listEl.innerHTML = `<div class="palmares-empty-box">${escHtml_(cfg.emptyText)}</div>`;
    return;
  }

  const pendingDelId = _spPalmaresState_[sc].confirmDeleteId || '';
  listEl.innerHTML = sorted.map((item) => {
    const metaTipo = spGetTipoMeritoMeta_(sc, item.tipoMerito);
    const dateLabel = item.data ? spFormatIsoDateIt_(item.data) : (item.anno || '');
    const isConfirmingDel = pendingDelId === item.id;
    const groupToIcon = { oro: 'medal', podio: 'award', qualifica: 'cap', squadra: 'trophy', trofeo: 'trophy' };
    const iconKey = groupToIcon[metaTipo.group] || 'star';
    return `
      <div class="palmares-entry-card group-${escHtml_(metaTipo.group)}">
        <div class="palmares-entry-top">
          <div class="palmares-medal-ico" aria-hidden="true">${spGetPalmaresStatIconSvg_(iconKey)}</div>
          <div class="palmares-entry-body">
            <div class="palmares-entry-meta-top">
              <span class="palmares-year-pill">${escHtml_(dateLabel)}</span>
              ${item.categoria ? `<span class="palmares-cat-pill">${escHtml_(item.categoria)}</span>` : ''}
            </div>
            <div class="palmares-entry-title">${escHtml_(item.titolo)}</div>
            <div class="palmares-entry-result">${escHtml_(item.risultato || metaTipo.label)}</div>
            ${item.note ? `<div class="palmares-entry-note">${escHtml_(item.note)}</div>` : ''}
          </div>
          <div class="palmares-entry-actions">
            <button type="button" class="palmares-icon-btn js-palm-edit" data-scope="${sc}" data-id="${escHtml_(item.id)}" title="Modifica voce" aria-label="Modifica ${escHtml_(item.titolo)}">✎</button>
            <button type="button" class="palmares-icon-btn is-del js-palm-ask-del" data-scope="${sc}" data-id="${escHtml_(item.id)}" title="Rimuovi voce" aria-label="Rimuovi ${escHtml_(item.titolo)}">✕</button>
          </div>
        </div>
        ${isConfirmingDel ? `
          <div class="palmares-del-confirm-bar" role="alert">
            <span>Confermi la rimozione di questa voce?</span>
            <div class="palmares-del-confirm-btns">
              <button type="button" class="btn btn-danger btn-sm js-palm-confirm-del" data-scope="${sc}" data-id="${escHtml_(item.id)}">Sì, rimuovi</button>
              <button type="button" class="btn btn-secondary btn-sm js-palm-cancel-del" data-scope="${sc}">Annulla</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function spBuildRiepilogoPalmaresData_(scope) {
  const sc = String(scope || '').toUpperCase();
  const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
  const ctx = spGetPalmaresOwnerContext_(sc);
  if (!cfg || !ctx) return null;
  const sortEl = document.getElementById(`${cfg.prefix}PalmaresSort`);
  const sorted = spOrdinaVociPalmares_(_spPalmaresState_[sc].items || [], sortEl ? sortEl.value : 'RECENTI', sc);
  const stats = spCalcolaStatistichePalmares_(sc, sorted);
  return { cfg, ctx, sorted, stats, generatedAt: new Date().toISOString() };
}

function spGeneraTestoRiepilogoPalmares_(scope) {
  const bundle = spBuildRiepilogoPalmaresData_(scope);
  if (!bundle) return '';
  const { cfg, ctx, sorted, stats, generatedAt } = bundle;
  const lines = [
    '====================================================================',
    `SPORTPASS · JUDO — ${cfg.docTitle.toUpperCase()}`,
    `Generato il: ${spFormatDateTimeIt_(generatedAt)}`,
    '====================================================================',
    '',
    'DATI PROFILO / INTESTAZIONE:'
  ];
  ctx.metaLines.forEach((m) => {
    lines.push(`- ${m.label}: ${m.value}`);
  });
  lines.push('');
  lines.push('RIEPILOGO SINTETICO:');
  lines.push(`- Totale voci registrate: ${sorted.length}`);
  stats.forEach((s) => {
    lines.push(`- ${s.label}: ${s.val}`);
  });
  lines.push('');
  lines.push('ELENCO ORDINATO VITTORIE, TITOLI & MERITI SPORTIVI:');
  if (!sorted.length) {
    lines.push('(Nessuna voce registrata al momento)');
  } else {
    sorted.forEach((item, idx) => {
      const metaTipo = spGetTipoMeritoMeta_(scope, item.tipoMerito);
      const dt = item.data ? spFormatIsoDateIt_(item.data) : (item.anno || 'N/D');
      lines.push(`${idx + 1}. [${dt}] ${item.titolo}`);
      lines.push(`   Risultato/Merito: ${metaTipo.icon} ${item.risultato || metaTipo.label}${item.categoria ? ' | Cat./Ruolo: ' + item.categoria : ''}`);
      if (item.note) lines.push(`   Note: ${item.note}`);
    });
  }
  lines.push('');
  lines.push('Documento generato da SportPass - Judo');
  return lines.join('\r\n');
}

function spGeneraHtmlRiepilogoPalmares_(scope, forStandaloneFile) {
  const bundle = spBuildRiepilogoPalmaresData_(scope);
  if (!bundle) return '';
  const { cfg, ctx, sorted, stats, generatedAt } = bundle;
  const sc = String(scope || '').toUpperCase();

  const metaGridHtml = ctx.metaLines.map((m) => `
    <div class="cv-eu-meta-row">
      <span class="cv-eu-meta-lbl">${escHtml_(m.label)}</span>
      <span class="cv-eu-meta-val">${escHtml_(m.value)}</span>
    </div>
  `).join('');

  const mediaHtml = ctx.ownerImage
    ? `<div class="cv-eu-photo-box${ctx.ownerImageIsLogo ? ' is-logo' : ''}">
         <img src="${ctx.ownerImage}" alt="${escHtml_(ctx.ownerLabel)}">
       </div>`
    : '';

  const isQualificaActivity = (item) => {
    const code = String(item && item.tipoMerito || '').toUpperCase();
    if (sc === 'ATLETA') return code === 'GRADO' || code === 'MERITO';
    if (sc === 'TECNICO') return code === 'QUALIFICA' || code === 'GRADO' || code === 'INCARICO' || code === 'MERITO';
    return code === 'BENEMERENZA' || code === 'EVENTO_CLUB' || code === 'MERITO';
  };

  const resultsItems = sorted.filter((item) => !isQualificaActivity(item));
  const qualifItems = sorted.filter((item) => isQualificaActivity(item));

  const renderSectionBlock = (title, items) => {
    if (!items.length) return '';
    const rows = items.map((item) => {
      const metaTipo = spGetTipoMeritoMeta_(scope, item.tipoMerito);
      const dt = item.data ? spFormatIsoDateIt_(item.data) : (item.anno || '—');
      const resLabel = item.risultato || metaTipo.label;
      return `
        <div class="cv-eu-entry">
          <div class="cv-eu-entry-date">${escHtml_(dt)}</div>
          <div class="cv-eu-entry-body">
            <div class="cv-eu-entry-head">
              <strong class="cv-eu-entry-title">${escHtml_(item.titolo)}</strong>
              <span class="cv-eu-entry-res">${escHtml_(resLabel)}</span>
            </div>
            ${item.categoria ? `<div class="cv-eu-entry-cat">${escHtml_(item.categoria)}</div>` : ''}
            ${item.note ? `<div class="cv-eu-entry-note">${escHtml_(item.note)}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
    return `
      <section class="cv-eu-section">
        <h2 class="cv-eu-sec-title">${escHtml_(title)}</h2>
        <div class="cv-eu-entries">${rows}</div>
      </section>
    `;
  };

  const orderedBlocksHtml = sc === 'TECNICO'
    ? [
        renderSectionBlock('Qualifiche, Gradi e Attività Tecniche', qualifItems),
        renderSectionBlock('Risultati Sportivi e Palmares', resultsItems)
      ].join('')
    : [
        renderSectionBlock('Risultati Sportivi e Palmares', resultsItems),
        renderSectionBlock('Qualifiche, Gradi e Informazioni Generali', qualifItems)
      ].join('');

  const emptyBlockHtml = !sorted.length
    ? '<section class="cv-eu-section"><p class="cv-eu-empty">Nessuna voce registrata nel curriculum o palmares.</p></section>'
    : '';

  const summaryStripHtml = stats.length
    ? `<div class="cv-eu-summary">
         <span><strong>Totale voci:</strong> ${sorted.length}</span>
         ${stats.map((st) => `<span><strong>${escHtml_(st.label)}:</strong> ${Number(st.val) || 0}</span>`).join('')}
       </div>`
    : '';

  const bodyInner = `
    <div class="cv-doc-sheet cv-eu-sheet">
      <header class="cv-eu-header">
        <div class="cv-eu-header-main">
          <div class="cv-eu-kicker">CURRICULUM VITAE SPORTIVO · ${escHtml_(cfg.roleTitle.toUpperCase())}</div>
          <h1 class="cv-eu-h1">${escHtml_(ctx.ownerLabel)}</h1>
          <div class="cv-eu-sub">${escHtml_(cfg.docTitle)}</div>
          <div class="cv-eu-meta-list">${metaGridHtml}</div>
        </div>
        ${mediaHtml ? `<div class="cv-eu-header-side">${mediaHtml}</div>` : ''}
      </header>
      ${summaryStripHtml}
      ${orderedBlocksHtml || emptyBlockHtml}
      <footer class="cv-doc-footer">
        <span>Documento ufficiale SportPass · Judo</span>
        <span>Aggiornato il ${escHtml_(spFormatDateTimeIt_(generatedAt))}</span>
      </footer>
    </div>
  `;

  if (!forStandaloneFile) return bodyInner;

  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml_(cfg.docTitle)} - ${escHtml_(ctx.ownerLabel)}</title>
  <style>
    @page{size:A4;margin:14mm 16mm}
    *{box-sizing:border-box}
    body{margin:0;padding:24px 16px;font-family:"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#F1F5F9;color:#0F172A;line-height:1.45;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .cv-print-bar{max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;background:#0F172A;color:#FFF;padding:10px 16px;border-radius:8px;font-size:13px}
    .cv-print-btn{background:#FFF;color:#0F172A;border:none;border-radius:6px;padding:7px 14px;font-weight:700;cursor:pointer;font-size:13px}
    .cv-eu-sheet{max-width:820px;margin:0 auto;background:#FFF;border:1px solid #CBD5E1;padding:28px 32px}
    .cv-eu-header{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;border-bottom:2px solid #0F172A;padding-bottom:16px;margin-bottom:14px}
    .cv-eu-header-main{flex:1;min-width:0}
    .cv-eu-header-side{flex-shrink:0}
    .cv-eu-kicker{font-size:10.5px;font-weight:700;letter-spacing:0.12em;color:#475569;text-transform:uppercase}
    .cv-eu-h1{margin:4px 0 2px;font-size:24px;font-weight:800;color:#0F172A;letter-spacing:-0.01em}
    .cv-eu-sub{font-size:13px;color:#334155;font-weight:600;margin-bottom:12px}
    .cv-eu-meta-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 18px}
    .cv-eu-meta-row{display:flex;flex-direction:column;border-left:2px solid #CBD5E1;padding-left:8px}
    .cv-eu-meta-lbl{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748B}
    .cv-eu-meta-val{font-size:12.5px;font-weight:600;color:#0F172A;word-break:break-word}
    .cv-eu-photo-box{width:96px;height:116px;border:1px solid #CBD5E1;background:#F8FAFC;overflow:hidden;display:flex;align-items:center;justify-content:center}
    .cv-eu-photo-box img{width:100%;height:100%;object-fit:cover;display:block}
    .cv-eu-photo-box.is-logo{width:104px;height:104px;padding:6px;background:#FFF}
    .cv-eu-photo-box.is-logo img{object-fit:contain}
    .cv-eu-summary{display:flex;flex-wrap:wrap;gap:8px 18px;padding:8px 12px;background:#F8FAFC;border:1px solid #E2E8F0;font-size:12px;color:#334155;margin-bottom:18px}
    .cv-eu-section{margin-bottom:18px;break-inside:avoid-page}
    .cv-eu-sec-title{margin:0 0 10px;padding-bottom:4px;border-bottom:1px solid #94A3B8;font-size:12.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#0F172A}
    .cv-eu-entries{display:flex;flex-direction:column;gap:8px}
    .cv-eu-entry{display:grid;grid-template-columns:108px 1fr;gap:14px;padding:7px 0;border-bottom:1px solid #E2E8F0;break-inside:avoid}
    .cv-eu-entry:last-child{border-bottom:none}
    .cv-eu-entry-date{font-size:12px;font-weight:700;color:#334155;white-space:nowrap}
    .cv-eu-entry-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}
    .cv-eu-entry-title{font-size:13px;font-weight:700;color:#0F172A}
    .cv-eu-entry-res{font-size:12px;font-weight:700;color:#1E293B}
    .cv-eu-entry-cat{font-size:11.5px;color:#475569;margin-top:2px}
    .cv-eu-entry-note{font-size:11.5px;color:#64748B;margin-top:2px}
    .cv-eu-empty{font-size:12.5px;color:#64748B;margin:8px 0}
    .cv-doc-footer{margin-top:22px;padding-top:10px;border-top:1px solid #CBD5E1;display:flex;justify-content:space-between;font-size:11px;color:#64748B}
    @media print{body{background:#FFF;padding:0}.cv-print-bar{display:none!important}.cv-eu-sheet{border:none;padding:0;max-width:100%}}
  </style>
</head>
<body>
  <div class="cv-print-bar">
    <span><strong>SportPass · Judo</strong> — Documento pronto per salvataggio PDF</span>
    <button type="button" class="cv-print-btn" onclick="window.print()">Scarica PDF</button>
  </div>
  ${bodyInner}
</body>
</html>`;
}

function spScaricaRiepilogoPalmares_(scope, format) {
  const sc = String(scope || '').toUpperCase();
  const ctx = spGetPalmaresOwnerContext_(sc);
  if (!ctx) {
    showGlobalMsg('Profilo o società non attiva per esportare il riepilogo.', 'warn');
    return;
  }
  const slug = String(ctx.ownerLabel || sc)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || sc;
  const datePart = new Date().toISOString().slice(0, 10);

  if (format === 'txt') {
    const txt = spGeneraTestoRiepilogoPalmares_(sc);
    if (spTriggerBlobDownload_(txt, 'text/plain;charset=utf-8', `Palmares_${slug}_${datePart}.txt`)) {
      showToast('Riepilogo TXT scaricato!');
    }
    return;
  }

  const html = spGeneraHtmlRiepilogoPalmares_(sc, true);
  if (spTriggerBlobDownload_(html, 'text/html;charset=utf-8', `Curriculum_Palmares_${slug}_${datePart}.html`)) {
    showToast('Curriculum & Palmares scaricato!');
  }
}

function spApriAnteprimaPalmaresModal_(scope) {
  const sc = String(scope || '').toUpperCase();
  const htmlInner = spGeneraHtmlRiepilogoPalmares_(sc, false);
  if (!htmlInner) {
    showGlobalMsg('Accedi prima al profilo o seleziona una società.', 'warn');
    return;
  }
  _spPalmaresState_.previewScope = sc;
  const container = document.getElementById('palmaresPreviewBody');
  const modal = document.getElementById('palmaresPreviewModal');
  if (container) container.innerHTML = htmlInner;
  if (modal) modal.classList.add('open');
}

function spStampaRiepilogoPalmaresCorrente_() {
  const sc = _spPalmaresState_.previewScope || 'ATLETA';
  const fullHtml = spGeneraHtmlRiepilogoPalmares_(sc, true);
  if (!fullHtml) return;

  try {
    let iframe = document.getElementById('spHiddenPrintFrame');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'spHiddenPrintFrame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);
    }
    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(fullHtml);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (e) {
        window.print();
      }
    }, 220);
  } catch (e) {
    spScaricaRiepilogoPalmares_(sc, 'html');
  }
}

let _spActiveSubsectionState = null;

function spCloseSubsectionModal_(opts) {
  const modal = document.getElementById('spSubsectionModal');
  const body = document.getElementById('spSubsectionModalBody');
  const options = opts || {};
  if (_spActiveSubsectionState) {
    const { el, placeholder, onClose } = _spActiveSubsectionState;
    _spActiveSubsectionState = null;
    if (el) {
      el.classList.add('hidden');
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.insertBefore(el, placeholder);
        placeholder.parentNode.removeChild(placeholder);
      }
    }
    if (typeof onClose === 'function' && !options.skipOnClose) {
      try { onClose(); } catch (_) {}
    }
  }
  if (body) body.innerHTML = '';
  if (modal) modal.classList.remove('open');
  document.body.classList.remove('sp-modal-open');
}

function spOpenSubsectionModal_(elOrId, title, options) {
  const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
  const modal = document.getElementById('spSubsectionModal');
  const body = document.getElementById('spSubsectionModalBody');
  const titleEl = document.getElementById('spSubsectionModalTitle');
  if (!el || !modal || !body) return false;

  document.querySelectorAll('.modal-backdrop.open, .modal-backdrop.active').forEach((m) => {
    if (m !== modal) m.classList.remove('open', 'active');
  });

  if (_spActiveSubsectionState) {
    if (_spActiveSubsectionState.el === el) {
      if (titleEl) titleEl.textContent = String(title || 'Dettagli');
      return true;
    }
    spCloseSubsectionModal_();
  }

  const opts = options || {};
  const placeholder = document.createComment('sp-modal-placeholder');
  if (el.parentNode) {
    el.parentNode.insertBefore(placeholder, el);
  }

  el.classList.remove('hidden');
  body.innerHTML = '';
  body.appendChild(el);
  body.scrollTop = 0;

  if (titleEl) titleEl.textContent = String(title || 'Dettagli');

  _spActiveSubsectionState = {
    el,
    placeholder,
    onClose: typeof opts.onClose === 'function' ? opts.onClose : null
  };

  modal.classList.add('open');
  document.body.classList.add('sp-modal-open');
  return true;
}

function initBackupAndPalmaresListeners_() {
  if (_spBackupListenersBound_) return;
  _spBackupListenersBound_ = true;

  // Pannello Backup & Ripristino
  document.getElementById('btnHeaderSecurity')?.addEventListener('click', apriPannelloBackup_);
  document.getElementById('btnMaeOpenBackupPanel')?.addEventListener('click', apriPannelloBackup_);
  document.getElementById('btnOrgOpenBackupPanel')?.addEventListener('click', apriPannelloBackup_);
  document.getElementById('btnCloseBackupModal')?.addEventListener('click', chiudiPannelloBackup_);
  document.getElementById('backupModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'backupModal') chiudiPannelloBackup_();
  });

  document.getElementById('btnBackupSnapNow')?.addEventListener('click', () => {
    spFlushPendingAutoSnapshot_();
    const snap = spRecordSnapshotNow_('Snapshot manuale utente', 'manual');
    spRenderBackupPanel_();
    if (snap) {
      spSetBackupPanelFeedback_(`Snapshot v${snap.version} salvato correttamente.`, 'ok');
      showToast(`Snapshot v${snap.version} creato!`);
    }
  });

  document.getElementById('btnExportFullBackupJson')?.addEventListener('click', spEsportaBackupJsonCompleto_);
  document.getElementById('btnTriggerImportBackupJson')?.addEventListener('click', () => {
    document.getElementById('backupJsonFileInput')?.click();
  });
  document.getElementById('backupJsonFileInput')?.addEventListener('change', onImportBackupFileChange_);

  document.getElementById('backupSnapshotsList')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-backup-restore-snap');
    if (!btn) return;
    const snapId = btn.dataset.snapId || '';
    const env = spReadBackupEnvelope_();
    const found = env.snapshots.find((s) => s.id === snapId);
    if (!found) {
      spSetBackupPanelFeedback_('Snapshot non trovato.', 'err');
      return;
    }
    spSetBackupPanelFeedback_('', '');
    spMostraConfermaRipristino_({
      ok: true,
      sourceType: 'snapshot',
      sourceLabel: `Snapshot v${found.version} · ${found.label || 'Versione salvata'}`,
      createdAt: found.createdAt,
      warning: found.mediaCompacted ? 'Nota: in questa versione meno recente le foto pesanti sono state compattate per risparmiare spazio.' : '',
      summary: found.summary || spComputeStoresSummary_(found.stores),
      stores: found.stores
    });
  });

  document.getElementById('btnConfirmBackupRestore')?.addEventListener('click', spApplicaRipristinoConfermato_);
  document.getElementById('btnCancelBackupRestore')?.addEventListener('click', () => spMostraConfermaRipristino_(null));

  window.addEventListener('beforeunload', spFlushPendingAutoSnapshot_);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') spFlushPendingAutoSnapshot_();
  });

  // Listener per tutti e 3 gli ambiti del Taccuino Vittorie & Meriti Sportivi
  ['ATLETA', 'TECNICO', 'SOCIETA'].forEach((sc) => {
    const cfg = SP_PALMARES_SCOPE_CONFIG_[sc];
    const p = cfg.prefix;
    const cap = p.charAt(0).toUpperCase() + p.slice(1);

    spPopolaSelectTipiPalmares_(sc);

    document.getElementById(`btn${cap}TogglePalmaresForm`)?.addEventListener('click', () => {
      spToggleFormPalmares_(sc);
    });
    document.getElementById(`btn${cap}AnnullaPalmares`)?.addEventListener('click', () => {
      spToggleFormPalmares_(sc, false);
    });
    document.getElementById(`${p}PalmaresForm`)?.addEventListener('submit', (e) => {
      spSalvaVocePalmaresForm_(sc, e);
    });
    document.getElementById(`${p}PalmData`)?.addEventListener('change', (e) => {
      const val = String(e.target.value || '').trim();
      const annoEl = document.getElementById(`${p}PalmAnno`);
      if (annoEl && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
        annoEl.value = val.slice(0, 4);
      }
    });
    document.getElementById(`${p}PalmaresSort`)?.addEventListener('change', () => {
      spRenderPalmaresScope_(sc);
    });
    document.getElementById(`btn${cap}DownloadPalmares`)?.addEventListener('click', () => {
      _spPalmaresState_.previewScope = sc;
      spStampaRiepilogoPalmaresCorrente_();
    });
    document.getElementById(`btn${cap}PreviewPalmares`)?.addEventListener('click', () => {
      spApriAnteprimaPalmaresModal_(sc);
    });

    document.getElementById(`${p}PalmaresList`)?.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.js-palm-edit');
      if (editBtn) {
        const id = editBtn.dataset.id;
        const entry = (_spPalmaresState_[sc].items || []).find((x) => String(x.id || '') === String(id || ''));
        if (entry) spToggleFormPalmares_(sc, true, entry);
        return;
      }
      const askDel = e.target.closest('.js-palm-ask-del');
      if (askDel) {
        _spPalmaresState_[sc].confirmDeleteId = askDel.dataset.id || '';
        spRenderPalmaresScope_(sc);
        return;
      }
      const cancelDel = e.target.closest('.js-palm-cancel-del');
      if (cancelDel) {
        _spPalmaresState_[sc].confirmDeleteId = '';
        spRenderPalmaresScope_(sc);
        return;
      }
      const confirmDel = e.target.closest('.js-palm-confirm-del');
      if (confirmDel) {
        spEliminaVocePalmaresConfermata_(sc, confirmDel.dataset.id);
      }
    });
  });

  document.getElementById('btnCloseSpSubsectionModal')?.addEventListener('click', () => spCloseSubsectionModal_());
  document.getElementById('spSubsectionModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'spSubsectionModal') spCloseSubsectionModal_();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (document.getElementById('spSubsectionModal')?.classList.contains('open')) {
      spCloseSubsectionModal_();
      return;
    }
    const dqView = document.getElementById('dojoQuestView');
    if (dqView && !dqView.classList.contains('hidden') && typeof chiudiDojoQuestView === 'function') {
      chiudiDojoQuestView();
      return;
    }
    const openModal = document.querySelector('.modal-backdrop.open, .modal-backdrop.active');
    if (openModal) {
      openModal.classList.remove('open', 'active');
    }
  });

  document.getElementById('btnAtlTogglePalmaresBox')?.addEventListener('click', () => {
    const box = document.getElementById('atlPalmaresBox');
    const btn = document.getElementById('btnAtlTogglePalmaresBox');
    if (!box) return;
    if (_spActiveSubsectionState && _spActiveSubsectionState.el === box) {
      spCloseSubsectionModal_();
      return;
    }
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(box, 'Curriculum e palmares', {
      onClose: () => btn?.setAttribute('aria-expanded', 'false')
    });
  });

  document.getElementById('btnTecTogglePalmaresCard')?.addEventListener('click', () => {
    const card = document.getElementById('tecPalmaresCard');
    const btn = document.getElementById('btnTecTogglePalmaresCard');
    if (!card) return;
    if (_spActiveSubsectionState && _spActiveSubsectionState.el === card) {
      spCloseSubsectionModal_();
      return;
    }
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(card, 'Curriculum e qualifiche', {
      onClose: () => btn?.setAttribute('aria-expanded', 'false')
    });
  });

  document.getElementById('btnSocTogglePalmaresBox')?.addEventListener('click', () => {
    const box = document.getElementById('socPalmaresBox');
    const btn = document.getElementById('btnSocTogglePalmaresBox');
    if (!box) return;
    if (_spActiveSubsectionState && _spActiveSubsectionState.el === box) {
      spCloseSubsectionModal_();
      return;
    }
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(box, 'Palmares Società', {
      onClose: () => btn?.setAttribute('aria-expanded', 'false')
    });
  });

  document.getElementById('btnSquadraOpenSocPalmares')?.addEventListener('click', () => {
    if (typeof switchMaestroSubtab === 'function') {
      switchMaestroSubtab('staff');
    }
    const socBox = document.getElementById('socPalmaresBox');
    const socBtn = document.getElementById('btnSocTogglePalmaresBox');
    if (socBox) {
      if (socBtn) socBtn.setAttribute('aria-expanded', 'true');
      spOpenSubsectionModal_(socBox, 'Palmares Società', {
        onClose: () => socBtn?.setAttribute('aria-expanded', 'false')
      });
    }
  });

  // Modale Anteprima / Stampa PDF Palmares
  document.getElementById('btnClosePalmaresPreview')?.addEventListener('click', () => {
    document.getElementById('palmaresPreviewModal')?.classList.remove('open');
  });
  document.getElementById('palmaresPreviewModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'palmaresPreviewModal') {
      document.getElementById('palmaresPreviewModal')?.classList.remove('open');
    }
  });
  document.getElementById('btnPreviewDownloadHtml')?.addEventListener('click', () => {
    spScaricaRiepilogoPalmares_(_spPalmaresState_.previewScope || 'ATLETA', 'html');
  });
  document.getElementById('btnPreviewDownloadTxt')?.addEventListener('click', () => {
    spScaricaRiepilogoPalmares_(_spPalmaresState_.previewScope || 'ATLETA', 'txt');
  });
  document.getElementById('btnPreviewPrintPdf')?.addEventListener('click', spStampaRiepilogoPalmaresCorrente_);
}

/* ==========================================================================
   Strato Dati Condiviso Giornata di Gara (predisposto per API Server Centrale)
   Centralizza gli stati operativi dell'atleta per evento (accredito & peso:
   'in_attesa' | 'ok' | 'attenzione') e il controllo manuale del Tecnico.
   In futuro è sufficiente sostituire load_/save_ con chiamate API/WebSocket.
   ========================================================================== */
const RaceDayStore = (() => {
  const STORAGE_KEY = 'sp_raceday_shared_state_v1';
  const VALID_STATES = new Set(['in_attesa', 'ok', 'attenzione']);
  const listeners = new Set();
  let cache = null;

  function normStr(val) {
    return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function normEventId(eventoId) {
    return String(eventoId || '').trim() || '__DEFAULT__';
  }

  function normStatus(val) {
    const s = normStr(val);
    if (VALID_STATES.has(s)) return s;
    if (s === 'accredito_ok' || s === 'peso_ok' || s === 'in_peso') return 'ok';
    if (s === 'fuori_peso' || s === 'ritirato') return 'attenzione';
    return 'in_attesa';
  }

  function extractKeys(ref) {
    if (!ref) return [];
    if (typeof ref === 'string') {
      const k = normStr(ref);
      return k ? [k] : [];
    }
    const keys = [];
    const add = (v) => {
      const k = normStr(v);
      if (k && !keys.includes(k)) keys.push(k);
    };
    add(ref.atletaId);
    add(ref.id);
    add(ref.iscrizioneId);
    add(ref.tessera);
    add(ref.idFederale);
    add(ref.emailAtleta || ref.email);
    const cn = `${ref.cognome || ''} ${ref.nome || ''}`.trim();
    if (cn) add(`name:${normStr(cn)}`);
    return keys;
  }

  function loadStore() {
    if (cache) return cache;
    try {
      const raw = typeof spSafeGetStorage_ === 'function'
        ? spSafeGetStorage_(STORAGE_KEY)
        : localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      cache = (parsed && typeof parsed === 'object' && parsed.events && typeof parsed.events === 'object')
        ? parsed
        : { events: {} };
    } catch (_) {
      cache = { events: {} };
    }
    return cache;
  }

  function saveStore() {
    const store = loadStore();
    try {
      const serialized = JSON.stringify(store);
      if (typeof spSafeSetStorage_ === 'function') {
        spSafeSetStorage_(STORAGE_KEY, serialized);
      } else {
        localStorage.setItem(STORAGE_KEY, serialized);
      }
    } catch (_) {}
  }

  function createEmptyRecord(eventoId, ref) {
    const obj = (ref && typeof ref === 'object') ? ref : {};
    return {
      eventoId: normEventId(eventoId),
      atletaId: String(obj.atletaId || obj.id || '').trim(),
      iscrizioneId: String(obj.iscrizioneId || obj.id || '').trim(),
      tessera: String(obj.tessera || obj.idFederale || '').trim(),
      email: String(obj.emailAtleta || obj.email || '').trim().toLowerCase(),
      cognome: String(obj.cognome || '').trim(),
      nome: String(obj.nome || '').trim(),
      accredito: 'in_attesa',
      accreditoDataOra: '',
      accreditoOperatore: '',
      accreditoNota: '',
      accreditoPagamentoOk: false,
      peso: 'in_attesa',
      pesoKg: null,
      pesoEsito: '',
      pesoDataOra: '',
      pesoOperatore: '',
      pesoNota: '',
      ritirato: false,
      tecnicoCheck: 'in_attesa',
      tecnicoNota: '',
      tecnicoUpdatedAt: '',
      updatedAt: ''
    };
  }

  function findEntry(evMap, ref) {
    const keys = extractKeys(ref);
    if (!keys.length) return { key: '', record: null };
    for (const k of keys) {
      if (evMap[k]) return { key: k, record: evMap[k] };
    }
    const entries = Object.entries(evMap);
    for (const [k, rec] of entries) {
      if (!rec) continue;
      const recKeys = extractKeys(rec);
      if (keys.some((qk) => recKeys.includes(qk))) {
        return { key: k, record: rec };
      }
    }
    return { key: keys[0], record: null };
  }

  function ensureRecord(eventoId, ref) {
    const evId = normEventId(eventoId);
    const store = loadStore();
    if (!store.events[evId] || typeof store.events[evId] !== 'object') {
      store.events[evId] = {};
    }
    const evMap = store.events[evId];
    const found = findEntry(evMap, ref);
    if (!found.key) return null;
    if (!found.record) {
      evMap[found.key] = createEmptyRecord(evId, ref);
    } else if (ref && typeof ref === 'object') {
      const rec = evMap[found.key];
      if (!rec.atletaId && (ref.atletaId || ref.id)) rec.atletaId = String(ref.atletaId || ref.id).trim();
      if (!rec.iscrizioneId && (ref.iscrizioneId || ref.id)) rec.iscrizioneId = String(ref.iscrizioneId || ref.id).trim();
      if (!rec.tessera && (ref.tessera || ref.idFederale)) rec.tessera = String(ref.tessera || ref.idFederale).trim();
      if (!rec.email && (ref.emailAtleta || ref.email)) rec.email = String(ref.emailAtleta || ref.email).trim().toLowerCase();
      if (!rec.cognome && ref.cognome) rec.cognome = String(ref.cognome).trim();
      if (!rec.nome && ref.nome) rec.nome = String(ref.nome).trim();
    }
    return evMap[found.key];
  }

  function notify(eventoId, record) {
    listeners.forEach((fn) => {
      try { fn(eventoId, record); } catch (_) {}
    });
  }

  function applyIscrizioneToRecord(rec, item) {
    if (!rec || !item) return false;
    const isRitirato = item.stato === 'Ritirato';
    const nextAcc = isRitirato
      ? 'attenzione'
      : (item.accreditato ? 'ok' : 'in_attesa');
    const hasPeso = item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '' && isFinite(Number(item.pesoUfficialeKg));
    const nextPeso = isRitirato
      ? 'attenzione'
      : (hasPeso ? (item.pesoEsito === 'FUORI_PESO' ? 'attenzione' : 'ok') : 'in_attesa');

    const prevSig = JSON.stringify([
      rec.accredito, rec.accreditoDataOra, rec.accreditoNota, rec.accreditoPagamentoOk,
      rec.peso, rec.pesoKg, rec.pesoEsito, rec.pesoDataOra, rec.pesoNota, rec.ritirato
    ]);

    rec.ritirato = isRitirato;
    rec.accredito = nextAcc;
    rec.accreditoDataOra = item.accreditoDataOra || '';
    rec.accreditoOperatore = item.accreditoOperatore || '';
    rec.accreditoNota = item.accreditoNota || '';
    rec.accreditoPagamentoOk = Boolean(item.accreditoPagamentoOk || item.quotaSocietaOk);
    rec.peso = nextPeso;
    rec.pesoKg = hasPeso ? Number(item.pesoUfficialeKg) : null;
    rec.pesoEsito = hasPeso ? (item.pesoEsito || (nextPeso === 'attenzione' ? 'FUORI_PESO' : 'IN_PESO')) : '';
    rec.pesoDataOra = item.pesoDataOra || '';
    rec.pesoOperatore = item.pesoOperatore || '';
    rec.pesoNota = item.pesoNota || '';
    rec.updatedAt = new Date().toISOString();

    const nextSig = JSON.stringify([
      rec.accredito, rec.accreditoDataOra, rec.accreditoNota, rec.accreditoPagamentoOk,
      rec.peso, rec.pesoKg, rec.pesoEsito, rec.pesoDataOra, rec.pesoNota, rec.ritirato
    ]);
    return prevSig !== nextSig;
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', (e) => {
      if (e && e.key === STORAGE_KEY) {
        cache = null;
        loadStore();
        notify('', null);
      }
    });
  }

  return {
    getState(eventoId, ref) {
      const evId = normEventId(eventoId);
      const store = loadStore();
      const evMap = store.events[evId] || {};
      const found = findEntry(evMap, ref);
      return found.record
        ? Object.assign({}, found.record)
        : createEmptyRecord(evId, ref);
    },

    syncFromIscrizioni(eventoId, list) {
      const evId = normEventId(eventoId);
      const arr = Array.isArray(list) ? list : [];
      let changed = false;
      arr.forEach((item) => {
        if (!item) return;
        const rec = ensureRecord(evId, item);
        if (rec && applyIscrizioneToRecord(rec, item)) {
          changed = true;
        }
      });
      if (changed) {
        saveStore();
        notify(evId, null);
      }
      return changed;
    },

    setOfficialAccredito(eventoId, ref, data) {
      const evId = normEventId(eventoId);
      const rec = ensureRecord(evId, ref);
      if (!rec) return null;
      const d = data || {};
      rec.accredito = normStatus(d.stato || (d.accreditato ? 'ok' : 'in_attesa'));
      rec.accreditoDataOra = d.accreditoDataOra || (rec.accredito === 'ok' ? new Date().toISOString() : '');
      rec.accreditoOperatore = d.accreditoOperatore || '';
      rec.accreditoNota = d.accreditoNota || '';
      rec.accreditoPagamentoOk = Boolean(d.accreditoPagamentoOk);
      rec.updatedAt = new Date().toISOString();
      saveStore();
      notify(evId, rec);
      return Object.assign({}, rec);
    },

    setOfficialPeso(eventoId, ref, data) {
      const evId = normEventId(eventoId);
      const rec = ensureRecord(evId, ref);
      if (!rec) return null;
      const d = data || {};
      const hasKg = d.pesoKg !== undefined && d.pesoKg !== null && d.pesoKg !== '' && isFinite(Number(d.pesoKg));
      const esito = String(d.pesoEsito || '').trim();
      rec.peso = normStatus(d.stato || (hasKg ? (esito === 'FUORI_PESO' ? 'attenzione' : 'ok') : 'in_attesa'));
      rec.pesoKg = hasKg ? Number(d.pesoKg) : null;
      rec.pesoEsito = esito;
      rec.pesoDataOra = d.pesoDataOra || (hasKg ? new Date().toISOString() : '');
      rec.pesoOperatore = d.pesoOperatore || '';
      rec.pesoNota = d.pesoNota || '';
      rec.updatedAt = new Date().toISOString();
      saveStore();
      notify(evId, rec);
      return Object.assign({}, rec);
    },

    setTecnicoManual(eventoId, ref, checkState, nota) {
      const evId = normEventId(eventoId);
      const rec = ensureRecord(evId, ref);
      if (!rec) return null;
      if (checkState !== undefined) {
        rec.tecnicoCheck = normStatus(checkState);
      }
      if (nota !== undefined) {
        rec.tecnicoNota = String(nota || '').trim().slice(0, 120);
      }
      rec.tecnicoUpdatedAt = new Date().toISOString();
      saveStore();
      notify(evId, rec);
      return Object.assign({}, rec);
    },

    subscribe(fn) {
      if (typeof fn !== 'function') return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
window.RaceDayStore = RaceDayStore;

// ============================================================================
// MODALE LEGALE, CONSENSI GDPR & ACCESSO RAPIDO / PASSKEY
// ============================================================================
function spSelectLegalTab_(tabKey) {
  const key = ['privacy', 'termini', 'sicurezza'].includes(tabKey) ? tabKey : 'privacy';
  const modal = document.getElementById('legalInfoModal');
  if (!modal) return;
  modal.querySelectorAll('.legal-tab-btn').forEach((btn) => {
    const active = btn.dataset.legalTab === key;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  const panels = {
    privacy: document.getElementById('legalPanelPrivacy'),
    termini: document.getElementById('legalPanelTermini'),
    sicurezza: document.getElementById('legalPanelSicurezza')
  };
  Object.keys(panels).forEach((k) => {
    if (panels[k]) panels[k].classList.toggle('hidden', k !== key);
  });
}

function openLegalModal_(tabKey) {
  const modal = document.getElementById('legalInfoModal');
  if (!modal) return;
  spSelectLegalTab_(tabKey || 'privacy');
  modal.classList.add('open');
}

function closeLegalModal_() {
  document.getElementById('legalInfoModal')?.classList.remove('open');
}

function spIsMinorBirthDate_(dateStr) {
  const raw = String(dateStr || '').trim();
  if (!raw) return false;
  const parts = raw.split('-');
  if (parts.length !== 3) return false;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return false;
  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = (today.getMonth() + 1) - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }
  return age >= 0 && age < 18;
}

function spUpdateAtlMinorConsent_() {
  const wrap = document.getElementById('atlMinorConsentWrap');
  const birthVal = document.getElementById('atlDataNascita')?.value || '';
  if (!wrap) return;
  const isMinor = spIsMinorBirthDate_(birthVal);
  wrap.classList.toggle('hidden', !isMinor);
  if (!isMinor) {
    const chk = document.getElementById('atlConsentMinor');
    if (chk) chk.checked = false;
  }
}

function spValidateGdprConsents_(prefix, options) {
  const opts = options || {};
  const priv = document.getElementById(`${prefix}ConsentPrivacy`);
  const terms = document.getElementById(`${prefix}ConsentTerms`);
  if ((priv && !priv.checked) || (terms && !terms.checked)) {
    showGlobalMsg('Conferma Privacy e Termini per continuare.', 'warn');
    return false;
  }
  if (opts.checkMinor) {
    const minorWrap = document.getElementById(`${prefix}MinorConsentWrap`);
    const minorChk = document.getElementById(`${prefix}ConsentMinor`);
    if (minorWrap && !minorWrap.classList.contains('hidden') && minorChk && !minorChk.checked) {
      showGlobalMsg('Conferma il consenso genitore/tutore per atleta minorenne.', 'warn');
      return false;
    }
  }
  return true;
}

function spCheckPasskeyAvailability_(statusEl) {
  if (!statusEl) return;
  let supported = false;
  try {
    supported = typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined';
  } catch (e) {
    supported = false;
  }
  statusEl.textContent = supported
    ? 'Disponibile — si attiverà con il server online'
    : 'Non supportato su questo browser';
  statusEl.classList.remove('hidden');
}

function spInitLegalAndAuthUi_() {
  document.addEventListener('click', (e) => {
    const trigger = e.target && typeof e.target.closest === 'function'
      ? e.target.closest('[data-open-legal]')
      : null;
    if (trigger) {
      e.preventDefault();
      openLegalModal_(trigger.dataset.openLegal || 'privacy');
      return;
    }
    const tabBtn = e.target && typeof e.target.closest === 'function'
      ? e.target.closest('.legal-tab-btn')
      : null;
    if (tabBtn && tabBtn.closest('#legalInfoModal')) {
      spSelectLegalTab_(tabBtn.dataset.legalTab || 'privacy');
      return;
    }
    const passkeyBtn = e.target && typeof e.target.closest === 'function'
      ? e.target.closest('.js-passkey-check-btn')
      : null;
    if (passkeyBtn) {
      const targetId = passkeyBtn.dataset.statusTarget;
      spCheckPasskeyAvailability_(targetId ? document.getElementById(targetId) : null);
    }
  });

  document.getElementById('btnCloseLegalModal')?.addEventListener('click', closeLegalModal_);
  const legalModal = document.getElementById('legalInfoModal');
  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) closeLegalModal_();
    });
  }

  let stayLogged = false;
  try {
    stayLogged = localStorage.getItem('sp_stay_logged_in') === '1';
  } catch (e) {}
  const stayCheckboxes = document.querySelectorAll('.js-stay-logged-in');
  stayCheckboxes.forEach((chk) => {
    chk.checked = stayLogged;
    chk.addEventListener('change', () => {
      const val = Boolean(chk.checked);
      try {
        localStorage.setItem('sp_stay_logged_in', val ? '1' : '0');
      } catch (e) {}
      stayCheckboxes.forEach((other) => {
        if (other !== chk) other.checked = val;
      });
    });
  });

  spUpdateAtlMinorConsent_();
}

/* ==========================================================================
   ACCESSO RAPIDO TEST (SOLO MODALITÀ LOCALE)
   ========================================================================== */

let _quickTestLoginBusy = false;

function isLocalTestMode_() {
  return typeof BACKEND_CONFIG !== 'undefined' && Boolean(BACKEND_CONFIG) && BACKEND_CONFIG.mode === 'local';
}

function openQuickTestAccessModal_() {
  if (!isLocalTestMode_()) return;
  const modal = document.getElementById('quickTestAccessModal');
  if (!modal) return;
  modal.classList.add('open');
}

function closeQuickTestAccessModal_() {
  const modal = document.getElementById('quickTestAccessModal');
  if (!modal) return;
  modal.classList.remove('open', 'active');
}

function toggleQuickTestAccessModal_() {
  if (!isLocalTestMode_()) return;
  const modal = document.getElementById('quickTestAccessModal');
  if (!modal) return;
  if (modal.classList.contains('open')) closeQuickTestAccessModal_();
  else openQuickTestAccessModal_();
}

function eseguiQuickTestLogin_(role) {
  if (!isLocalTestMode_() || _quickTestLoginBusy) return;
  _quickTestLoginBusy = true;

  const done = () => {
    _quickTestLoginBusy = false;
  };

  if (role === 'atleta') {
    callServer('apiLoginAtleta', { email: 'atleta@kodokan.it', password: 'demo123' })
      .then((res) => {
        if (!res || !res.atleta) return;
        APP_STATE.atleta = { loggedIn: true, email: res.atleta.email, data: res.atleta };
        try {
          localStorage.setItem('sp_session_atleta', JSON.stringify({ email: res.atleta.email }));
        } catch (e) {}
        if (typeof _atlEditOpen !== 'undefined') _atlEditOpen = false;
        if (typeof toggleRaceDayAtleta_ === 'function') toggleRaceDayAtleta_(false);
        if (typeof mostraBoxLoginAtleta === 'function') mostraBoxLoginAtleta(false);
        if (typeof caricaAtletaInForm === 'function') caricaAtletaInForm(res.atleta);
        closeQuickTestAccessModal_();
        apriSezioneAtletaDiretta('login');
        showToast('Atleta Demo attivo');
      })
      .catch((err) => showGlobalMsg((err && err.message) || 'Errore accesso Atleta Demo.', 'err'))
      .finally(done);
    return;
  }

  if (role === 'tecnico') {
    callServer('apiLoginMaestro', { email: 'maestro@kodokan.it', password: 'demo123' })
      .then((res) => {
        if (typeof applicaDatiMaestro === 'function') applicaDatiMaestro(res);
        const profiles = typeof loadTecniciProfiles_ === 'function' ? loadTecniciProfiles_() : [];
        let profile = profiles.find((p) => p && String(p.email || '').toLowerCase() === 'maestro@kodokan.it');
        if (!profile) {
          const refParts = String((res && res.societa && res.societa.referente) || 'Akira Demo').trim().split(/\s+/);
          profile = {
            id: 'TEC-' + Date.now().toString(36).toUpperCase().slice(-5),
            nome: refParts[0] || 'Akira',
            cognome: refParts.slice(1).join(' ') || 'Demo',
            sesso: 'M',
            dataNascita: '',
            fascia: '',
            nazionalita: 'ITA',
            cintura: 'Nera 3° Dan',
            qualifica: 'Maestro',
            tessera: (res && res.societa && res.societa.codAff) || '',
            peso: '',
            email: 'maestro@kodokan.it',
            password: 'demo123',
            foto: ''
          };
          profiles.push(profile);
          if (typeof saveTecniciProfiles_ === 'function') saveTecniciProfiles_(profiles);
        }
        if (typeof attivaSessioneTecnico_ === 'function') attivaSessioneTecnico_(profile);
        closeQuickTestAccessModal_();
        switchTab('sec-maestro');
        showToast('Tecnico Demo attivo');
      })
      .catch((err) => showGlobalMsg((err && err.message) || 'Errore accesso Tecnico Demo.', 'err'))
      .finally(done);
    return;
  }

  if (role === 'organizzatore') {
    callServer('apiLoginOrganizzatore', { email: 'eventi@sportpass.it', password: 'demo123' })
      .then((res) => {
        const profile = (res && res.organizzatore) || { nome: 'Comitato Organizzatore Demo', email: 'eventi@sportpass.it', citta: 'Roma' };
        APP_STATE.organizzatore.loggedIn = true;
        APP_STATE.organizzatore.email = profile.email || 'eventi@sportpass.it';
        APP_STATE.organizzatore.profile = profile;
        APP_STATE.organizzatore.selectedEventId = '';
        if (typeof saveOrgSession_ === 'function') saveOrgSession_(profile);
        document.getElementById('org-auth-box')?.classList.add('hidden');
        document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
        document.getElementById('org-dashboard')?.classList.remove('hidden');
        if (typeof toggleOrgColConfig === 'function') toggleOrgColConfig(false);
        if (typeof applicaDatiOrganizzatore === 'function') applicaDatiOrganizzatore(res);
        closeQuickTestAccessModal_();
        switchTab('sec-organizzatore');
        showToast('Organizzatore Demo attivo');
      })
      .catch((err) => showGlobalMsg((err && err.message) || 'Errore accesso Organizzatore Demo.', 'err'))
      .finally(done);
    return;
  }

  if (role === 'staff') {
    callServer('apiAccessoStaffGara', { eventoId: 'ev-1', codice: 'ACC-101' })
      .then((res) => {
        closeQuickTestAccessModal_();
        if (typeof applicaStatoPostazioneStaff_ === 'function') {
          applicaStatoPostazioneStaff_(res, false, true);
        }
        showToast('Staff Demo attivo');
      })
      .catch((err) => showGlobalMsg((err && err.message) || 'Errore accesso Staff Demo.', 'err'))
      .finally(done);
    return;
  }

  done();
}

function initQuickTestAccess_() {
  const modal = document.getElementById('quickTestAccessModal');
  if (!isLocalTestMode_()) {
    if (modal) modal.remove();
    return;
  }

  const brandBtn = document.getElementById('brandHomeBtn');
  if (brandBtn) {
    let tapCount = 0;
    let tapTimer = null;
    brandBtn.addEventListener('click', () => {
      tapCount += 1;
      clearTimeout(tapTimer);
      if (tapCount >= 3) {
        tapCount = 0;
        setTimeout(() => openQuickTestAccessModal_(), 0);
        return;
      }
      tapTimer = setTimeout(() => {
        tapCount = 0;
      }, 650);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!isLocalTestMode_()) return;
    if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd' || e.code === 'KeyD')) {
      e.preventDefault();
      toggleQuickTestAccessModal_();
    } else if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeQuickTestAccessModal_();
    }
  });

  document.getElementById('btnCloseQuickTestModal')?.addEventListener('click', closeQuickTestAccessModal_);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeQuickTestAccessModal_();
        return;
      }
      const btn = e.target && typeof e.target.closest === 'function'
        ? e.target.closest('.quick-test-btn[data-quick-role]')
        : null;
      if (btn) {
        eseguiQuickTestLogin_(btn.dataset.quickRole);
      }
    });
  }
}
