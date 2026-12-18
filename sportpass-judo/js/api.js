/* ==========================================================================
   SportPass - Judo | API Layer (google.script.run + Fallback PWA Locale)
   ========================================================================== */

const BACKEND_CONFIG = {
  mode: 'local',
  supabaseUrl: '',
  supabaseAnonKey: '',
  activeSportId: 'judo',
  enableGestionaleBranch: false
};

/* Futuro aggancio backend Supabase (attivo solo quando mode !== 'local'):
   Tabelle previste: sports, clubs, profiles, club_memberships, events, event_registrations, gdpr_consents */

const LOCAL_DB_KEY = 'sportpass_judo_local_db_v1';

function getDefaultLocalDb_() {
  const year = new Date().getFullYear();
  const nextYear = year + 1;
  return {
    societaList: [
      {
        id: 'soc-1',
        nome: 'ASD Judo Kodokan Demo',
        ente: 'FIJLKAM',
        codAff: '01234',
        referente: 'Tecnico Akira Demo',
        email: 'maestro@kodokan.it',
        pass: 'demo123',
        contatto: '+39 333 1112233',
        colore: '#0A84FF',
        logo: ''
      },
      {
        id: 'soc-2',
        nome: 'Judo Club Ippon',
        ente: 'FIJLKAM',
        codAff: '05678',
        referente: 'Tecnico Luca Verdi',
        email: 'ippon@judo.it',
        pass: 'demo123',
        contatto: '+39 333 4445566',
        colore: '#16A34A',
        logo: ''
      }
    ],
    gareList: [
      {
        id: 'ev-1',
        titolo: 'Trofeo Città di Judo',
        tipo: 'GARA',
        data: year + '-11-15',
        citta: 'Roma',
        impianto: 'PalaJudo Centrale',
        luogo: 'Roma · PalaJudo Centrale',
        quota: '€15',
        oraAccredito: '08:00',
        oraFineAccredito: '09:00',
        oraPeso: '08:30',
        oraInizio: '09:30',
        programma: 'Accredito 08:00–09:00 · Peso 08:30 · Inizio gare 09:30',
        limiteModifiche: 3,
        organizzatoreEmail: 'eventi@sportpass.it'
      },
      {
        id: 'ev-2',
        titolo: 'Stage Tecnico Regionale',
        tipo: 'STAGE',
        data: year + '-12-06',
        citta: 'Roma',
        impianto: 'Centro Federale',
        luogo: 'Centro Federale',
        oraAccredito: '08:30',
        oraFineAccredito: '09:15',
        oraPeso: '',
        oraInizio: '09:30',
        programma: 'Accredito 08:30–09:15 · Inizio stage 09:30',
        limiteModifiche: 5,
        organizzatoreEmail: 'eventi@sportpass.it'
      }
    ],
    atletiList: [
      {
        id: 'atl-1',
        cognome: 'Rossi',
        nome: 'Marco',
        anno: String(year - 16),
        fascia: 'Cadetti',
        sesso: 'M',
        cintura: 'Marrone',
        peso: '-66 kg',
        societa: 'ASD Judo Kodokan Demo',
        scadCert: nextYear + '-06-30',
        scadTess: nextYear + '-12-31',
        email: 'atleta@kodokan.it',
        password: 'demo123',
        nazionalita: 'ITA',
        tessera: 'FIJ-88412',
        dataNascita: (year - 16) + '-04-12',
        cf: 'RSSMRC08D12H501Z',
        idFederale: 'IJF-ITA-001',
        foto: '',
        convocato: true,
        quotaPagata: true,
        approvato: true
      },
      {
        id: 'atl-2',
        cognome: 'Bianchi',
        nome: 'Giulia',
        anno: String(year - 14),
        fascia: 'Esordienti B',
        sesso: 'F',
        cintura: 'Blu',
        peso: '-52 kg',
        societa: 'ASD Judo Kodokan Demo',
        scadCert: nextYear + '-05-15',
        scadTess: nextYear + '-12-31',
        email: 'giulia@kodokan.it',
        password: 'demo123',
        nazionalita: 'ITA',
        tessera: 'FIJ-99210',
        dataNascita: (year - 14) + '-09-20',
        cf: '',
        idFederale: '',
        foto: '',
        convocato: false,
        quotaPagata: false,
        approvato: true
      },
      {
        id: 'atl-3',
        cognome: 'Neri',
        nome: 'Davide',
        anno: String(year - 19),
        fascia: 'Juniores',
        sesso: 'M',
        cintura: 'Nera',
        peso: '-73 kg',
        societa: 'ASD Judo Kodokan Demo',
        scadCert: '',
        scadTess: nextYear + '-12-31',
        email: 'davide@kodokan.it',
        password: 'demo123',
        nazionalita: 'ITA',
        tessera: '',
        dataNascita: '',
        cf: '',
        idFederale: '',
        foto: '',
        convocato: true,
        quotaPagata: true,
        approvato: false
      }
    ],
    staffList: [
      { id: 'st-1', societa: 'ASD Judo Kodokan Demo', nome: 'Akira Demo', ruolo: 'Tecnico' },
      { id: 'st-2', societa: 'ASD Judo Kodokan Demo', nome: 'Elena Conti', ruolo: 'Allenatore' }
    ],
    inviiList: [
      {
        id: 'inv-1',
        eventoId: 'ev-1',
        eventoTitolo: 'Trofeo Città di Judo',
        tipoEvento: 'GARA',
        turnoStage: '',
        societa: 'ASD Judo Kodokan Demo',
        dataInvio: new Date().toISOString().slice(0, 10),
        tecnici: ['Akira Demo'],
        atleti: [
          {
            id: 'isc-1',
            atletaId: 'atl-1',
            cognome: 'Rossi',
            nome: 'Marco',
            anno: String(year - 16),
            fascia: 'Cadetti',
            sesso: 'M',
            cintura: 'Marrone',
            peso: '-66 kg',
            societa: 'ASD Judo Kodokan Demo',
            tessera: 'FIJ-88412',
            idFederale: 'IJF-ITA-001',
            stato: 'Confermato',
            variazione: false
          }
        ]
      }
    ],
    organizzatori: [
      {
        id: 'org-demo-1',
        email: 'eventi@sportpass.it',
        pass: 'demo123',
        nome: 'Comitato Organizzatore Demo',
        citta: 'Roma'
      }
    ],
    staffEventoList: [
      {
        id: 'stev-1',
        eventoId: 'ev-1',
        nome: 'Sara Ferri',
        ruolo: 'ACCREDITI',
        postazione: 'Tavolo Accrediti 1',
        codice: 'ACC-101',
        attivo: true,
        creatoIl: year + '-11-01T08:00:00.000Z'
      },
      {
        id: 'stev-2',
        eventoId: 'ev-1',
        nome: 'Paolo Martini',
        ruolo: 'PESO',
        postazione: 'Bilancia Ufficiale',
        codice: 'PES-202',
        attivo: true,
        creatoIl: year + '-11-01T08:05:00.000Z'
      },
      {
        id: 'stev-3',
        eventoId: 'ev-1',
        nome: 'Andrea Galli',
        ruolo: 'TATAMI',
        postazione: 'Tatami 1',
        codice: 'TAT-303',
        attivo: true,
        creatoIl: year + '-11-01T08:10:00.000Z'
      },
      {
        id: 'stev-4',
        eventoId: 'ev-1',
        nome: 'Marta Rizzo',
        ruolo: 'ARBITRI',
        postazione: 'Tavolo Arbitrale',
        codice: 'ARB-404',
        attivo: true,
        creatoIl: year + '-11-01T08:15:00.000Z'
      }
    ],
    diarioAtleta: [],
    taccuinoMaestro: [],
    palmaresSeeded: true,
    palmaresList: [
      {
        id: 'palm-demo-atl-1',
        scope: 'ATLETA',
        ownerId: 'atl-1',
        ownerEmail: 'atleta@kodokan.it',
        ownerSocieta: 'ASD Judo Kodokan Demo',
        ownerLabel: 'Marco Rossi',
        tipoMerito: 'ORO',
        anno: String(year),
        data: year + '-05-18',
        titolo: 'Trofeo Regionale Judo Cadetti',
        categoria: 'Cadetti -66 kg',
        risultato: '1° Classificato · Medaglia d\'Oro',
        note: '3 incontri vinti per Ippon (Seoi-nage e Osoto-gari).',
        createdAt: year + '-05-18T18:00:00.000Z'
      },
      {
        id: 'palm-demo-atl-2',
        scope: 'ATLETA',
        ownerId: 'atl-1',
        ownerEmail: 'atleta@kodokan.it',
        ownerSocieta: 'ASD Judo Kodokan Demo',
        ownerLabel: 'Marco Rossi',
        tipoMerito: 'GRADO',
        anno: String(year - 1),
        data: (year - 1) + '-12-10',
        titolo: 'Passaggio di Grado Cintura Marrone (1° Kyu)',
        categoria: '1° Kyu · ASD Judo Kodokan Demo',
        risultato: 'Promozione per merito agonistico e tecnico',
        note: 'Esame tecnico superato con lode.',
        createdAt: (year - 1) + '-12-10T18:00:00.000Z'
      },
      {
        id: 'palm-demo-tec-1',
        scope: 'TECNICO',
        ownerId: '',
        ownerEmail: 'maestro@kodokan.it',
        ownerSocieta: 'ASD Judo Kodokan Demo',
        ownerLabel: 'Akira Demo',
        tipoMerito: 'QUALIFICA',
        anno: String(year - 2),
        data: (year - 2) + '-06-22',
        titolo: 'Abilitazione Nazionale Qualifica Maestro di Judo',
        categoria: 'Maestro · Cintura Nera 4° Dan',
        risultato: 'Qualifica Federale FIJLKAM conseguita',
        note: 'Corso Nazionale Centro Olimpico.',
        createdAt: (year - 2) + '-06-22T12:00:00.000Z'
      },
      {
        id: 'palm-demo-soc-1',
        scope: 'SOCIETA',
        ownerId: 'soc-1',
        ownerSocietaId: 'soc-1',
        ownerSocieta: 'ASD Judo Kodokan Demo',
        ownerEmail: 'maestro@kodokan.it',
        ownerLabel: 'ASD Judo Kodokan Demo',
        tipoMerito: 'TROFEO_SOC',
        anno: String(year),
        data: year + '-04-14',
        titolo: 'Gran Premio Regionale Giovanile & Agonisti',
        categoria: 'Classifica Generale Società',
        risultato: '2ª Società Classificata su 38 Club',
        note: 'Conquistati 4 Ori, 3 Argenti e 5 Bronzi complessivi.',
        createdAt: year + '-04-14T19:00:00.000Z'
      }
    ],
    richiesteFormato: [],
    notificheOrganizzatore: [],
    modificheCount: 0
  };
}

let _localDbRecoveryNotified = false;

function sanitizeLocalDbRecordArray_(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((item) => item && typeof item === 'object' && !Array.isArray(item));
}

function sanitizeLocalDb_(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return null;
  }
  const defaults = getDefaultLocalDb_();
  let dirty = false;

  const arrayKeys = [
    'societaList',
    'gareList',
    'atletiList',
    'staffList',
    'inviiList',
    'organizzatori',
    'diarioAtleta',
    'taccuinoMaestro',
    'richiesteFormato',
    'notificheOrganizzatore'
  ];

  arrayKeys.forEach((k) => {
    if (!Array.isArray(candidate[k])) {
      candidate[k] = Array.isArray(defaults[k]) ? defaults[k] : [];
      dirty = true;
    } else {
      const cleaned = sanitizeLocalDbRecordArray_(candidate[k]);
      if (cleaned.length !== candidate[k].length) {
        candidate[k] = cleaned;
        dirty = true;
      }
    }
  });

  if (!Array.isArray(candidate.staffEventoList)) {
    const hasDemoEv1 = Array.isArray(candidate.gareList) && candidate.gareList.some((g) => g && g.id === 'ev-1');
    candidate.staffEventoList = hasDemoEv1 ? defaults.staffEventoList : [];
    dirty = true;
  } else {
    const cleanStaffEv = sanitizeLocalDbRecordArray_(candidate.staffEventoList);
    if (cleanStaffEv.length !== candidate.staffEventoList.length) {
      candidate.staffEventoList = cleanStaffEv;
      dirty = true;
    }
  }

  if (!Array.isArray(candidate.palmaresList)) {
    candidate.palmaresList = candidate.palmaresSeeded ? [] : defaults.palmaresList;
    candidate.palmaresSeeded = true;
    dirty = true;
  } else {
    const cleanPalm = sanitizeLocalDbRecordArray_(candidate.palmaresList).map((entry, idx) =>
      typeof spSanitizePalmaresEntry_ === 'function'
        ? spSanitizePalmaresEntry_(entry, idx)
        : entry
    ).filter(Boolean);
    if (cleanPalm.length !== candidate.palmaresList.length) {
      dirty = true;
    }
    candidate.palmaresList = cleanPalm;
    if (!candidate.palmaresSeeded) {
      candidate.palmaresSeeded = true;
      dirty = true;
    }
  }

  candidate.societaList.forEach((s, idx) => {
    if (!s.id) { s.id = 'soc-rec-' + idx; dirty = true; }
    if (typeof s.nome !== 'string') { s.nome = String(s.nome || 'Società').trim() || 'Società'; dirty = true; }
    if (typeof s.email !== 'string') { s.email = String(s.email || ''); dirty = true; }
  });

  ['societaList', 'gareList', 'atletiList', 'staffList'].forEach((listKey) => {
    candidate[listKey].forEach((item) => {
      if (item && !item.sportId) {
        item.sportId = 'judo';
        dirty = true;
      }
    });
  });

  candidate.atletiList.forEach((a, idx) => {
    if (!a.id) { a.id = 'atl-rec-' + idx; dirty = true; }
    if (typeof a.cognome !== 'string') { a.cognome = String(a.cognome || ''); dirty = true; }
    if (typeof a.nome !== 'string') { a.nome = String(a.nome || ''); dirty = true; }
    if (typeof a.email !== 'string') { a.email = String(a.email || ''); dirty = true; }
  });

  candidate.gareList.forEach((g, idx) => {
    if (!g.id) { g.id = 'ev-rec-' + idx; dirty = true; }
    if (typeof g.titolo !== 'string') { g.titolo = String(g.titolo || 'Evento'); dirty = true; }
    if (g.id === 'ev-1' && !g.oraAccredito && !g.oraPeso && !g.oraInizio) {
      g.oraAccredito = '08:00';
      g.oraFineAccredito = '09:00';
      g.oraPeso = '08:30';
      g.oraInizio = '09:30';
      dirty = true;
    }
    if (g.id === 'ev-2' && !g.oraAccredito && !g.oraInizio) {
      g.oraAccredito = '08:30';
      g.oraFineAccredito = '09:15';
      g.oraInizio = '09:30';
      dirty = true;
    }
  });

  if (!Number.isFinite(Number(candidate.modificheCount)) || Number(candidate.modificheCount) < 0) {
    candidate.modificheCount = 0;
    dirty = true;
  }

  if (Array.isArray(candidate.inviiList) && typeof dedupeInviiList_ === 'function') {
    const beforeInvCount = candidate.inviiList.length;
    const beforeAtlCount = candidate.inviiList.reduce((acc, inv) => acc + ((inv && Array.isArray(inv.atleti)) ? inv.atleti.length : 0), 0);
    candidate.inviiList = dedupeInviiList_(candidate.inviiList, candidate.notificheOrganizzatore);
    const afterAtlCount = candidate.inviiList.reduce((acc, inv) => acc + ((inv && Array.isArray(inv.atleti)) ? inv.atleti.length : 0), 0);
    if (candidate.inviiList.length !== beforeInvCount || afterAtlCount !== beforeAtlCount) {
      dirty = true;
    }
  }

  return { db: candidate, dirty };
}

function matchPalmaresEntryOwner_(entry, filter) {
  if (!entry || !filter) return false;
  const reqScope = String(filter.scope || '').trim().toUpperCase();
  if (reqScope && String(entry.scope || '').trim().toUpperCase() !== reqScope) return false;

  if (reqScope === 'SOCIETA') {
    const fSocId = String(filter.ownerSocietaId || filter.ownerId || '').trim().toLowerCase();
    const fSocName = String(filter.ownerSocieta || '').trim().toLowerCase();
    const eSocId = String(entry.ownerSocietaId || entry.ownerId || '').trim().toLowerCase();
    const eSocName = String(entry.ownerSocieta || '').trim().toLowerCase();
    if (fSocId && eSocId && fSocId === eSocId) return true;
    if (fSocName && eSocName && fSocName === eSocName) return true;
    return false;
  }

  const fId = String(filter.ownerId || '').trim().toLowerCase();
  const fEmail = String(filter.ownerEmail || '').trim().toLowerCase();
  const eId = String(entry.ownerId || '').trim().toLowerCase();
  const eEmail = String(entry.ownerEmail || '').trim().toLowerCase();

  if (fId && eId && fId === eId) return true;
  if (fEmail && eEmail && fEmail === eEmail) return true;
  return false;
}

function loadLocalDb_() {
  const raw = typeof spSafeGetStorage_ === 'function'
    ? spSafeGetStorage_(LOCAL_DB_KEY)
    : (() => { try { return localStorage.getItem(LOCAL_DB_KEY); } catch (e) { return null; } })();

  if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
    let parsed = null;
    let parseOk = false;
    try {
      parsed = JSON.parse(raw);
      parseOk = Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
    } catch (e) {
      parseOk = false;
    }

    if (parseOk) {
      const sanitized = sanitizeLocalDb_(parsed);
      if (sanitized && sanitized.db) {
        if (sanitized.dirty) {
          saveLocalDb_(sanitized.db, { skipSnapshot: true });
        }
        return sanitized.db;
      }
    }

    // Dati corrotti o struttura non valida: quarantena + recupero da ultimo snapshot valido
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      spQuarantineCorruptedStorage_(LOCAL_DB_KEY, raw);
    }
    if (typeof spRecoverDbFromLatestSnapshot_ === 'function') {
      const recovered = spRecoverDbFromLatestSnapshot_();
      if (recovered) {
        const cleanRec = sanitizeLocalDb_(recovered);
        if (cleanRec && cleanRec.db) {
          saveLocalDb_(cleanRec.db, { skipSnapshot: true });
          if (!_localDbRecoveryNotified && typeof showGlobalMsg === 'function') {
            _localDbRecoveryNotified = true;
            setTimeout(() => {
              showGlobalMsg('Rilevati dati locali corrotti: ripristinato automaticamente l\'ultimo backup valido.', 'warn', 7000);
            }, 120);
          }
          return cleanRec.db;
        }
      }
    }

    if (!_localDbRecoveryNotified && typeof showGlobalMsg === 'function') {
      _localDbRecoveryNotified = true;
      setTimeout(() => {
        showGlobalMsg('Archivio locale danneggiato o non valido: ripristinata configurazione integra di sicurezza.', 'warn', 7000);
      }, 120);
    }
  }

  const fresh = getDefaultLocalDb_();
  saveLocalDb_(fresh, { skipSnapshot: true });
  return fresh;
}

function saveLocalDb_(db, optsOrLabel) {
  if (!db || typeof db !== 'object' || Array.isArray(db)) return false;
  const opts = typeof optsOrLabel === 'string'
    ? { label: optsOrLabel }
    : (optsOrLabel && typeof optsOrLabel === 'object' ? optsOrLabel : {});

  let serialized = '';
  try {
    serialized = JSON.stringify(db);
  } catch (e) {
    if (typeof showGlobalMsg === 'function') {
      showGlobalMsg('Errore durante la serializzazione dei dati locali.', 'err');
    }
    return false;
  }

  let writeOk = false;
  if (typeof spSafeSetStorage_ === 'function') {
    const res = spSafeSetStorage_(LOCAL_DB_KEY, serialized);
    writeOk = Boolean(res && res.ok);
  } else {
    try {
      localStorage.setItem(LOCAL_DB_KEY, serialized);
      writeOk = true;
    } catch (e) {
      writeOk = false;
    }
  }

  if (writeOk && !opts.skipSnapshot && typeof spRecordAutoSnapshot_ === 'function') {
    spRecordAutoSnapshot_(opts.label || 'Salvataggio automatico dati');
  }
  return writeOk;
}

function hasGasRuntime_() {
  return typeof google !== 'undefined' && google.script && google.script.run;
}

function callServer(fnName, payload) {
  if (hasGasRuntime_()) {
    return new Promise((resolve, reject) => {
      try {
        google.script.run
          .withSuccessHandler((res) => resolve(res))
          .withFailureHandler((err) => reject(err instanceof Error ? err : new Error(String(err || 'Errore server'))))
          [fnName](payload);
      } catch (e) {
        reject(e);
      }
    });
  }

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(handleLocalFallback_(fnName, payload || {}));
      } catch (err) {
        reject(err);
      }
    }, 60);
  });
}

function handleLocalFallback_(fnName, payload) {
  const db = loadLocalDb_();

  switch (fnName) {
    case 'apiGetPublicMeta':
      return {
        ok: true,
        societaList: db.societaList,
        gareList: db.gareList
      };

    case 'apiCheckGoogleSessionLogin': {
      let savedAtl = null;
      try {
        const rawSess = typeof spSafeGetStorage_ === 'function'
          ? spSafeGetStorage_('sp_session_atleta')
          : localStorage.getItem('sp_session_atleta');
        savedAtl = rawSess ? JSON.parse(rawSess) : null;
      } catch (e) {
        savedAtl = null;
      }
      if (savedAtl && savedAtl.email) {
        const targetEm = String(savedAtl.email || '').trim().toLowerCase();
        const found = (db.atletiList || []).find((a) => a && String(a.email || '').trim().toLowerCase() === targetEm);
        if (found) return { ok: true, role: 'atleta', atleta: found };
      }
      return { ok: true, role: null };
    }

    case 'apiLoginAtleta': {
      const email = String(payload.email || '').trim().toLowerCase();
      const pass = String(payload.password || '');
      const atl = (db.atletiList || []).find((a) => a && String(a.email || '').trim().toLowerCase() === email);
      if (!atl || (atl.password && atl.password !== pass)) {
        throw new Error('Credenziali atleta non valide (demo: atleta@kodokan.it / demo123).');
      }
      return { ok: true, atleta: atl };
    }

    case 'apiSalvaAtleta': {
      const email = String(payload.email || '').trim().toLowerCase();
      if (!email || !payload.cognome || !payload.nome) {
        throw new Error('Cognome, Nome ed Email sono obbligatori.');
      }
      const idx = (db.atletiList || []).findIndex((a) => a && String(a.email || '').trim().toLowerCase() === email);
      if (idx >= 0) {
        db.atletiList[idx] = Object.assign({}, db.atletiList[idx], payload, {
          password: payload.password || db.atletiList[idx].password
        });
        saveLocalDb_(db, 'Aggiornamento scheda Atleta');
        return { ok: true, atleta: db.atletiList[idx], updated: true };
      }
      const nuovo = Object.assign({
        id: 'atl-' + Date.now(),
        sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
        convocato: false,
        quotaPagata: false,
        approvato: false,
        dojoXp: 0,
        xp: 0
      }, payload);
      db.atletiList.push(nuovo);
      saveLocalDb_(db, 'Nuova scheda Atleta');
      return { ok: true, atleta: nuovo, updated: false };
    }

    case 'apiAggiungiXpAtleta': {
      const targetId = String(payload.id || '').trim();
      const targetEmail = String(payload.email || '').trim().toLowerCase();
      let idx = targetId
        ? db.atletiList.findIndex((a) => a && String(a.id || '').trim() === targetId)
        : -1;
      if (idx < 0 && targetEmail) {
        idx = db.atletiList.findIndex((a) => a && String(a.email || '').trim().toLowerCase() === targetEmail);
      }
      if (idx < 0) {
        throw new Error('Atleta non trovato per aggiornamento XP.');
      }

      const atl = db.atletiList[idx];
      const currentXp = Number(atl.dojoXp !== undefined ? atl.dojoXp : (atl.xp || 0)) || 0;
      const delta = Math.max(0, Math.round(Number(payload.xpDelta || 0) || 0));
      const nextXp = currentXp + delta;

      atl.dojoXp = nextXp;
      atl.xp = nextXp;
      atl.dojoLastPlayedAt = payload.timestamp || new Date().toISOString();
      if (!Array.isArray(atl.dojoXpHistory)) atl.dojoXpHistory = [];
      if (delta > 0) {
        atl.dojoXpHistory.unshift({
          xp: delta,
          totalAfter: nextXp,
          mode: String(payload.mode || ''),
          levelId: String(payload.levelId || payload.level || ''),
          score: Number.isFinite(Number(payload.score)) ? Math.round(Number(payload.score)) : 0,
          at: atl.dojoLastPlayedAt
        });
        if (atl.dojoXpHistory.length > 50) atl.dojoXpHistory = atl.dojoXpHistory.slice(0, 50);
      }

      saveLocalDb_(db);
      return { ok: true, atleta: atl, addedXp: delta, totalXp: nextXp };
    }

    case 'apiLoginMaestro': {
      const email = String(payload.email || '').trim().toLowerCase();
      const pass = String(payload.password || '');
      const soc = (db.societaList || []).find((s) => s && String(s.email || '').trim().toLowerCase() === email);
      if (!soc || (soc.pass && soc.pass !== pass)) {
        throw new Error('Credenziali Tecnico non valide (demo: maestro@kodokan.it / demo123).');
      }
      return buildMaestroPayload_(db, soc);
    }

    case 'apiGetSquadraMaestro': {
      const soc = (db.societaList || []).find((s) =>
        s && (
          (payload.societa && String(s.nome || '').trim().toLowerCase() === String(payload.societa).trim().toLowerCase()) ||
          (payload.email && String(s.email || '').trim().toLowerCase() === String(payload.email).trim().toLowerCase())
        )
      );
      if (!soc) throw new Error('Società non trovata.');
      return buildMaestroPayload_(db, soc);
    }

    case 'apiToggleConvocazioneMaestro': {
      const atl = db.atletiList.find((a) => a.id === payload.atletaId);
      if (!atl) throw new Error('Atleta non trovato.');
      atl.convocato = !atl.convocato;
      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === atl.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiToggleQuotaMaestro': {
      const atl = db.atletiList.find((a) => a.id === payload.atletaId);
      if (!atl) throw new Error('Atleta non trovato.');
      atl.quotaPagata = !atl.quotaPagata;
      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === atl.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiSalvaModificaAtletaMaestro': {
      const targetId = String(payload.id || '').trim();
      const targetEmail = String(payload.email || '').trim().toLowerCase();
      let idx = targetId
        ? db.atletiList.findIndex((a) => a && String(a.id || '').trim() === targetId)
        : -1;
      if (idx < 0 && targetEmail) {
        idx = db.atletiList.findIndex((a) => a && String(a.email || '').trim().toLowerCase() === targetEmail);
      }

      if (idx < 0) {
        const hasValidIdentity = Boolean(
          String(payload.cognome || '').trim() || String(payload.nome || '').trim()
        );
        if (payload.approvato === true && hasValidIdentity && payload.societa) {
          const nuovo = Object.assign({
            id: targetId || ('atl-' + Date.now()),
            sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
            convocato: false,
            quotaPagata: false,
            approvato: true
          }, payload);
          db.atletiList.push(nuovo);
          saveLocalDb_(db);
          const socNew = db.societaList.find((s) =>
            String(s.nome || '').trim().toLowerCase() === String(nuovo.societa || '').trim().toLowerCase()
          );
          return buildMaestroPayload_(db, socNew);
        }
        throw new Error('Atleta non trovato.');
      }

      const prevSocieta = db.atletiList[idx].societa;
      db.atletiList[idx] = Object.assign({}, db.atletiList[idx], payload);
      saveLocalDb_(db);
      const socRefName = db.atletiList[idx].societa || payload.societaRef || prevSocieta || '';
      const soc = db.societaList.find((s) =>
        String(s.nome || '').trim().toLowerCase() === String(socRefName).trim().toLowerCase()
      );
      return buildMaestroPayload_(db, soc);
    }

    case 'apiInviaConvocatiGara': {
      const ev = db.gareList.find((g) => g.id === payload.eventoId);
      if (!ev) throw new Error('Seleziona un evento valido.');
      const normText_ = typeof normChiaveIscrizione_ === 'function'
        ? normChiaveIscrizione_
        : (v) => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
      const normSocPayload = normText_(payload.societa);
      const soc = db.societaList.find((s) => normText_(s.nome) === normSocPayload);
      const convocati = (db.atletiList || []).filter((a) =>
        a && normText_(a.societa) === normSocPayload && a.convocato && a.approvato !== false
      );
      if (!convocati.length) throw new Error('Nessun atleta convocato nella squadra.');

      if (typeof dedupeInviiList_ === 'function') {
        db.inviiList = dedupeInviiList_(db.inviiList || [], db.notificheOrganizzatore);
      }

      const buildNameKey_ = (item) => {
        const c = normText_(item && item.cognome);
        const n = normText_(item && item.nome);
        return (c || n) ? `${c}|${n}` : '';
      };

      const existingIds = new Set();
      const existingNames = new Set();
      (db.inviiList || []).forEach((inv) => {
        if (inv.eventoId !== ev.id) return;
        (inv.atleti || []).forEach((item) => {
          const aid = normText_(item.atletaId || (item.id && !String(item.id).startsWith('isc-') ? item.id : ''));
          if (aid) existingIds.add(aid);
          const nameKey = buildNameKey_(item);
          if (nameKey) existingNames.add(nameKey);
        });
      });

      const nuoviConvocati = [];
      const batchIds = new Set();
      const batchNames = new Set();
      convocati.forEach((a) => {
        const aid = normText_(a.id);
        const nameKey = buildNameKey_(a);
        const isDupId = Boolean(aid && (existingIds.has(aid) || batchIds.has(aid)));
        const isDupName = Boolean(nameKey && (existingNames.has(nameKey) || batchNames.has(nameKey)));
        if (isDupId || isDupName) return;
        if (aid) batchIds.add(aid);
        if (nameKey) batchNames.add(nameKey);
        nuoviConvocati.push(a);
      });

      if (!nuoviConvocati.length) {
        throw new Error('Tutti gli atleti convocati risultano già iscritti a questo evento.');
      }

      const hasSchedule = typeof getEventSchedule_ === 'function' ? getEventSchedule_(ev).length > 0 : (ev.tipo === 'STAGE');
      const turnoVal = ev.tipo === 'STAGE' ? (payload.turnoStage || 'INTERO') : '';
      const attMode = hasSchedule ? (payload.attendanceMode || payload.attendance_mode || 'FULL') : '';
      const selDates = hasSchedule && Array.isArray(payload.selected_dates) ? payload.selected_dates.slice() : [];
      const rawSlotIds = Array.isArray(payload.slotIds) ? payload.slotIds : payload.selected_session_ids;
      const selSlotIds = hasSchedule && Array.isArray(rawSlotIds) ? rawSlotIds.slice() : [];
      const nowStamp = Date.now();
      const nuoviEntries = nuoviConvocati.map((a, idx) => ({
        id: 'isc-' + nowStamp + '-' + idx + '-' + a.id,
        atletaId: a.id,
        cognome: a.cognome,
        nome: a.nome,
        anno: a.anno,
        fascia: a.fascia,
        sesso: a.sesso,
        cintura: a.cintura,
        peso: a.peso,
        societa: a.societa,
        tessera: a.tessera,
        idFederale: a.idFederale,
        stato: 'Confermato',
        variazione: false,
        richiestaPendente: null,
        attendanceMode: attMode,
        attendance_mode: attMode,
        selected_dates: selDates.slice(),
        slotIds: selSlotIds.slice(),
        selected_session_ids: selSlotIds.slice()
      }));

      const existingInv = (db.inviiList || []).find((inv) =>
        inv.eventoId === ev.id &&
        normText_(inv.societa) === normSocPayload
      );

      if (existingInv) {
        existingInv.atleti = (existingInv.atleti || []).concat(nuoviEntries);
        const mergedTecnici = new Set([...(existingInv.tecnici || []), ...(payload.tecnici || [])].filter(Boolean));
        existingInv.tecnici = Array.from(mergedTecnici);
        if (turnoVal && !existingInv.turnoStage) existingInv.turnoStage = turnoVal;
        if (attMode) {
          existingInv.attendanceMode = attMode;
          existingInv.attendance_mode = attMode;
          existingInv.selected_dates = selDates.slice();
          existingInv.slotIds = selSlotIds.slice();
          existingInv.selected_session_ids = selSlotIds.slice();
        }
        existingInv.dataInvio = new Date().toISOString().slice(0, 10);
      } else {
        const invio = {
          id: 'inv-' + nowStamp,
          eventoId: ev.id,
          eventoTitolo: ev.titolo,
          tipoEvento: ev.tipo,
          turnoStage: turnoVal,
          attendanceMode: attMode,
          attendance_mode: attMode,
          selected_dates: selDates.slice(),
          slotIds: selSlotIds.slice(),
          selected_session_ids: selSlotIds.slice(),
          societa: payload.societa,
          dataInvio: new Date().toISOString().slice(0, 10),
          tecnici: payload.tecnici || [],
          atleti: nuoviEntries
        };
        db.inviiList.unshift(invio);
      }

      if (typeof dedupeInviiList_ === 'function') {
        db.inviiList = dedupeInviiList_(db.inviiList || [], db.notificheOrganizzatore);
      }

      saveLocalDb_(db);
      const result = buildMaestroPayload_(db, soc);
      result.inviatiCount = nuoviEntries.length;
      result.saltatiCount = convocati.length - nuoviEntries.length;
      return result;
    }

    case 'apiModificaDatiIscrizioneMaestro': {
      const dati = payload.dati || {};
      if (!Array.isArray(db.notificheOrganizzatore)) db.notificheOrganizzatore = [];
      let targetItem = null;
      let targetInv = null;
      const changes = [];
      const datiProposti = {};
      const fieldLabels = {
        cognome: 'Cognome',
        nome: 'Nome',
        anno: 'Anno',
        fascia: 'Classe',
        sesso: 'Sesso',
        cintura: 'Cintura',
        peso: 'Peso',
        tessera: 'Tessera',
        idFederale: 'ID Federale'
      };

      (db.inviiList || []).forEach((inv) => {
        if (inv.id !== payload.invioId) return;
        const item = (inv.atleti || []).find((x) => x.atletaId === payload.atletaId || x.id === payload.atletaId);
        if (!item) return;
        targetInv = inv;
        targetItem = item;
      });

      if (!targetItem || !targetInv) {
        throw new Error('Iscrizione atleta non trovata.');
      }
      if (targetItem.stato === 'Ritirato') {
        throw new Error('Questo atleta risulta già ritirato dalla gara.');
      }
      if (targetItem.richiestaPendente && targetItem.richiestaPendente.stato === 'IN_ATTESA') {
        throw new Error('Esiste già una richiesta in attesa di conferma per questo atleta.');
      }

      Object.keys(fieldLabels).forEach((key) => {
        if (dati[key] === undefined) return;
        const prevVal = String(targetItem[key] ?? '').trim();
        const nextVal = String(dati[key] ?? '').trim();
        datiProposti[key] = nextVal;
        if (prevVal !== nextVal) {
          changes.push(`${fieldLabels[key]}: ${prevVal || '—'} → ${nextVal || '—'}`);
        }
      });

      if (!changes.length) {
        throw new Error('Nessuna modifica rilevata rispetto ai dati attuali.');
      }

      const reqId = 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const nowIso = new Date().toISOString();
      const tecnicoNome = payload.tecnicoNome || (targetInv.tecnici && targetInv.tecnici[0]) || 'Tecnico';
      const atletaNome = `${targetItem.cognome || ''} ${targetItem.nome || ''}`.trim() || 'Atleta';
      const dettaglio = changes.join(' · ');

      targetItem.richiestaPendente = {
        id: reqId,
        tipo: 'MODIFICA_DATI',
        stato: 'IN_ATTESA',
        dataOra: nowIso,
        tecnico: tecnicoNome,
        societa: targetInv.societa,
        datiProposti,
        dettaglio
      };

      db.notificheOrganizzatore.unshift({
        id: reqId,
        richiestaId: reqId,
        tipo: 'MODIFICA_DATI',
        statoRichiesta: 'IN_ATTESA',
        invioId: targetInv.id,
        eventoId: targetInv.eventoId,
        eventoTitolo: targetInv.eventoTitolo,
        societa: targetInv.societa,
        tecnico: tecnicoNome,
        atletaId: targetItem.atletaId || targetItem.id,
        atletaNome,
        datiProposti,
        dettaglio,
        dataOra: nowIso,
        letta: false
      });

      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === payload.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiRitiraIscrizioneMaestro': {
      if (!Array.isArray(db.notificheOrganizzatore)) db.notificheOrganizzatore = [];
      let targetItem = null;
      let targetInv = null;

      (db.inviiList || []).forEach((inv) => {
        if (inv.id === payload.invioId) {
          const item = (inv.atleti || []).find((x) => x.atletaId === payload.atletaId || x.id === payload.atletaId);
          if (item) {
            targetInv = inv;
            targetItem = item;
          }
        }
      });

      if (!targetItem || !targetInv) {
        throw new Error('Iscrizione atleta non trovata.');
      }
      if (targetItem.stato === 'Ritirato') {
        throw new Error('Questo atleta risulta già ritirato dalla gara.');
      }
      if (targetItem.richiestaPendente && targetItem.richiestaPendente.stato === 'IN_ATTESA') {
        throw new Error('Esiste già una richiesta in attesa di conferma per questo atleta.');
      }

      const reqId = 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      const nowIso = new Date().toISOString();
      const tecnicoNome = payload.tecnicoNome || (targetInv.tecnici && targetInv.tecnici[0]) || 'Tecnico';
      const atletaNome = `${targetItem.cognome || ''} ${targetItem.nome || ''}`.trim() || 'Atleta';
      const meta = [targetItem.fascia, targetItem.peso].filter(Boolean).join(' · ');
      const dettaglio = meta ? `Richiesta ritiro dalla gara (${meta})` : 'Richiesta ritiro dalla gara';

      targetItem.richiestaPendente = {
        id: reqId,
        tipo: 'RITIRO',
        stato: 'IN_ATTESA',
        dataOra: nowIso,
        tecnico: tecnicoNome,
        societa: targetInv.societa,
        dettaglio
      };

      db.notificheOrganizzatore.unshift({
        id: reqId,
        richiestaId: reqId,
        tipo: 'RITIRO',
        statoRichiesta: 'IN_ATTESA',
        invioId: targetInv.id,
        eventoId: targetInv.eventoId,
        eventoTitolo: targetInv.eventoTitolo,
        societa: targetInv.societa,
        tecnico: tecnicoNome,
        atletaId: targetItem.atletaId || targetItem.id,
        atletaNome,
        dettaglio,
        dataOra: nowIso,
        letta: false
      });

      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === payload.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiConfermaRichiestaOrganizzatore': {
      const reqId = String(payload.richiestaId || '').trim();
      const invioId = String(payload.invioId || '').trim();
      const atletaId = String(payload.atletaId || '').trim();
      let targetInv = null;
      let targetItem = null;

      (db.inviiList || []).forEach((inv) => {
        if (targetItem) return;
        if (invioId && inv.id !== invioId) return;
        const found = (inv.atleti || []).find((x) => {
          if (reqId && x.richiestaPendente && x.richiestaPendente.id === reqId) return true;
          if (atletaId && (x.atletaId === atletaId || x.id === atletaId) && x.richiestaPendente && x.richiestaPendente.stato === 'IN_ATTESA') return true;
          return false;
        });
        if (found) {
          targetInv = inv;
          targetItem = found;
        }
      });

      const notif = (db.notificheOrganizzatore || []).find((n) =>
        (reqId && (n.id === reqId || n.richiestaId === reqId)) ||
        (invioId && atletaId && n.invioId === invioId && n.atletaId === atletaId && n.statoRichiesta === 'IN_ATTESA')
      ) || null;

      if (!targetItem && !notif) {
        throw new Error('Richiesta non trovata o già confermata.');
      }

      const pendingReq = (targetItem && targetItem.richiestaPendente) || notif;
      const reqTipo = pendingReq ? pendingReq.tipo : '';
      const nowIso = new Date().toISOString();

      if (targetItem) {
        if (reqTipo === 'RITIRO') {
          targetItem.stato = 'Ritirato';
          targetItem.variazione = true;
          targetItem.variazioneTipo = 'RITIRO';
          targetItem.variazioneNota = 'Ritiro confermato dall\'Organizzatore';
          targetItem.variazioneData = nowIso;
          targetItem.richiestaPendente = null;
          db.modificheCount = (db.modificheCount || 0) + 1;
        } else if (reqTipo === 'MODIFICA_DATI') {
          const datiProposti = (pendingReq && pendingReq.datiProposti) || {};
          ['cognome', 'nome', 'anno', 'fascia', 'sesso', 'cintura', 'peso', 'tessera', 'idFederale'].forEach((key) => {
            if (datiProposti[key] !== undefined) {
              targetItem[key] = String(datiProposti[key] ?? '').trim();
            }
          });
          const atlIdx = (db.atletiList || []).findIndex((a) => a.id === targetItem.atletaId);
          if (atlIdx >= 0) {
            ['cognome', 'nome', 'anno', 'fascia', 'sesso', 'cintura', 'peso', 'tessera', 'idFederale'].forEach((key) => {
              if (datiProposti[key] !== undefined) {
                db.atletiList[atlIdx][key] = String(datiProposti[key] ?? '').trim();
              }
            });
          }
          targetItem.stato = 'Confermato';
          targetItem.variazione = true;
          targetItem.variazioneTipo = 'MODIFICA_DATI';
          targetItem.variazioneNota = (pendingReq && pendingReq.dettaglio)
            ? `Modifica confermata: ${pendingReq.dettaglio}`
            : 'Modifica dati confermata dall\'Organizzatore';
          targetItem.variazioneData = nowIso;
          targetItem.richiestaPendente = null;
          if (targetItem.pesoUfficialeKg !== undefined && targetItem.pesoUfficialeKg !== null && targetItem.pesoUfficialeKg !== '' && typeof valutaPesoUfficialeGara_ === 'function') {
            const rival = valutaPesoUfficialeGara_(targetItem.pesoUfficialeKg, targetItem.peso);
            if (rival && rival.ok) {
              targetItem.pesoEsito = rival.esito;
              targetItem.pesoScartoKg = rival.scartoKg;
            }
          }
          db.modificheCount = (db.modificheCount || 0) + 1;
        }
      }

      if (notif) {
        notif.statoRichiesta = 'CONFERMATA';
        notif.confermataDataOra = nowIso;
        notif.letta = true;
        if (targetItem && reqTipo === 'MODIFICA_DATI') {
          notif.atletaNome = `${targetItem.cognome || ''} ${targetItem.nome || ''}`.trim() || notif.atletaNome;
        }
      }

      saveLocalDb_(db);
      if (typeof RaceDayStore !== 'undefined' && targetInv && targetInv.eventoId && targetItem) {
        RaceDayStore.syncFromIscrizioni(targetInv.eventoId, [targetItem]);
      }
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiSegnaNotificheOrganizzatoreLette': {
      if (Array.isArray(db.notificheOrganizzatore)) {
        const evId = String(payload.eventoId || '').trim();
        db.notificheOrganizzatore.forEach((n) => {
          if ((!evId || n.eventoId === evId) && n.statoRichiesta !== 'IN_ATTESA') {
            n.letta = true;
          }
        });
        saveLocalDb_(db);
      }
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiAggiungiStaffMaestro': {
      const staff = {
        id: 'st-' + Date.now(),
        sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
        societa: payload.societa,
        nome: payload.nome,
        ruolo: payload.ruolo || 'Allenatore',
        tecnicoId: payload.tecnicoId || '',
        email: payload.email || '',
        cintura: payload.cintura || '',
        tessera: payload.tessera || ''
      };
      const dup = db.staffList.some((s) =>
        s.societa === staff.societa && (
          (staff.tecnicoId && s.tecnicoId === staff.tecnicoId) ||
          (staff.email && s.email && s.email.toLowerCase() === staff.email.toLowerCase()) ||
          s.nome.toLowerCase() === staff.nome.toLowerCase()
        )
      );
      if (dup) throw new Error('Questo collaboratore è già presente nello staff della società.');
      db.staffList.push(staff);
      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === payload.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiRimuoviStaffMaestro': {
      db.staffList = (db.staffList || []).filter((s) => !(s.societa === payload.societa && s.id === payload.staffId));
      saveLocalDb_(db);
      const soc = db.societaList.find((s) => s.nome === payload.societa);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiSalvaIdentitaSocieta': {
      const oldNome = payload.societa;
      let soc = db.societaList.find((s) => s.nome === oldNome || (payload.societaId && s.id === payload.societaId));
      const nuovoNome = String(payload.nuovoNome || (soc && soc.nome) || oldNome || '').trim();
      if (!nuovoNome) throw new Error('La denominazione della società è obbligatoria.');
      if (!soc) {
        soc = {
          id: payload.societaId || 'soc-' + Date.now(),
          sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
          nome: nuovoNome,
          ente: payload.ente || 'FIJLKAM',
          codAff: payload.codAff || '',
          referente: payload.referente || '',
          email: payload.email || '',
          pass: payload.pass || '',
          contatto: payload.contatto || '',
          colore: payload.colore || '#0A84FF',
          colore2: payload.colore2 || '#E2E8F0',
          logo: payload.logo || ''
        };
        db.societaList.push(soc);
      } else {
        if (nuovoNome.toLowerCase() !== String(soc.nome || '').toLowerCase()) {
          const conflict = (db.societaList || []).some((s) => s && s.id !== soc.id && String(s.nome || '').toLowerCase() === nuovoNome.toLowerCase());
          if (conflict) throw new Error('Esiste già un\'altra società con questa denominazione.');
          const prevNome = soc.nome;
          soc.nome = nuovoNome;
          (db.atletiList || []).forEach((a) => { if (a && a.societa === prevNome) a.societa = nuovoNome; });
          (db.staffList || []).forEach((st) => { if (st && st.societa === prevNome) st.societa = nuovoNome; });
          (db.inviiList || []).forEach((inv) => { if (inv && inv.societa === prevNome) inv.societa = nuovoNome; });
          (db.palmaresList || []).forEach((p) => { if (p && p.ownerSocieta === prevNome) p.ownerSocieta = nuovoNome; });
        }
        if (payload.ente !== undefined) soc.ente = payload.ente;
        if (payload.codAff !== undefined) soc.codAff = payload.codAff;
        if (payload.referente !== undefined) soc.referente = payload.referente;
        if (payload.email !== undefined) soc.email = payload.email;
        if (payload.pass) soc.pass = payload.pass;
        if (payload.contatto !== undefined) soc.contatto = payload.contatto;
        if (payload.colore) soc.colore = payload.colore;
        if (payload.colore2 !== undefined) soc.colore2 = payload.colore2;
        if (payload.logo !== undefined && payload.logo !== '') soc.logo = payload.logo;
      }
      saveLocalDb_(db);
      return buildMaestroPayload_(db, soc);
    }

    case 'apiRegistraSocieta': {
      const cleanSocNome = String(payload.nome || '').trim();
      if (!cleanSocNome) throw new Error('Inserisci la denominazione della società.');
      const exists = (db.societaList || []).some((s) => s && String(s.nome || '').toLowerCase() === cleanSocNome.toLowerCase());
      if (exists) throw new Error('Esiste già una società con questa denominazione.');
      const newSoc = {
        id: 'soc-' + Date.now(),
        sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
        nome: payload.nome,
        ente: payload.ente || 'FIJLKAM',
        codAff: payload.codAff || '',
        referente: payload.referente,
        email: payload.email,
        pass: payload.pass,
        contatto: payload.contatto || '',
        colore: '#0A84FF',
        logo: ''
      };
      db.societaList.push(newSoc);
      if (payload.referente) {
        db.staffList.push({
          id: 'st-' + Date.now(),
          sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
          societa: newSoc.nome,
          nome: payload.referente,
          ruolo: 'Tecnico'
        });
      }
      saveLocalDb_(db);
      return { ok: true, societa: newSoc, societaList: db.societaList };
    }

    case 'apiRegistraOrganizzatore': {
      if (!Array.isArray(db.organizzatori)) db.organizzatori = [];
      const nome = String(payload.nome || '').trim();
      const email = String(payload.email || '').trim().toLowerCase();
      const pass = String(payload.password || payload.pass || '');
      const citta = String(payload.citta || '').trim();

      if (!nome || !email || !pass) {
        throw new Error('Inserisci nome/denominazione, email e password per registrare il profilo organizzatore.');
      }
      if (pass.length < 6) {
        throw new Error('La password deve contenere almeno 6 caratteri.');
      }
      const dup = db.organizzatori.some((o) => String(o.email || '').trim().toLowerCase() === email);
      if (dup) {
        throw new Error('Esiste già un profilo organizzatore registrato con questa email.');
      }

      const newOrg = {
        id: 'org-' + Date.now(),
        nome,
        email,
        pass,
        citta
      };
      db.organizzatori.push(newOrg);
      saveLocalDb_(db);
      return buildOrgPayload_(db, newOrg);
    }

    case 'apiLoginOrganizzatore': {
      const email = String(payload.email || '').trim().toLowerCase();
      const pass = String(payload.password || '');
      const org = findOrganizzatoreByEmail_(db, email);
      if (!org || (org.pass && org.pass !== pass)) {
        throw new Error('Credenziali organizzatore non valide (demo: eventi@sportpass.it / demo123).');
      }
      return buildOrgPayload_(db, org);
    }

    case 'apiGetDatiOrganizzatore': {
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiCreaEventoOrganizzatore': {
      const orgEmail = String(payload.organizzatoreEmail || payload.email || '').trim().toLowerCase();
      const ev = {
        id: 'ev-' + Date.now(),
        sportId: (window.SPORT_CONFIG && window.SPORT_CONFIG.activeSport) || 'judo',
        titolo: payload.titolo,
        tipo: payload.tipo || 'GARA',
        data: payload.data || new Date().toISOString().slice(0, 10),
        dataFine: payload.dataFine || '',
        scadenzaIscrizioni: payload.scadenzaIscrizioni || '',
        scadenzaOra: payload.scadenzaOra || '',
        scadenzaRegola: payload.scadenzaRegola || 'MANUALE',
        citta: payload.citta || '',
        impianto: payload.impianto || '',
        luogo: payload.luogo || 'Palazzetto Sport',
        classeEta: payload.classeEta || '',
        categorie: payload.categorie || '',
        quota: payload.quota || '',
        schedule: Array.isArray(payload.schedule) ? payload.schedule : (Array.isArray(payload.sessions) ? payload.sessions : []),
        sessions: Array.isArray(payload.sessions) ? payload.sessions : [],
        oraAccredito: payload.oraAccredito || '',
        oraFineAccredito: payload.oraFineAccredito || '',
        oraPeso: payload.oraPeso || '',
        oraInizio: payload.oraInizio || '',
        noteOrari: payload.noteOrari || '',
        programma: payload.programma || '',
        contatti: payload.contatti || '',
        note: payload.note || '',
        limiteModifiche: payload.limiteModifiche !== undefined && payload.limiteModifiche !== ''
          ? Math.max(0, parseInt(payload.limiteModifiche, 10) || 0)
          : 3,
        organizzatoreEmail: orgEmail
      };
      db.gareList.unshift(ev);
      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, orgEmail);
      const result = buildOrgPayload_(db, org);
      result.createdEvent = ev;
      return result;
    }

    case 'apiModificaEventoOrganizzatore': {
      const orgEmail = String(payload.organizzatoreEmail || payload.email || '').trim().toLowerCase();
      const evId = String(payload.id || '').trim();
      const ev = (db.gareList || []).find((g) => g.id === evId);
      if (!ev) throw new Error('Evento non trovato.');
      ev.titolo = payload.titolo || ev.titolo;
      ev.tipo = payload.tipo || ev.tipo;
      ev.data = payload.data || ev.data;
      ev.dataFine = payload.dataFine ?? '';
      ev.scadenzaIscrizioni = payload.scadenzaIscrizioni ?? '';
      ev.scadenzaOra = payload.scadenzaOra ?? '';
      ev.scadenzaRegola = payload.scadenzaRegola || 'MANUALE';
      ev.citta = payload.citta ?? '';
      ev.impianto = payload.impianto ?? '';
      ev.luogo = payload.luogo || ev.luogo;
      ev.classeEta = payload.classeEta ?? '';
      ev.categorie = payload.categorie ?? '';
      ev.quota = payload.quota ?? '';
      if (Array.isArray(payload.schedule)) {
        ev.schedule = payload.schedule;
      }
      if (Array.isArray(payload.sessions)) {
        ev.sessions = payload.sessions;
      }
      ev.oraAccredito = payload.oraAccredito ?? '';
      ev.oraFineAccredito = payload.oraFineAccredito ?? '';
      ev.oraPeso = payload.oraPeso ?? '';
      ev.oraInizio = payload.oraInizio ?? '';
      ev.noteOrari = payload.noteOrari ?? '';
      ev.programma = payload.programma ?? '';
      ev.contatti = payload.contatti ?? '';
      ev.note = payload.note ?? '';
      if (payload.limiteModifiche !== undefined && payload.limiteModifiche !== '') {
        ev.limiteModifiche = Math.max(0, parseInt(payload.limiteModifiche, 10) || 0);
      }
      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, orgEmail);
      const result = buildOrgPayload_(db, org);
      result.updatedEvent = ev;
      return result;
    }

    case 'apiSalvaLimiteModificheGara': {
      const lim = Math.max(0, parseInt(payload.limite, 10) || 0);
      const evId = String(payload.eventoId || '').trim();
      const orgEmail = String(payload.email || '').trim().toLowerCase();
      db.gareList.forEach((g) => {
        if (evId) {
          if (g.id === evId) g.limiteModifiche = lim;
        } else if (!orgEmail || String(g.organizzatoreEmail || '').trim().toLowerCase() === orgEmail) {
          g.limiteModifiche = lim;
        }
      });
      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, orgEmail);
      return buildOrgPayload_(db, org);
    }

    case 'apiInviaRichiestaFormato': {
      db.richiesteFormato.push({
        id: 'req-' + Date.now(),
        nota: payload.nota || '',
        email: payload.email || '',
        data: new Date().toISOString()
      });
      saveLocalDb_(db);
      return { ok: true };
    }

    case 'apiAggiungiLogDiarioAtleta': {
      const log = Object.assign({ id: 'log-' + Date.now() }, payload);
      db.diarioAtleta.unshift(log);
      saveLocalDb_(db);
      return { ok: true, logs: db.diarioAtleta.filter((l) => !payload.atletaEmail || l.atletaEmail === payload.atletaEmail) };
    }

    case 'apiGetDiarioAtleta':
      return {
        ok: true,
        logs: db.diarioAtleta.filter((l) => !payload.atletaEmail || l.atletaEmail === payload.atletaEmail)
      };

    case 'apiAggiungiNotaTaccuinoMaestro': {
      const nota = Object.assign({ id: 'tac-' + Date.now(), data: new Date().toISOString().slice(0, 10) }, payload);
      db.taccuinoMaestro.unshift(nota);
      saveLocalDb_(db);
      return { ok: true, note: db.taccuinoMaestro };
    }

    case 'apiGetTaccuinoMaestro':
      return { ok: true, note: db.taccuinoMaestro };

    case 'apiGetPalmares': {
      if (!Array.isArray(db.palmaresList)) db.palmaresList = [];
      const items = db.palmaresList.filter((item) => matchPalmaresEntryOwner_(item, payload));
      return { ok: true, items };
    }

    case 'apiSalvaVocePalmares': {
      if (!Array.isArray(db.palmaresList)) db.palmaresList = [];
      const titolo = String(payload.titolo || '').trim();
      if (!titolo) {
        throw new Error('Inserisci il titolo dell\'evento, gara, qualifica o merito sportivo.');
      }
      const allowedScopes = ['ATLETA', 'TECNICO', 'SOCIETA'];
      const scope = allowedScopes.includes(String(payload.scope || '').toUpperCase())
        ? String(payload.scope).toUpperCase()
        : 'ATLETA';

      const rawData = String(payload.data || '').trim();
      const validData = /^\d{4}-\d{2}-\d{2}$/.test(rawData) ? rawData : '';
      let annoStr = String(payload.anno || '').trim();
      if (!/^\d{4}$/.test(annoStr)) {
        annoStr = validData ? validData.slice(0, 4) : String(new Date().getFullYear());
      }

      const entryId = String(payload.id || '').trim() || ('palm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6));
      const cleanEntry = {
        id: entryId,
        scope,
        ownerId: String(payload.ownerId || '').trim(),
        ownerEmail: String(payload.ownerEmail || '').trim().toLowerCase(),
        ownerSocietaId: String(payload.ownerSocietaId || '').trim(),
        ownerSocieta: String(payload.ownerSocieta || '').trim(),
        ownerLabel: String(payload.ownerLabel || '').trim(),
        tipoMerito: String(payload.tipoMerito || 'MERITO').trim().toUpperCase(),
        anno: annoStr,
        data: validData,
        titolo: titolo.slice(0, 160),
        categoria: String(payload.categoria || '').trim().slice(0, 120),
        risultato: String(payload.risultato || '').trim().slice(0, 140),
        note: String(payload.note || '').trim().slice(0, 260),
        createdAt: String(payload.createdAt || new Date().toISOString())
      };

      const existingIdx = db.palmaresList.findIndex((x) => x && String(x.id || '') === entryId);
      if (existingIdx >= 0) {
        db.palmaresList[existingIdx] = Object.assign({}, db.palmaresList[existingIdx], cleanEntry);
      } else {
        db.palmaresList.unshift(cleanEntry);
      }

      saveLocalDb_(db, 'Salvataggio Taccuino Vittorie & Meriti');
      const items = db.palmaresList.filter((item) => matchPalmaresEntryOwner_(item, cleanEntry));
      return { ok: true, entry: cleanEntry, items };
    }

    case 'apiEliminaVocePalmares': {
      if (!Array.isArray(db.palmaresList)) db.palmaresList = [];
      const targetId = String(payload.id || '').trim();
      if (!targetId) {
        throw new Error('ID voce palmares non valido.');
      }
      const prevLen = db.palmaresList.length;
      db.palmaresList = db.palmaresList.filter((x) => x && String(x.id || '') !== targetId);
      if (db.palmaresList.length !== prevLen) {
        saveLocalDb_(db, 'Rimozione voce Palmares');
      }
      const items = payload.scope
        ? db.palmaresList.filter((item) => matchPalmaresEntryOwner_(item, payload))
        : [];
      return { ok: true, removedId: targetId, items };
    }

    case 'apiSalvaStaffEventoOrganizzatore': {
      if (!Array.isArray(db.staffEventoList)) db.staffEventoList = [];
      const eventoId = String(payload.eventoId || '').trim();
      const ev = (db.gareList || []).find((g) => g && g.id === eventoId);
      if (!ev) throw new Error('Seleziona prima un evento valido.');
      const nome = String(payload.nome || '').trim();
      if (!nome) throw new Error('Inserisci il nome e cognome del membro dello staff.');
      const allowedRoles = ['ACCREDITI', 'PESO', 'TATAMI', 'ARBITRI'];
      const ruolo = allowedRoles.includes(String(payload.ruolo || '').toUpperCase())
        ? String(payload.ruolo).toUpperCase()
        : 'ACCREDITI';
      const postazione = String(payload.postazione || '').trim();
      const rolePrefixMap = { ACCREDITI: 'ACC', PESO: 'PES', TATAMI: 'TAT', ARBITRI: 'ARB' };
      let codice = String(payload.codice || '').trim().toUpperCase().replace(/\s+/g, '');
      if (!codice) {
        const prefix = rolePrefixMap[ruolo] || 'STF';
        let rand = Math.floor(100 + Math.random() * 900);
        codice = `${prefix}-${rand}`;
        while (db.staffEventoList.some((s) => s && String(s.codice || '').toUpperCase() === codice)) {
          rand = Math.floor(100 + Math.random() * 900);
          codice = `${prefix}-${rand}`;
        }
      }

      const staffId = String(payload.id || '').trim();
      const dupCode = db.staffEventoList.some((s) =>
        s && s.id !== staffId && s.eventoId === eventoId && String(s.codice || '').toUpperCase() === codice
      );
      if (dupCode) {
        throw new Error(`Il codice operativo "${codice}" è già assegnato a un altro membro dello staff per questo evento.`);
      }

      if (staffId) {
        const idx = db.staffEventoList.findIndex((s) => s && s.id === staffId);
        if (idx < 0) throw new Error('Membro dello staff non trovato.');
        db.staffEventoList[idx] = Object.assign({}, db.staffEventoList[idx], {
          eventoId,
          nome,
          ruolo,
          postazione,
          codice,
          attivo: payload.attivo !== undefined ? Boolean(payload.attivo) : Boolean(db.staffEventoList[idx].attivo)
        });
      } else {
        db.staffEventoList.push({
          id: 'stev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          eventoId,
          nome,
          ruolo,
          postazione,
          codice,
          attivo: payload.attivo !== undefined ? Boolean(payload.attivo) : true,
          creatoIl: new Date().toISOString()
        });
      }

      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiToggleStaffEventoOrganizzatore': {
      if (!Array.isArray(db.staffEventoList)) db.staffEventoList = [];
      const staffId = String(payload.staffId || '').trim();
      const item = db.staffEventoList.find((s) => s && s.id === staffId);
      if (!item) throw new Error('Membro dello staff non trovato.');
      if (payload.attivo !== undefined) {
        item.attivo = Boolean(payload.attivo);
      } else if (payload.ruolo === undefined && payload.postazione === undefined) {
        item.attivo = !item.attivo;
      }
      const allowedRoles = ['ACCREDITI', 'PESO', 'TATAMI', 'ARBITRI'];
      if (payload.ruolo && allowedRoles.includes(String(payload.ruolo).toUpperCase())) {
        item.ruolo = String(payload.ruolo).toUpperCase();
      }
      if (payload.postazione !== undefined) {
        item.postazione = String(payload.postazione || '').trim();
      }
      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiRimuoviStaffEventoOrganizzatore': {
      const staffId = String(payload.staffId || '').trim();
      if (!staffId) throw new Error('ID staff non valido.');
      db.staffEventoList = (db.staffEventoList || []).filter((s) => s && s.id !== staffId);
      saveLocalDb_(db);
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiGetEventiPerAccessoStaff': {
      const gare = Array.isArray(db.gareList) ? db.gareList : [];
      const activeStaff = (db.staffEventoList || []).filter((s) => s && s.attivo);
      return {
        ok: true,
        gareList: gare,
        activeStationsCount: activeStaff.length
      };
    }

    case 'apiAccessoStaffGara':
    case 'apiGetDatiStaffGara': {
      const staffList = Array.isArray(db.staffEventoList) ? db.staffEventoList : [];
      const staffId = String(payload.staffId || '').trim();
      const eventoId = String(payload.eventoId || '').trim();
      const codice = String(payload.codice || '').trim().toUpperCase().replace(/\s+/g, '');

      let found = null;
      if (staffId) {
        found = staffList.find((s) => s && s.id === staffId && (!eventoId || s.eventoId === eventoId)) || null;
      }
      if (!found && codice) {
        found = staffList.find((s) =>
          s &&
          String(s.codice || '').trim().toUpperCase() === codice &&
          (!eventoId || s.eventoId === eventoId)
        ) || null;
      }
      if (!found) {
        throw new Error('Codice operativo staff non valido per l\'evento selezionato.');
      }
      if (!found.attivo) {
        throw new Error('Questa postazione staff è attualmente disabilitata dall\'Organizzatore.');
      }
      return buildStaffGaraPayload_(db, found);
    }

    case 'apiAggiornaAccreditoGara': {
      const eventoId = String(payload.eventoId || '').trim();
      if (!eventoId) throw new Error('Evento non specificato.');
      const staffId = String(payload.staffId || '').trim();
      let operatoreNome = 'Organizzatore';

      if (staffId) {
        const staffRec = (db.staffEventoList || []).find((s) => s && s.id === staffId && s.eventoId === eventoId);
        if (!staffRec || !staffRec.attivo) {
          throw new Error('Postazione staff non abilitata per questo evento.');
        }
        if (staffRec.ruolo !== 'ACCREDITI') {
          throw new Error('Operazione consentita esclusivamente alla postazione Accrediti.');
        }
        operatoreNome = staffRec.nome || 'Staff Accrediti';
      }

      const foundRef = trovaIscrizioneEventoInDb_(db, eventoId, payload.iscrizioneId, payload.atletaId);
      if (!foundRef) {
        throw new Error('Iscrizione atleta non trovata per questo evento.');
      }
      const { item } = foundRef;
      if (item.stato === 'Ritirato') {
        throw new Error('Impossibile accreditare un atleta ritirato dalla gara.');
      }

      const nextAccreditato = payload.accreditato !== undefined ? Boolean(payload.accreditato) : true;
      const nowIso = new Date().toISOString();
      item.accreditato = nextAccreditato;
      item.accreditoPagamentoOk = Boolean(payload.pagamentoOk);
      item.accreditoDocOk = payload.docOk !== undefined ? Boolean(payload.docOk) : true;
      item.accreditoNota = String(payload.nota || '').trim();
      item.accreditoDataOra = nextAccreditato ? nowIso : '';
      item.accreditoOperatore = nextAccreditato ? operatoreNome : '';

      saveLocalDb_(db);
      if (typeof RaceDayStore !== 'undefined') {
        RaceDayStore.setOfficialAccredito(eventoId, item, {
          accreditato: item.accreditato,
          stato: item.accreditato ? 'ok' : 'in_attesa',
          accreditoDataOra: item.accreditoDataOra,
          accreditoOperatore: item.accreditoOperatore,
          accreditoNota: item.accreditoNota,
          accreditoPagamentoOk: item.accreditoPagamentoOk
        });
      }

      if (staffId) {
        const staffRec = (db.staffEventoList || []).find((s) => s && s.id === staffId);
        return buildStaffGaraPayload_(db, staffRec);
      }
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiRegistraPesoUfficialeGara': {
      const eventoId = String(payload.eventoId || '').trim();
      if (!eventoId) throw new Error('Evento non specificato.');
      const ev = (db.gareList || []).find((g) => g && g.id === eventoId);
      if (!ev) throw new Error('Evento non trovato.');

      const staffId = String(payload.staffId || '').trim();
      let operatoreNome = 'Controllo Peso';

      if (staffId) {
        const staffRec = (db.staffEventoList || []).find((s) => s && s.id === staffId && s.eventoId === eventoId);
        if (!staffRec || !staffRec.attivo) {
          throw new Error('Postazione staff non abilitata per questo evento.');
        }
        if (staffRec.ruolo !== 'PESO') {
          throw new Error('Operazione consentita esclusivamente alla postazione Controllo Peso.');
        }
        operatoreNome = staffRec.nome || 'Staff Controllo Peso';
      }

      const foundRef = trovaIscrizioneEventoInDb_(db, eventoId, payload.iscrizioneId, payload.atletaId);
      if (!foundRef) {
        throw new Error('Iscrizione atleta non trovata per questo evento.');
      }
      const { item } = foundRef;
      if (item.stato === 'Ritirato') {
        throw new Error('Impossibile registrare il peso per un atleta ritirato dalla gara.');
      }

      if (payload.reset === true) {
        item.pesoUfficialeKg = null;
        item.pesoEsito = '';
        item.pesoScartoKg = null;
        item.pesoDataOra = '';
        item.pesoOperatore = '';
        item.pesoNota = '';
      } else {
        const rawNum = Number(String(payload.pesoKg ?? '').replace(',', '.'));
        if (!isFinite(rawNum) || rawNum < 10 || rawNum > 250) {
          throw new Error('Inserisci un peso ufficiale valido compreso tra 10 e 250 kg.');
        }
        const pesoVal = Math.round(rawNum * 100) / 100;
        const valRes = typeof valutaPesoUfficialeGara_ === 'function'
          ? valutaPesoUfficialeGara_(pesoVal, item.peso)
          : { ok: true, esito: 'IN_PESO', scartoKg: 0 };
        const esitoFinale = (payload.esito === 'IN_PESO' || payload.esito === 'FUORI_PESO')
          ? payload.esito
          : (valRes.esito || 'IN_PESO');

        item.pesoUfficialeKg = pesoVal;
        item.pesoEsito = esitoFinale;
        item.pesoScartoKg = valRes.scartoKg;
        item.pesoDataOra = new Date().toISOString();
        item.pesoOperatore = operatoreNome;
        item.pesoNota = String(payload.nota || '').trim();

        syncPesoUfficialeConDiario_(item, ev, db);
      }

      saveLocalDb_(db);
      if (typeof RaceDayStore !== 'undefined') {
        RaceDayStore.setOfficialPeso(eventoId, item, {
          stato: item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== ''
            ? (item.pesoEsito === 'FUORI_PESO' ? 'attenzione' : 'ok')
            : 'in_attesa',
          pesoKg: item.pesoUfficialeKg,
          pesoEsito: item.pesoEsito,
          pesoDataOra: item.pesoDataOra,
          pesoOperatore: item.pesoOperatore,
          pesoNota: item.pesoNota
        });
      }

      if (staffId) {
        const staffRec = (db.staffEventoList || []).find((s) => s && s.id === staffId);
        return buildStaffGaraPayload_(db, staffRec);
      }
      const org = findOrganizzatoreByEmail_(db, payload.email);
      return buildOrgPayload_(db, org);
    }

    case 'apiGetStatoGiornoGaraAtleta': {
      const atlId = String(payload.atletaId || '').trim().toLowerCase();
      const email = String(payload.email || '').trim().toLowerCase();
      const cognome = String(payload.cognome || '').trim().toLowerCase();
      const nome = String(payload.nome || '').trim().toLowerCase();

      const atlDb = (db.atletiList || []).find((a) => {
        if (!a) return false;
        if (atlId && String(a.id || '').trim().toLowerCase() === atlId) return true;
        if (email && String(a.email || '').trim().toLowerCase() === email) return true;
        return false;
      }) || null;

      const effId = atlId || (atlDb && String(atlDb.id || '').trim().toLowerCase()) || '';
      const effCognome = cognome || (atlDb && String(atlDb.cognome || '').trim().toLowerCase()) || '';
      const effNome = nome || (atlDb && String(atlDb.nome || '').trim().toLowerCase()) || '';
      const effTessera = String(payload.tessera || (atlDb && atlDb.tessera) || '').trim().toLowerCase();

      const sourceInvii = typeof dedupeInviiList_ === 'function'
        ? dedupeInviiList_(db.inviiList || [], db.notificheOrganizzatore)
        : (db.inviiList || []);

      const iscrizioniAtleta = [];
      sourceInvii.forEach((inv) => {
        if (!inv || !Array.isArray(inv.atleti)) return;
        inv.atleti.forEach((a) => {
          if (!a) return;
          const itemAid = String(a.atletaId || '').trim().toLowerCase();
          const itemTess = String(a.tessera || '').trim().toLowerCase();
          const itemCogn = String(a.cognome || '').trim().toLowerCase();
          const itemNome = String(a.nome || '').trim().toLowerCase();

          const matchById = Boolean(effId && itemAid && effId === itemAid);
          const matchByTess = Boolean(!matchById && effTessera && itemTess && effTessera === itemTess);
          const matchByName = Boolean(!matchById && !matchByTess && effCognome && effNome && itemCogn === effCognome && itemNome === effNome);

          if (matchById || matchByTess || matchByName) {
            iscrizioniAtleta.push(Object.assign({}, enrichIscrizioneWithAtletaMeta_(a, db), {
              invioId: inv.id,
              eventoId: inv.eventoId,
              eventoTitolo: inv.eventoTitolo,
              tipoEvento: inv.tipoEvento,
              turno: inv.turnoStage || (inv.tipoEvento === 'STAGE' ? 'INTERO' : 'Gara'),
              attendance_mode: a.attendance_mode || inv.attendance_mode || (inv.tipoEvento === 'STAGE' ? 'FULL' : ''),
              selected_dates: Array.isArray(a.selected_dates) ? a.selected_dates : (Array.isArray(inv.selected_dates) ? inv.selected_dates : []),
              selected_session_ids: Array.isArray(a.selected_session_ids) ? a.selected_session_ids : (Array.isArray(inv.selected_session_ids) ? inv.selected_session_ids : []),
              dataInvio: inv.dataInvio
            }));
          }
        });
      });

      return {
        ok: true,
        gareList: db.gareList || [],
        iscrizioniAtleta
      };
    }

    case 'apiSalvaIscrizioneStageAtleta': {
      const evId = String(payload.eventoId || '').trim();
      const ev = (db.gareList || []).find((g) => g && g.id === evId);
      if (!ev) throw new Error('Evento non trovato.');
      const atl = payload.atleta || {};
      const attMode = payload.attendanceMode || payload.attendance_mode || 'FULL';
      const selDates = Array.isArray(payload.selected_dates) ? payload.selected_dates.slice() : [];
      const rawSlotIds = Array.isArray(payload.slotIds) ? payload.slotIds : payload.selected_session_ids;
      const selSlotIds = Array.isArray(rawSlotIds) ? rawSlotIds.slice() : [];
      const socNome = String(atl.societa || 'Individuale').trim();

      const foundRef = trovaIscrizioneEventoInDb_(db, evId, '', atl.id || '');
      if (foundRef && foundRef.atleta) {
        foundRef.atleta.attendanceMode = attMode;
        foundRef.atleta.attendance_mode = attMode;
        foundRef.atleta.selected_dates = selDates;
        foundRef.atleta.slotIds = selSlotIds;
        foundRef.atleta.selected_session_ids = selSlotIds;
      } else {
        const nowStamp = Date.now();
        const entry = {
          id: 'isc-' + nowStamp + '-' + (atl.id || 'atl'),
          atletaId: atl.id || ('atl-' + nowStamp),
          cognome: atl.cognome || '',
          nome: atl.nome || '',
          anno: atl.anno || '',
          fascia: atl.fascia || '',
          sesso: atl.sesso || 'M',
          cintura: atl.cintura || 'Bianca',
          peso: atl.peso || '',
          societa: socNome,
          tessera: atl.tessera || '',
          idFederale: atl.idFederale || '',
          stato: 'Confermato',
          variazione: false,
          richiestaPendente: null,
          attendanceMode: attMode,
          attendance_mode: attMode,
          selected_dates: selDates,
          slotIds: selSlotIds,
          selected_session_ids: selSlotIds
        };
        const existingInv = (db.inviiList || []).find((inv) =>
          inv.eventoId === ev.id && String(inv.societa || '').trim().toLowerCase() === socNome.toLowerCase()
        );
        if (existingInv) {
          existingInv.atleti = (existingInv.atleti || []).concat([entry]);
          existingInv.dataInvio = new Date().toISOString().slice(0, 10);
        } else {
          db.inviiList.unshift({
            id: 'inv-' + nowStamp,
            eventoId: ev.id,
            eventoTitolo: ev.titolo,
            tipoEvento: ev.tipo || 'STAGE',
            turnoStage: 'INTERO',
            attendanceMode: attMode,
            attendance_mode: attMode,
            selected_dates: selDates,
            slotIds: selSlotIds,
            selected_session_ids: selSlotIds,
            societa: socNome,
            dataInvio: new Date().toISOString().slice(0, 10),
            tecnici: [],
            atleti: [entry]
          });
        }
      }
      saveLocalDb_(db);
      return { ok: true };
    }

    default:
      return { ok: true };
  }
}

function buildMaestroPayload_(db, soc) {
  const socNome = soc ? String(soc.nome || '').trim() : '';
  const normSoc = socNome.toLowerCase();
  const seenKeys = new Set();
  const squadra = (db.atletiList || []).filter((a) => {
    if (!a) return false;
    if (String(a.societa || '').trim().toLowerCase() !== normSoc) return false;
    const cognome = String(a.cognome || '').trim();
    const nome = String(a.nome || '').trim();
    if (!cognome && !nome) return false;
    const dedupKey = String(a.id || '').trim() ||
      (String(a.email || '').trim().toLowerCase()) ||
      (cognome.toLowerCase() + '|' + nome.toLowerCase());
    if (seenKeys.has(dedupKey)) return false;
    seenKeys.add(dedupKey);
    return true;
  });
  const rawInvii = (db.inviiList || []).filter((inv) => String(inv.societa || '').trim().toLowerCase() === normSoc);
  const cleanInvii = typeof dedupeInviiList_ === 'function' ? dedupeInviiList_(rawInvii) : rawInvii;
  return {
    ok: true,
    societa: soc || null,
    societaList: db.societaList,
    gareList: db.gareList,
    squadra,
    staff: db.staffList.filter((st) => String(st.societa || '').trim().toLowerCase() === normSoc),
    invii: cleanInvii
  };
}

function findOrganizzatoreByEmail_(db, email) {
  const norm = String(email || '').trim().toLowerCase();
  if (!norm || !Array.isArray(db.organizzatori)) return null;
  return db.organizzatori.find((o) => String(o.email || '').trim().toLowerCase() === norm) || null;
}

function enrichIscrizioneWithAtletaMeta_(a, db) {
  if (!a || typeof a !== 'object') return a;
  const atlList = (db && Array.isArray(db.atletiList)) ? db.atletiList : [];
  const targetAid = String(a.atletaId || '').trim().toLowerCase();
  const targetCogn = String(a.cognome || '').trim().toLowerCase();
  const targetNome = String(a.nome || '').trim().toLowerCase();
  const targetSoc = String(a.societa || '').trim().toLowerCase();

  const atl = atlList.find((cand) => {
    if (!cand) return false;
    if (targetAid && String(cand.id || '').trim().toLowerCase() === targetAid) return true;
    if (
      targetCogn &&
      targetNome &&
      String(cand.cognome || '').trim().toLowerCase() === targetCogn &&
      String(cand.nome || '').trim().toLowerCase() === targetNome &&
      (!targetSoc || String(cand.societa || '').trim().toLowerCase() === targetSoc)
    ) {
      return true;
    }
    return false;
  }) || null;

  return Object.assign({}, a, {
    nazionalita: a.nazionalita || (atl && atl.nazionalita) || 'ITA',
    dataNascita: a.dataNascita || (atl && atl.dataNascita) || '',
    cf: a.cf || (atl && atl.cf) || '',
    scadCert: a.scadCert || (atl && atl.scadCert) || '',
    scadTess: a.scadTess || (atl && atl.scadTess) || '',
    emailAtleta: a.emailAtleta || (atl && atl.email) || '',
    quotaSocietaOk: a.quotaSocietaOk !== undefined ? Boolean(a.quotaSocietaOk) : Boolean(atl && atl.quotaPagata)
  });
}

function trovaIscrizioneEventoInDb_(db, eventoId, iscrizioneId, atletaId) {
  const normEv = String(eventoId || '').trim();
  const normIsc = String(iscrizioneId || '').trim();
  const normAtl = String(atletaId || '').trim();
  if (!normEv) return null;

  const invii = Array.isArray(db.inviiList) ? db.inviiList : [];
  for (let i = 0; i < invii.length; i++) {
    const inv = invii[i];
    if (!inv || inv.eventoId !== normEv || !Array.isArray(inv.atleti)) continue;
    for (let j = 0; j < inv.atleti.length; j++) {
      const item = inv.atleti[j];
      if (!item) continue;
      if (normIsc && String(item.id || '') === normIsc) return { inv, item };
      if (normAtl && (String(item.atletaId || '') === normAtl || String(item.id || '') === normAtl)) return { inv, item };
    }
  }
  return null;
}

function calcolaRiepilogoGiornoGara_(iscrizioni) {
  const list = Array.isArray(iscrizioni) ? iscrizioni : [];
  const attivi = list.filter((i) => i && i.stato !== 'Ritirato');
  const ritirati = list.filter((i) => i && i.stato === 'Ritirato').length;
  const accreditati = attivi.filter((i) => Boolean(i.accreditato)).length;
  const mancantiAccredito = Math.max(0, attivi.length - accreditati);
  const pesatiList = attivi.filter((i) => i.pesoUfficialeKg !== undefined && i.pesoUfficialeKg !== null && i.pesoUfficialeKg !== '');
  const pesati = pesatiList.length;
  const inPeso = pesatiList.filter((i) => i.pesoEsito !== 'FUORI_PESO').length;
  const fuoriPeso = pesatiList.filter((i) => i.pesoEsito === 'FUORI_PESO').length;
  const mancantiPeso = Math.max(0, attivi.length - pesati);

  return {
    totaleIscritti: attivi.length,
    ritirati,
    accreditati,
    mancantiAccredito,
    pesati,
    inPeso,
    fuoriPeso,
    mancantiPeso
  };
}

function syncPesoUfficialeConDiario_(item, ev, db) {
  try {
    if (typeof loadPesateAtleti_ !== 'function' || typeof savePesateAtleti_ !== 'function') return;
    const enriched = enrichIscrizioneWithAtletaMeta_(item, db);
    const atlKey = String(enriched.atletaId || enriched.id || '').trim() || `${enriched.cognome || ''}-${enriched.nome || ''}`.trim();
    const entryId = `peso-gara-${ev.id}-${atlKey}`;
    const esitoLbl = item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO';
    const baseNota = `Peso ufficiale gara · ${ev.titolo || 'Evento'} (${esitoLbl})`;
    const fullNota = item.pesoNota ? `${baseNota} — ${item.pesoNota}` : baseNota;

    const existing = loadPesateAtleti_().filter((p) => p && String(p.id || '') !== entryId);
    existing.unshift({
      id: entryId,
      atletaId: String(enriched.atletaId || '').trim(),
      atletaEmail: String(enriched.emailAtleta || '').trim().toLowerCase(),
      atletaNome: `${enriched.cognome || ''} ${enriched.nome || ''}`.trim() || 'Atleta',
      societa: String(enriched.societa || '').trim(),
      categoriaPeso: String(enriched.peso || '').trim(),
      pesoKg: Number(item.pesoUfficialeKg),
      nota: fullNota.slice(0, 120),
      dataOraIso: item.pesoDataOra || new Date().toISOString(),
      registratoDa: 'gara'
    });
    savePesateAtleti_(existing);
  } catch (e) {}
}

function buildStaffGaraPayload_(db, staffRec) {
  if (!staffRec || !staffRec.attivo) {
    throw new Error('Postazione staff non attiva.');
  }
  let ev = (db.gareList || []).find((g) => g && g.id === staffRec.eventoId) || null;
  if (!ev) {
    throw new Error('Evento associato alla postazione non trovato.');
  }
  try {
    const extraRaw = localStorage.getItem('sp_eventi_extra_meta_v1');
    const extraMap = extraRaw ? JSON.parse(extraRaw) : null;
    if (extraMap && extraMap[ev.id]) {
      ev = Object.assign({}, ev, extraMap[ev.id]);
    }
  } catch (e) {}

  const sourceInvii = typeof dedupeInviiList_ === 'function'
    ? dedupeInviiList_(db.inviiList || [], db.notificheOrganizzatore)
    : (db.inviiList || []);

  const rawIscrizioni = [];
  sourceInvii.forEach((inv) => {
    if (!inv || inv.eventoId !== ev.id) return;
    (inv.atleti || []).forEach((a) => {
      rawIscrizioni.push(Object.assign({}, enrichIscrizioneWithAtletaMeta_(a, db), {
        invioId: inv.id,
        eventoId: inv.eventoId,
        evento: inv.eventoTitolo,
        tipoEvento: inv.tipoEvento,
        turno: inv.turnoStage || (inv.tipoEvento === 'STAGE' ? 'INTERO' : 'Gara'),
        attendance_mode: a.attendance_mode || inv.attendance_mode || (inv.tipoEvento === 'STAGE' ? 'FULL' : ''),
        selected_dates: Array.isArray(a.selected_dates) ? a.selected_dates : (Array.isArray(inv.selected_dates) ? inv.selected_dates : []),
        selected_session_ids: Array.isArray(a.selected_session_ids) ? a.selected_session_ids : (Array.isArray(inv.selected_session_ids) ? inv.selected_session_ids : []),
        dataInvio: inv.dataInvio
      }));
    });
  });

  const cleanIscrizioni = typeof dedupeIscrizioniList_ === 'function'
    ? dedupeIscrizioniList_(rawIscrizioni)
    : rawIscrizioni;

  return {
    ok: true,
    staff: {
      id: staffRec.id,
      eventoId: staffRec.eventoId,
      nome: staffRec.nome,
      ruolo: staffRec.ruolo,
      postazione: staffRec.postazione || '',
      codice: staffRec.codice,
      attivo: Boolean(staffRec.attivo)
    },
    evento: {
      id: ev.id,
      titolo: ev.titolo,
      tipo: ev.tipo || 'GARA',
      data: ev.data || '',
      luogo: ev.luogo || '',
      quota: ev.quota || '',
      oraAccredito: ev.oraAccredito || '',
      oraFineAccredito: ev.oraFineAccredito || '',
      oraPeso: ev.oraPeso || '',
      oraInizio: ev.oraInizio || '',
      noteOrari: ev.noteOrari || ''
    },
    iscrizioni: cleanIscrizioni,
    riepilogo: calcolaRiepilogoGiornoGara_(cleanIscrizioni)
  };
}

function buildOrgPayload_(db, org) {
  const orgEmail = org && org.email ? String(org.email).trim().toLowerCase() : '';
  const allGare = Array.isArray(db.gareList) ? db.gareList : [];
  const orgGareList = orgEmail
    ? allGare.filter((g) => {
        const owner = String(g.organizzatoreEmail || '').trim().toLowerCase();
        if (owner) return owner === orgEmail;
        return orgEmail === 'eventi@sportpass.it';
      })
    : allGare;
  const allowedEventIds = new Set(orgGareList.map((g) => g.id));

  const iscrizioni = [];
  const tecniciSet = new Set();
  const tecniciByEvent = {};

  const sourceInvii = typeof dedupeInviiList_ === 'function'
    ? dedupeInviiList_(db.inviiList || [], db.notificheOrganizzatore)
    : (db.inviiList || []);

  sourceInvii.forEach((inv) => {
    if (orgEmail && !allowedEventIds.has(inv.eventoId)) return;
    if (!tecniciByEvent[inv.eventoId]) tecniciByEvent[inv.eventoId] = new Set();
    (inv.tecnici || []).forEach((t) => {
      const key = inv.societa + '::' + t;
      tecniciSet.add(key);
      tecniciByEvent[inv.eventoId].add(key);
    });
    (inv.atleti || []).forEach((a) => {
      iscrizioni.push(Object.assign({}, enrichIscrizioneWithAtletaMeta_(a, db), {
        invioId: inv.id,
        eventoId: inv.eventoId,
        evento: inv.eventoTitolo,
        tipoEvento: inv.tipoEvento,
        turno: inv.turnoStage || (inv.tipoEvento === 'STAGE' ? 'INTERO' : 'Gara'),
        attendance_mode: a.attendance_mode || inv.attendance_mode || (inv.tipoEvento === 'STAGE' ? 'FULL' : ''),
        selected_dates: Array.isArray(a.selected_dates) ? a.selected_dates : (Array.isArray(inv.selected_dates) ? inv.selected_dates : []),
        selected_session_ids: Array.isArray(a.selected_session_ids) ? a.selected_session_ids : (Array.isArray(inv.selected_session_ids) ? inv.selected_session_ids : []),
        dataInvio: inv.dataInvio
      }));
    });
  });

  const cleanIscrizioni = typeof dedupeIscrizioniList_ === 'function'
    ? dedupeIscrizioniList_(iscrizioni)
    : iscrizioni;

  const staffEventoList = (db.staffEventoList || []).filter((s) => {
    if (!s) return false;
    if (!orgEmail) return true;
    return !s.eventoId || allowedEventIds.has(s.eventoId);
  });

  const notifiche = (db.notificheOrganizzatore || []).filter((n) => {
    if (!orgEmail) return true;
    return !n.eventoId || allowedEventIds.has(n.eventoId);
  });

  const tecniciByEventCount = {};
  Object.keys(tecniciByEvent).forEach((evId) => {
    tecniciByEventCount[evId] = tecniciByEvent[evId].size;
  });

  const safeProfile = org
    ? {
        id: org.id || '',
        nome: org.nome || org.email,
        email: org.email || '',
        citta: org.citta || ''
      }
    : null;

  return {
    ok: true,
    organizzatore: safeProfile,
    gareList: allGare,
    orgGareList,
    societaList: db.societaList,
    iscrizioni: cleanIscrizioni,
    staffEventoList,
    tecnici: Array.from(tecniciSet),
    tecniciByEventCount,
    notifiche,
    modificheCount: db.modificheCount || 0,
    limiteModifiche: orgGareList[0] ? (orgGareList[0].limiteModifiche ?? 3) : 3
  };
}

function apiGetPublicMeta() {
  return callServer('apiGetPublicMeta', {})
    .then((res) => {
      if (res) {
        if (Array.isArray(res.societaList)) {
          APP_STATE.societaList = res.societaList;
          popolaSelectSocieta();
        }
        if (Array.isArray(res.gareList)) {
          APP_STATE.gareList = res.gareList;
        }
      }
      return res;
    })
    .catch(() => null);
}

function checkGoogleSessionLogin() {
  return callServer('apiCheckGoogleSessionLogin', {})
    .then((res) => {
      if (res && res.role === 'atleta' && res.atleta && typeof caricaAtletaInForm === 'function') {
        APP_STATE.atleta = { loggedIn: true, email: res.atleta.email, data: res.atleta };
        caricaAtletaInForm(res.atleta);
      }
      return res;
    })
    .catch(() => null);
}

function normalizeEventScheduleSlot_(s, idx, includeWeight) {
  if (!s || typeof s !== 'object') return null;
  const toArr = (v) => {
    if (Array.isArray(v)) return Array.from(new Set(v.map((x) => String(x || '').trim()).filter(Boolean)));
    const str = String(v || '').trim();
    return str ? Array.from(new Set(str.split(',').map((x) => x.trim()).filter(Boolean))) : [];
  };
  const slot = {
    id: String(s.id || ('slot-' + idx + '-' + Date.now())),
    date: String(s.date !== undefined ? s.date : (s.data || '')).trim(),
    startTime: String(s.startTime !== undefined ? s.startTime : (s.oraInizio || '')).trim(),
    endTime: String(s.endTime !== undefined ? s.endTime : (s.oraFine || '')).trim(),
    label: String(s.label !== undefined ? s.label : (s.etichetta || '')).trim(),
    ageClasses: toArr(s.ageClasses !== undefined ? s.ageClasses : (s.classiEta || s.classeEta)),
    belts: toArr(s.belts !== undefined ? s.belts : s.cinture)
  };
  if (includeWeight) {
    slot.weightClasses = toArr(s.weightClasses !== undefined ? s.weightClasses : s.categoriePeso);
  }
  return slot;
}

function getEventSchedule_(ev) {
  if (!ev || typeof ev !== 'object') return [];
  const isGara = typeof window.normalizeEventTypeKey === 'function'
    ? window.normalizeEventTypeKey(ev.tipo) === 'gara'
    : String(ev.tipo || '').trim().toUpperCase() === 'GARA';
  const raw = Array.isArray(ev.schedule) && ev.schedule.length
    ? ev.schedule
    : (Array.isArray(ev.sessions) && ev.sessions.length ? ev.sessions : []);
  return raw.map((s, idx) => normalizeEventScheduleSlot_(s, idx, isGara)).filter(Boolean);
}

function getRegistrationAttendanceMode_(item) {
  if (!item || typeof item !== 'object') return '';
  return String(item.attendanceMode || item.attendance_mode || '').trim().toUpperCase();
}

function getRegistrationSlotIds_(item) {
  if (!item || typeof item !== 'object') return [];
  if (Array.isArray(item.slotIds) && item.slotIds.length) return item.slotIds.filter(Boolean);
  if (Array.isArray(item.selected_session_ids) && item.selected_session_ids.length) return item.selected_session_ids.filter(Boolean);
  return [];
}

function matchAthleteWeightToSlot_(athlete, weightClasses) {
  if (!Array.isArray(weightClasses) || !weightClasses.length) return true;
  const peso = String((athlete && athlete.peso) || '').trim().toLowerCase();
  if (!peso) return false;
  const sesso = String((athlete && athlete.sesso) || '').trim().toUpperCase();
  const cls = String((athlete && athlete.fascia) || '').trim().toLowerCase();
  return weightClasses.some((wc) => {
    const wNorm = String(wc || '').trim().toLowerCase();
    if (!wNorm) return false;
    if (wNorm === peso) return true;
    const parts = wNorm.split('·').map((p) => p.trim());
    const wPart = parts.length > 1 ? parts[parts.length - 1] : wNorm;
    if (wPart !== peso && !wNorm.includes(peso)) return false;
    if (sesso && (wNorm.includes(' m ') || wNorm.includes(' f '))) {
      if (sesso === 'M' && !wNorm.includes(' m ')) return false;
      if (sesso === 'F' && !wNorm.includes(' f ')) return false;
    }
    if (cls && parts.length > 1 && !wNorm.startsWith(cls + ' ')) return false;
    return true;
  });
}

function checkScheduleSlotMismatches_(ev, athletes, mode, selectedDates, selectedSlotIds) {
  const schedule = getEventSchedule_(ev);
  if (!schedule.length) return [];
  const normMode = String(mode || 'FULL').toUpperCase();
  if (normMode === 'FULL') return [];
  let targetSlots = [];
  if (normMode === 'DAY') {
    const dates = Array.isArray(selectedDates) ? selectedDates.filter(Boolean) : [];
    targetSlots = schedule.filter((s) => s.date && dates.includes(s.date));
  } else if (normMode === 'SLOTS' || normMode === 'SESSIONS') {
    const ids = Array.isArray(selectedSlotIds) ? selectedSlotIds.filter(Boolean) : [];
    targetSlots = schedule.filter((s) => ids.includes(s.id));
  }
  if (!targetSlots.length) return [];
  const isGara = typeof window.normalizeEventTypeKey === 'function'
    ? window.normalizeEventTypeKey(ev.tipo) === 'gara'
    : String(ev.tipo || '').trim().toUpperCase() === 'GARA';
  const mismatches = [];
  (Array.isArray(athletes) ? athletes : []).forEach((atl) => {
    if (!atl) return;
    const atlCls = String(atl.fascia || '').trim().toLowerCase();
    const atlBelt = String(atl.cintura || '').trim().toLowerCase();
    const matchesAny = targetSlots.some((slot) => {
      const clsOk = !slot.ageClasses.length || slot.ageClasses.some((c) => c.toLowerCase() === atlCls);
      const beltOk = !slot.belts.length || slot.belts.some((b) => b.toLowerCase() === atlBelt);
      const weightOk = !isGara || matchAthleteWeightToSlot_(atl, slot.weightClasses);
      return clsOk && beltOk && weightOk;
    });
    if (!matchesAny) {
      const name = [atl.cognome, atl.nome].filter(Boolean).join(' ') || 'Atleta';
      mismatches.push(name);
    }
  });
  return mismatches;
}

function getEventSessionDates_(ev) {
  if (!ev) return [];
  const schedule = getEventSchedule_(ev);
  const fromSchedule = Array.from(new Set(schedule.map((s) => s.date).filter(Boolean))).sort();
  if (fromSchedule.length) return fromSchedule;
  return ev.data ? [String(ev.data).trim()] : [];
}

function formatStageDateShort_(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}` : s;
}

function formatStageAttendanceSummary_(item, ev) {
  if (!item) return '';
  const mode = getRegistrationAttendanceMode_(item);
  const isStage = ev && typeof window.normalizeEventTypeKey === 'function'
    ? window.normalizeEventTypeKey(ev.tipo) === 'stage'
    : String((ev && ev.tipo) || item.tipoEvento || '').toUpperCase() === 'STAGE';
  if (mode === 'FULL') return isStage ? 'Stage completo' : 'Tutto l\'evento';
  if (mode === 'DAY') {
    const dates = Array.isArray(item.selected_dates) ? item.selected_dates.filter(Boolean) : [];
    return dates.length
      ? `Giorno: ${dates.map(formatStageDateShort_).join(', ')}`
      : 'Giorno singolo';
  }
  if (mode === 'SLOTS' || mode === 'SESSIONS') {
    const ids = getRegistrationSlotIds_(item);
    const schedule = getEventSchedule_(ev);
    if (schedule.length && ids.length) {
      const labels = ids.map((id) => {
        const ses = schedule.find((s) => s && s.id === id);
        if (!ses) return id;
        const dt = ses.date ? formatStageDateShort_(ses.date) : '';
        const tm = ses.startTime ? (ses.endTime ? `${ses.startTime}-${ses.endTime}` : ses.startTime) : '';
        return [ses.label || 'Fascia', dt, tm].filter(Boolean).join(' · ');
      });
      return labels.join(' | ');
    }
    return ids.length ? `${ids.length} fasci${ids.length === 1 ? 'a' : 'e'}` : 'Fasce selezionate';
  }
  if (item.turno && item.turno !== 'INTERO') return item.turno;
  if (item.turno === 'INTERO' || isStage) return 'Stage completo';
  return item.turno || '';
}
