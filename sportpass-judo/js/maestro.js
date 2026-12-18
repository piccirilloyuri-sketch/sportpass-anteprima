/* ==========================================================================
   SportPass - Judo | Modulo Maestro / Tecnico
   ========================================================================== */

let _pendingLogoBase64 = '';
let _tecFotoBase64 = '';
let _pendingTecSocLogoBase64 = '';
let _cachedTecQrSvgDataUri = '';
let _expandedClubKey = '';
let _editingSocKey = '';
let _pendingRitiraTarget = null;
let _editingInvioTarget = null;
let _invioConvocatiInFlight = false;
const _handledJoinReqKeys = new Set();
const _inFlightJoinReqKeys = new Set();

const TECNICI_PROFILES_KEY_ = 'sp_tecnici_profiles_v1';
const TECNICO_SESSION_KEY_ = 'sp_session_tecnico';
const DEMO_FREE_TECNICI_SEED_KEY_ = 'sp_demo_free_tecnici_seeded_v1';

function ensureDemoFreeTecnici_() {
  try {
    if (localStorage.getItem(DEMO_FREE_TECNICI_SEED_KEY_)) return;
    const list = loadTecniciProfiles_();
    const demoFree = [
      {
        id: 'TEC-FR01',
        nome: 'Marco',
        cognome: 'Ferri',
        sesso: 'M',
        dataNascita: '1988-05-14',
        fascia: 'Master',
        nazionalita: 'ITA',
        cintura: 'Nera 2° Dan',
        qualifica: 'Allenatore',
        tessera: 'FIJ-TEC-2041',
        peso: '-81 kg',
        email: 'marco.ferri@judo.it',
        password: 'demo123',
        foto: '',
        societaCollegata: null
      },
      {
        id: 'TEC-FR02',
        nome: 'Sara',
        cognome: 'Lombardi',
        sesso: 'F',
        dataNascita: '1993-09-22',
        fascia: 'Seniores',
        nazionalita: 'ITA',
        cintura: 'Nera 1° Dan',
        qualifica: 'Istruttore',
        tessera: 'FIJ-TEC-3188',
        peso: '-57 kg',
        email: 'sara.lombardi@judo.it',
        password: 'demo123',
        foto: '',
        societaCollegata: null
      }
    ];
    let changed = false;
    demoFree.forEach((d) => {
      if (!list.some((p) => String(p.email || '').toLowerCase() === d.email.toLowerCase())) {
        list.push(d);
        changed = true;
      }
    });
    if (changed) saveTecniciProfiles_(list);
    localStorage.setItem(DEMO_FREE_TECNICI_SEED_KEY_, '1');
  } catch (e) {}
}

function loadTecniciProfiles_() {
  const raw = typeof spSafeGetStorage_ === 'function'
    ? spSafeGetStorage_(TECNICI_PROFILES_KEY_)
    : (() => { try { return localStorage.getItem(TECNICI_PROFILES_KEY_); } catch (e) { return null; } })();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Formato profili tecnici non valido');
    }
    return parsed
      .filter((p) => p && typeof p === 'object' && !Array.isArray(p))
      .map((p, idx) => Object.assign({}, p, {
        id: String(p.id || ('TEC-REC' + idx)),
        nome: String(p.nome || ''),
        cognome: String(p.cognome || ''),
        email: String(p.email || '')
      }));
  } catch (e) {
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      spQuarantineCorruptedStorage_(TECNICI_PROFILES_KEY_, raw);
    }
    if (typeof spRecoverStoreFromLatestSnapshot_ === 'function') {
      const rec = spRecoverStoreFromLatestSnapshot_('tecniciProfiles');
      if (Array.isArray(rec)) {
        saveTecniciProfiles_(rec, { skipSnapshot: true });
        return rec;
      }
    }
    return [];
  }
}

function saveTecniciProfiles_(list, opts) {
  const clean = (Array.isArray(list) ? list : [])
    .filter((p) => p && typeof p === 'object' && !Array.isArray(p));
  const serialized = JSON.stringify(clean);
  if (typeof spSafeSetStorage_ === 'function') {
    spSafeSetStorage_(TECNICI_PROFILES_KEY_, serialized);
  } else {
    try { localStorage.setItem(TECNICI_PROFILES_KEY_, serialized); } catch (e) {}
  }
  if (!(opts && opts.skipSnapshot) && typeof spRecordAutoSnapshot_ === 'function') {
    spRecordAutoSnapshot_('Aggiornamento profilo Tecnico');
  }
}

function getSocietaCollegateProfilo_(profile) {
  if (!profile) return [];
  if (Array.isArray(profile.societaCollegate)) {
    return profile.societaCollegate.filter((s) => s && s.nome);
  }
  if (profile.societaCollegata && profile.societaCollegata.nome) {
    return [profile.societaCollegata];
  }
  return [];
}

function salvaSocietaCollegateProfilo_(profile, clubsList, activeSoc) {
  if (!profile) return;
  const cleanList = (clubsList || []).filter((s) => s && s.nome);
  const resolvedActive = activeSoc && activeSoc.nome
    ? activeSoc
    : (cleanList[0] || null);

  profile.societaCollegate = cleanList;
  if (resolvedActive) {
    profile.societaCollegata = resolvedActive;
  } else {
    delete profile.societaCollegata;
  }

  const list = loadTecniciProfiles_();
  const profEm = String(profile.email || '').toLowerCase();
  const idx = list.findIndex((p) => p && String(p.email || '').toLowerCase() === profEm);
  if (idx >= 0) {
    list[idx].societaCollegate = cleanList;
    if (resolvedActive) {
      list[idx].societaCollegata = resolvedActive;
    } else {
      delete list[idx].societaCollegata;
    }
    saveTecniciProfiles_(list);
  }
}

function getBeltClassTecnico_(cintura) {
  const val = String(cintura || '').trim();
  if (/^Bianco-Rossa/i.test(val)) return 'belt-BiancoRossa';
  if (/^Rossa/i.test(val)) return 'belt-Rossa';
  if (/^Nera/i.test(val)) return 'belt-Nera';
  const base = val.split(/\s+/)[0] || 'Nera';
  return 'belt-' + base;
}

function getNazionalitaTecnicoInfo_(code) {
  if (typeof getNazionalitaInfo_ === 'function') {
    return getNazionalitaInfo_(code);
  }
  const norm = String(code || 'ITA').trim().toUpperCase();
  const found = (typeof NAZIONALITA_LIST !== 'undefined' ? NAZIONALITA_LIST : []).find((n) => n.code === norm);
  return found || { code: norm || 'ITA', flag: '🏳️', label: norm || 'ITA' };
}

function getNazionalitaTecnicoValore_() {
  const sel = document.getElementById('tecNazionalita');
  if (!sel) return 'ITA';
  if (sel.value === 'ALTRO') {
    return (document.getElementById('tecNazionalitaCustom')?.value || '').trim().toUpperCase() || '';
  }
  return String(sel.value || 'ITA').trim().toUpperCase();
}

function aggiornaVisibilitaNazionalitaTecnico_() {
  const sel = document.getElementById('tecNazionalita');
  const customInp = document.getElementById('tecNazionalitaCustom');
  if (!sel || !customInp) return;
  const isAltro = sel.value === 'ALTRO';
  customInp.classList.toggle('hidden', !isAltro);
  if (!isAltro) customInp.value = '';
}

function impostaNazionalitaTecnicoInForm_(valore) {
  const sel = document.getElementById('tecNazionalita');
  const customInp = document.getElementById('tecNazionalitaCustom');
  if (!sel) return;
  const norm = String(valore || 'ITA').trim().toUpperCase() || 'ITA';
  const hasOpt = Array.from(sel.options).some((o) => o.value === norm && o.value !== 'ALTRO');
  if (hasOpt) {
    sel.value = norm;
    if (customInp) {
      customInp.value = '';
      customInp.classList.add('hidden');
    }
  } else {
    sel.value = 'ALTRO';
    if (customInp) {
      customInp.value = norm;
      customInp.classList.remove('hidden');
    }
  }
}

function formatDataTecnico_(isoDate) {
  if (typeof formatDataItaliana_ === 'function') return formatDataItaliana_(isoDate);
  const s = String(isoDate || '').trim();
  if (!s) return '--/--/----';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

function popolaCategoriePesoTecnico_(sessoOverride, fasciaOverride, selectedVal) {
  const sessoEl = document.getElementById('tecSesso');
  const fasciaEl = document.getElementById('tecFascia');
  const pesoEl = document.getElementById('tecPeso');
  if (!pesoEl) return;

  const sesso = sessoOverride || (sessoEl ? sessoEl.value : 'M') || 'M';
  const fascia = fasciaOverride !== undefined ? fasciaOverride : (fasciaEl ? fasciaEl.value : '');
  const prevVal = selectedVal !== undefined ? selectedVal : pesoEl.value;
  const list = typeof getListaPesiPerFascia_ === 'function'
    ? getListaPesiPerFascia_(sesso, fascia || 'Seniores')
    : [];

  pesoEl.innerHTML = '<option value="">Non gareggio / Opzionale</option>';
  list.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    pesoEl.appendChild(opt);
  });

  if (prevVal && list.includes(prevVal)) {
    pesoEl.value = prevVal;
  } else {
    pesoEl.value = '';
  }
}

function onCambioDataTecnico_() {
  const dataEl = document.getElementById('tecDataNascita');
  const fasciaEl = document.getElementById('tecFascia');
  if (!fasciaEl) return;
  const fascia = typeof calcolaFasciaJudo_ === 'function' ? calcolaFasciaJudo_(dataEl?.value || '') : '';
  fasciaEl.value = fascia;
  popolaCategoriePesoTecnico_();
}

function aggiornaAnteprimaFotoFormTecnico_() {
  const thumb = document.getElementById('tecFotoFormPreview');
  const hint = document.getElementById('tecFotoStatusHint');
  const nome = (document.getElementById('tecNome')?.value || '').trim();
  const cognome = (document.getElementById('tecCognome')?.value || '').trim();
  const ini = ((nome[0] || '') + (cognome[0] || '')).toUpperCase() || 'TC';

  if (thumb) {
    if (_tecFotoBase64) {
      thumb.innerHTML = `<img src="${_tecFotoBase64}" alt="Anteprima foto tecnico">`;
    } else {
      thumb.textContent = ini;
    }
  }
  if (hint) {
    hint.textContent = '';
    hint.classList.add('hidden');
  }
}

function onFotoTecnicoScelta_(inputOrEvent) {
  const input = inputOrEvent && inputOrEvent.target ? inputOrEvent.target : inputOrEvent;
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 360;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      _tecFotoBase64 = canvas.toDataURL('image/jpeg', 0.78);
      aggiornaAnteprimaFotoFormTecnico_();

      if (APP_STATE.maestro.profile) {
        APP_STATE.maestro.profile.foto = _tecFotoBase64;
        const list = loadTecniciProfiles_();
        const profEm = String(APP_STATE.maestro.profile.email || '').toLowerCase();
        const idx = list.findIndex((p) => p && String(p.email || '').toLowerCase() === profEm);
        if (idx >= 0) {
          list[idx].foto = _tecFotoBase64;
          saveTecniciProfiles_(list);
        }
        renderPassaportoTecnico_(APP_STATE.maestro.profile);
      }
      showToast('Foto profilo Tecnico aggiornata.');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function toggleExtraCampiTecnico_(forceShow) {
  const box = document.getElementById('tecExtraCampi');
  const btn = document.getElementById('btnToggleTecExtraCampi');
  if (!box) return;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : box.classList.contains('hidden');
  box.classList.toggle('hidden', !shouldShow);
  if (btn) btn.setAttribute('aria-expanded', shouldShow ? 'true' : 'false');
}

function mostraVistaAuthTecnico_(mode) {
  const isRegister = mode === 'register';
  const loginBox = document.getElementById('maeLoginFormBox');
  const regForm = document.getElementById('tecnicoProfileForm');
  const btnAnnulla = document.getElementById('btnAnnullaEditTecnico');
  const backToLoginRow = document.getElementById('maeBackToLoginRow');
  const isEditingLogged = Boolean(isRegister && APP_STATE.maestro.loggedIn && APP_STATE.maestro.profile);

  if (loginBox) loginBox.classList.toggle('hidden', isRegister);
  if (regForm) regForm.classList.toggle('hidden', !isRegister);
  if (isRegister) toggleExtraCampiTecnico_(false);
  if (btnAnnulla) {
    btnAnnulla.classList.toggle('hidden', !isEditingLogged);
  }
  if (backToLoginRow) {
    backToLoginRow.classList.toggle('hidden', isEditingLogged);
  }
  document.getElementById('tecGdprConsentBox')?.classList.toggle('hidden', isEditingLogged);
}

function caricaProfiloTecnicoInForm_(profile) {
  if (!profile) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  setVal('tecNome', profile.nome);
  setVal('tecCognome', profile.cognome);
  setVal('tecSesso', profile.sesso || 'M');
  setVal('tecDataNascita', profile.dataNascita || '');
  onCambioDataTecnico_();
  popolaCategoriePesoTecnico_(profile.sesso || 'M', document.getElementById('tecFascia')?.value || profile.fascia || '', profile.peso || '');
  impostaNazionalitaTecnicoInForm_(profile.nazionalita || 'ITA');
  setVal('tecCintura', profile.cintura || 'Nera 1° Dan');
  setVal('tecQualifica', profile.qualifica || 'Allenatore');
  setVal('tecTessera', profile.tessera || '');
  setVal('tecEmail', profile.email || '');
  setVal('tecPassword', '');
  _tecFotoBase64 = profile.foto || '';
  aggiornaAnteprimaFotoFormTecnico_();
}

function renderPassaportoTecnico_(profile) {
  if (!profile) return;
  const nome = (profile.nome || '').trim();
  const cognome = (profile.cognome || '').trim();
  const ini = ((nome[0] || '') + (cognome[0] || '')).toUpperCase() || 'TC';

  // 1. Foto personale
  const avatarEl = document.getElementById('tecAvatarPreview');
  if (avatarEl) {
    if (profile.foto) {
      avatarEl.innerHTML = `<img src="${profile.foto}" alt="Foto tecnico">`;
      avatarEl.classList.add('has-photo');
    } else {
      avatarEl.classList.remove('has-photo');
      avatarEl.innerHTML = `
        <div class="passport-photo-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          <span>${escHtml_(ini)}</span>
        </div>`;
    }
  }

  // Nome e Cognome + Qualifica + Classe/Peso opzionali
  const fullNameEl = document.getElementById('tecFullNameDisplay');
  if (fullNameEl) {
    fullNameEl.textContent = [nome, cognome.toUpperCase()].filter(Boolean).join(' ') || 'Tecnico SportPass';
  }

  const qualificaEl = document.getElementById('tecQualificaDisplay');
  if (qualificaEl) {
    qualificaEl.textContent = profile.qualifica || 'Tecnico Judo';
  }

  const classEl = document.getElementById('tecClassDisplay');
  if (classEl) {
    const fascia = profile.fascia || (typeof calcolaFasciaJudo_ === 'function' ? calcolaFasciaJudo_(profile.dataNascita) : '');
    classEl.textContent = fascia;
    classEl.classList.toggle('hidden', !fascia);
  }

  const weightEl = document.getElementById('tecWeightDisplay');
  if (weightEl) {
    weightEl.textContent = profile.peso || '';
    weightEl.classList.toggle('hidden', !profile.peso);
  }

  // 2. Cintura / Grado Dan
  const beltEl = document.getElementById('tecBeltBadge');
  if (beltEl) {
    const beltText = profile.cintura || 'Nera 1° Dan';
    beltEl.className = 'passport-belt-bar ' + getBeltClassTecnico_(beltText);
    beltEl.innerHTML = `<span class="belt-knot" aria-hidden="true"></span><span class="belt-label-text">${escHtml_(beltText)}</span>`;
  }

  // 3. Box Stato Società (solo consultazione nella card Passaporto Tecnico)
  const linkedClubs = getSocietaCollegateProfilo_(profile);
  const soc = APP_STATE.maestro.societa || profile.societaCollegata || linkedClubs[0] || null;
  const teamBadgeEl = document.getElementById('tecTeamBadge');
  const teamNameEl = document.getElementById('tecTeamName');
  const teamSubEl = document.getElementById('tecTeamSub');
  const colorsRowEl = document.getElementById('tecClubColorsRow');

  if (soc && soc.nome) {
    if (teamBadgeEl) {
      if (soc.logo) {
        teamBadgeEl.innerHTML = `<img src="${soc.logo}" alt="${escHtml_(soc.nome)}">`;
      } else {
        const abbr = soc.nome.split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'ASD';
        teamBadgeEl.textContent = abbr;
      }
    }
    if (teamNameEl) teamNameEl.textContent = soc.nome;
    const extraCount = Math.max(0, linkedClubs.length - 1);
    const subParts = [
      soc.ruolo || (soc.ente || 'FIJLKAM'),
      soc.citta,
      extraCount > 0 ? `+${extraCount} ${extraCount === 1 ? 'altra società' : 'altre società'}` : ''
    ].filter(Boolean);
    if (teamSubEl) teamSubEl.textContent = subParts.join(' · ') || 'Società Collegata';
    if (colorsRowEl) {
      colorsRowEl.classList.remove('hidden');
      const pSeg = document.getElementById('tecTeamColorPrimary');
      const sSeg = document.getElementById('tecTeamColorSecondary');
      if (pSeg) pSeg.style.backgroundColor = soc.colore || '#0A84FF';
      if (sSeg) sSeg.style.backgroundColor = soc.colore2 || '#E2E8F0';
    }
  } else {
    if (teamBadgeEl) teamBadgeEl.textContent = 'IND';
    if (teamNameEl) teamNameEl.textContent = 'Nessuna società collegata';
    if (teamSubEl) teamSubEl.textContent = 'Profilo Tecnico Individuale';
    if (colorsRowEl) colorsRowEl.classList.add('hidden');
  }

  // 4. QR Code + Bandiera e Nazionalità
  const tecIdQr = profile.id ? String(profile.id).trim() : '';
  const tecTesseraQr = profile.tessera ? String(profile.tessera).trim() : '';
  const fullNameTecQr = [nome, cognome].filter(Boolean).join(' ').trim();
  const hasTecQrData = Boolean(tecIdQr || fullNameTecQr || tecTesseraQr);
  const tecQrLines = [
    'SPORTPASS JUDO | TECNICO',
    tecIdQr ? `ID: ${tecIdQr}` : '',
    fullNameTecQr ? `Nome: ${fullNameTecQr}` : '',
    profile.qualifica ? `Qualifica: ${profile.qualifica}` : '',
    tecTesseraQr ? `Tessera: ${tecTesseraQr}` : '',
    soc && soc.nome ? `Societa: ${soc.nome}` : 'Stato: Tecnico Individuale',
    profile.cintura ? `Grado: ${profile.cintura}` : '',
    profile.nazionalita ? `Naz: ${profile.nazionalita}` : ''
  ].filter(Boolean);
  const qrPayload = tecQrLines.join('\n');
  const qrBox = document.getElementById('tecQrBox');
  const fallbackTecCode = tecTesseraQr || tecIdQr || '';
  if (typeof renderQrCodeBox_ === 'function') {
    const qrRes = renderQrCodeBox_(qrBox, {
      payload: qrPayload,
      hasData: hasTecQrData,
      fallbackCode: fallbackTecCode,
      missingMsg: 'Completa i dati per il QR',
      errorMsg: 'QR non disponibile',
      altText: 'QR Passaporto Tecnico',
      title: 'Tocca per ingrandire il QR Code',
      ariaLabel: 'Ingrandisci QR Code Passaporto Tecnico'
    });
    _cachedTecQrSvgDataUri = qrRes.ok ? qrRes.dataUri : '';
  } else {
    _cachedTecQrSvgDataUri = hasTecQrData && typeof buildQrDataUri_ === 'function' ? buildQrDataUri_(qrPayload) : '';
    if (qrBox) {
      if (_cachedTecQrSvgDataUri) {
        qrBox.classList.remove('is-fallback');
        qrBox.innerHTML = `<img src="${_cachedTecQrSvgDataUri}" alt="QR Passaporto Tecnico">`;
      } else {
        qrBox.classList.add('is-fallback');
        qrBox.textContent = fallbackTecCode || 'QR non disponibile';
      }
    }
  }

  const nazInfo = getNazionalitaTecnicoInfo_(profile.nazionalita || 'ITA');
  const flagSvgHtml = typeof renderFlagSvgHtml_ === 'function'
    ? renderFlagSvgHtml_(nazInfo)
    : `<span class="passport-flag-emoji" aria-hidden="true">${nazInfo.flag}</span>`;

  const heroFlagEl = document.getElementById('tecHeroFlagBadge');
  if (heroFlagEl) {
    const heroLabel = String(nazInfo.label || nazInfo.code || 'Italia');
    const heroCode = String(nazInfo.code || profile.nazionalita || 'ITA').toUpperCase();
    heroFlagEl.title = `${heroLabel} (${heroCode})`;
    heroFlagEl.setAttribute('aria-label', `Nazionalità: ${heroLabel}`);
    heroFlagEl.innerHTML = `<span class="passport-flag-icon" aria-hidden="true">${flagSvgHtml}</span><span class="passport-hero-flag-code">${escHtml_(heroCode)}</span>`;
  }

  const flagEl = document.getElementById('tecFlagBadge');
  if (flagEl) {
    const labelUpper = String(nazInfo.label || nazInfo.code || 'ITALIA').toUpperCase();
    flagEl.innerHTML = `<span class="passport-flag-icon" aria-hidden="true">${flagSvgHtml}</span><span class="passport-flag-name">${escHtml_(labelUpper)}</span>`;
  }

  // 5. Dettagli a fondo card
  const birthEl = document.getElementById('tecBirthDisplay');
  if (birthEl) birthEl.textContent = formatDataTecnico_(profile.dataNascita);

  const idShortEl = document.getElementById('tecIdShort');
  if (idShortEl) idShortEl.textContent = profile.tessera || profile.id || 'INDIVIDUALE';
}

function popolaDatalistSocietaTecnico_() {
  const dl = document.getElementById('tecSocExistingList');
  if (!dl) return;
  const list = APP_STATE.societaList || [];
  dl.innerHTML = list.map((s) => `<option value="${escHtml_(s.nome)}"></option>`).join('');
}

function aggiornaPreviewLogoCollegaSoc_(logoBase64, nome) {
  const prev = document.getElementById('tecSocLogoPreview');
  const hint = document.getElementById('tecSocLogoHint');
  if (prev) {
    if (logoBase64) {
      prev.innerHTML = `<img src="${logoBase64}" alt="Logo Società">`;
    } else {
      const abbr = String(nome || 'ASD').split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'ASD';
      prev.textContent = abbr;
    }
  }
  if (hint) {
    hint.textContent = logoBase64 ? 'Logo caricato ✓' : 'Opzionale';
  }
}

function onLogoCollegaSocietaScelto_(inputOrEvent) {
  const input = inputOrEvent && inputOrEvent.target ? inputOrEvent.target : inputOrEvent;
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      _pendingTecSocLogoBase64 = canvas.toDataURL('image/png');
      aggiornaPreviewLogoCollegaSoc_(_pendingTecSocLogoBase64, document.getElementById('tecSocNome')?.value || 'ASD');
      showToast('Logo società caricato.');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function apriFormCollegaSocieta_(isEdit) {
  const box = document.getElementById('tecClubLinkBox');
  const cta = document.getElementById('tecClubCtaCard');
  const titleEl = document.getElementById('tecClubFormTitle');
  const saveBtn = document.getElementById('btnSalvaCollegaSocieta');
  if (!box) return;

  const hasLinked = getSocietaCollegateProfilo_(APP_STATE.maestro.profile).length > 0;
  if (hasLinked && !isEdit) {
    box.classList.add('hidden');
    return;
  }

  popolaDatalistSocietaTecnico_();
  const soc = (isEdit && (APP_STATE.maestro.societa || (APP_STATE.maestro.profile && APP_STATE.maestro.profile.societaCollegata))) || null;
  if (titleEl) {
    titleEl.textContent = soc ? 'Modifica Società Collegata' : 'Collega o Registra Società';
  }
  if (saveBtn) {
    saveBtn.textContent = soc ? 'Salva Modifiche Società' : 'Salva e Sblocca Dashboard Squadra';
  }

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v !== undefined && v !== null ? v : '';
  };

  setVal('tecSocNome', soc ? soc.nome : '');
  setVal('tecSocCitta', soc ? (soc.citta || '') : '');
  setVal('tecSocRuolo', soc ? (soc.ruolo || 'Direttore Tecnico') : 'Direttore Tecnico');
  setVal('tecSocColore1', (soc && /^#[0-9A-Fa-f]{6}$/.test(soc.colore || '')) ? soc.colore : '#0A84FF');
  setVal('tecSocColore2', (soc && /^#[0-9A-Fa-f]{6}$/.test(soc.colore2 || '')) ? soc.colore2 : '#E2E8F0');
  _pendingTecSocLogoBase64 = (soc && soc.logo) ? soc.logo : '';
  aggiornaPreviewLogoCollegaSoc_(_pendingTecSocLogoBase64, soc ? soc.nome : 'ASD');

  if (typeof spOpenSubsectionModal_ === 'function') {
    const modalTitle = soc ? 'Modifica Società Collegata' : 'Collega o Registra Società';
    spOpenSubsectionModal_(box, modalTitle);
  } else {
    if (cta) cta.classList.add('hidden');
    box.classList.remove('hidden');
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function chiudiFormCollegaSocieta_() {
  const box = document.getElementById('tecClubLinkBox');
  const cta = document.getElementById('tecClubCtaCard');
  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecClubLinkBox' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_({ skipOnClose: true });
  }
  if (box) box.classList.add('hidden');
  const hasSoc = Boolean(APP_STATE.maestro.societa && APP_STATE.maestro.societa.nome);
  if (cta) cta.classList.toggle('hidden', hasSoc);
}

function sbloccaDashboardSocietaTecnico_(socObj, shouldReload) {
  if (!socObj || !socObj.nome) return;
  APP_STATE.maestro.societa = socObj;

  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecClubLinkBox' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_({ skipOnClose: true });
  }
  document.getElementById('tecClubCtaCard')?.classList.add('hidden');
  document.getElementById('tecClubLinkBox')?.classList.add('hidden');
  document.getElementById('maestro-dashboard')?.classList.remove('hidden');

  if (APP_STATE.maestro.profile) {
    renderPassaportoTecnico_(APP_STATE.maestro.profile);
  }

  applicaDatiMaestro({
    societa: socObj,
    squadra: APP_STATE.maestro.squadra || [],
    staff: APP_STATE.maestro.staff || [],
    invii: APP_STATE.maestro.invii || []
  });

  if (shouldReload !== false) {
    ricaricaSquadraMaestro().then(() => {
      if (APP_STATE.maestro.societa) {
        APP_STATE.maestro.societa = Object.assign({}, socObj, APP_STATE.maestro.societa, {
          citta: socObj.citta || APP_STATE.maestro.societa.citta || '',
          ruolo: socObj.ruolo || APP_STATE.maestro.societa.ruolo || '',
          colore: socObj.colore || APP_STATE.maestro.societa.colore || '#0A84FF',
          colore2: socObj.colore2 || APP_STATE.maestro.societa.colore2 || '#E2E8F0',
          logo: socObj.logo || APP_STATE.maestro.societa.logo || ''
        });
      }
      if (APP_STATE.maestro.profile) {
        renderPassaportoTecnico_(APP_STATE.maestro.profile);
      }
    });
  }
}

function salvaECollegaSocietaTecnico_(event) {
  if (event) event.preventDefault();
  const profile = APP_STATE.maestro.profile;
  if (!profile) return;
  if (getSocietaCollegateProfilo_(profile).length > 0) {
    document.getElementById('tecClubLinkBox')?.classList.add('hidden');
    return;
  }

  const nome = (document.getElementById('tecSocNome')?.value || '').trim();
  const citta = (document.getElementById('tecSocCitta')?.value || '').trim();
  const ruolo = document.getElementById('tecSocRuolo')?.value || 'Direttore Tecnico';
  const colore = document.getElementById('tecSocColore1')?.value || '#0A84FF';
  const colore2 = document.getElementById('tecSocColore2')?.value || '#E2E8F0';

  if (!nome) {
    showGlobalMsg('Inserisci il Nome della Società / ASD.', 'warn');
    return;
  }

  const existingSoc = (APP_STATE.societaList || []).find((s) => s.nome.toLowerCase() === nome.toLowerCase());
  const socObj = {
    id: (existingSoc && existingSoc.id) || 'soc-' + Date.now().toString(36),
    nome: existingSoc ? existingSoc.nome : nome,
    ente: (existingSoc && existingSoc.ente) || 'FIJLKAM',
    referente: `${profile.nome || ''} ${profile.cognome || ''}`.trim() || (existingSoc && existingSoc.referente) || '',
    citta,
    ruolo,
    colore,
    colore2,
    logo: _pendingTecSocLogoBase64 || (existingSoc && existingSoc.logo) || ''
  };

  if (existingSoc) {
    Object.assign(existingSoc, socObj);
  } else {
    APP_STATE.societaList = APP_STATE.societaList || [];
    APP_STATE.societaList.push(socObj);
    callServer('apiSalvaIdentitaSocieta', {
      societaId: socObj.id,
      societa: socObj.nome,
      nuovoNome: socObj.nome,
      ente: socObj.ente,
      referente: socObj.referente,
      colore: socObj.colore,
      colore2: socObj.colore2,
      logo: socObj.logo
    }).catch(() => {});
  }
  if (typeof popolaSelectSocieta === 'function') popolaSelectSocieta();

  const clubs = getSocietaCollegateProfilo_(profile);
  const existClubIdx = clubs.findIndex(
    (c) => (c.id && c.id === socObj.id) || String(c.nome || '').toLowerCase() === socObj.nome.toLowerCase()
  );
  if (existClubIdx >= 0) {
    clubs[existClubIdx] = Object.assign({}, clubs[existClubIdx], socObj);
  } else {
    clubs.push(socObj);
  }
  salvaSocietaCollegateProfilo_(profile, clubs, socObj);

  sbloccaDashboardSocietaTecnico_(socObj, true);
  showGlobalMsg(`Società "${socObj.nome}" collegata! Dashboard Squadra & Convocazioni attiva.`, 'ok');
  showToast('Società collegata!');
}

function selezionaSocietaAttivaTecnico_(socKey) {
  const profile = APP_STATE.maestro.profile;
  if (!profile || !socKey) return;
  const clubs = getSocietaCollegateProfilo_(profile);
  const target = clubs.find(
    (c) => c.id === socKey || String(c.nome || '').toLowerCase() === String(socKey).toLowerCase()
  );
  if (!target) return;

  salvaSocietaCollegateProfilo_(profile, clubs, target);
  toggleFormSocietaMaestro_(false);
  sbloccaDashboardSocietaTecnico_(target, true);
  showToast(`Società attiva: ${target.nome}`);
}

function scollegaSocietaTecnico_(socKey) {
  const profile = APP_STATE.maestro.profile;
  if (!profile) return;

  const clubs = getSocietaCollegateProfilo_(profile);
  const currentSoc = APP_STATE.maestro.societa || profile.societaCollegata || null;
  const targetKey = socKey || (currentSoc && (currentSoc.id || currentSoc.nome)) || '';
  const removed = clubs.find(
    (c) => c.id === targetKey || String(c.nome || '').toLowerCase() === String(targetKey).toLowerCase()
  ) || currentSoc;

  const remaining = clubs.filter((c) => {
    if (!removed) return false;
    const sameId = removed.id && c.id && c.id === removed.id;
    const sameName = String(c.nome || '').toLowerCase() === String(removed.nome || '').toLowerCase();
    return !(sameId || sameName);
  });

  if (remaining.length > 0) {
    const isRemovingActive = !currentSoc ||
      (removed && ((removed.id && currentSoc.id === removed.id) ||
        String(removed.nome || '').toLowerCase() === String(currentSoc.nome || '').toLowerCase()));
    const nextActive = isRemovingActive ? remaining[0] : currentSoc;
    salvaSocietaCollegateProfilo_(profile, remaining, nextActive);
    toggleFormSocietaMaestro_(false);
    if (isRemovingActive) {
      sbloccaDashboardSocietaTecnico_(nextActive, true);
      showToast(`Società scollegata dal tuo profilo (atleti salvati). Attiva: ${nextActive.nome}`);
    } else {
      renderPassaportoTecnico_(profile);
      renderSocietaCollegateMaestro_();
      showToast('Società scollegata dal tuo profilo (società e atleti restano salvati).');
    }
    return;
  }

  salvaSocietaCollegateProfilo_(profile, [], null);

  APP_STATE.maestro.societa = null;
  APP_STATE.maestro.squadra = [];
  APP_STATE.maestro.staff = [];
  APP_STATE.maestro.invii = [];
  _pendingTecSocLogoBase64 = '';
  _expandedClubKey = '';
  _editingSocKey = '';

  document.getElementById('maestro-dashboard')?.classList.add('hidden');
  document.getElementById('tecClubLinkBox')?.classList.add('hidden');
  document.getElementById('tecClubCtaCard')?.classList.remove('hidden');
  setAccentColor('#0A84FF');
  renderPassaportoTecnico_(profile);
  renderStatoRichiestaTecnico_();
  if (typeof popolaSelectAtletiTaccuino === 'function') popolaSelectAtletiTaccuino();
  if (typeof spRenderPalmaresScope_ === 'function') spRenderPalmaresScope_('SOCIETA');
  if (typeof spCaricaPalmaresScope_ === 'function') spCaricaPalmaresScope_('TECNICO');
  showToast('Società scollegata dal tuo profilo (società e lista atleti restano salvati).');
}

function attivaSessioneTecnico_(profile) {
  if (!profile) return;
  APP_STATE.maestro.loggedIn = true;
  APP_STATE.maestro.email = profile.email;
  APP_STATE.maestro.profile = profile;
  _tecFotoBase64 = profile.foto || '';

  try {
    localStorage.setItem(TECNICO_SESSION_KEY_, JSON.stringify({ email: profile.email }));
  } catch (e) {}

  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecnicoProfileForm' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_({ skipOnClose: true });
  }
  document.getElementById('maestro-login-card')?.classList.add('hidden');
  document.getElementById('tecnico-profile-view')?.classList.remove('hidden');
  document.getElementById('tecPalmaresCard')?.classList.add('hidden');
  document.getElementById('btnTecTogglePalmaresCard')?.setAttribute('aria-expanded', 'false');
  document.getElementById('socPalmaresBox')?.classList.add('hidden');
  document.getElementById('btnSocTogglePalmaresBox')?.setAttribute('aria-expanded', 'false');
  document.getElementById('diarioBoxMaestro')?.classList.add('hidden');
  document.body.classList.remove('taccuino-fullview-open');

  const linkedList = getSocietaCollegateProfilo_(profile);
  const linkedSoc = (profile.societaCollegata && profile.societaCollegata.nome)
    ? profile.societaCollegata
    : (linkedList[0] || APP_STATE.maestro.societa || null);
  if (linkedSoc && linkedSoc.nome) {
    sbloccaDashboardSocietaTecnico_(linkedSoc, true);
  } else {
    APP_STATE.maestro.societa = null;
    document.getElementById('maestro-dashboard')?.classList.add('hidden');
    document.getElementById('tecClubLinkBox')?.classList.add('hidden');
    document.getElementById('tecClubCtaCard')?.classList.remove('hidden');
    renderPassaportoTecnico_(profile);
    renderStatoRichiestaTecnico_();
  }

  if (typeof popolaSelectAtletiTaccuino === 'function') popolaSelectAtletiTaccuino();
  if (typeof spCaricaPalmaresScope_ === 'function') {
    spCaricaPalmaresScope_('TECNICO');
    if (APP_STATE.maestro.societa) spCaricaPalmaresScope_('SOCIETA');
    else if (typeof spRenderPalmaresScope_ === 'function') spRenderPalmaresScope_('SOCIETA');
  }
}

function salvaProfiloTecnico_(event) {
  if (event) event.preventDefault();
  const val = (id) => (document.getElementById(id)?.value || '').trim();

  const nome = val('tecNome');
  const cognome = val('tecCognome');
  const email = val('tecEmail');
  const password = document.getElementById('tecPassword')?.value || '';
  const isEditing = Boolean(APP_STATE.maestro.loggedIn && APP_STATE.maestro.profile);

  if (!nome || !cognome || !email) {
    if (!email) toggleExtraCampiTecnico_(true);
    showGlobalMsg('Nome, Cognome ed Email sono obbligatori.', 'warn');
    return;
  }
  if (!isEditing && password.length < 6) {
    toggleExtraCampiTecnico_(true);
    showGlobalMsg('Inserisci una password di almeno 6 caratteri.', 'warn');
    return;
  }
  if (!isEditing && typeof spValidateGdprConsents_ === 'function' && !spValidateGdprConsents_('tec')) {
    return;
  }

  const list = loadTecniciProfiles_();
  const prevEmail = isEditing ? String(APP_STATE.maestro.profile.email || '').toLowerCase() : '';
  const existingIdx = list.findIndex((p) => p && String(p.email || '').toLowerCase() === (prevEmail || email.toLowerCase()));
  const existing = existingIdx >= 0 ? list[existingIdx] : null;

  if (!isEditing && existing) {
    showGlobalMsg('Esiste già un profilo tecnico con questa email. Usa "Accedi".', 'warn');
    return;
  }

  const dataNascita = val('tecDataNascita');
  const fascia = val('tecFascia') || (typeof calcolaFasciaJudo_ === 'function' ? calcolaFasciaJudo_(dataNascita) : '');
  const profile = {
    id: (existing && existing.id) || 'TEC-' + Date.now().toString(36).toUpperCase().slice(-5),
    nome,
    cognome,
    sesso: val('tecSesso') || 'M',
    dataNascita,
    fascia,
    nazionalita: (getNazionalitaTecnicoValore_() || 'ITA').toUpperCase(),
    cintura: val('tecCintura') || 'Nera 1° Dan',
    qualifica: val('tecQualifica') || 'Allenatore',
    tessera: val('tecTessera'),
    peso: val('tecPeso'),
    email,
    password: password || (existing ? existing.password : ''),
    foto: _tecFotoBase64 || (existing ? existing.foto : '') || '',
    societaCollegata: (existing && existing.societaCollegata) || (APP_STATE.maestro.profile && APP_STATE.maestro.profile.societaCollegata) || null,
    societaCollegate: getSocietaCollegateProfilo_(existing || APP_STATE.maestro.profile)
  };

  if (existingIdx >= 0) {
    list[existingIdx] = profile;
  } else {
    list.push(profile);
  }
  saveTecniciProfiles_(list);

  attivaSessioneTecnico_(profile);
  showGlobalMsg(existingIdx >= 0 ? 'Profilo Tecnico aggiornato!' : 'Profilo Personale Tecnico creato!', 'ok');
  showToast('Passaporto Tecnico pronto!');
}

function apriModificaProfiloTecnico_() {
  const profile = APP_STATE.maestro.profile;
  if (!profile) return;
  const form = document.getElementById('tecnicoProfileForm');
  const btn = document.getElementById('btnModificaProfiloTec');
  if (!form || typeof spOpenSubsectionModal_ !== 'function') return;
  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === form) {
    if (typeof spCloseSubsectionModal_ === 'function') spCloseSubsectionModal_();
    return;
  }
  caricaProfiloTecnicoInForm_(profile);
  document.getElementById('btnAnnullaEditTecnico')?.classList.remove('hidden');
  document.getElementById('maeBackToLoginRow')?.classList.add('hidden');
  document.getElementById('tecGdprConsentBox')?.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  spOpenSubsectionModal_(form, 'Modifica profilo', {
    onClose: () => btn?.setAttribute('aria-expanded', 'false')
  });
}

function toggleTaccuinoTecnico_(forceOpen) {
  const box = document.getElementById('diarioBoxMaestro');
  const btn = document.getElementById('btnApriTaccuinoTec');
  if (!box) return;
  const isCurrentlyOpen = typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === box;
  const willShow = typeof forceOpen === 'boolean' ? forceOpen : !isCurrentlyOpen;
  if (willShow) {
    if (typeof spOpenSubsectionModal_ !== 'function') return;
    if (typeof popolaSelectAtletiTaccuino === 'function') popolaSelectAtletiTaccuino();
    if (typeof caricaStoricoTaccuinoMaestro === 'function') caricaStoricoTaccuinoMaestro();
    if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
    document.body.classList.remove('taccuino-fullview-open');
    box.classList.remove('taccuino-fullview');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(box, 'Diario allenamenti', {
      onClose: () => {
        document.body.classList.remove('taccuino-fullview-open');
        box.classList.remove('taccuino-fullview');
        btn?.setAttribute('aria-expanded', 'false');
      }
    });
  } else {
    if (isCurrentlyOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    box.classList.add('hidden');
    box.classList.remove('taccuino-fullview');
    document.body.classList.remove('taccuino-fullview-open');
    btn?.setAttribute('aria-expanded', 'false');
  }
}

const _TEC_RACEDAY_STORAGE_KEY = 'sp_tec_raceday_status_v1';
const _TEC_RACEDAY_STATUSES = [
  { key: 'in_attesa', label: 'In attesa' },
  { key: 'ok', label: 'Ok' },
  { key: 'attenzione', label: 'Attenzione' }
];
let _tecRaceDayFilter = 'tutti';
let _tecRaceDaySelectedEventId = '';

function isEventoGaraMaestro_(evOrTipo) {
  const raw = (evOrTipo && typeof evOrTipo === 'object') ? evOrTipo.tipo : evOrTipo;
  const t = String(raw || 'GARA').trim().toUpperCase();
  return t === 'GARA';
}

function getTecRaceDayEvents_() {
  const gare = Array.isArray(APP_STATE.gareList) ? APP_STATE.gareList : [];
  const invii = Array.isArray(APP_STATE.maestro?.invii) ? APP_STATE.maestro.invii : [];
  const map = new Map();
  gare.forEach((g) => {
    if (g && g.id) map.set(String(g.id), { id: String(g.id), titolo: g.titolo || 'Evento', data: g.data || '', tipo: g.tipo || '' });
  });
  invii.forEach((inv) => {
    if (!inv || !inv.eventoId) return;
    const id = String(inv.eventoId);
    if (!map.has(id)) {
      map.set(id, { id, titolo: inv.eventoTitolo || 'Evento', data: '', tipo: inv.tipoEvento || '' });
    }
  });
  const enrolledIds = new Set(invii.map((i) => i && i.eventoId ? String(i.eventoId) : '').filter(Boolean));
  return Array.from(map.values()).sort((a, b) => {
    const ae = enrolledIds.has(a.id) ? 1 : 0;
    const be = enrolledIds.has(b.id) ? 1 : 0;
    if (ae !== be) return be - ae;
    return String(a.data || '').localeCompare(String(b.data || ''));
  });
}

function getTecRaceDayActiveEventId_(events) {
  const list = Array.isArray(events) ? events : getTecRaceDayEvents_();
  if (!list.length) return '__DEFAULT__';
  if (_tecRaceDaySelectedEventId && list.some((e) => e.id === _tecRaceDaySelectedEventId)) {
    return _tecRaceDaySelectedEventId;
  }
  const appEvId = String(APP_STATE.maestro?.selectedEventId || '').trim();
  if (appEvId && list.some((e) => e.id === appEvId)) {
    _tecRaceDaySelectedEventId = appEvId;
    return appEvId;
  }
  _tecRaceDaySelectedEventId = list[0].id;
  return _tecRaceDaySelectedEventId;
}

function loadTecRaceDayStatuses_() {
  try {
    const raw = localStorage.getItem(_TEC_RACEDAY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveTecRaceDayStatus_(atlKey, statusKey) {
  if (!atlKey) return;
  const evId = getTecRaceDayActiveEventId_();
  if (typeof RaceDayStore !== 'undefined') {
    const squadra = typeof getSquadraApprovataMaestro_ === 'function' ? getSquadraApprovataMaestro_() : [];
    const atlObj = squadra.find((a, idx) => String(a.id || a.email || a.cf || `atl_${idx}`) === String(atlKey)) || atlKey;
    RaceDayStore.setTecnicoManual(evId, atlObj, statusKey, undefined);
    return;
  }
  const map = loadTecRaceDayStatuses_();
  map[atlKey] = statusKey;
  try {
    localStorage.setItem(_TEC_RACEDAY_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

function isTecRaceDayReady_(statusOrState, isStage) {
  if (statusOrState && typeof statusOrState === 'object') {
    if (statusOrState.ritirato) return false;
    return statusOrState.accredito === 'ok' && (Boolean(isStage) || statusOrState.peso === 'ok');
  }
  return statusOrState === 'ok' || statusOrState === 'ACCREDITO_OK' || statusOrState === 'PESO_OK';
}

function formatTecOfficialLabel_(stato, tipo, rd) {
  if (rd && rd.ritirato) return 'Ritirato';
  if (tipo === 'peso') {
    if (stato === 'ok') {
      const kg = (rd && rd.pesoKg !== null && rd.pesoKg !== undefined && isFinite(Number(rd.pesoKg)))
        ? ` (${Number(rd.pesoKg).toFixed(1)} kg)`
        : '';
      return `Ok${kg}`;
    }
    if (stato === 'attenzione') {
      const kg = (rd && rd.pesoKg !== null && rd.pesoKg !== undefined && isFinite(Number(rd.pesoKg)))
        ? ` (${Number(rd.pesoKg).toFixed(1)} kg)`
        : '';
      return `Fuori peso${kg}`;
    }
    return 'In attesa';
  }
  if (stato === 'ok') return 'Ok';
  if (stato === 'attenzione') return 'Attenzione';
  return 'In attesa';
}

function renderTecRaceDayBox_() {
  const box = document.getElementById('tecRaceDayBox');
  if (!box) return;

  const events = getTecRaceDayEvents_();
  const activeEvId = getTecRaceDayActiveEventId_(events);
  const activeEv = events.find((e) => e.id === activeEvId) || null;
  const isGara = activeEv ? isEventoGaraMaestro_(activeEv) : true;
  const isStage = !isGara;

  const invii = Array.isArray(APP_STATE.maestro?.invii) ? APP_STATE.maestro.invii : [];
  const rawEnrolled = [];
  if (activeEvId !== '__DEFAULT__') {
    invii.filter((inv) => inv && String(inv.eventoId) === activeEvId).forEach((inv) => {
      if (Array.isArray(inv.atleti)) {
        rawEnrolled.push(...inv.atleti);
      }
    });
  }
  const enrolledList = typeof dedupeIscrizioniList_ === 'function'
    ? dedupeIscrizioniList_(rawEnrolled)
    : rawEnrolled;

  if (typeof RaceDayStore !== 'undefined' && activeEvId !== '__DEFAULT__' && enrolledList.length) {
    RaceDayStore.syncFromIscrizioni(activeEvId, enrolledList);
  }

  const legacyMap = loadTecRaceDayStatuses_();

  const rows = enrolledList.map((a, idx) => {
    const key = String(a.atletaId || a.id || a.email || a.cf || `atl_${idx}`);
    const rd = typeof RaceDayStore !== 'undefined'
      ? RaceDayStore.getState(activeEvId, a)
      : {
          accredito: a.accreditato ? 'ok' : 'in_attesa',
          peso: a.pesoUfficialeKg !== undefined && a.pesoUfficialeKg !== null && a.pesoUfficialeKg !== ''
            ? (a.pesoEsito === 'FUORI_PESO' ? 'attenzione' : 'ok')
            : 'in_attesa',
          ritirato: a.stato === 'Ritirato',
          tecnicoCheck: legacyMap[key] || 'in_attesa',
          tecnicoNota: ''
        };
    const manualKey = _TEC_RACEDAY_STATUSES.some((s) => s.key === rd.tecnicoCheck)
      ? rd.tecnicoCheck
      : 'in_attesa';
    const nome = `${a.cognome || ''} ${a.nome || ''}`.trim() || 'Atleta';
    const cat = a.fascia || '-';
    const peso = isGara && a.peso ? `${a.peso}` : '';
    return {
      key,
      nome,
      catPeso: [cat, peso].filter(Boolean).join(' · '),
      convocato: a.stato !== 'Ritirato',
      rd,
      manualKey,
      manualNota: rd.tecnicoNota || '',
      ready: isTecRaceDayReady_(rd, isStage)
    };
  });

  rows.sort((x, y) => Number(y.convocato) - Number(x.convocato));

  const totalCount = rows.length;
  const prontiCount = rows.filter((r) => r.ready).length;
  const sospesoCount = totalCount - prontiCount;

  const filtered = rows.filter((r) => {
    if (_tecRaceDayFilter === 'pronti') return r.ready;
    if (_tecRaceDayFilter === 'sospeso') return !r.ready;
    return true;
  });

  const eventSelectHtml = events.length
    ? `<select id="tecRaceDayEventSelect" class="tec-rd-event-select" aria-label="Evento giornata di gara">
        ${events.map((ev) => `<option value="${escHtml_(ev.id)}" ${ev.id === activeEvId ? 'selected' : ''}>${escHtml_(ev.titolo)}</option>`).join('')}
       </select>`
    : '<span class="tec-rd-event-empty">Nessun evento attivo</span>';

  const filtersHtml = [
    { key: 'tutti', label: `Tutti (${totalCount})` },
    { key: 'sospeso', label: `In sospeso (${sospesoCount})` },
    { key: 'pronti', label: `Pronti (${prontiCount})` }
  ].map((f) => `
    <button type="button" class="tec-rd-filter-btn ${_tecRaceDayFilter === f.key ? 'is-active' : ''}" data-filter="${f.key}" aria-pressed="${_tecRaceDayFilter === f.key ? 'true' : 'false'}">${escHtml_(f.label)}</button>
  `).join('');

  const listHtml = filtered.length
    ? filtered.map((r) => {
        const accState = r.rd.ritirato ? 'attenzione' : (r.rd.accredito || 'in_attesa');
        const pesoState = isStage ? 'in_attesa' : (r.rd.ritirato ? 'attenzione' : (r.rd.peso || 'in_attesa'));
        const accLabel = formatTecOfficialLabel_(accState, 'accredito', r.rd);
        const pesoLabel = isStage ? 'Non richiesto' : formatTecOfficialLabel_(pesoState, 'peso', r.rd);

        return `
        <div class="tec-rd-row">
          <div class="tec-rd-row-head">
            <span class="tec-rd-name">${escHtml_(r.nome)}</span>
            <span class="tec-rd-meta">${escHtml_(r.catPeso)}</span>
          </div>

          <div class="tec-rd-official-block" aria-label="Stato ufficiale organizzazione">
            <span class="tec-rd-section-lbl">Ufficiale</span>
            <div class="tec-rd-official-pills">
              <span class="tec-rd-official-pill is-${escHtml_(accState)}">Accredito: ${escHtml_(accLabel)}</span>
              ${isGara ? `<span class="tec-rd-official-pill is-${escHtml_(pesoState)}">Peso: ${escHtml_(pesoLabel)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
      }).join('')
    : `<div class="tec-rd-empty">${totalCount === 0 ? 'Nessun atleta iscritto a questo evento.' : 'Nessun atleta per questo filtro.'}</div>`;

  box.innerHTML = `
    <div class="tec-rd-event-bar">
      ${eventSelectHtml}
    </div>
    <div class="tec-rd-summary">
      <span>${totalCount} ${totalCount === 1 ? 'atleta' : 'atleti'}</span>
      <span>${prontiCount} pronti · ${sospesoCount} in sospeso</span>
    </div>
    <div class="tec-rd-filters" role="tablist" aria-label="Filtra atleti giornata di gara">
      ${filtersHtml}
    </div>
    <div class="tec-rd-list">
      ${listHtml}
    </div>
  `;
}

function apriGiornataGaraTecnico_() {
  const box = document.getElementById('tecRaceDayBox');
  const btn = document.getElementById('btnApriGiornataGaraTec');
  if (!box || typeof spOpenSubsectionModal_ !== 'function') return;
  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === box) {
    spCloseSubsectionModal_();
    return;
  }
  renderTecRaceDayBox_();
  if (btn) btn.setAttribute('aria-expanded', 'true');
  spOpenSubsectionModal_(box, 'Giornata di gara', {
    onClose: () => btn?.setAttribute('aria-expanded', 'false')
  });

  const socNome = APP_STATE.maestro?.societa?.nome;
  if (APP_STATE.maestro?.loggedIn && socNome && typeof callServer === 'function') {
    callServer('apiGetSquadraMaestro', { societa: socNome })
      .then((res) => {
        applicaDatiMaestro(res);
        renderTecRaceDayBox_();
      })
      .catch(() => {});
  }
}

function ripristinaSessioneTecnico_() {
  try {
    const raw = localStorage.getItem(TECNICO_SESSION_KEY_);
    if (!raw) return;
    const sess = JSON.parse(raw);
    if (!sess || !sess.email) return;
    const found = loadTecniciProfiles_().find((p) => p && String(p.email || '').toLowerCase() === String(sess.email).toLowerCase());
    if (found) {
      attivaSessioneTecnico_(found);
    }
  } catch (e) {}
}

function logoutMaestro() {
  APP_STATE.maestro = {
    loggedIn: false,
    email: '',
    profile: null,
    societa: null,
    squadra: [],
    staff: [],
    invii: [],
    filtroKpi: 'TUTTI',
    subtab: 'squadra',
    expandedIds: {},
    editIds: {},
    selectedEventId: '',
    lastPortalEventId: '',
    eventMode: 'portale',
    externalEventName: '',
    selectedStaffKeys: {}
  };
  _pendingLogoBase64 = '';
  _tecFotoBase64 = '';
  _cachedTecQrSvgDataUri = '';
  const tecQrBox = document.getElementById('tecQrBox');
  if (tecQrBox && typeof renderQrFallbackInBox_ === 'function') {
    renderQrFallbackInBox_(tecQrBox, 'Completa i dati per il QR', '');
  } else if (tecQrBox) {
    tecQrBox.classList.add('is-fallback');
    tecQrBox.textContent = 'QR';
  }
  _handledJoinReqKeys.clear();
  _inFlightJoinReqKeys.clear();
  const evSearchEl = document.getElementById('maeSearchEventoInput');
  if (evSearchEl) evSearchEl.value = '';
  const evExtEl = document.getElementById('maeEventoEsternoNome');
  if (evExtEl) evExtEl.value = '';
  document.getElementById('maeSearchEventoResults')?.classList.add('hidden');
  try { localStorage.removeItem(TECNICO_SESSION_KEY_); } catch (e) {}

  document.getElementById('maestro-login-card')?.classList.remove('hidden');
  document.getElementById('tecnico-profile-view')?.classList.add('hidden');
  document.getElementById('maestro-dashboard')?.classList.add('hidden');
  document.getElementById('diarioBoxMaestro')?.classList.add('hidden');
  document.body.classList.remove('taccuino-fullview-open');
  document.getElementById('tecPalmaresCard')?.classList.add('hidden');
  document.getElementById('btnTecTogglePalmaresCard')?.setAttribute('aria-expanded', 'false');
  document.getElementById('socPalmaresBox')?.classList.add('hidden');
  document.getElementById('btnSocTogglePalmaresBox')?.setAttribute('aria-expanded', 'false');
  if (typeof spToggleFormPalmares_ === 'function') {
    spToggleFormPalmares_('TECNICO', false);
    spToggleFormPalmares_('SOCIETA', false);
  }
  mostraVistaAuthTecnico_('login');
  setAccentColor('#0A84FF');
  showToast('Disconnesso da Tecnico.');
}

function eseguiLoginMaestro() {
  const email = (document.getElementById('maeLoginEmail')?.value || '').trim();
  const password = document.getElementById('maeLoginPass')?.value || '';
  if (!email || !password) {
    showGlobalMsg('Inserisci email e password del Tecnico.', 'warn');
    return;
  }

  // 1. Controlla prima tra i profili personali Tecnico salvati localmente
  const profiles = loadTecniciProfiles_();
  const found = profiles.find((p) => p && String(p.email || '').toLowerCase() === email.toLowerCase() && p.password === password);
  if (found) {
    attivaSessioneTecnico_(found);
    showToast('Bentornato ' + found.nome + '!');
    return;
  }

  // 2. Fallback verso login backend società esistente (senza entrare direttamente nella dashboard)
  const btn = document.getElementById('btnMaeLogin');
  setBtnBusy(btn, true, 'Accesso...');

  callServer('apiLoginMaestro', { email, password })
    .then((res) => {
      applicaDatiMaestro(res);
      const refParts = String((res.societa && res.societa.referente) || 'Tecnico SportPass').trim().split(/\s+/);
      const fallbackProfile = {
        id: 'TEC-' + Date.now().toString(36).toUpperCase().slice(-5),
        nome: refParts[0] || 'Tecnico',
        cognome: refParts.slice(1).join(' ') || 'SportPass',
        sesso: 'M',
        dataNascita: '',
        fascia: '',
        nazionalita: 'ITA',
        cintura: 'Nera 1° Dan',
        qualifica: 'Maestro',
        tessera: (res.societa && res.societa.codAff) || '',
        peso: '',
        email,
        password,
        foto: ''
      };
      profiles.push(fallbackProfile);
      saveTecniciProfiles_(profiles);
      attivaSessioneTecnico_(fallbackProfile);
      showToast('Accesso Profilo Tecnico effettuato!');
    })
    .catch((err) => {
      showGlobalMsg(err.message || 'Credenziali Tecnico non valide. Crea prima il tuo profilo personale.', 'err');
    })
    .finally(() => {
      setBtnBusy(btn, false);
    });
}

function ricaricaSquadraMaestro() {
  if (!APP_STATE.maestro.societa) return Promise.resolve();
  return callServer('apiGetSquadraMaestro', {
    societa: APP_STATE.maestro.societa.nome,
    email: APP_STATE.maestro.email
  })
    .then((res) => applicaDatiMaestro(res))
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiornamento squadra.', 'err'));
}

function applicaDatiMaestro(res) {
  if (!res) return;
  if (Array.isArray(res.societaList)) {
    APP_STATE.societaList = res.societaList;
    popolaSelectSocieta();
  }
  if (Array.isArray(res.gareList)) {
    APP_STATE.gareList = typeof hydrateEventiWithExtraMeta_ === 'function'
      ? hydrateEventiWithExtraMeta_(res.gareList)
      : res.gareList;
  }

  APP_STATE.maestro.societa = res.societa || APP_STATE.maestro.societa;
  APP_STATE.maestro.squadra = dedupeValidSquadra_(res.squadra || []);
  APP_STATE.maestro.staff = res.staff || [];
  APP_STATE.maestro.invii = typeof dedupeInviiList_ === 'function'
    ? dedupeInviiList_(res.invii || [])
    : (res.invii || []);

  const soc = APP_STATE.maestro.societa;
  if (soc) {
    setAccentColor(soc.colore || '#0A84FF');
    const colInp = document.getElementById('socColoreInput');
    if (colInp && soc.colore) colInp.value = soc.colore;
  }

  aggiornaKpiMaestro();
  popolaOpzioniFiltriSquadraEGara_();
  renderCardsMaestro();
  renderGaraMaestro();
  renderStaffMaestro();
  if (typeof popolaSelectAtletiTaccuino === 'function') popolaSelectAtletiTaccuino();
  if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
  if (typeof spCaricaPalmaresScope_ === 'function') {
    if (APP_STATE.maestro.loggedIn) spCaricaPalmaresScope_('TECNICO');
    if (APP_STATE.maestro.societa) spCaricaPalmaresScope_('SOCIETA');
  }
}

function isValidAtletaRecord_(a) {
  if (!a || typeof a !== 'object') return false;
  const cognome = String(a.cognome || '').trim();
  const nome = String(a.nome || '').trim();
  return Boolean(cognome || nome);
}

function getAtletaNameKey_(a) {
  if (!a) return '';
  const cognome = String(a.cognome || '').trim().toLowerCase();
  const nome = String(a.nome || '').trim().toLowerCase();
  if (!cognome && !nome) return '';
  return cognome + '|' + nome;
}

function isSameAtleta_(a, b) {
  if (!a || !b) return false;
  const idA = String(a.atletaId || a.id || '').trim();
  const idB = String(b.atletaId || b.id || '').trim();
  if (idA && idB && idA === idB) return true;

  const emailA = String(a.email || '').trim().toLowerCase();
  const emailB = String(b.email || '').trim().toLowerCase();
  if (emailA && emailB && emailA === emailB) return true;

  const nameA = getAtletaNameKey_(a);
  const nameB = getAtletaNameKey_(b);
  if (nameA && nameB && nameA === nameB) {
    if (emailA && emailB && emailA !== emailB) return false;
    const dobA = String(a.dataNascita || a.anno || '').trim();
    const dobB = String(b.dataNascita || b.anno || '').trim();
    if (dobA && dobB && dobA !== dobB) return false;
    return true;
  }
  return false;
}

function dedupeValidSquadra_(list) {
  const result = [];
  (Array.isArray(list) ? list : []).forEach((item) => {
    if (!isValidAtletaRecord_(item)) return;
    const existingIdx = result.findIndex((x) => isSameAtleta_(x, item));
    if (existingIdx >= 0) {
      result[existingIdx] = Object.assign({}, result[existingIdx], item);
    } else {
      result.push(item);
    }
  });
  return result;
}

function getStatoCertificatoAtleta_(a) {
  if (!a) return 'Mancante';
  const explicit = String(a.statoCert || '').trim();
  if (explicit) return explicit;
  const scad = String(a.scadCert || '').trim();
  if (!scad) return 'Mancante';
  const d = new Date(scad);
  if (isNaN(d.getTime())) return 'Mancante';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = (d.getTime() - today.getTime()) / 86400000;
  if (diffDays < 0) return 'Scaduto';
  if (diffDays <= 30) return 'In scadenza';
  return 'Valido';
}

function getDatiMancantiAtleta_(a) {
  if (!a) return ['Dati atleta'];
  const mancanti = [];
  const certStatoNorm = String(a.statoCert || '').trim().toLowerCase();
  if (!String(a.scadCert || '').trim() || certStatoNorm === 'mancante' || certStatoNorm === 'scaduto') {
    mancanti.push('Certificato medico');
  }
  if (!String(a.scadTess || '').trim()) mancanti.push('Scad. tessera');
  if (!String(a.tessera || '').trim()) mancanti.push('N. tessera');
  if (!String(a.peso || '').trim()) mancanti.push('Peso');
  if (!String(a.cintura || '').trim()) mancanti.push('Cintura');
  if (!String(a.fascia || '').trim()) mancanti.push('Categoria');
  if (!String(a.anno || '').trim() && !String(a.dataNascita || '').trim()) mancanti.push('Anno di nascita');
  return mancanti;
}

function isAtletaIncompleto_(a) {
  return getDatiMancantiAtleta_(a).length > 0;
}

function isAtletaTuttoVerde_(a) {
  return Boolean(a && !isAtletaIncompleto_(a) && a.quotaPagata);
}

function getSquadraApprovataMaestro_() {
  return dedupeValidSquadra_((APP_STATE.maestro.squadra || []).filter((a) => a && a.approvato !== false));
}

function normalizeClubSearchText_(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function hasActiveTecnicoInSocieta_(socNome) {
  const target = normalizeClubSearchText_(socNome);
  if (!target) return false;
  const profiles = loadTecniciProfiles_();
  return profiles.some((p) => {
    if (!p) return false;
    const clubs = getSocietaCollegateProfilo_(p);
    return clubs.some((c) => normalizeClubSearchText_(c && c.nome) === target);
  });
}

function collegaTecnicoComePrimoReferente_(socNome, pendingReqId) {
  const profile = APP_STATE.maestro.profile;
  if (!profile) return;
  const targetNorm = normalizeClubSearchText_(socNome);
  const existingSoc = (APP_STATE.societaList || []).find(
    (s) => normalizeClubSearchText_(s && s.nome) === targetNorm
  );
  if (!existingSoc) {
    showGlobalMsg('Società non trovata. Seleziona una società valida.', 'warn');
    return;
  }

  const refName = `${profile.nome || ''} ${profile.cognome || ''}`.trim() || existingSoc.referente || '';
  const socObj = Object.assign({}, existingSoc, {
    id: existingSoc.id || 'soc-' + Date.now().toString(36),
    nome: existingSoc.nome,
    ente: existingSoc.ente || 'FIJLKAM',
    referente: refName,
    ruolo: 'Direttore Tecnico',
    colore: existingSoc.colore || '#0A84FF',
    colore2: existingSoc.colore2 || '#E2E8F0',
    logo: existingSoc.logo || ''
  });
  Object.assign(existingSoc, socObj);

  const clubs = getSocietaCollegateProfilo_(profile);
  const existClubIdx = clubs.findIndex(
    (c) => (c.id && c.id === socObj.id) || normalizeClubSearchText_(c && c.nome) === targetNorm
  );
  if (existClubIdx >= 0) {
    clubs[existClubIdx] = Object.assign({}, clubs[existClubIdx], socObj);
  } else {
    clubs.push(socObj);
  }
  salvaSocietaCollegateProfilo_(profile, clubs, socObj);

  if (pendingReqId && typeof updateClubJoinRequestStatus_ === 'function') {
    updateClubJoinRequestStatus_(pendingReqId, 'ACCETTATA');
  } else if (typeof updateMatchingClubJoinRequests_ === 'function') {
    updateMatchingClubJoinRequests_(
      socObj.nome,
      'TECNICO',
      (r) =>
        (profile.id && r.tecnicoId === profile.id) ||
        (profile.email && String(r.email || '').trim().toLowerCase() === String(profile.email).trim().toLowerCase()),
      'ACCETTATA'
    );
  }

  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecJoinRequestBox' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_({ skipOnClose: true });
  }
  document.getElementById('tecJoinRequestBox')?.classList.add('hidden');
  sbloccaDashboardSocietaTecnico_(socObj, true);
  renderStatoRichiestaTecnico_();
  showGlobalMsg(`Collegato come referente principale di "${socObj.nome}"! Dashboard Squadra attiva.`, 'ok');
  showToast('Attivato come primo referente!');
}

function popolaSelectSocietaRichiestaStaff_(queryOverride) {
  const sel = document.getElementById('tecJoinReqSocSelect');
  const searchEl = document.getElementById('tecJoinReqSocSearch');
  const noResEl = document.getElementById('tecJoinReqNoResults');
  const sendBtn = document.getElementById('btnTecSendJoinReq');
  if (!sel) return;

  const rawQuery = typeof queryOverride === 'string'
    ? queryOverride
    : (searchEl ? searchEl.value : '');
  const q = normalizeClubSearchText_(rawQuery);
  const prev = sel.value;
  const list = APP_STATE.societaList || [];
  const filtered = q
    ? list.filter((s) => {
        const hay = normalizeClubSearchText_(`${s && s.nome ? s.nome : ''} ${s && s.ente ? s.ente : ''}`);
        return hay.includes(q);
      })
    : list;

  if (q && filtered.length === 0) {
    sel.innerHTML = '<option value="">Nessuna società trovata</option>';
    sel.value = '';
    if (noResEl) noResEl.classList.remove('hidden');
    if (sendBtn) sendBtn.disabled = true;
    return;
  }

  if (noResEl) noResEl.classList.add('hidden');
  if (sendBtn) sendBtn.disabled = false;

  sel.innerHTML = '<option value="">Seleziona una società...</option>' +
    filtered.map((s) => `<option value="${escHtml_(s.nome)}">${escHtml_(s.nome)}${s.ente ? ' (' + escHtml_(s.ente) + ')' : ''}</option>`).join('');

  if (prev && filtered.some((s) => s.nome === prev)) {
    sel.value = prev;
  } else if (q && filtered.length === 1) {
    sel.value = filtered[0].nome;
  }
}

function renderStatoRichiestaTecnico_() {
  const profile = APP_STATE.maestro.profile;
  const statusEl = document.getElementById('tecJoinRequestStatus');

  popolaSelectSocietaRichiestaStaff_();

  if (!statusEl || !profile) return;
  const latest = typeof getLatestRequesterJoinRequest_ === 'function'
    ? getLatestRequesterJoinRequest_('TECNICO', profile.id || profile.email)
    : null;

  if (!latest || latest.stato === 'ACCETTATA') {
    statusEl.classList.add('hidden');
    statusEl.innerHTML = '';
    return;
  }

  statusEl.classList.remove('hidden');
  if (latest.stato === 'RIFIUTATA') {
    statusEl.textContent = `✕ Richiesta di ingresso staff verso "${latest.societa}" rifiutata.`;
  } else if (!hasActiveTecnicoInSocieta_(latest.societa)) {
    statusEl.innerHTML = `
      <div class="tec-join-status-unblock">
        <span>⏳ Richiesta in attesa verso <strong>${escHtml_(latest.societa)}</strong>, ma la società non ha ancora nessun tecnico attivo.</span>
        <button type="button" class="btn btn-primary btn-sm js-tec-activate-first-ref" data-soc="${escHtml_(latest.societa)}" data-req-id="${escHtml_(latest.id || '')}">Attiva come primo referente</button>
      </div>
    `;
  } else {
    statusEl.textContent = `⏳ Richiesta di ingresso staff in attesa di approvazione da "${latest.societa}".`;
  }
}

function inviaRichiestaIngressoStaffTecnico_() {
  const profile = APP_STATE.maestro.profile;
  if (!profile) return;
  const socNome = (document.getElementById('tecJoinReqSocSelect')?.value || '').trim();
  const matchedSoc = (APP_STATE.societaList || []).find(
    (s) => normalizeClubSearchText_(s && s.nome) === normalizeClubSearchText_(socNome)
  );
  if (!socNome || !matchedSoc) {
    showGlobalMsg('Seleziona una società valida dalla lista prima di inviare la richiesta.', 'warn');
    return;
  }

  if (!hasActiveTecnicoInSocieta_(matchedSoc.nome)) {
    const ok = window.confirm(
      `La società "${matchedSoc.nome}" non ha ancora un tecnico attivo. Vuoi collegarti direttamente come referente principale?`
    );
    if (ok) {
      collegaTecnicoComePrimoReferente_(matchedSoc.nome);
    }
    return;
  }

  if (typeof upsertClubJoinRequest_ === 'function') {
    upsertClubJoinRequest_({
      tipo: 'TECNICO',
      societa: matchedSoc.nome,
      tecnicoId: profile.id || '',
      nome: profile.nome || '',
      cognome: profile.cognome || '',
      email: profile.email || '',
      qualifica: profile.qualifica || 'Allenatore',
      cintura: profile.cintura || '',
      tessera: profile.tessera || '',
      stato: 'IN_ATTESA'
    });
  }
  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecJoinRequestBox' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_({ skipOnClose: true });
  }
  document.getElementById('tecJoinRequestBox')?.classList.add('hidden');
  renderStatoRichiestaTecnico_();
  showGlobalMsg(`Richiesta di ingresso inviata a "${matchedSoc.nome}"! Stato: in attesa di approvazione.`, 'ok');
  showToast('Richiesta inviata!');
}

function getJoinReqIdentityKeys_(normSoc, item) {
  const keys = [];
  if (!item) return keys;
  const reqId = String(item.id || '').trim();
  const atlId = String(item.atletaId || '').trim();
  const email = String(item.email || '').trim().toLowerCase();
  const nameKey = getAtletaNameKey_(item);
  if (reqId) keys.push(`${normSoc}::req::${reqId}`);
  if (atlId) keys.push(`${normSoc}::atl::${atlId}`);
  if (email) keys.push(`${normSoc}::email::${email}`);
  if (nameKey) keys.push(`${normSoc}::name::${nameKey}`);
  return keys;
}

function renderRichiesteIngressoSquadra_() {
  const box = document.getElementById('maeRichiesteSquadraBox');
  const countEl = document.getElementById('maeRichiesteSquadraCount');
  const listEl = document.getElementById('maeRichiesteSquadraList');
  if (!box || !listEl) return;

  const soc = APP_STATE.maestro.societa;
  if (!soc || !soc.nome) {
    box.classList.add('hidden');
    return;
  }

  const allStoredReqs = typeof loadClubJoinRequests_ === 'function' ? loadClubJoinRequests_() : [];
  const normSoc = String(soc.nome || '').trim().toLowerCase();
  const isReqAlreadyHandled_ = (candidate) => {
    const keys = getJoinReqIdentityKeys_(normSoc, candidate);
    if (keys.some((k) => _handledJoinReqKeys.has(k))) return true;
    return false;
  };

  const storedReqs = (typeof getPendingClubRequests_ === 'function'
    ? getPendingClubRequests_(soc.nome, 'ATLETA')
    : []).filter((r) => isValidAtletaRecord_(r) && !isReqAlreadyHandled_(r));

  const pendingFromSquad = (APP_STATE.maestro.squadra || []).filter((a) => {
    if (!a || a.approvato !== false || !isValidAtletaRecord_(a)) return false;
    const candidate = {
      id: a.id ? 'atl-pending-' + a.id : '',
      atletaId: a.id || '',
      email: a.email || '',
      nome: a.nome || '',
      cognome: a.cognome || ''
    };
    if (isReqAlreadyHandled_(candidate)) return false;
    const latestHandled = allStoredReqs.find((r) =>
      r &&
      r.tipo === 'ATLETA' &&
      r.stato !== 'IN_ATTESA' &&
      String(r.societa || '').trim().toLowerCase() === normSoc &&
      isSameAtleta_(r, a)
    );
    return !latestHandled;
  });

  const combined = [];
  const pushUniqueReq_ = (r) => {
    if (!isValidAtletaRecord_(r)) return;
    const already = combined.some((existing) =>
      (existing.id && r.id && String(existing.id) === String(r.id)) ||
      isSameAtleta_(existing, r)
    );
    if (!already) combined.push(r);
  };

  storedReqs.forEach((r, idx) => {
    const safeId = String(r.id || '').trim() || ('stored-req-' + idx + '-' + getAtletaNameKey_(r));
    pushUniqueReq_(Object.assign({}, r, { id: safeId }));
  });

  pendingFromSquad.forEach((a, idx) => {
    const safeAtlId = String(a.id || '').trim();
    pushUniqueReq_({
      id: safeAtlId ? ('atl-pending-' + safeAtlId) : ('atl-pending-idx-' + idx + '-' + getAtletaNameKey_(a)),
      tipo: 'ATLETA',
      societa: soc.nome,
      atletaId: safeAtlId,
      nome: a.nome,
      cognome: a.cognome,
      email: a.email,
      fascia: a.fascia,
      peso: a.peso,
      cintura: a.cintura,
      tessera: a.tessera,
      stato: 'IN_ATTESA'
    });
  });

  if (countEl) countEl.textContent = String(combined.length);
  if (!combined.length) {
    box.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  box.classList.remove('hidden');
  listEl.innerHTML = combined.map((r) => {
    const meta = [r.cintura, r.fascia, r.peso, r.email].filter(Boolean).join(' · ');
    const reqIdAttr = escHtml_(r.id || '');
    const atlIdAttr = escHtml_(r.atletaId || '');
    const emailAttr = escHtml_(r.email || '');
    const nomeAttr = escHtml_(r.nome || '');
    const cognomeAttr = escHtml_(r.cognome || '');
    return `
      <div class="pending-req-row">
        <div class="pending-req-info">
          <div class="compact-name">${escHtml_(r.cognome || '')} ${escHtml_(r.nome || '')}</div>
          <div class="compact-meta">${escHtml_(meta || 'Richiesta ingresso squadra')}</div>
        </div>
        <div class="pending-req-actions">
          <button type="button" class="btn btn-success btn-sm js-mae-req-accept" data-req-id="${reqIdAttr}" data-req-type="ATLETA" data-atl-id="${atlIdAttr}" data-req-email="${emailAttr}" data-req-nome="${nomeAttr}" data-req-cognome="${cognomeAttr}">Accetta</button>
          <button type="button" class="btn btn-danger btn-sm js-mae-req-reject" data-req-id="${reqIdAttr}" data-req-type="ATLETA" data-atl-id="${atlIdAttr}" data-req-email="${emailAttr}" data-req-nome="${nomeAttr}" data-req-cognome="${cognomeAttr}">Rifiuta</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderRichiesteIngressoStaff_() {
  const box = document.getElementById('maeRichiesteStaffBox');
  const countEl = document.getElementById('maeRichiesteStaffCount');
  const listEl = document.getElementById('maeRichiesteStaffList');
  if (!box || !listEl) return;

  const soc = APP_STATE.maestro.societa;
  if (!soc || !soc.nome) {
    box.classList.add('hidden');
    return;
  }

  const reqs = typeof getPendingClubRequests_ === 'function'
    ? getPendingClubRequests_(soc.nome, 'TECNICO')
    : [];

  if (countEl) countEl.textContent = String(reqs.length);
  if (!reqs.length) {
    box.classList.add('hidden');
    listEl.innerHTML = '';
    return;
  }

  box.classList.remove('hidden');
  listEl.innerHTML = reqs.map((r) => {
    const fullName = `${r.nome || ''} ${r.cognome || ''}`.trim() || 'Tecnico SportPass';
    const meta = [r.qualifica || 'Allenatore', r.cintura, r.tessera || r.email].filter(Boolean).join(' · ');
    return `
      <div class="pending-req-row">
        <div class="pending-req-info">
          <div class="compact-name">${escHtml_(fullName)}</div>
          <div class="compact-meta">${escHtml_(meta)}</div>
        </div>
        <div class="pending-req-actions">
          <button type="button" class="btn btn-success btn-sm js-mae-req-accept" data-req-id="${escHtml_(r.id)}" data-req-type="TECNICO">Accetta</button>
          <button type="button" class="btn btn-danger btn-sm js-mae-req-reject" data-req-id="${escHtml_(r.id)}" data-req-type="TECNICO">Rifiuta</button>
        </div>
      </div>
    `;
  }).join('');
}

function gestisciRichiestaIngressoMaestro_(reqId, reqType, action, atlIdFallback, triggerBtn) {
  const soc = APP_STATE.maestro.societa;
  if (!soc || !soc.nome) return;
  const isAccept = action === 'accept';
  const normReqId = String(reqId || '').trim();
  const normSocName = String(soc.nome || '').trim().toLowerCase();
  const btnData = (triggerBtn && triggerBtn.dataset) || {};
  const fallbackAtlId = String(atlIdFallback || btnData.atlId || '').trim();
  const fallbackEmail = String(btnData.reqEmail || '').trim().toLowerCase();
  const fallbackNome = String(btnData.reqNome || '').trim();
  const fallbackCognome = String(btnData.reqCognome || '').trim();

  const reqs = typeof loadClubJoinRequests_ === 'function' ? loadClubJoinRequests_() : [];
  const probeIdentity = {
    id: normReqId,
    atletaId: fallbackAtlId,
    email: fallbackEmail,
    nome: fallbackNome,
    cognome: fallbackCognome
  };

  const req = reqs.find((r) =>
    r &&
    (!reqType || r.tipo === reqType) &&
    String(r.societa || '').trim().toLowerCase() === normSocName &&
    (
      (normReqId && String(r.id || '').trim() === normReqId) ||
      (reqType === 'ATLETA' && isSameAtleta_(r, probeIdentity))
    )
  ) || null;

  if (reqType === 'ATLETA') {
    const squadBefore = Array.isArray(APP_STATE.maestro.squadra) ? APP_STATE.maestro.squadra : [];
    const identitySource = Object.assign({}, probeIdentity, req || {});
    const squadMatch = squadBefore.find((a) => isSameAtleta_(a, identitySource)) || null;

    const targetAtlId = String((req && req.atletaId) || fallbackAtlId || (squadMatch && squadMatch.id) || '').trim();
    const targetEmail = String((req && req.email) || fallbackEmail || (squadMatch && squadMatch.email) || '').trim().toLowerCase();
    const targetNome = String((squadMatch && squadMatch.nome) || (req && req.nome) || fallbackNome || '').trim();
    const targetCognome = String((squadMatch && squadMatch.cognome) || (req && req.cognome) || fallbackCognome || '').trim();
    const identitySnapshot = {
      id: normReqId,
      atletaId: targetAtlId,
      email: targetEmail,
      nome: targetNome,
      cognome: targetCognome
    };

    const lockKeys = getJoinReqIdentityKeys_(normSocName, identitySnapshot);
    if (lockKeys.some((k) => _inFlightJoinReqKeys.has(k))) return;
    lockKeys.forEach((k) => _inFlightJoinReqKeys.add(k));

    if (triggerBtn && typeof triggerBtn.closest === 'function') {
      const rowEl = triggerBtn.closest('.pending-req-row');
      if (rowEl) {
        rowEl.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      }
    }

    const releaseLocks_ = () => {
      lockKeys.forEach((k) => _inFlightJoinReqKeys.delete(k));
    };

    const newStatus = isAccept ? 'ACCETTATA' : 'RIFIUTATA';
    const markAllMatchingRequests_ = (statusToSet) => {
      lockKeys.forEach((k) => _handledJoinReqKeys.add(k));
      if (typeof updateMatchingClubJoinRequests_ === 'function') {
        const updated = updateMatchingClubJoinRequests_(
          soc.nome,
          'ATLETA',
          (r) =>
            (normReqId && String(r.id || '').trim() === normReqId) ||
            isSameAtleta_(r, identitySnapshot),
          statusToSet
        );
        if (updated === 0 && typeof upsertClubJoinRequest_ === 'function' && (targetAtlId || targetEmail || targetNome || targetCognome)) {
          upsertClubJoinRequest_({
            tipo: 'ATLETA',
            societa: soc.nome,
            atletaId: targetAtlId,
            nome: targetNome,
            cognome: targetCognome,
            email: targetEmail,
            fascia: (req && req.fascia) || (squadMatch && squadMatch.fascia) || '',
            peso: (req && req.peso) || (squadMatch && squadMatch.peso) || '',
            cintura: (req && req.cintura) || (squadMatch && squadMatch.cintura) || 'Bianca',
            tessera: (req && req.tessera) || (squadMatch && squadMatch.tessera) || '',
            stato: statusToSet
          });
        }
      } else if (req && typeof updateClubJoinRequestStatus_ === 'function') {
        updateClubJoinRequestStatus_(req.id, statusToSet);
      }
    };

    const refreshSquadraUi_ = () => {
      renderRichiesteIngressoSquadra_();
      aggiornaKpiMaestro();
      popolaOpzioniFiltriSquadraEGara_();
      renderCardsMaestro();
      renderGaraMaestro();
      if (typeof popolaSelectAtletiTaccuino === 'function') popolaSelectAtletiTaccuino();
      if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
    };

    // Blocca inserimento di atleti vuoti o privi di dati identificativi reali
    if (isAccept && !isValidAtletaRecord_({ nome: targetNome, cognome: targetCognome })) {
      markAllMatchingRequests_('RIFIUTATA');
      refreshSquadraUi_();
      releaseLocks_();
      showGlobalMsg('Richiesta non valida: nome e cognome atleta mancanti. Rimossa dalla coda.', 'warn');
      return;
    }

    const resolvedAtlId = targetAtlId || ('atl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6));
    const matchesTargetAtl_ = (a) => isSameAtleta_(a, {
      id: resolvedAtlId,
      atletaId: targetAtlId || resolvedAtlId,
      email: targetEmail,
      nome: targetNome,
      cognome: targetCognome
    });

    const acceptedAthleteObj = Object.assign(
      {
        id: resolvedAtlId,
        nome: targetNome,
        cognome: targetCognome,
        email: targetEmail,
        fascia: (req && req.fascia) || '',
        peso: (req && req.peso) || '',
        cintura: (req && req.cintura) || 'Bianca',
        tessera: (req && req.tessera) || '',
        convocato: false,
        quotaPagata: false
      },
      squadMatch || {},
      {
        id: resolvedAtlId,
        nome: targetNome,
        cognome: targetCognome,
        email: targetEmail || (squadMatch && squadMatch.email) || '',
        societa: soc.nome,
        approvato: true
      }
    );

    markAllMatchingRequests_(newStatus);
    getJoinReqIdentityKeys_(normSocName, acceptedAthleteObj).forEach((k) => _handledJoinReqKeys.add(k));

    const applyLocalSquadOutcome_ = () => {
      const squad = dedupeValidSquadra_(APP_STATE.maestro.squadra || []);
      if (isAccept) {
        if (!isValidAtletaRecord_(acceptedAthleteObj)) return;
        const idx = squad.findIndex(matchesTargetAtl_);
        if (idx >= 0) {
          squad[idx] = Object.assign({}, squad[idx], acceptedAthleteObj, { societa: soc.nome, approvato: true });
        } else {
          squad.push(acceptedAthleteObj);
        }
        APP_STATE.maestro.squadra = dedupeValidSquadra_(squad);
        if (!APP_STATE.maestro.expandedIds) APP_STATE.maestro.expandedIds = {};
        if (!APP_STATE.maestro.editIds) APP_STATE.maestro.editIds = {};
        APP_STATE.maestro.expandedIds[resolvedAtlId] = false;
        APP_STATE.maestro.editIds[resolvedAtlId] = false;
      } else {
        APP_STATE.maestro.squadra = squad.filter((a) => !matchesTargetAtl_(a));
      }
    };

    const syncCurrentAtletaState_ = () => {
      const curAtl = APP_STATE.atleta && APP_STATE.atleta.data;
      if (!curAtl) return;
      if (!matchesTargetAtl_(curAtl)) return;
      if (isAccept) {
        curAtl.societa = soc.nome;
        curAtl.approvato = true;
      } else {
        curAtl.societa = '';
        curAtl.approvato = false;
      }
      if (typeof caricaAtletaInForm === 'function') {
        caricaAtletaInForm(curAtl);
      }
    };

    // Aggiornamento immediato UI: rimuove la richiesta gestita, aggiorna lista Squadra e contatori
    applyLocalSquadOutcome_();
    syncCurrentAtletaState_();
    refreshSquadraUi_();
    showToast(isAccept ? 'Atleta accettato nella squadra!' : 'Richiesta atleta rifiutata.');

    const payload = isAccept
      ? Object.assign({}, acceptedAthleteObj, { id: resolvedAtlId, societa: soc.nome, approvato: true })
      : { id: targetAtlId || resolvedAtlId, email: targetEmail, societa: '', societaRef: soc.nome, approvato: false };

    callServer('apiSalvaModificaAtletaMaestro', payload)
      .then((res) => {
        if (res && Array.isArray(res.squadra) && res.societa && String(res.societa.nome || '').trim().toLowerCase() === normSocName) {
          APP_STATE.maestro.squadra = dedupeValidSquadra_(res.squadra);
        }
        applyLocalSquadOutcome_();
        syncCurrentAtletaState_();
        refreshSquadraUi_();
      })
      .catch(() => {
        if (isAccept && acceptedAthleteObj.email && isValidAtletaRecord_(acceptedAthleteObj)) {
          callServer('apiSalvaAtleta', acceptedAthleteObj).catch(() => {});
        }
      })
      .finally(() => {
        releaseLocks_();
      });
    return;
  }

  if (reqType === 'TECNICO' && req) {
    if (!isAccept) {
      if (typeof updateClubJoinRequestStatus_ === 'function') {
        updateClubJoinRequestStatus_(req.id, 'RIFIUTATA');
      }
      renderRichiesteIngressoStaff_();
      showToast('Richiesta collaboratore rifiutata.');
      return;
    }

    const fullName = `${req.nome || ''} ${req.cognome || ''}`.trim() || 'Tecnico SportPass';
    const ruolo = req.qualifica || 'Allenatore';
    callServer('apiAggiungiStaffMaestro', {
      societa: soc.nome,
      nome: fullName,
      ruolo,
      tecnicoId: req.tecnicoId || '',
      email: req.email || '',
      cintura: req.cintura || '',
      tessera: req.tessera || ''
    })
      .then((res) => {
        if (typeof updateClubJoinRequestStatus_ === 'function') {
          updateClubJoinRequestStatus_(req.id, 'ACCETTATA');
        }
        const profiles = loadTecniciProfiles_();
        const pIdx = profiles.findIndex((p) =>
          (req.tecnicoId && p.id === req.tecnicoId) ||
          (req.email && p.email && p.email.toLowerCase() === req.email.toLowerCase())
        );
        if (pIdx >= 0) {
          const linkedClub = {
            id: soc.id || '',
            nome: soc.nome,
            ente: soc.ente || 'FIJLKAM',
            citta: soc.citta || '',
            ruolo,
            colore: soc.colore || '#0A84FF',
            colore2: soc.colore2 || '#E2E8F0',
            logo: soc.logo || ''
          };
          const clubs = getSocietaCollegateProfilo_(profiles[pIdx]);
          if (!clubs.some((c) => String(c.nome || '').toLowerCase() === soc.nome.toLowerCase())) {
            clubs.push(linkedClub);
          }
          profiles[pIdx].societaCollegate = clubs;
          profiles[pIdx].societaCollegata = linkedClub;
          saveTecniciProfiles_(profiles);
        }
        applicaDatiMaestro(res);
        showToast(`${fullName} accettato nello staff!`);
      })
      .catch((err) => showGlobalMsg(err.message || 'Errore accettazione collaboratore.', 'err'));
  }
}

function aggiornaKpiMaestro() {
  const list = getSquadraApprovataMaestro_();
  const tutti = list.length;
  const convocatiList = list.filter((a) => !!a.convocato);
  const convocati = convocatiList.length;
  const pronti = convocatiList.filter(isAtletaTuttoVerde_).length;

  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(v);
  };

  setText('maeSubtabSquadraCount', tutti);
  setText('maeSquadraHeaderCount', `${tutti} ${tutti === 1 ? 'atleta' : 'atleti'}`);

  const garaSubBadge = document.getElementById('maeSubtabGaraCount');
  if (garaSubBadge) {
    garaSubBadge.textContent = String(convocati);
    garaSubBadge.classList.toggle('has-selected', convocati > 0);
  }

  const garaHeaderBadge = document.getElementById('maeGaraHeaderConvSummary');
  if (garaHeaderBadge) {
    const convTxt = `${convocati} ${convocati === 1 ? 'convocato' : 'convocati'}`;
    const prontiTxt = `${pronti} ${pronti === 1 ? 'pronto' : 'pronti'}`;
    garaHeaderBadge.textContent = `${convTxt} · ${prontiTxt}`;
    garaHeaderBadge.classList.toggle('has-selected', pronti > 0);
  }
}

function switchMaestroSubtab(subtab) {
  APP_STATE.maestro.subtab = subtab || 'squadra';
  ['squadra', 'gara', 'staff'].forEach((name) => {
    const panel = document.getElementById('subtab-' + name);
    if (panel) panel.classList.toggle('hidden', name !== APP_STATE.maestro.subtab);
  });
  document.querySelectorAll('#maestro-dashboard .subtabs .subtab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.subtab === APP_STATE.maestro.subtab);
  });
  if (subtab === 'gara') renderGaraMaestro();
  if (subtab === 'staff') renderStaffMaestro();
}

function isScadenzaVicina_(dateStr) {
  if (!dateStr) return true;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return true;
  const diffDays = (d.getTime() - Date.now()) / 86400000;
  return diffDays <= 30;
}

function getEtaAtleta_(a) {
  if (!a) return null;
  const now = new Date();
  const dn = String(a.dataNascita || '').trim();
  const m = dn.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10) - 1;
    const day = parseInt(m[3], 10);
    let age = now.getFullYear() - y;
    if (now.getMonth() < mo || (now.getMonth() === mo && now.getDate() < day)) {
      age -= 1;
    }
    return age >= 0 && age <= 120 ? age : null;
  }
  const anno = parseInt(a.anno, 10);
  if (!isNaN(anno) && anno >= 1920 && anno <= now.getFullYear()) {
    return now.getFullYear() - anno;
  }
  return null;
}

function parsePesoNum_(pesoStr) {
  const s = String(pesoStr || '').trim();
  const m = s.match(/([+-])?\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return 9999;
  const num = parseFloat(m[2].replace(',', '.'));
  return m[1] === '+' ? num + 0.5 : num;
}

function popolaSelectPreservando_(selectId, defaultLabel, items) {
  const el = document.getElementById(selectId);
  if (!el) return;
  const prev = el.value;
  el.innerHTML = `<option value="">${escHtml_(defaultLabel)}</option>` +
    items.map((item) => `<option value="${escHtml_(item.value)}">${escHtml_(item.label)}</option>`).join('');
  if (prev && items.some((i) => i.value === prev)) {
    el.value = prev;
  } else {
    el.value = '';
  }
}

function popolaOpzioniFiltriSquadraEGara_() {
  const squadra = APP_STATE.maestro.squadra || [];
  const classOrder = ['Bambini', 'Fanciulli', 'Ragazzi', 'Esordienti A', 'Esordienti B', 'Esordienti', 'Cadetti', 'Juniores', 'Seniores', 'Master', 'Giovanili'];

  const etaMap = new Map();
  const pesiSet = new Set();
  const catSet = new Set();

  squadra.forEach((a) => {
    const eta = getEtaAtleta_(a);
    if (eta !== null) {
      const key = String(eta);
      if (!etaMap.has(key)) {
        const annoTxt = a.anno ? ` (${a.anno})` : '';
        etaMap.set(key, `${eta} anni${annoTxt}`);
      }
    }
    if (a.peso) pesiSet.add(String(a.peso).trim());
    if (a.fascia) catSet.add(String(a.fascia).trim());
  });

  const etaItems = Array.from(etaMap.entries())
    .sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10))
    .map(([value, label]) => ({ value, label }));

  const pesoItems = Array.from(pesiSet)
    .sort((a, b) => parsePesoNum_(a) - parsePesoNum_(b))
    .map((p) => ({ value: p, label: p }));

  const catItems = Array.from(catSet)
    .sort((a, b) => {
      const ia = classOrder.indexOf(a);
      const ib = classOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    })
    .map((c) => ({ value: c, label: c }));

  popolaSelectPreservando_('maeFiltroEta', 'Tutte le età', etaItems);
  popolaSelectPreservando_('maeFiltroPeso', 'Tutti i pesi', pesoItems);
  popolaSelectPreservando_('maeFiltroCategoria', 'Tutte le categorie', catItems);

  popolaSelectPreservando_('maeGaraFiltroEta', 'Tutte le età', etaItems);
  popolaSelectPreservando_('maeGaraFiltroPeso', 'Tutti i pesi', pesoItems);
  popolaSelectPreservando_('maeGaraFiltroCategoria', 'Tutte le categorie', catItems);
}

function togglePannelloFiltri_(panelId, btnId, forceOpen) {
  const panel = document.getElementById(panelId);
  const btn = document.getElementById(btnId);
  if (!panel) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
  panel.classList.toggle('hidden', !willOpen);
  if (btn) {
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    btn.classList.toggle('is-open', willOpen);
  }
}

function aggiornaBadgeFiltriSquadra_() {
  const badge = document.getElementById('maeSquadraFiltriBadge');
  if (!badge) return;
  let count = 0;
  if (document.getElementById('maeFiltroEta')?.value) count += 1;
  if (document.getElementById('maeFiltroSesso')?.value) count += 1;
  if (document.getElementById('maeFiltroPeso')?.value) count += 1;
  if (document.getElementById('maeFiltroCategoria')?.value) count += 1;
  if (document.getElementById('maeFiltroCintura')?.value) count += 1;
  if ((document.getElementById('maeFiltroQuota')?.value || 'TUTTI') !== 'TUTTI') count += 1;
  badge.textContent = String(count);
  badge.classList.toggle('hidden', count === 0);
}

function resetFiltriSquadra_() {
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v;
  };
  setVal('maeFiltroEta', '');
  setVal('maeFiltroSesso', '');
  setVal('maeFiltroPeso', '');
  setVal('maeFiltroCategoria', '');
  setVal('maeFiltroCintura', '');
  setVal('maeFiltroQuota', 'TUTTI');
  setVal('maeOrdinaSquadra', 'COGNOME');
  renderCardsMaestro();
}

function countActiveFiltriGara_() {
  let count = 0;
  if (document.getElementById('maeGaraFiltroEta')?.value) count += 1;
  if (document.getElementById('maeGaraFiltroSesso')?.value) count += 1;
  if (document.getElementById('maeGaraFiltroPeso')?.value) count += 1;
  if (document.getElementById('maeGaraFiltroCategoria')?.value) count += 1;
  if (document.getElementById('maeGaraFiltroCintura')?.value) count += 1;
  if ((document.getElementById('maeGaraFiltroConvocato')?.value || 'TUTTI') !== 'TUTTI') count += 1;
  if ((document.getElementById('maeGaraFiltroQuota')?.value || 'TUTTI') !== 'TUTTI') count += 1;
  return count;
}

function aggiornaBadgeFiltriGara_() {
  const badge = document.getElementById('maeGaraFiltriBadge');
  if (!badge) return;
  const count = countActiveFiltriGara_();
  badge.textContent = String(count);
  badge.classList.toggle('hidden', count === 0);
}

function resetFiltriGara_() {
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v;
  };
  setVal('maeGaraFiltroEta', '');
  setVal('maeGaraFiltroSesso', '');
  setVal('maeGaraFiltroPeso', '');
  setVal('maeGaraFiltroCategoria', '');
  setVal('maeGaraFiltroCintura', '');
  setVal('maeGaraFiltroConvocato', 'TUTTI');
  setVal('maeGaraFiltroQuota', 'TUTTI');
  renderAtletiFiltratiGara_();
}

function getAtletiFiltratiGara_() {
  const filtroEta = document.getElementById('maeGaraFiltroEta')?.value || '';
  const filtroSesso = document.getElementById('maeGaraFiltroSesso')?.value || '';
  const filtroPeso = document.getElementById('maeGaraFiltroPeso')?.value || '';
  const filtroCat = document.getElementById('maeGaraFiltroCategoria')?.value || '';
  const filtroCintura = document.getElementById('maeGaraFiltroCintura')?.value || '';
  const filtroConv = document.getElementById('maeGaraFiltroConvocato')?.value || 'TUTTI';
  const filtroQuota = document.getElementById('maeGaraFiltroQuota')?.value || 'TUTTI';

  let list = getSquadraApprovataMaestro_().filter((a) => !!a.convocato);

  if (filtroEta) list = list.filter((a) => String(getEtaAtleta_(a)) === filtroEta);
  if (filtroSesso) list = list.filter((a) => String(a.sesso || '').toUpperCase() === filtroSesso);
  if (filtroPeso) list = list.filter((a) => String(a.peso || '').trim() === filtroPeso);
  if (filtroCat) list = list.filter((a) => String(a.fascia || '').trim() === filtroCat);
  if (filtroCintura) list = list.filter((a) => String(a.cintura || '').trim() === filtroCintura);
  if (filtroConv === 'DA_COMPLETARE') list = list.filter(isAtletaIncompleto_);
  else if (filtroConv === 'TUTTO_VERDE') list = list.filter(isAtletaTuttoVerde_);
  if (filtroQuota === 'PAGATO') list = list.filter((a) => !!a.quotaPagata);
  else if (filtroQuota === 'NON_PAGATO') list = list.filter((a) => !a.quotaPagata);

  list.sort((a, b) => String(a.cognome + ' ' + a.nome).localeCompare(String(b.cognome + ' ' + b.nome)));
  return list;
}

function normChiaveIdentitaGara_(val) {
  return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getEventoPortaleAttivoMaestro_() {
  if (typeof isEventoEsternoSelezionato_ === 'function' && isEventoEsternoSelezionato_()) return '';
  const selVal = document.getElementById('maeSelectGara')?.value || APP_STATE.maestro.selectedEventId || '';
  if (!selVal || selVal === MAE_EVENTO_ESTERNO_VALUE_) return '';
  return selVal;
}

function getIscrizioneEsistentePerEventoMaestro_(atleta, eventoId) {
  if (!atleta || !eventoId) return null;
  const targetId = normChiaveIdentitaGara_(atleta.atletaId || atleta.id);
  const targetNameKey = `${normChiaveIdentitaGara_(atleta.cognome)}|${normChiaveIdentitaGara_(atleta.nome)}`;
  const invii = typeof dedupeInviiList_ === 'function'
    ? dedupeInviiList_(APP_STATE.maestro.invii || [])
    : (APP_STATE.maestro.invii || []);

  for (let i = 0; i < invii.length; i++) {
    const inv = invii[i];
    if (!inv || inv.eventoId !== eventoId) continue;
    const atleti = inv.atleti || [];
    for (let j = 0; j < atleti.length; j++) {
      const item = atleti[j];
      if (!item) continue;
      const itemId = normChiaveIdentitaGara_(item.atletaId || (item.id && !String(item.id).startsWith('isc-') ? item.id : ''));
      if (targetId && itemId && itemId === targetId) return item;
      const itemNameKey = `${normChiaveIdentitaGara_(item.cognome)}|${normChiaveIdentitaGara_(item.nome)}`;
      if (targetNameKey !== '|' && itemNameKey === targetNameKey) return item;
    }
  }
  return null;
}

function getInvioEAtletaPerEventoMaestro_(atleta, eventoId) {
  if (!atleta || !eventoId) return null;
  const targetId = normChiaveIdentitaGara_(atleta.atletaId || atleta.id);
  const targetNameKey = `${normChiaveIdentitaGara_(atleta.cognome)}|${normChiaveIdentitaGara_(atleta.nome)}`;
  const invii = typeof dedupeInviiList_ === 'function'
    ? dedupeInviiList_(APP_STATE.maestro.invii || [])
    : (APP_STATE.maestro.invii || []);

  for (let i = 0; i < invii.length; i++) {
    const inv = invii[i];
    if (!inv || inv.eventoId !== eventoId) continue;
    const atleti = inv.atleti || [];
    for (let j = 0; j < atleti.length; j++) {
      const item = atleti[j];
      if (!item) continue;
      const itemId = normChiaveIdentitaGara_(item.atletaId || (item.id && !String(item.id).startsWith('isc-') ? item.id : ''));
      if (targetId && itemId && itemId === targetId) return { invio: inv, item };
      const itemNameKey = `${normChiaveIdentitaGara_(item.cognome)}|${normChiaveIdentitaGara_(item.nome)}`;
      if (targetNameKey !== '|' && itemNameKey === targetNameKey) return { invio: inv, item };
    }
  }
  return null;
}

function buildGaraAtletaRowHtml_(a, eventoId, isGaraEv = true) {
  const id = escHtml_(a.id);
  const beltCls = 'belt-' + escHtml_(a.cintura || 'Bianca');
  const mancanti = getDatiMancantiAtleta_(a);
  const incompleto = mancanti.length > 0;
  const tuttoVerde = isAtletaTuttoVerde_(a);
  const existingMatch = eventoId ? getInvioEAtletaPerEventoMaestro_(a, eventoId) : null;
  const existingIscr = existingMatch ? existingMatch.item : null;
  const existingInvioId = existingMatch && existingMatch.invio ? existingMatch.invio.id : '';
  const existingIscrAtlId = existingIscr ? (existingIscr.atletaId || existingIscr.id || a.id) : '';
  const isAlreadySent = Boolean(existingIscr);
  const isSentPending = Boolean(existingIscr && existingIscr.richiestaPendente && existingIscr.richiestaPendente.stato === 'IN_ATTESA');
  const isSentRitirato = Boolean(existingIscr && existingIscr.stato === 'Ritirato');
  const metaParts = [
    a.fascia || '',
    isGaraEv ? (a.peso || '') : '',
    a.anno || ''
  ].filter(Boolean);
  const rowCls = [
    'gara-atleta-row',
    tuttoVerde ? 'is-all-green' : '',
    incompleto ? 'is-incomplete' : '',
    isAlreadySent ? 'is-already-sent' : ''
  ].filter(Boolean).join(' ');

  let sentPillHtml = '';
  if (isSentRitirato) {
    sentPillHtml = '<span class="gara-sent-pill is-ritirato">Già inviato · Ritirato</span>';
  } else if (isSentPending) {
    sentPillHtml = '<span class="gara-sent-pill is-pending">In attesa di conferma</span>';
  } else if (isAlreadySent) {
    sentPillHtml = '<span class="gara-sent-pill">Iscritto</span>';
  }

  const editIconSvg = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const ritiraIconSvg = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  let actionsHtml = '';
  if (isAlreadySent) {
    if (isSentRitirato) {
      actionsHtml = '<span class="gara-sent-pill is-ritirato">Ritirato</span>';
    } else {
      const disAttr = isSentPending ? 'disabled title="Richiesta già in attesa di conferma dell\'Organizzatore"' : '';
      actionsHtml = `
        <button type="button" class="btn btn-secondary btn-sm gara-action-btn js-mae-gara-edit-invio" data-invio="${escHtml_(existingInvioId)}" data-atl="${escHtml_(existingIscrAtlId)}" ${disAttr || 'title="Modifica dati (richiede conferma Organizzatore)"'}>${editIconSvg}<span>Modifica</span></button>
        <button type="button" class="btn btn-danger btn-sm gara-action-btn js-mae-gara-ritira-invio" data-invio="${escHtml_(existingInvioId)}" data-atl="${escHtml_(existingIscrAtlId)}" ${disAttr || 'title="Ritira dall\'evento (richiede conferma Organizzatore)"'}>${ritiraIconSvg}<span>Ritira</span></button>
      `;
    }
  } else {
    actionsHtml = `
      <button type="button" class="btn btn-secondary btn-sm gara-action-btn js-mae-gara-edit-local" data-id="${id}" title="Modifica dati atleta">${editIconSvg}<span>Modifica</span></button>
      <button type="button" class="btn btn-danger btn-sm gara-action-btn js-mae-gara-unconv" data-id="${id}" title="Ritira dai convocati" aria-label="Ritira ${escHtml_(a.cognome)} ${escHtml_(a.nome)} dai convocati">${ritiraIconSvg}<span>Ritira</span></button>
    `;
  }

  return `
    <div class="${rowCls}" data-atl-id="${id}">
      <div class="gara-atleta-info">
        <div class="compact-name-line">
          <span class="compact-name">${escHtml_(a.cognome)} ${escHtml_(a.nome)}</span>
          ${tuttoVerde ? '<span class="status-ready-pill">Tutto ok</span>' : ''}
          ${sentPillHtml}
        </div>
        <div class="compact-meta">
          <span class="${beltCls}">${escHtml_(a.cintura || 'Bianca')}</span>
          <span>${escHtml_(metaParts.join(' · ') || 'Dati base mancanti')}</span>
        </div>
        ${incompleto ? `<div class="missing-meta-line">Da completare: ${escHtml_(mancanti.join(', '))}</div>` : ''}
      </div>
      <div class="gara-atleta-actions">
        ${actionsHtml}
      </div>
    </div>
  `;
}

function renderAtletiFiltratiGara_() {
  const container = document.getElementById('maeGaraAtletiFiltrati');
  const countBadge = document.getElementById('maeGaraAtletiCount');
  aggiornaBadgeFiltriGara_();
  updateMaeScheduleMismatchWarn_();
  if (!container) return;

  const eventoId = getEventoPortaleAttivoMaestro_();
  const allConv = getSquadraApprovataMaestro_().filter((a) => !!a.convocato);
  const filtered = getAtletiFiltratiGara_();
  const pagateTot = allConv.filter((a) => !!a.quotaPagata).length;
  const alreadySentCount = eventoId
    ? allConv.filter((a) => Boolean(getIscrizioneEsistentePerEventoMaestro_(a, eventoId))).length
    : 0;

  if (countBadge) {
    const convTxt = `${allConv.length} convocat${allConv.length === 1 ? 'o' : 'i'}`;
    const sentTxt = alreadySentCount > 0 ? ` · ${alreadySentCount} già iscr.` : '';
    countBadge.textContent = (filtered.length !== allConv.length
      ? `${filtered.length}/${allConv.length} vis.`
      : convTxt) + sentTxt;
    countBadge.classList.toggle('has-selected', allConv.length > 0);
  }

  aggiornaStatoPulsantiInvioGara_(eventoId, allConv, alreadySentCount);

  if (!allConv.length) {
    container.innerHTML = '<p class="muted" style="margin:0;">Nessun atleta convocato. Usa "Convoca" nella scheda Squadra per aggiungere atleti.</p>';
    return;
  }

  if (!filtered.length) {
    container.innerHTML = '<p class="muted" style="margin:0;">Nessun atleta convocato corrisponde ai filtri selezionati.</p>';
    return;
  }

  const evObj = eventoId ? (APP_STATE.gareList || []).find((g) => g.id === eventoId) : null;
  const isGaraEv = evObj ? isEventoGaraMaestro_(evObj) : true;
  const incompleti = filtered.filter(isAtletaIncompleto_);
  const completi = filtered.filter((a) => !isAtletaIncompleto_(a));
  const renderRow_ = (a) => buildGaraAtletaRowHtml_(a, eventoId, isGaraEv);

  if (incompleti.length && completi.length) {
    container.innerHTML = `
      <div class="squad-group-header is-warn">Da completare (${incompleti.length})</div>
      ${incompleti.map(renderRow_).join('')}
      <div class="squad-group-header">Schede complete (${completi.length})</div>
      ${completi.map(renderRow_).join('')}
    `;
    return;
  }

  if (incompleti.length && !completi.length) {
    container.innerHTML = `
      <div class="squad-group-header is-warn">Da completare (${incompleti.length})</div>
      ${incompleti.map(renderRow_).join('')}
    `;
    return;
  }

  container.innerHTML = completi.map(renderRow_).join('');
}

function aggiornaStatoPulsantiInvioGara_(eventoId, allConv, alreadySentCount) {
  const btnBottom = document.getElementById('btnInviaGaraMae');
  const btnTop = document.getElementById('btnInviaDirettoEventoAppMae');
  const nuoviCount = Math.max(0, (allConv ? allConv.length : 0) - (alreadySentCount || 0));
  const allAlreadySent = Boolean(eventoId && allConv && allConv.length > 0 && nuoviCount === 0);

  if (btnBottom) {
    btnBottom.disabled = allAlreadySent;
    if (allAlreadySent) {
      btnBottom.textContent = 'Tutti i convocati già iscritti';
    } else if (eventoId && alreadySentCount > 0) {
      btnBottom.textContent = `Invia ${nuoviCount} ${nuoviCount === 1 ? 'nuovo convocato' : 'nuovi convocati'}`;
    } else {
      btnBottom.textContent = 'Invia Iscrizione Convocati';
    }
    btnBottom.dataset.origText = btnBottom.textContent;
  }

  if (btnTop) {
    btnTop.disabled = allAlreadySent;
    if (allAlreadySent) {
      btnTop.textContent = 'Già tutti iscritti';
    } else if (eventoId && alreadySentCount > 0) {
      btnTop.textContent = `Invia ${nuoviCount} ${nuoviCount === 1 ? 'nuovo' : 'nuovi'}`;
    } else {
      btnTop.textContent = 'Invia iscrizione diretta';
    }
    btnTop.dataset.origText = btnTop.textContent;
  }
}

function renderCardsMaestro() {
  const container = document.getElementById('listaMaestroCards');
  if (!container) return;

  const query = (document.getElementById('maeSearchInput')?.value || '').trim().toLowerCase();
  const filtroEta = document.getElementById('maeFiltroEta')?.value || '';
  const filtroSesso = document.getElementById('maeFiltroSesso')?.value || '';
  const filtroPeso = document.getElementById('maeFiltroPeso')?.value || '';
  const filtroCat = document.getElementById('maeFiltroCategoria')?.value || '';
  const filtroCintura = document.getElementById('maeFiltroCintura')?.value || '';
  const filtroQuota = document.getElementById('maeFiltroQuota')?.value || 'TUTTI';
  const ordina = document.getElementById('maeOrdinaSquadra')?.value || 'COGNOME';

  aggiornaBadgeFiltriSquadra_();
  renderRichiesteIngressoSquadra_();

  let list = getSquadraApprovataMaestro_().slice();

  if (filtroEta) list = list.filter((a) => String(getEtaAtleta_(a)) === filtroEta);
  if (filtroSesso) list = list.filter((a) => String(a.sesso || '').toUpperCase() === filtroSesso);
  if (filtroPeso) list = list.filter((a) => String(a.peso || '').trim() === filtroPeso);
  if (filtroCat) list = list.filter((a) => String(a.fascia || '').trim() === filtroCat);
  if (filtroCintura) list = list.filter((a) => String(a.cintura || '').trim() === filtroCintura);

  if (filtroQuota === 'PAGATA') list = list.filter((a) => !!a.quotaPagata);
  else if (filtroQuota === 'DA_PAGARE') list = list.filter((a) => !a.quotaPagata);
  else if (filtroQuota === 'SCADENZE') list = list.filter((a) => isScadenzaVicina_(a.scadCert) || isScadenzaVicina_(a.scadTess));

  if (query) {
    list = list.filter((a) =>
      [a.cognome, a.nome, a.peso, a.fascia, a.cintura, a.tessera]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }

  const beltRank = { Bianca: 1, Gialla: 2, Arancione: 3, Verde: 4, Blu: 5, Marrone: 6, Nera: 7 };
  list.sort((a, b) => {
    if (ordina === 'ANNO') return (parseInt(a.anno, 10) || 0) - (parseInt(b.anno, 10) || 0);
    if (ordina === 'CINTURA') return (beltRank[b.cintura] || 0) - (beltRank[a.cintura] || 0);
    if (ordina === 'PESO') return String(a.peso || '').localeCompare(String(b.peso || ''));
    return String(a.cognome + ' ' + a.nome).localeCompare(String(b.cognome + ' ' + b.nome));
  });

  if (!list.length) {
    container.innerHTML = '<p class="muted">Nessun atleta corrisponde ai filtri selezionati.</p>';
    return;
  }

  const buildSquadraCardHtml_ = (a) => {
    const rawId = String(a.id || '');
    const id = escHtml_(rawId);
    const expandedMap = APP_STATE.maestro.expandedIds || {};
    const editMap = APP_STATE.maestro.editIds || {};
    const isExp = !!expandedMap[rawId];
    const isEdit = !!editMap[rawId];
    const mancanti = getDatiMancantiAtleta_(a);
    const incompleto = mancanti.length > 0;
    const tuttoVerde = isAtletaTuttoVerde_(a);
    const beltCls = 'belt-' + escHtml_(a.cintura || 'Bianca');
    const pesiOpts = getListaPesiPerFascia_(a.sesso || 'M', a.fascia || '')
      .map((p) => `<option value="${escHtml_(p)}" ${p === a.peso ? 'selected' : ''}>${escHtml_(p)}</option>`)
      .join('');
    const baseInfoParts = [
      a.fascia || '',
      a.peso || '-',
      a.anno || ''
    ].filter(Boolean);
    const cardCls = [
      'athlete-compact',
      'squadra-row-card',
      incompleto ? 'has-var' : '',
      tuttoVerde ? 'is-all-green' : '',
      isExp ? 'is-expanded' : ''
    ].filter(Boolean).join(' ');
    const nascitaTxt = a.dataNascita ? formatDataTecnico_(a.dataNascita) : (a.anno || 'Mancante');
    const certStatoTxt = getStatoCertificatoAtleta_(a);
    const certScadTxt = a.scadCert ? formatDataTecnico_(a.scadCert) : 'Mancante';
    const tessScadTxt = a.scadTess ? formatDataTecnico_(a.scadTess) : 'Mancante';
    const certStatoOpts = ['Valido', 'In scadenza', 'Scaduto', 'In attesa', 'Mancante']
      .map((st) => `<option value="${escHtml_(st)}" ${st === certStatoTxt ? 'selected' : ''}>${escHtml_(st)}</option>`)
      .join('');

    return `
      <div class="${cardCls}" data-atl-id="${id}">
        <div class="compact-main">
          <div role="button" tabindex="0" class="compact-row-trigger js-mae-detail" data-id="${id}" aria-expanded="${isExp ? 'true' : 'false'}">
            <div class="compact-info">
              <div class="compact-name-line">
                <span class="compact-name">${escHtml_(a.cognome)} ${escHtml_(a.nome)}</span>
                ${tuttoVerde ? '<span class="status-ready-pill">Tutto ok</span>' : ''}
                <span class="compact-expand-ico" aria-hidden="true">${isExp ? '▴' : '▾'}</span>
              </div>
              <div class="compact-meta">
                <span class="${beltCls}">${escHtml_(a.cintura || 'Bianca')}</span>
                <span>${escHtml_(baseInfoParts.join(' · '))}</span>
              </div>
              ${incompleto ? `<div class="missing-meta-line">Manca: ${escHtml_(mancanti.join(', '))}</div>` : ''}
            </div>
          </div>
          <button type="button" class="btn btn-sm squad-conv-btn ${a.convocato ? 'btn-success is-conv' : 'btn-secondary'} js-mae-conv-btn" data-id="${id}" aria-pressed="${a.convocato ? 'true' : 'false'}" title="${a.convocato ? 'Rimuovi dai convocati' : 'Convoca atleta'}">
            ${a.convocato ? 'Convocato' : 'Convoca'}
          </button>
        </div>

        ${isExp ? `
          <div class="detail-panel">
            <div><strong>Nascita:</strong> ${escHtml_(nascitaTxt)} · <strong>Sesso:</strong> ${escHtml_(a.sesso || '-')} · <strong>Naz.:</strong> ${escHtml_(a.nazionalita || 'ITA')}</div>
            <div><strong>Categoria:</strong> ${escHtml_(a.fascia || 'Mancante')} · <strong>Peso:</strong> ${escHtml_(a.peso || 'Mancante')} · <strong>Cintura:</strong> ${escHtml_(a.cintura || 'Mancante')}</div>
            <div><strong>Certificato medico:</strong> ${escHtml_(certStatoTxt)} · <strong>Scad.:</strong> ${escHtml_(certScadTxt)}</div>
            <div><strong>Codice Fiscale:</strong> ${escHtml_(a.cf || 'Mancante')}${a.idFederale ? ` · <strong>ID Fed.:</strong> ${escHtml_(a.idFederale)}` : ''}</div>
            <div><strong>N. Tessera:</strong> ${escHtml_(a.tessera || 'Mancante')} · <strong>Scad. Tessera:</strong> ${escHtml_(tessScadTxt)}</div>
            <div><strong>Email:</strong> ${escHtml_(a.email || '-')} · <strong>Quota:</strong> ${a.quotaPagata ? 'Pagata' : 'Non pagata'} · <strong>Convocazione:</strong> ${a.convocato ? 'Convocato' : 'Non convocato'}</div>
            <div class="btn-row">
              <button type="button" class="btn btn-secondary btn-sm js-mae-edit-toggle" data-id="${id}">${isEdit ? 'Annulla modifica' : 'Modifica dati'}</button>
            </div>
            ${isEdit ? `
              <div class="edit-full-box">
                <div class="grid-2">
                  <div class="field">
                    <label for="editCintura-${id}">Cintura</label>
                    <select id="editCintura-${id}">
                      ${['Bianca', 'Gialla', 'Arancione', 'Verde', 'Blu', 'Marrone', 'Nera'].map((c) => `<option value="${c}" ${c === a.cintura ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field">
                    <label for="editPeso-${id}">Peso</label>
                    <select id="editPeso-${id}">${pesiOpts}</select>
                  </div>
                </div>
                <div class="grid-2">
                  <div class="field">
                    <label for="editCertStato-${id}">Stato Certificato Medico</label>
                    <select id="editCertStato-${id}">${certStatoOpts}</select>
                  </div>
                  <div class="field">
                    <label for="editCert-${id}">Scad. Certificato Medico</label>
                    <input type="date" id="editCert-${id}" value="${escHtml_(a.scadCert || '')}">
                  </div>
                </div>
                <div class="field">
                  <label for="editCf-${id}">Codice Fiscale</label>
                  <input type="text" id="editCf-${id}" maxlength="16" placeholder="RSSMRC08A01H501X" value="${escHtml_(a.cf || '')}" style="text-transform:uppercase;">
                </div>
                <div class="grid-2">
                  <div class="field">
                    <label for="editTess-${id}">Numero Tessera</label>
                    <input type="text" id="editTess-${id}" placeholder="FIJLKAM / EPS" value="${escHtml_(a.tessera || '')}">
                  </div>
                  <div class="field">
                    <label for="editScadTess-${id}">Scadenza Tessera</label>
                    <input type="date" id="editScadTess-${id}" value="${escHtml_(a.scadTess || '')}">
                  </div>
                </div>
                <button type="button" class="btn btn-primary btn-sm js-mae-save" data-id="${id}">Salva Modifiche</button>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  };

  const incompleti = list.filter(isAtletaIncompleto_);
  const completi = list.filter((a) => !isAtletaIncompleto_(a));

  if (incompleti.length && completi.length) {
    container.innerHTML = `
      <div class="squad-group-header is-warn">Da completare (${incompleti.length})</div>
      ${incompleti.map(buildSquadraCardHtml_).join('')}
      <div class="squad-group-header">Schede complete (${completi.length})</div>
      ${completi.map(buildSquadraCardHtml_).join('')}
    `;
    return;
  }

  if (incompleti.length && !completi.length) {
    container.innerHTML = `
      <div class="squad-group-header is-warn">Da completare (${incompleti.length})</div>
      ${incompleti.map(buildSquadraCardHtml_).join('')}
    `;
    return;
  }

  container.innerHTML = completi.map(buildSquadraCardHtml_).join('');
}

function toggleDettaglioMaestro(id) {
  const key = String(id || '').trim();
  if (!key) return;
  if (!APP_STATE.maestro.expandedIds) APP_STATE.maestro.expandedIds = {};
  APP_STATE.maestro.expandedIds[key] = !APP_STATE.maestro.expandedIds[key];
  renderCardsMaestro();
}

function toggleEditMaestro(id) {
  const key = String(id || '').trim();
  if (!key) return;
  if (!APP_STATE.maestro.expandedIds) APP_STATE.maestro.expandedIds = {};
  if (!APP_STATE.maestro.editIds) APP_STATE.maestro.editIds = {};
  APP_STATE.maestro.expandedIds[key] = true;
  APP_STATE.maestro.editIds[key] = !APP_STATE.maestro.editIds[key];
  renderCardsMaestro();
}

function onToggleConvocazioneMaestro(id) {
  const key = String(id || '').trim();
  if (!key) return;
  const target = (APP_STATE.maestro.squadra || []).find((a) => String(a.id) === key);
  const prevState = target ? !!target.convocato : null;

  if (target) {
    target.convocato = !target.convocato;
    aggiornaKpiMaestro();
    renderCardsMaestro();
    renderGaraMaestro();
  }

  callServer('apiToggleConvocazioneMaestro', { atletaId: key })
    .then((res) => {
      if (res && Array.isArray(res.squadra) && res.squadra.length > 0) {
        applicaDatiMaestro(res);
      } else {
        aggiornaKpiMaestro();
        renderCardsMaestro();
        renderGaraMaestro();
      }
      const isNowConv = target ? !!target.convocato : true;
      showToast(isNowConv ? 'Atleta aggiunto ai convocati.' : 'Atleta rimosso dai convocati.');
    })
    .catch((err) => {
      if (target && prevState !== null) {
        target.convocato = prevState;
        aggiornaKpiMaestro();
        renderCardsMaestro();
        renderGaraMaestro();
      }
      showGlobalMsg(err.message || 'Errore aggiornamento convocazione.', 'err');
    });
}

function onToggleQuotaMaestro(id) {
  const key = String(id || '').trim();
  if (!key) return;
  const target = (APP_STATE.maestro.squadra || []).find((a) => String(a.id) === key);
  const prevState = target ? !!target.quotaPagata : null;

  if (target) {
    target.quotaPagata = !target.quotaPagata;
    aggiornaKpiMaestro();
    renderCardsMaestro();
    renderGaraMaestro();
  }

  callServer('apiToggleQuotaMaestro', { atletaId: key })
    .then((res) => {
      if (res && Array.isArray(res.squadra) && res.squadra.length > 0) {
        applicaDatiMaestro(res);
      } else {
        aggiornaKpiMaestro();
        renderCardsMaestro();
        renderGaraMaestro();
      }
      showToast('Stato quota aggiornato.');
    })
    .catch((err) => {
      if (target && prevState !== null) {
        target.quotaPagata = prevState;
        aggiornaKpiMaestro();
        renderCardsMaestro();
        renderGaraMaestro();
      }
      showGlobalMsg(err.message || 'Errore aggiornamento quota.', 'err');
    });
}

function salvaModificaAtletaMaestro(id) {
  const key = String(id || '').trim();
  if (!key) return;
  const squad = Array.isArray(APP_STATE.maestro.squadra) ? APP_STATE.maestro.squadra : [];
  const target = squad.find((a) => a && String(a.id) === key) || null;
  const soc = APP_STATE.maestro.societa;

  const updates = {
    cintura: document.getElementById('editCintura-' + key)?.value || (target && target.cintura) || 'Bianca',
    peso: document.getElementById('editPeso-' + key)?.value || (target && target.peso) || '',
    statoCert: (document.getElementById('editCertStato-' + key)?.value || '').trim(),
    scadCert: (document.getElementById('editCert-' + key)?.value || '').trim(),
    cf: (document.getElementById('editCf-' + key)?.value || '').trim().toUpperCase(),
    tessera: (document.getElementById('editTess-' + key)?.value || '').trim(),
    scadTess: (document.getElementById('editScadTess-' + key)?.value || '').trim()
  };

  const payload = Object.assign(
    target ? {
      nome: target.nome || '',
      cognome: target.cognome || '',
      email: target.email || '',
      societa: (soc && soc.nome) || target.societa || '',
      approvato: target.approvato !== false
    } : {},
    updates,
    { id: key }
  );

  if (!APP_STATE.maestro.expandedIds) APP_STATE.maestro.expandedIds = {};
  if (!APP_STATE.maestro.editIds) APP_STATE.maestro.editIds = {};

  if (target) {
    Object.assign(target, updates);
    APP_STATE.maestro.expandedIds[key] = true;
    APP_STATE.maestro.editIds[key] = false;
    aggiornaKpiMaestro();
    popolaOpzioniFiltriSquadraEGara_();
    renderCardsMaestro();
    renderGaraMaestro();
  }

  const syncAtletaLocale_ = () => {
    const curAtl = APP_STATE.atleta && APP_STATE.atleta.data;
    if (curAtl && target && isSameAtleta_(curAtl, target)) {
      Object.assign(curAtl, updates);
      if (typeof caricaAtletaInForm === 'function') caricaAtletaInForm(curAtl);
    }
  };
  syncAtletaLocale_();

  callServer('apiSalvaModificaAtletaMaestro', payload)
    .then((res) => {
      APP_STATE.maestro.expandedIds[key] = true;
      APP_STATE.maestro.editIds[key] = false;
      if (res && Array.isArray(res.squadra)) {
        applicaDatiMaestro(res);
      } else {
        aggiornaKpiMaestro();
        popolaOpzioniFiltriSquadraEGara_();
        renderCardsMaestro();
        renderGaraMaestro();
        if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
      }
      syncAtletaLocale_();
      if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
      showToast('Dati atleta aggiornati!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio modifiche.', 'err'));
}

function getStaffKey_(s) {
  return String((s && (s.id || s.tecnicoId || s.email || s.nome)) || '').trim();
}

function getSelectedAccompagnatori_() {
  const staff = APP_STATE.maestro.staff || [];
  const map = APP_STATE.maestro.selectedStaffKeys || {};
  return staff.filter((s) => !!map[getStaffKey_(s)]);
}

function updateAccompagnatoriCountBadge_() {
  const badge = document.getElementById('maeStaffSelectedCount');
  if (!badge) return;
  const count = getSelectedAccompagnatori_().length;
  badge.textContent = count === 1 ? '1 convocato' : `${count} convocati`;
  badge.classList.toggle('has-selected', count > 0);
}

function toggleAccompagnatoreConvocato_(staffKey, forceState) {
  if (!staffKey) return;
  if (!APP_STATE.maestro.selectedStaffKeys) APP_STATE.maestro.selectedStaffKeys = {};
  const next = typeof forceState === 'boolean' ? forceState : !APP_STATE.maestro.selectedStaffKeys[staffKey];
  APP_STATE.maestro.selectedStaffKeys[staffKey] = next;
  renderGaraMaestro();
}

const MAE_EVENTO_ESTERNO_VALUE_ = '__ESTERNO__';

function getEventoModeMaestro_() {
  return APP_STATE.maestro.eventMode === 'esterno' ? 'esterno' : 'portale';
}

function isEventoEsternoSelezionato_() {
  if (getEventoModeMaestro_() === 'esterno') return true;
  const val = document.getElementById('maeSelectGara')?.value || APP_STATE.maestro.selectedEventId || '';
  return val === MAE_EVENTO_ESTERNO_VALUE_;
}

function aggiornaBoxEventoEsternoMaestro_() {
  const box = document.getElementById('maeEventoEsternoBox');
  if (!box) return;
  const titleEl = box.querySelector('.event-direct-title');
  const extName = String(APP_STATE.maestro.externalEventName || document.getElementById('maeEventoEsternoNome')?.value || '').trim();
  if (titleEl) {
    titleEl.textContent = extName
      ? `Evento esterno: ${extName}`
      : 'Esportazione Excel / CSV convocati';
  }
}

function impostaModalitaEventoMaestro_(mode, opts) {
  const nextMode = mode === 'esterno' ? 'esterno' : 'portale';
  APP_STATE.maestro.eventMode = nextMode;

  const btnPortale = document.getElementById('btnMaeModePortale');
  const btnEsterno = document.getElementById('btnMaeModeEsterno');
  const portalWrap = document.getElementById('maeEventoPortaleWrap');
  const extWrap = document.getElementById('maeEventoEsternoInputWrap');
  const resultsBox = document.getElementById('maeSearchEventoResults');
  const select = document.getElementById('maeSelectGara');

  if (btnPortale) {
    btnPortale.classList.toggle('active', nextMode === 'portale');
    btnPortale.setAttribute('aria-selected', nextMode === 'portale' ? 'true' : 'false');
  }
  if (btnEsterno) {
    btnEsterno.classList.toggle('active', nextMode === 'esterno');
    btnEsterno.setAttribute('aria-selected', nextMode === 'esterno' ? 'true' : 'false');
  }
  if (portalWrap) portalWrap.classList.toggle('hidden', nextMode !== 'portale');
  if (extWrap) extWrap.classList.toggle('hidden', nextMode !== 'esterno');
  if (resultsBox) resultsBox.classList.add('hidden');

  if (nextMode === 'esterno') {
    if (select) select.value = MAE_EVENTO_ESTERNO_VALUE_;
    APP_STATE.maestro.selectedEventId = MAE_EVENTO_ESTERNO_VALUE_;
    const extInp = document.getElementById('maeEventoEsternoNome');
    if (extInp) {
      if (opts && typeof opts.prefillName === 'string' && opts.prefillName.trim()) {
        extInp.value = opts.prefillName.trim();
        APP_STATE.maestro.externalEventName = extInp.value;
      } else if (APP_STATE.maestro.externalEventName && !extInp.value) {
        extInp.value = APP_STATE.maestro.externalEventName;
      }
      if (opts && opts.focusInput) extInp.focus();
    }
  } else {
    const lastId = APP_STATE.maestro.lastPortalEventId || '';
    const hasLast = lastId && (APP_STATE.gareList || []).some((g) => g.id === lastId);
    const resolvedId = hasLast ? lastId : '';
    if (select) select.value = resolvedId;
    APP_STATE.maestro.selectedEventId = resolvedId;
    if (opts && opts.focusInput) {
      document.getElementById('maeSearchEventoInput')?.focus();
    }
  }

  onCambioEventoMaestro();
}

function renderRisultatiRicercaEventiMaestro_() {
  const input = document.getElementById('maeSearchEventoInput');
  const resultsBox = document.getElementById('maeSearchEventoResults');
  if (!input || !resultsBox) return;

  const query = (input.value || '').trim();
  if (!query) {
    resultsBox.innerHTML = '';
    resultsBox.classList.add('hidden');
    return;
  }

  const tipoFiltro = document.getElementById('maeFiltroTipoEvento')?.value || 'TUTTI';
  const qLower = query.toLowerCase();
  const eventiSource = typeof hydrateEventiWithExtraMeta_ === 'function'
    ? hydrateEventiWithExtraMeta_(APP_STATE.gareList || [])
    : (APP_STATE.gareList || []);
  const matches = eventiSource.filter((g) => {
    if (tipoFiltro !== 'TUTTI' && g.tipo !== tipoFiltro) return false;
    return [g.titolo, g.luogo, g.citta, g.impianto, g.tipo, g.data, g.categorie]
      .join(' ')
      .toLowerCase()
      .includes(qLower);
  });

  if (!matches.length) {
    resultsBox.innerHTML = `
      <div class="soc-search-empty mae-event-empty-row">
        <div>Nessun evento trovato sul portale per "<strong>${escHtml_(query)}</strong>".</div>
        <button type="button" class="btn btn-secondary btn-sm js-mae-use-external-from-search" style="margin-top:6px;">Usa come Evento esterno</button>
      </div>
    `;
    resultsBox.classList.remove('hidden');
    return;
  }

  resultsBox.innerHTML = matches.map((g) => {
    const meta = [g.data || '', g.luogo || ''].filter(Boolean).join(' · ');
    return `
      <button type="button" class="soc-search-item mae-event-result-item" data-event-id="${escHtml_(g.id)}" role="option">
        <span class="mae-event-result-main">
          <span class="mae-event-result-title">${escHtml_(g.titolo)}</span>
          ${meta ? `<span class="mae-event-result-meta">${escHtml_(meta)}</span>` : ''}
        </span>
        <span class="soc-search-ente">${escHtml_(g.tipo || 'EVENTO')}</span>
      </button>
    `;
  }).join('');
  resultsBox.classList.remove('hidden');
}

function selezionaEventoPortaleMaestro_(evId) {
  const ev = (APP_STATE.gareList || []).find((g) => g.id === evId);
  if (!ev) return;

  APP_STATE.maestro.eventMode = 'portale';
  APP_STATE.maestro.selectedEventId = ev.id;
  APP_STATE.maestro.lastPortalEventId = ev.id;

  const select = document.getElementById('maeSelectGara');
  if (select) select.value = ev.id;

  const searchInp = document.getElementById('maeSearchEventoInput');
  if (searchInp) searchInp.value = ev.titolo || '';

  document.getElementById('maeSearchEventoResults')?.classList.add('hidden');
  onCambioEventoMaestro();
  showToast(`Evento selezionato: ${ev.titolo}`);
}

function aggiornaRiepilogoEventoApp_() {
  const evId = document.getElementById('maeSelectGara')?.value || APP_STATE.maestro.selectedEventId || '';
  const ev = (APP_STATE.gareList || []).find((g) => g.id === evId) || null;
  const titleEl = document.getElementById('maeEventoInAppTitolo');
  const metaEl = document.getElementById('maeEventoInAppMeta');
  const summaryEl = document.getElementById('maeEventoInAppRiepilogo');
  if (!ev) return;

  if (titleEl) titleEl.textContent = ev.titolo || 'Evento sull\'app';
  if (metaEl) {
    const parts = [ev.tipo || '', ev.data || '', ev.luogo || ''].filter(Boolean);
    metaEl.textContent = parts.join(' · ') || 'Collegamento diretto attivo';
  }
  if (summaryEl) {
    const conv = (APP_STATE.maestro.squadra || []).filter((a) => !!a.convocato);
    const giaIscritti = conv.filter((a) => Boolean(getIscrizioneEsistentePerEventoMaestro_(a, ev.id))).length;
    const nuoviDaInviare = Math.max(0, conv.length - giaIscritti);
    const pronti = conv.filter(isAtletaTuttoVerde_).length;
    const acc = getSelectedAccompagnatori_().length;
    const progStr = typeof buildProgrammaOrariStringOrg_ === 'function'
      ? (buildProgrammaOrariStringOrg_(ev.oraAccredito, ev.oraPeso, ev.oraInizio, ev.tipo) || ev.programma || '')
      : (ev.programma || '');
    const scadState = typeof getStatoScadenzaIscrizioniOrg_ === 'function'
      ? getStatoScadenzaIscrizioniOrg_(ev)
      : null;
    const scadLine = scadState && scadState.code !== 'NONE'
      ? `<div class="org-deadline-status-row" style="margin:2px 0 4px;"><span class="org-deadline-pill ${scadState.cls}">${escHtml_(scadState.label)}</span>${scadState.detail ? `<span>${escHtml_(scadState.detail)}</span>` : ''}</div>`
      : '';
    summaryEl.innerHTML = `
      ${scadLine}
      ${progStr ? `<div><strong>Orari:</strong> ${escHtml_(progStr)}</div>` : ''}
      <div><strong>Convocati selezionati:</strong> ${conv.length} (${pronti} tutto ok${giaIscritti > 0 ? ` · ${giaIscritti} già iscritti · ${nuoviDaInviare} da inviare` : ''})</div>
      <div><strong>Accompagnatori selezionati:</strong> ${acc}</div>
      <div>L'invio trasmette i dati direttamente all'organizzatore su SportPass senza file Excel (nessun duplicato).</div>
    `;
  }
}

function toggleDettaglioEventoAppMaestro_(forceOpen) {
  const detail = document.getElementById('maeEventoInAppDettaglio');
  const btn = document.getElementById('btnApriEventoAppMae');
  if (!detail) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : detail.classList.contains('hidden');
  detail.classList.toggle('hidden', !willOpen);
  if (btn) {
    btn.textContent = willOpen ? 'Chiudi evento' : 'Apri evento';
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }
  if (willOpen) aggiornaRiepilogoEventoApp_();
}

function selezionaEventoEsternoMaestro_(openModal) {
  impostaModalitaEventoMaestro_('esterno', { focusInput: !openModal });
  if (openModal) apriModaleExportMaestro_();
}

function getAtletiExportMaestro_() {
  if (APP_STATE.maestro.subtab === 'gara') {
    if (countActiveFiltriGara_() > 0) {
      return getAtletiFiltratiGara_();
    }
    return (APP_STATE.maestro.squadra || []).filter((a) => !!a.convocato);
  }
  if (APP_STATE.maestro.filtroKpi === 'CONVOCATI') {
    return (APP_STATE.maestro.squadra || []).filter((a) => !!a.convocato);
  }
  return APP_STATE.maestro.squadra || [];
}

function apriModaleExportMaestro_() {
  const modal = document.getElementById('maeExportModal');
  if (!modal) return;
  const sub = document.getElementById('maeExportModalSub');
  if (sub) {
    const count = getAtletiExportMaestro_().length;
    const extName = String(APP_STATE.maestro.externalEventName || document.getElementById('maeEventoEsternoNome')?.value || '').trim();
    const evPrefix = extName ? `Evento "${extName}": ` : '';
    sub.textContent = count > 0
      ? `${evPrefix}${count} ${count === 1 ? 'atleta convocato' : 'atleti convocati'} pronti per l'export. Scegli i campi, modifica l'ordine e scarica.`
      : 'Nessun atleta convocato al momento: convoca almeno un atleta nella lista per esportare.';
  }
  renderExportColsMaestro();
  modal.classList.add('open');
}

function chiudiModaleExportMaestro_() {
  document.getElementById('maeExportModal')?.classList.remove('open');
}

function spostaColonnaExportMaestro_(idx, dir) {
  const cols = getActiveExportColsMaestro_();
  const nextIdx = idx + dir;
  if (idx < 0 || nextIdx < 0 || nextIdx >= cols.length) return;
  const tmp = cols[idx];
  cols[idx] = cols[nextIdx];
  cols[nextIdx] = tmp;
  renderExportColsMaestro();
}

function renderGaraMaestro() {
  const tipoFiltro = document.getElementById('maeFiltroTipoEvento')?.value || 'TUTTI';
  const select = document.getElementById('maeSelectGara');
  const mode = getEventoModeMaestro_();

  if (select) {
    const prev = APP_STATE.maestro.selectedEventId || select.value || '';
    const eventi = (APP_STATE.gareList || []).filter((g) => tipoFiltro === 'TUTTI' || g.tipo === tipoFiltro);
    const appOpts = eventi
      .map((g) => `<option value="${escHtml_(g.id)}">${escHtml_(g.titolo)} (${escHtml_(g.tipo)} · ${escHtml_(g.data)})</option>`)
      .join('');
    const externalOpt = `<option value="${MAE_EVENTO_ESTERNO_VALUE_}">Evento esterno (non presente sull'app)</option>`;
    select.innerHTML = '<option value="">Seleziona evento</option>' + appOpts + externalOpt;

    if (mode === 'esterno' || prev === MAE_EVENTO_ESTERNO_VALUE_) {
      APP_STATE.maestro.eventMode = 'esterno';
      select.value = MAE_EVENTO_ESTERNO_VALUE_;
    } else if (prev && eventi.some((g) => g.id === prev)) {
      select.value = prev;
    } else {
      select.value = '';
    }
    APP_STATE.maestro.selectedEventId = select.value;
  }

  const currentMode = getEventoModeMaestro_();
  const btnPortale = document.getElementById('btnMaeModePortale');
  const btnEsterno = document.getElementById('btnMaeModeEsterno');
  if (btnPortale) {
    btnPortale.classList.toggle('active', currentMode === 'portale');
    btnPortale.setAttribute('aria-selected', currentMode === 'portale' ? 'true' : 'false');
  }
  if (btnEsterno) {
    btnEsterno.classList.toggle('active', currentMode === 'esterno');
    btnEsterno.setAttribute('aria-selected', currentMode === 'esterno' ? 'true' : 'false');
  }
  document.getElementById('maeEventoPortaleWrap')?.classList.toggle('hidden', currentMode !== 'portale');
  document.getElementById('maeEventoEsternoInputWrap')?.classList.toggle('hidden', currentMode !== 'esterno');

  const extInp = document.getElementById('maeEventoEsternoNome');
  if (extInp && APP_STATE.maestro.externalEventName && !extInp.value) {
    extInp.value = APP_STATE.maestro.externalEventName;
  }

  onCambioEventoMaestro();
  popolaOpzioniFiltriSquadraEGara_();
  renderAtletiFiltratiGara_();

  const staffBox = document.getElementById('maeStaffChecklist');
  if (staffBox) {
    const staff = APP_STATE.maestro.staff || [];
    if (!APP_STATE.maestro.selectedStaffKeys) APP_STATE.maestro.selectedStaffKeys = {};
    staffBox.innerHTML = staff.length
      ? staff.map((s) => {
          const key = getStaffKey_(s);
          const isSelected = !!APP_STATE.maestro.selectedStaffKeys[key];
          const metaParts = [s.ruolo || 'Collaboratore', s.cintura, s.tessera].filter(Boolean);
          return `
            <div class="staff-conv-row ${isSelected ? 'is-selected' : ''}" data-staff-key="${escHtml_(key)}">
              <label class="staff-conv-check-label">
                <input type="checkbox" class="js-mae-staff-chk" data-key="${escHtml_(key)}" value="${escHtml_(s.nome)}" ${isSelected ? 'checked' : ''}>
                <span class="staff-conv-info">
                  <span class="staff-conv-name">${escHtml_(s.nome)}</span>
                  <span class="staff-conv-meta">${escHtml_(metaParts.join(' · '))}</span>
                </span>
              </label>
              <button type="button" class="btn btn-sm ${isSelected ? 'btn-success' : 'btn-secondary'} js-mae-staff-toggle" data-key="${escHtml_(key)}">
                ${isSelected ? 'Convocato ✓' : 'Convoca'}
              </button>
            </div>
          `;
        }).join('')
      : '<p class="muted" style="margin:0;">Nessun collaboratore associato alla società. Aggiungilo dalla scheda "Staff &amp; Club".</p>';
  }
  updateAccompagnatoriCountBadge_();

  const inviiBox = document.getElementById('maeListaInviiGara');
  if (inviiBox) {
    const invii = typeof dedupeInviiList_ === 'function'
      ? dedupeInviiList_(APP_STATE.maestro.invii || [])
      : (APP_STATE.maestro.invii || []);
    APP_STATE.maestro.invii = invii;
    inviiBox.innerHTML = invii.length
      ? invii.map((inv) => {
          const evObj = (APP_STATE.gareList || []).find((g) => g && g.id === inv.eventoId) || null;
          const attTxt = inv.tipoEvento === 'STAGE' && typeof formatStageAttendanceSummary_ === 'function'
            ? formatStageAttendanceSummary_(inv, evObj)
            : (inv.turnoStage ? 'Turno ' + inv.turnoStage : '');
          return `
          <div class="athlete-compact">
            <div class="compact-main">
              <div>
                <div class="compact-name">${escHtml_(inv.eventoTitolo)}</div>
                <div class="compact-meta">${escHtml_(inv.dataInvio)} · ${inv.atleti.length} atleti ${attTxt ? '· ' + escHtml_(attTxt) : ''}</div>
              </div>
            </div>
            <div class="detail-panel">
              ${inv.atleti.map((a) => {
                const isRitirato = a.stato === 'Ritirato';
                const pendingReq = a.richiestaPendente && a.richiestaPendente.stato === 'IN_ATTESA' ? a.richiestaPendente : null;
                const isPending = Boolean(pendingReq);
                const pendingLabel = pendingReq
                  ? (pendingReq.tipo === 'RITIRO'
                    ? 'Richiesta di ritiro gara inoltrata all\'Organizzatore'
                    : `Richiesta di modifica dati: ${pendingReq.dettaglio || 'in verifica'}`)
                  : '';
                const isConfirmedMod = !isRitirato && !isPending && a.variazioneTipo === 'MODIFICA_DATI';
                const isGaraInv = isEventoGaraMaestro_(inv.tipoEvento);
                return `
                <div class="conv-box-inline invio-atl-row ${isRitirato ? 'is-ritirato' : ''} ${isPending ? 'is-pending' : ''}">
                  <div class="invio-atl-info">
                    <div class="invio-atl-name-row">
                      <span class="invio-atl-name">${escHtml_(a.cognome)} ${escHtml_(a.nome)}${isGaraInv ? ` · <strong>${escHtml_(a.peso || 'N/D')}</strong>` : ''}</span>
                      ${isPending ? '<span class="invio-status-pill is-pending">In attesa di conferma</span>' : ''}
                      ${isConfirmedMod ? '<span class="invio-status-pill is-confirmed">Modifica confermata</span>' : ''}
                    </div>
                    <div class="invio-atl-meta">${escHtml_([a.fascia, a.sesso, a.cintura, a.stato].filter(Boolean).join(' · '))}</div>
                    ${isPending ? `<div class="invio-pending-note">${escHtml_(pendingLabel)}</div>` : ''}
                  </div>
                  <div class="invio-atl-actions">
                    ${isRitirato
                      ? '<span class="invio-status-pill is-ritirato">Ritirato</span>'
                      : `
                        <button type="button" class="btn btn-secondary btn-sm js-mae-edit-invio-atl" data-invio="${escHtml_(inv.id)}" data-atl="${escHtml_(a.atletaId || a.id)}" ${isPending ? 'disabled title="Richiesta già in attesa di conferma dell\'Organizzatore"' : ''}>Richiesta di modifica dati</button>
                        <button type="button" class="btn btn-danger btn-sm js-mae-ritira" data-invio="${escHtml_(inv.id)}" data-atl="${escHtml_(a.atletaId || a.id)}" ${isPending ? 'disabled title="Richiesta già in attesa di conferma dell\'Organizzatore"' : ''}>Richiesta di ritiro gara</button>
                      `}
                  </div>
                </div>
              `;
              }).join('')}
            </div>
          </div>
        `;
        }).join('')
      : '<p class="muted">Nessun invio effettuato finora.</p>';
  }

  renderExportColsMaestro();
}

let _maeStageAttendance = {
  eventId: '',
  mode: 'FULL',
  dates: [],
  sessionIds: []
};

function getMaeScheduleMismatchHtml_(ev) {
  if (!ev || typeof checkScheduleSlotMismatches_ !== 'function') return '';
  const convocati = (APP_STATE.maestro.squadra || []).filter((a) => a && a.convocato);
  if (!convocati.length) return '';
  const mismatches = checkScheduleSlotMismatches_(
    ev,
    convocati,
    _maeStageAttendance.mode,
    _maeStageAttendance.dates,
    _maeStageAttendance.sessionIds
  );
  if (!mismatches.length) return '';
  const preview = mismatches.slice(0, 3).join(', ') + (mismatches.length > 3 ? ` (+${mismatches.length - 3})` : '');
  return `<div class="org-validation-warn" role="status" style="margin-top:8px;">Avviso: ${escHtml_(preview)} non combacia con classe, cintura o peso della fascia scelta (iscrizione comunque consentita).</div>`;
}

function updateMaeScheduleMismatchWarn_() {
  const warnEl = document.getElementById('maeScheduleMismatchWarn');
  if (!warnEl) return;
  const ev = (APP_STATE.gareList || []).find((g) => g.id === _maeStageAttendance.eventId) || null;
  warnEl.innerHTML = getMaeScheduleMismatchHtml_(ev);
}

function renderMaeStageAttendanceSelector_(ev) {
  const legacyWrap = document.getElementById('maeTurnoStageLegacyWrap');
  const box = document.getElementById('maeStageAttendanceBox');
  if (!box) return;

  const schedule = ev && typeof getEventSchedule_ === 'function' ? getEventSchedule_(ev) : [];
  const hasSessions = schedule.length > 0;
  if (legacyWrap) legacyWrap.classList.toggle('hidden', hasSessions);
  box.classList.toggle('hidden', !hasSessions);
  if (!hasSessions) return;

  if (_maeStageAttendance.eventId !== ev.id) {
    _maeStageAttendance = { eventId: ev.id, mode: 'FULL', dates: [], sessionIds: [] };
  }

  const dates = typeof getEventSessionDates_ === 'function' ? getEventSessionDates_(ev) : [];
  const mode = _maeStageAttendance.mode || 'FULL';

  box.innerHTML = `
    <label style="margin-bottom:6px; display:block;">Partecipazione</label>
    <div class="stage-att-modes" role="tablist" aria-label="Modalità partecipazione evento">
      <button type="button" class="stage-att-mode-btn ${mode === 'FULL' ? 'active' : ''}" data-att-mode="FULL">Tutto l'evento</button>
      <button type="button" class="stage-att-mode-btn ${mode === 'DAY' ? 'active' : ''}" data-att-mode="DAY">Giorno specifico</button>
      <button type="button" class="stage-att-mode-btn ${mode === 'SLOTS' || mode === 'SESSIONS' ? 'active' : ''}" data-att-mode="SLOTS">Fascia / Fasce</button>
    </div>
    ${mode === 'DAY' ? `
      <div class="stage-att-subwrap">
        <div class="stage-att-chips">
          ${dates.map((d) => {
            const active = _maeStageAttendance.dates.includes(d);
            const lbl = typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(d) : d;
            return `<button type="button" class="stage-att-chip ${active ? 'active' : ''}" data-att-date="${escHtml_(d)}">${escHtml_(lbl)}</button>`;
          }).join('')}
        </div>
      </div>
    ` : ''}
    ${(mode === 'SLOTS' || mode === 'SESSIONS') ? `
      <div class="stage-att-subwrap">
        <div class="stage-att-sessions-list">
          ${schedule.map((s) => {
            const active = _maeStageAttendance.sessionIds.includes(s.id);
            const dt = s.date && typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(s.date) : (s.date || '');
            const tm = s.startTime ? (s.endTime ? `${s.startTime}–${s.endTime}` : s.startTime) : '';
            const tags = [].concat(s.ageClasses || [], s.belts || [], s.weightClasses || []).join(' · ');
            return `
              <label class="stage-att-ses-chip ${active ? 'active' : ''}">
                <input type="checkbox" class="js-mae-att-ses" value="${escHtml_(s.id)}" ${active ? 'checked' : ''}>
                <span class="stage-att-ses-body">
                  <strong>${escHtml_(s.label || 'Fascia')}</strong>
                  <span>${escHtml_([dt, tm].filter(Boolean).join(' · '))}${tags ? ' · ' + escHtml_(tags) : ''}</span>
                </span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}
    <div id="maeScheduleMismatchWarn">${getMaeScheduleMismatchHtml_(ev)}</div>
  `;

  if (!box.dataset.boundStageAtt) {
    box.dataset.boundStageAtt = '1';
    box.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-att-mode]');
      if (modeBtn) {
        _maeStageAttendance.mode = modeBtn.dataset.attMode || 'FULL';
        const curEv = (APP_STATE.gareList || []).find((g) => g.id === _maeStageAttendance.eventId) || null;
        if (curEv) renderMaeStageAttendanceSelector_(curEv);
        return;
      }
      const dateBtn = e.target.closest('[data-att-date]');
      if (dateBtn) {
        const d = dateBtn.dataset.attDate;
        if (d) {
          _maeStageAttendance.dates = _maeStageAttendance.dates.includes(d) ? [] : [d];
          const curEv = (APP_STATE.gareList || []).find((g) => g.id === _maeStageAttendance.eventId) || null;
          if (curEv) renderMaeStageAttendanceSelector_(curEv);
        }
      }
    });
    box.addEventListener('change', (e) => {
      const chk = e.target.closest('.js-mae-att-ses');
      if (!chk) return;
      const sid = chk.value;
      if (chk.checked) {
        if (!_maeStageAttendance.sessionIds.includes(sid)) _maeStageAttendance.sessionIds.push(sid);
      } else {
        _maeStageAttendance.sessionIds = _maeStageAttendance.sessionIds.filter((id) => id !== sid);
      }
      chk.closest('.stage-att-ses-chip')?.classList.toggle('active', chk.checked);
      updateMaeScheduleMismatchWarn_();
    });
  }
}

function onCambioEventoMaestro() {
  const select = document.getElementById('maeSelectGara');
  const stageBox = document.getElementById('maeTurnoStageBox');
  if (!select) return;
  APP_STATE.maestro.selectedEventId = select.value;
  const isEsterno = isEventoEsternoSelezionato_();
  const ev = !isEsterno && select.value ? (APP_STATE.gareList || []).find((g) => g.id === select.value) : null;

  const isGaraEv = ev ? isEventoGaraMaestro_(ev) : true;
  const pesoFilterField = document.getElementById('maeGaraFiltroPeso')?.closest('.field');
  if (pesoFilterField) {
    pesoFilterField.classList.toggle('hidden', !isGaraEv);
  }
  if (!isGaraEv) {
    const pesoSel = document.getElementById('maeGaraFiltroPeso');
    if (pesoSel) pesoSel.value = '';
  }

  if (stageBox) {
    const hasSchedule = Boolean(ev && typeof getEventSchedule_ === 'function' && getEventSchedule_(ev).length > 0);
    stageBox.classList.toggle('hidden', !(ev && (ev.tipo === 'STAGE' || hasSchedule)));
  }
  renderMaeStageAttendanceSelector_(ev);

  document.getElementById('maeEventoInAppBox')?.classList.toggle('hidden', isEsterno || !ev);
  document.getElementById('maeDirectSendWrap')?.classList.toggle('hidden', isEsterno);
  document.getElementById('maeEventoEsternoBox')?.classList.toggle('hidden', !isEsterno);
  document.getElementById('maeExternalActionWrap')?.classList.toggle('hidden', !isEsterno);

  if (ev) {
    aggiornaRiepilogoEventoApp_();
  } else {
    toggleDettaglioEventoAppMaestro_(false);
  }
  if (isEsterno) {
    aggiornaBoxEventoEsternoMaestro_();
  }
  renderAtletiFiltratiGara_();
}

function getNomeTecnicoCorrente_() {
  const prof = APP_STATE.maestro && APP_STATE.maestro.profile;
  if (prof) {
    const full = `${prof.nome || ''} ${prof.cognome || ''}`.trim();
    if (full) return full;
  }
  const soc = APP_STATE.maestro && APP_STATE.maestro.societa;
  if (soc && soc.referente) return soc.referente;
  return 'Tecnico';
}

function trovaIscrizioneInvioMaestro_(invioId, atletaId) {
  const inv = (APP_STATE.maestro.invii || []).find((x) => x.id === invioId);
  if (!inv) return { inv: null, atl: null };
  const atl = (inv.atleti || []).find((a) => (a.atletaId || a.id) === atletaId || a.id === atletaId) || null;
  return { inv, atl };
}

function apriConfermaRitiraGara_(invioId, atletaId) {
  const { inv, atl } = trovaIscrizioneInvioMaestro_(invioId, atletaId);
  if (!inv || !atl) return;
  if (atl.richiestaPendente && atl.richiestaPendente.stato === 'IN_ATTESA') {
    showGlobalMsg('Esiste già una richiesta in attesa di conferma per questo atleta.', 'warn');
    return;
  }
  const atletaNome = `${atl.cognome || ''} ${atl.nome || ''}`.trim() || 'questo atleta';
  _pendingRitiraTarget = {
    invioId,
    atletaId,
    atletaNome,
    eventoTitolo: inv.eventoTitolo || 'questa gara'
  };

  const textEl = document.getElementById('maeRitiraConfirmText');
  if (textEl) {
    textEl.innerHTML = `Sei sicuro di voler inviare la <strong>richiesta di ritiro gara</strong> per <strong>${escHtml_(atletaNome)}</strong> da <strong>${escHtml_(_pendingRitiraTarget.eventoTitolo)}</strong>? Il ritiro sarà definitivo solo dopo la conferma dell'Organizzatore.`;
  }
  document.getElementById('maeRitiraConfirmModal')?.classList.add('open');
}

function chiudiConfermaRitiraGara_() {
  _pendingRitiraTarget = null;
  document.getElementById('maeRitiraConfirmModal')?.classList.remove('open');
}

function confermaRitiraIscrizioneMaestro_() {
  if (!_pendingRitiraTarget) return;
  const { invioId, atletaId } = _pendingRitiraTarget;
  chiudiConfermaRitiraGara_();
  ritiraIscrizioneMaestro(invioId, atletaId);
}

function popolaPesiEditInvioAtleta_(selectedPeso) {
  const sesso = document.getElementById('maeEditInvSesso')?.value || 'M';
  const fascia = document.getElementById('maeEditInvFascia')?.value || 'Seniores';
  const pesoEl = document.getElementById('maeEditInvPeso');
  if (!pesoEl) return;

  const list = typeof getListaPesiPerFascia_ === 'function'
    ? getListaPesiPerFascia_(sesso, fascia)
    : [];
  const prev = selectedPeso !== undefined ? selectedPeso : pesoEl.value;
  pesoEl.innerHTML = list.map((p) => `<option value="${escHtml_(p)}">${escHtml_(p)}</option>`).join('');
  if (prev && list.includes(prev)) {
    pesoEl.value = prev;
  } else if (prev) {
    const opt = document.createElement('option');
    opt.value = prev;
    opt.textContent = prev;
    pesoEl.appendChild(opt);
    pesoEl.value = prev;
  }
}

function apriModaleEditInvioAtleta_(invioId, atletaId) {
  const { inv, atl } = trovaIscrizioneInvioMaestro_(invioId, atletaId);
  if (!inv || !atl) return;
  if (atl.richiestaPendente && atl.richiestaPendente.stato === 'IN_ATTESA') {
    showGlobalMsg('Esiste già una richiesta in attesa di conferma per questo atleta.', 'warn');
    return;
  }
  _editingInvioTarget = { invioId, atletaId };

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  const subEl = document.getElementById('maeEditInvioModalSub');
  if (subEl) {
    subEl.textContent = `Evento: ${inv.eventoTitolo || 'Gara'} — Compila i campi corretti: la richiesta verrà inoltrata all'Organizzatore in attesa di conferma.`;
  }

  setVal('maeEditInvCognome', atl.cognome || '');
  setVal('maeEditInvNome', atl.nome || '');
  setVal('maeEditInvAnno', atl.anno || '');
  setVal('maeEditInvFascia', atl.fascia || 'Seniores');
  setVal('maeEditInvSesso', atl.sesso || 'M');
  setVal('maeEditInvCintura', atl.cintura || 'Bianca');
  const isGaraInv = isEventoGaraMaestro_(inv.tipoEvento);
  const pesoEditField = document.getElementById('maeEditInvPeso')?.closest('.field');
  if (pesoEditField) pesoEditField.classList.toggle('hidden', !isGaraInv);
  popolaPesiEditInvioAtleta_(atl.peso || '');
  setVal('maeEditInvTessera', atl.tessera || '');
  setVal('maeEditInvIdFederale', atl.idFederale || '');

  document.getElementById('maeEditInvioAtletaModal')?.classList.add('open');
}

function apriModaleEditLocaleAtletaGara_(atletaId) {
  const squad = Array.isArray(APP_STATE.maestro.squadra) ? APP_STATE.maestro.squadra : [];
  const atl = squad.find((a) => a && String(a.id) === String(atletaId));
  if (!atl) return;
  _editingInvioTarget = { invioId: '', atletaId: atl.id, isLocal: true };

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  const subEl = document.getElementById('maeEditInvioModalSub');
  if (subEl) {
    subEl.textContent = 'Modifica i dati dell\'atleta convocato prima dell\'invio.';
  }

  setVal('maeEditInvCognome', atl.cognome || '');
  setVal('maeEditInvNome', atl.nome || '');
  setVal('maeEditInvAnno', atl.anno || '');
  setVal('maeEditInvFascia', atl.fascia || 'Seniores');
  setVal('maeEditInvSesso', atl.sesso || 'M');
  setVal('maeEditInvCintura', atl.cintura || 'Bianca');
  const activeEvId = getEventoPortaleAttivoMaestro_();
  const activeEv = activeEvId ? (APP_STATE.gareList || []).find((g) => g.id === activeEvId) : null;
  const isGaraEv = activeEv ? isEventoGaraMaestro_(activeEv) : true;
  const pesoEditField = document.getElementById('maeEditInvPeso')?.closest('.field');
  if (pesoEditField) pesoEditField.classList.toggle('hidden', !isGaraEv);
  popolaPesiEditInvioAtleta_(atl.peso || '');
  setVal('maeEditInvTessera', atl.tessera || '');
  setVal('maeEditInvIdFederale', atl.idFederale || '');

  document.getElementById('maeEditInvioAtletaModal')?.classList.add('open');
}

function chiudiModaleEditInvioAtleta_() {
  _editingInvioTarget = null;
  document.getElementById('maeEditInvioAtletaModal')?.classList.remove('open');
}

function salvaModificaDatiInvioMaestro_(event) {
  if (event) event.preventDefault();
  const soc = APP_STATE.maestro.societa;
  if (!soc || !_editingInvioTarget) return;

  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const dati = {
    cognome: val('maeEditInvCognome'),
    nome: val('maeEditInvNome'),
    anno: val('maeEditInvAnno'),
    fascia: val('maeEditInvFascia'),
    sesso: val('maeEditInvSesso') || 'M',
    cintura: val('maeEditInvCintura') || 'Bianca',
    peso: val('maeEditInvPeso'),
    tessera: val('maeEditInvTessera'),
    idFederale: val('maeEditInvIdFederale')
  };

  if (!dati.cognome || !dati.nome) {
    showGlobalMsg('Cognome e Nome sono obbligatori.', 'warn');
    return;
  }

  if (_editingInvioTarget.isLocal) {
    const squad = Array.isArray(APP_STATE.maestro.squadra) ? APP_STATE.maestro.squadra : [];
    const target = squad.find((a) => a && String(a.id) === String(_editingInvioTarget.atletaId));
    if (!target) return;
    const btn = document.getElementById('btnSalvaEditInvioAtleta');
    setBtnBusy(btn, true, 'Salvataggio...');
    const payload = Object.assign({}, target, dati, {
      id: target.id,
      societa: soc.nome || target.societa || ''
    });
    Object.assign(target, dati);
    callServer('apiSalvaModificaAtletaMaestro', payload)
      .then((res) => {
        if (res && Array.isArray(res.squadra)) {
          applicaDatiMaestro(res);
        } else {
          renderCardsMaestro();
          renderGaraMaestro();
        }
        chiudiModaleEditInvioAtleta_();
        showToast('Dati atleta aggiornati!');
      })
      .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio dati atleta.', 'err'))
      .finally(() => setBtnBusy(btn, false));
    return;
  }

  const { atl } = trovaIscrizioneInvioMaestro_(_editingInvioTarget.invioId, _editingInvioTarget.atletaId);
  if (atl) {
    const hasDiff = ['cognome', 'nome', 'anno', 'fascia', 'sesso', 'cintura', 'peso', 'tessera', 'idFederale']
      .some((k) => String(atl[k] ?? '').trim() !== String(dati[k] ?? '').trim());
    if (!hasDiff) {
      showGlobalMsg('Nessuna modifica rilevata rispetto ai dati attuali dell\'atleta.', 'warn');
      return;
    }
  }

  const btn = document.getElementById('btnSalvaEditInvioAtleta');
  setBtnBusy(btn, true, 'Invio richiesta...');

  callServer('apiModificaDatiIscrizioneMaestro', {
    invioId: _editingInvioTarget.invioId,
    atletaId: _editingInvioTarget.atletaId,
    societa: soc.nome,
    tecnicoNome: getNomeTecnicoCorrente_(),
    dati
  })
    .then((res) => {
      applicaDatiMaestro(res);
      chiudiModaleEditInvioAtleta_();
      if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
        ricaricaDatiOrganizzatore();
      }
      showToast('Richiesta di modifica dati inviata: in attesa di conferma dell\'Organizzatore.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore invio richiesta di modifica dati.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function ritiraIscrizioneMaestro(invioId, atletaId) {
  const soc = APP_STATE.maestro.societa;
  if (!soc) return;
  callServer('apiRitiraIscrizioneMaestro', {
    invioId,
    atletaId,
    societa: soc.nome,
    tecnicoNome: getNomeTecnicoCorrente_()
  })
    .then((res) => {
      applicaDatiMaestro(res);
      if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
        ricaricaDatiOrganizzatore();
      }
      if (APP_STATE.staffGara && APP_STATE.staffGara.active && typeof ricaricaDatiPostazioneStaff_ === 'function') {
        ricaricaDatiPostazioneStaff_(true);
      }
      if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
        aggiornaServiziGiornoGaraAtleta_(false);
      }
      showToast('Richiesta di ritiro gara inviata: in attesa di conferma dell\'Organizzatore.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore invio richiesta di ritiro.', 'err'));
}

function inviaConvocatiAGara() {
  if (_invioConvocatiInFlight) return;
  const soc = APP_STATE.maestro.societa;
  const eventoId = document.getElementById('maeSelectGara')?.value;
  if (isEventoEsternoSelezionato_() || eventoId === MAE_EVENTO_ESTERNO_VALUE_) {
    apriModaleExportMaestro_();
    return;
  }
  if (!soc || !eventoId) {
    showGlobalMsg('Cerca e seleziona un evento sul portale prima di inviare.', 'warn');
    document.getElementById('maeSearchEventoInput')?.focus();
    return;
  }

  const evSelezionato = (APP_STATE.gareList || []).find((g) => g.id === eventoId) || null;
  if (evSelezionato && typeof getStatoScadenzaIscrizioniOrg_ === 'function') {
    const scadState = getStatoScadenzaIscrizioniOrg_(evSelezionato);
    if (scadState && scadState.code === 'CLOSED') {
      showGlobalMsg(`Le iscrizioni per "${evSelezionato.titolo || 'questo evento'}" sono chiuse (${scadState.detail || 'scadenza superata'}).`, 'warn');
      return;
    }
  }

  const allConv = getSquadraApprovataMaestro_().filter((a) => !!a.convocato);
  if (!allConv.length) {
    showGlobalMsg('Nessun atleta convocato nella squadra.', 'warn');
    return;
  }
  const nuoviConv = allConv.filter((a) => !getIscrizioneEsistentePerEventoMaestro_(a, eventoId));
  if (!nuoviConv.length) {
    showGlobalMsg('Tutti gli atleti convocati risultano già iscritti a questa gara. Gestisci eventuali modifiche o ritiri dal riquadro "Invii effettuati".', 'warn');
    return;
  }

  const tecnici = getSelectedAccompagnatori_().map((s) => s.nome);
  const turnoStage = document.getElementById('maeTurnoStageSelect')?.value || '';
  const hasSessions = Boolean(evSelezionato && typeof getEventSchedule_ === 'function' && getEventSchedule_(evSelezionato).length > 0);
  let attendance_mode = '';
  let selected_dates = [];
  let selected_session_ids = [];
  if (hasSessions) {
    attendance_mode = _maeStageAttendance.mode || 'FULL';
    selected_dates = _maeStageAttendance.dates.slice();
    selected_session_ids = _maeStageAttendance.sessionIds.slice();
    if (attendance_mode === 'DAY' && !selected_dates.length) {
      showGlobalMsg('Seleziona almeno un giorno.', 'warn');
      return;
    }
    if ((attendance_mode === 'SLOTS' || attendance_mode === 'SESSIONS') && !selected_session_ids.length) {
      showGlobalMsg('Seleziona almeno una fascia.', 'warn');
      return;
    }
  }
  const btn = document.getElementById('btnInviaGaraMae');
  const btnTop = document.getElementById('btnInviaDirettoEventoAppMae');
  _invioConvocatiInFlight = true;
  setBtnBusy(btn, true, 'Invio...');
  setBtnBusy(btnTop, true, 'Invio...');

  callServer('apiInviaConvocatiGara', {
    societa: soc.nome,
    eventoId,
    tecnici,
    turnoStage,
    attendanceMode: attendance_mode,
    attendance_mode,
    selected_dates,
    slotIds: selected_session_ids,
    selected_session_ids
  })
    .then((res) => {
      applicaDatiMaestro(res);
      if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn && typeof ricaricaDatiOrganizzatore === 'function') {
        ricaricaDatiOrganizzatore();
      }
      if (APP_STATE.staffGara && APP_STATE.staffGara.active && typeof ricaricaDatiPostazioneStaff_ === 'function') {
        ricaricaDatiPostazioneStaff_(true);
      }
      if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
        aggiornaServiziGiornoGaraAtleta_(false);
      }
      const saltati = res && typeof res.saltatiCount === 'number' ? res.saltatiCount : 0;
      const inviati = res && typeof res.inviatiCount === 'number' ? res.inviatiCount : nuoviConv.length;
      const msg = saltati > 0
        ? `${inviati} ${inviati === 1 ? 'atleta inviato' : 'atleti inviati'} all'organizzatore (${saltati} già ${saltati === 1 ? 'iscritto escluso' : 'iscritti esclusi'}).`
        : 'Lista convocati inviata all\'organizzatore!';
      showGlobalMsg(msg, 'ok');
      showToast('Convocati inviati!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore invio convocati.', 'err'))
    .finally(() => {
      _invioConvocatiInFlight = false;
      setBtnBusy(btn, false);
      setBtnBusy(btnTop, false);
      renderAtletiFiltratiGara_();
    });
}

let _maeTemplateCols = null;
let _maeTemplateFileName = '';

const MAE_EXPORT_FIELD_OPTIONS_ = [
  { key: 'cognome', label: 'Cognome' },
  { key: 'nome', label: 'Nome' },
  { key: 'anno', label: 'Anno di nascita' },
  { key: 'dataNascita', label: 'Data di nascita' },
  { key: 'fascia', label: 'Classe / Fascia' },
  { key: 'sesso', label: 'Sesso' },
  { key: 'cintura', label: 'Cintura' },
  { key: 'peso', label: 'Categoria Peso' },
  { key: 'societa', label: 'Società' },
  { key: 'tessera', label: 'N. Tessera' },
  { key: 'idFederale', label: 'ID Federale / IJF' },
  { key: 'cf', label: 'Codice Fiscale' },
  { key: 'nazionalita', label: 'Nazionalità' },
  { key: 'email', label: 'Email' },
  { key: 'scadCert', label: 'Scad. Certificato' },
  { key: 'scadTess', label: 'Scad. Tessera' },
  { key: 'convocato', label: 'Convocato' },
  { key: 'quota', label: 'Quota' }
];

function getActiveExportColsMaestro_() {
  return Array.isArray(_maeTemplateCols) && _maeTemplateCols.length
    ? _maeTemplateCols
    : (APP_STATE.exportColsMaestro || []);
}

function updateMaeTemplateStatusUI_() {
  const statusBox = document.getElementById('maeTemplateStatusBox');
  const statusText = document.getElementById('maeTemplateStatusText');
  if (!statusBox || !statusText) return;
  if (Array.isArray(_maeTemplateCols) && _maeTemplateCols.length) {
    const matched = _maeTemplateCols.filter((c) => Boolean(c.key)).length;
    const total = _maeTemplateCols.length;
    statusText.textContent = `Modello attivo: ${_maeTemplateFileName || 'file modello'} (${matched}/${total} colonne abbinate)`;
    statusBox.classList.remove('hidden');
  } else {
    statusText.textContent = '';
    statusBox.classList.add('hidden');
  }
}

function renderExportColsMaestro() {
  const container = document.getElementById('exportColsContainer');
  if (!container) return;
  const isTpl = Array.isArray(_maeTemplateCols) && _maeTemplateCols.length > 0;
  const cols = getActiveExportColsMaestro_();
  updateMaeTemplateStatusUI_();

  container.innerHTML = cols
    .map((col, idx) => {
      const mapSelectHtml = isTpl
        ? `
          <select class="export-tpl-map-select js-mae-tpl-map ${!col.key ? 'is-unmatched' : ''}" data-idx="${idx}" aria-label="Campo per colonna ${escHtml_(col.label)}">
            <option value="" ${!col.key ? 'selected' : ''}>— Lascia vuoto —</option>
            ${MAE_EXPORT_FIELD_OPTIONS_.map((f) =>
              `<option value="${escHtml_(f.key)}" ${col.key === f.key ? 'selected' : ''}>${escHtml_(f.label)}</option>`
            ).join('')}
          </select>
        `
        : '';
      return `
        <div class="col-order-row mae-export-col-row ${isTpl ? 'is-template-row' : ''}">
          <label class="mae-export-col-check">
            <input type="checkbox" class="js-mae-exp-col" data-idx="${idx}" ${col.enabled ? 'checked' : ''}>
            <span>${escHtml_(col.label)}</span>
          </label>
          ${mapSelectHtml}
          <div class="mae-export-col-moves">
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-mae-exp-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} su" title="Sposta su">↑</button>
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-mae-exp-down" data-idx="${idx}" ${idx === cols.length - 1 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} giù" title="Sposta giù">↓</button>
          </div>
        </div>
      `;
    })
    .join('');
}

/* ---------- Utilità condivise: Export XLSX/CSV valido + Parser Modelli ---------- */

function xmlEscapeCell_(val) {
  return String(val ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function xlsxColLetters_(colIndexZeroBased) {
  let n = colIndexZeroBased + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

const _ZIP_CRC32_TABLE_ = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Bytes_(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc = _ZIP_CRC32_TABLE_[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildZipStoreUint8_(entries) {
  if (!Array.isArray(entries) || !entries.length) {
    throw new Error('Archivio XLSX vuoto.');
  }
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  const now = new Date();
  const dosYear = Math.max(1980, Math.min(2107, now.getFullYear())) - 1980;
  const dosDate = ((dosYear & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | (now.getDate() & 0x1F);
  const dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);

  entries.forEach((entry) => {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data || ''));
    const crc = crc32Bytes_(dataBytes);
    const size = dataBytes.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  });

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  localParts.forEach((p) => { out.set(p, pos); pos += p.length; });
  centralParts.forEach((p) => { out.set(p, pos); pos += p.length; });
  out.set(eocd, pos);
  return out;
}

function buildXlsxBlob_(headers, rows, sheetName, preamble) {
  const safeSheet = xmlEscapeCell_(String(sheetName || 'SportPass').replace(/[\\/?*\[\]:]/g, '').slice(0, 31) || 'SportPass');
  const colCount = Math.max(headers.length, Array.isArray(preamble) && preamble.length ? 2 : 0);
  const preambleRows = (Array.isArray(preamble) ? preamble : []).map((r) => {
    const out = new Array(colCount).fill('');
    (Array.isArray(r) ? r : []).forEach((v, i) => { if (i < colCount) out[i] = v ?? ''; });
    return out;
  });
  const headerIdx = preambleRows.length;
  const normalizedRows = rows.map((r) => {
    const arr = Array.isArray(r) ? r : [];
    const out = new Array(colCount);
    for (let i = 0; i < colCount; i++) {
      out[i] = arr[i] !== undefined && arr[i] !== null ? arr[i] : '';
    }
    return out;
  });
  const headersPadded = Array.from({ length: colCount }, (_, i) => (headers[i] !== undefined ? headers[i] : ''));
  const allRows = [...preambleRows, headersPadded, ...normalizedRows];

  const rowsXml = allRows.map((row, rIdx) => {
    const rNum = rIdx + 1;
    const styleAttr = (rIdx === headerIdx || (rIdx < headerIdx && row[0] !== '')) ? ' s="1"' : '';
    const cellsXml = row.map((cell, cIdx) => {
      const ref = `${xlsxColLetters_(cIdx)}${rNum}`;
      const txt = xmlEscapeCell_(cell);
      return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${txt}</t></is></c>`;
    }).join('');
    return `<row r="${rNum}">${cellsXml}</row>`;
  }).join('');

  const lastCol = xlsxColLetters_(Math.max(0, colCount - 1));
  const dimensionRef = `A1:${lastCol}${allRows.length}`;

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '</Types>';

  const relsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${safeSheet}" sheetId="1" r:id="rId1"/></sheets>` +
    '</workbook>';

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  const sheetXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<dimension ref="${dimensionRef}"/>` +
    '<sheetViews><sheetView tabSelected="1" workbookViewId="0"/></sheetViews>' +
    `<sheetData>${rowsXml}</sheetData>` +
    '</worksheet>';

  const zipBytes = buildZipStoreUint8_([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: relsXml },
    { name: 'xl/workbook.xml', data: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRelsXml },
    { name: 'xl/styles.xml', data: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml }
  ]);

  if (
    !zipBytes ||
    zipBytes.length < 100 ||
    zipBytes[0] !== 0x50 ||
    zipBytes[1] !== 0x4B ||
    zipBytes[2] !== 0x03 ||
    zipBytes[3] !== 0x04
  ) {
    throw new Error('Struttura XLSX non valida.');
  }

  return new Blob([zipBytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
}

function getTecnicoExportMeta_() {
  const soc = APP_STATE.maestro.societa || {};
  const prof = APP_STATE.maestro.profile || {};
  const nomeTec = `${prof.nome || ''} ${prof.cognome || ''}`.trim() || soc.maestro || soc.referente || '';
  const tel = prof.cellulare || prof.telefono || prof.cell || soc.contatto || soc.cellulare || soc.telefono || soc.cell || '';
  const email = prof.email || APP_STATE.maestro.email || soc.email || '';
  return {
    societa: String(soc.nome || '').trim(),
    maestro: String(nomeTec).trim(),
    cellulare: String(tel).trim(),
    email: String(email).trim()
  };
}

function getTecnicoExportPreamble_() {
  const m = getTecnicoExportMeta_();
  return [
    ['Società', m.societa],
    ['Maestro / Tecnico', m.maestro],
    ['Cellulare', m.cellulare],
    ['Email', m.email],
    []
  ];
}

function getTecnicoExportFileSlug_() {
  const nome = getTecnicoExportMeta_().societa;
  return String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function downloadSpreadsheetFile_(filename, headers, rows, format, preamble) {
  if (!Array.isArray(headers) || !headers.length || !Array.isArray(rows) || !rows.length) {
    showGlobalMsg('Nessun dato valido da esportare: file non generato.', 'warn');
    return false;
  }

  try {
    const isCsv = format === 'csv';
    const baseName = String(filename || 'sportpass-export').replace(/\.(xlsx|xls|csv)$/i, '');

    if (isCsv) {
      const csvLines = [...(Array.isArray(preamble) ? preamble : []), headers, ...rows].map((r) =>
        r.map((cell) => {
          const clean = String(cell ?? '').replace(/\0/g, '');
          return '"' + clean.replace(/"/g, '""') + '"';
        }).join(';')
      );
      const csvContent = '\uFEFF' + csvLines.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      if (!blob || blob.size === 0) {
        throw new Error('File CSV vuoto.');
      }
      triggerBlobDownload_(blob, baseName + '.csv');
      return true;
    }

    const blob = buildXlsxBlob_(headers, rows, 'SportPass', preamble);
    if (!blob || blob.size < 100) {
      throw new Error('File XLSX non valido.');
    }
    triggerBlobDownload_(blob, baseName + '.xlsx');
    return true;
  } catch (err) {
    console.error('Errore generazione export:', err);
    showGlobalMsg('Errore durante la generazione del file di esportazione. Riprova o usa il formato CSV.', 'err');
    return false;
  }
}

function triggerBlobDownload_(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function parseCsvLineCells_(line, delimiter) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function detectCsvDelimiter_(line) {
  const candidates = [';', ',', '\t'];
  let best = ';';
  let bestCount = -1;
  candidates.forEach((delim) => {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (!inQuotes && ch === delim) count++;
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  });
  return bestCount > 0 ? best : ';';
}

async function readZipEntryText_(bytes, entry) {
  const slice = bytes.subarray(entry.dataOffset, entry.dataOffset + entry.compressedSize);
  if (entry.method === 0) {
    return new TextDecoder('utf-8').decode(slice);
  }
  if (entry.method === 8) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Il browser non supporta la lettura di file .xlsx compressi. Salva il modello in .csv e riprova.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([slice]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new TextDecoder('utf-8').decode(ab);
  }
  throw new Error('Compressione .xlsx non supportata. Salva il modello in .csv e riprova.');
}

function listZipEntries_(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocdPos = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) return [];
  const cdOffset = view.getUint32(eocdPos + 16, true);
  const totalEntries = view.getUint16(eocdPos + 10, true);
  const decoder = new TextDecoder('utf-8');
  const entries = [];
  let ptr = cdOffset;

  for (let n = 0; n < totalEntries && ptr + 46 <= bytes.length; n++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localOffset = view.getUint32(ptr + 42, true);
    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

    if (localOffset + 30 > bytes.length) {
      throw new Error('Il file .xlsx sembra danneggiato o incompleto.');
    }
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataOffset = localOffset + 30 + localNameLen + localExtraLen;
    if (dataOffset + compressedSize > bytes.length) {
      throw new Error('Il file .xlsx sembra danneggiato o troncato.');
    }

    entries.push({ name, method, compressedSize, dataOffset });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function getXmlTags_(rootEl, localName) {
  if (!rootEl) return [];
  const direct = rootEl.getElementsByTagName(localName);
  if (direct && direct.length) return Array.from(direct);
  if (typeof rootEl.getElementsByTagNameNS === 'function') {
    return Array.from(rootEl.getElementsByTagNameNS('*', localName));
  }
  return [];
}

async function parseSpreadsheetHeadersFromFile_(file) {
  if (!file) throw new Error('Nessun file selezionato.');
  if (!file.size) throw new Error('Il file selezionato è vuoto.');

  const nameLower = String(file.name || '').toLowerCase();
  const ab = await file.arrayBuffer();
  const bytes = new Uint8Array(ab);

  if (bytes.length >= 4 && bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0) {
    throw new Error('Il formato binario .xls non è supportato per la lettura automatica. Salva il file modello in .xlsx o .csv e riprova.');
  }

  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (nameLower.endsWith('.xlsx') || isZip) {
    const entries = listZipEntries_(bytes);
    const sheetEntry =
      entries.find((e) => e.name.toLowerCase() === 'xl/worksheets/sheet1.xml') ||
      entries.find((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name));
    if (!sheetEntry) {
      throw new Error('Impossibile trovare il foglio di lavoro nel file .xlsx.');
    }

    let sharedStrings = [];
    const ssEntry = entries.find((e) => e.name.toLowerCase() === 'xl/sharedstrings.xml');
    if (ssEntry) {
      const ssXml = await readZipEntryText_(bytes, ssEntry);
      const ssDoc = new DOMParser().parseFromString(ssXml, 'application/xml');
      if (!ssDoc.getElementsByTagName('parsererror').length) {
        sharedStrings = getXmlTags_(ssDoc, 'si').map((si) =>
          getXmlTags_(si, 't').map((t) => t.textContent || '').join('')
        );
      }
    }

    const sheetXml = await readZipEntryText_(bytes, sheetEntry);
    const sheetDoc = new DOMParser().parseFromString(sheetXml, 'application/xml');
    if (sheetDoc.getElementsByTagName('parsererror').length) {
      throw new Error('Impossibile leggere il contenuto XML del file .xlsx. Salvalo in .csv e riprova.');
    }
    const rowEls = getXmlTags_(sheetDoc, 'row');
    for (let i = 0; i < rowEls.length; i++) {
      const cellEls = getXmlTags_(rowEls[i], 'c');
      const vals = cellEls.map((c) => {
        const t = c.getAttribute('t') || '';
        if (t === 's') {
          const v = getXmlTags_(c, 'v')[0]?.textContent;
          const idx = parseInt(v || '', 10);
          return Number.isFinite(idx) ? (sharedStrings[idx] || '').trim() : '';
        }
        if (t === 'inlineStr') {
          return getXmlTags_(c, 't').map((el) => el.textContent || '').join('').trim();
        }
        return (getXmlTags_(c, 'v')[0]?.textContent || '').trim();
      }).filter(Boolean);
      if (vals.length) return vals;
    }
    throw new Error('Nessuna intestazione valida trovata nella prima riga del file .xlsx.');
  }

  if (nameLower.endsWith('.xls')) {
    throw new Error('Il formato .xls legacy non è supportato. Salva il file modello in .xlsx o .csv e riprova.');
  }

  let text = new TextDecoder('utf-8').decode(bytes);
  if (text.includes('\uFFFD')) {
    try {
      text = new TextDecoder('windows-1252').decode(bytes);
    } catch (e) {}
  }
  text = text.replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) {
    throw new Error('Il file modello non contiene intestazioni.');
  }
  const delim = detectCsvDelimiter_(lines[0]);
  const headers = parseCsvLineCells_(lines[0], delim).filter(Boolean);
  if (!headers.length) {
    throw new Error('Nessuna intestazione valida trovata nella prima riga del file.');
  }
  return headers;
}

function autoMatchHeaderToFieldKey_(headerLabel, allowedKeys) {
  const allowed = new Set(allowedKeys || []);
  const norm = String(headerLabel || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!norm) return '';

  const rules = [
    { key: 'cognome', exact: ['cognome', 'surname', 'last name', 'lastname', 'family name'], partial: ['cognome', 'surname', 'last name'] },
    { key: 'nome', exact: ['nome', 'first name', 'firstname', 'given name', 'name'], partial: ['first name', 'nome atleta', 'nome'] },
    { key: 'dataNascita', exact: ['data nascita', 'data di nascita', 'dob', 'birth date', 'birthdate', 'nato il'], partial: ['data nascita', 'data di nascita', 'birth date'] },
    { key: 'anno', exact: ['anno', 'anno nascita', 'anno di nascita', 'yob', 'birth year', 'year'], partial: ['anno'] },
    { key: 'fascia', exact: ['classe', 'fascia', 'categoria eta', 'age class', 'class', 'division'], partial: ['classe', 'fascia', 'division'] },
    { key: 'sesso', exact: ['sesso', 'genere', 'gender', 'sex', 'm f'], partial: ['sesso', 'gender', 'genere'] },
    { key: 'cintura', exact: ['cintura', 'grado', 'belt', 'grade', 'kyu', 'dan'], partial: ['cintura', 'belt', 'grado'] },
    { key: 'peso', exact: ['peso', 'categoria peso', 'cat peso', 'weight', 'weight class', 'kg'], partial: ['peso', 'weight'] },
    { key: 'societa', exact: ['societa', 'club', 'asd', 'team', 'squadra', 'dojo', 'associazione'], partial: ['societa', 'club', 'team', 'squadra'] },
    { key: 'idFederale', exact: ['id federale', 'id ijf', 'ijf', 'codice federale', 'federation id', 'codice atleta'], partial: ['federale', 'ijf'] },
    { key: 'cf', exact: ['cf', 'codice fiscale', 'cod fiscale', 'fiscal code', 'tax code'], partial: ['codice fiscale', 'cod fiscale'] },
    { key: 'tessera', exact: ['tessera', 'n tessera', 'numero tessera', 'tesserino', 'fijlkam', 'card', 'license'], partial: ['tessera', 'fijlkam'] },
    { key: 'nazionalita', exact: ['nazionalita', 'nazione', 'paese', 'country', 'nationality', 'nat'], partial: ['nazionalita', 'country', 'nazione'] },
    { key: 'email', exact: ['email', 'e mail', 'mail', 'posta elettronica'], partial: ['email', 'e mail'] },
    { key: 'scadCert', exact: ['certificato', 'scad certificato', 'scadenza certificato', 'visita medica', 'medical'], partial: ['certificat', 'visita medica'] },
    { key: 'scadTess', exact: ['scad tessera', 'scadenza tessera'], partial: ['scad tess', 'scadenza tess'] },
    { key: 'convocato', exact: ['convocato', 'presente', 'confermato'], partial: ['convocat'] },
    { key: 'quota', exact: ['quota', 'pagamento', 'pagato', 'fee'], partial: ['quota', 'pagament'] },
    { key: 'evento', exact: ['evento', 'gara', 'stage', 'competizione', 'event', 'tournament'], partial: ['evento', 'gara', 'tournament'] },
    { key: 'turno', exact: ['turno', 'sessione', 'giornata', 'shift', 'session'], partial: ['turno', 'session'] },
    { key: 'stato', exact: ['stato', 'status', 'stato iscrizione'], partial: ['stato', 'status'] }
  ];

  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    if (!allowed.has(r.key)) continue;
    if (r.exact.includes(norm)) return r.key;
  }
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    if (!allowed.has(r.key)) continue;
    if (r.partial.some((p) => norm.includes(p))) return r.key;
  }
  return '';
}

async function caricaFileModelloMaestro_(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;
  try {
    const headers = await parseSpreadsheetHeadersFromFile_(file);
    const allowedKeys = MAE_EXPORT_FIELD_OPTIONS_.map((f) => f.key);
    _maeTemplateCols = headers.map((h) => ({
      label: h,
      key: autoMatchHeaderToFieldKey_(h, allowedKeys),
      enabled: true
    }));
    _maeTemplateFileName = file.name || 'modello';
    renderExportColsMaestro();
    const matched = _maeTemplateCols.filter((c) => Boolean(c.key)).length;
    showToast(`Modello caricato: ${matched}/${_maeTemplateCols.length} colonne abbinate.`);
  } catch (err) {
    showGlobalMsg(err.message || 'Errore lettura file modello.', 'warn');
  } finally {
    if (inputEl) inputEl.value = '';
  }
}

function resetModelloExportMaestro_() {
  _maeTemplateCols = null;
  _maeTemplateFileName = '';
  renderExportColsMaestro();
  showToast('Ripristinate colonne standard.');
}

function getValoreCampoAtletaMaestro_(a, key) {
  if (!key || !a) return '';
  if (key === 'convocato') return a.convocato ? 'SI' : 'NO';
  if (key === 'quota') return a.quotaPagata ? 'Pagata' : 'Da pagare';
  if (key === 'societa') return a.societa || (APP_STATE.maestro.societa && APP_STATE.maestro.societa.nome) || '';
  if (key === 'nazionalita') return a.nazionalita || 'ITA';
  if (key === 'cf') return a.cf || a.codiceFiscale || '';
  if (key === 'anno') {
    if (a.anno) return a.anno;
    if (a.dataNascita && typeof estraiAnnoDaData_ === 'function') {
      const y = estraiAnnoDaData_(a.dataNascita);
      return Number.isFinite(y) ? String(y) : '';
    }
    return '';
  }
  return a[key] ?? '';
}

function esportaExcelPersonaleMaestro(format) {
  const cols = getActiveExportColsMaestro_().filter((c) => c.enabled);
  if (!cols.length) {
    showGlobalMsg('Seleziona almeno una colonna per l\'export.', 'warn');
    return;
  }
  const source = getAtletiExportMaestro_();

  if (!source.length) {
    showGlobalMsg('Nessun atleta convocato da esportare.', 'warn');
    return;
  }

  const headers = cols.map((c) => c.label);
  const rows = source.map((a) => cols.map((c) => getValoreCampoAtletaMaestro_(a, c.key)));

  const isCsv = format === 'csv';
  const slug = getTecnicoExportFileSlug_();
  const baseFile = slug ? `sportpass-convocati-${slug}` : 'sportpass-convocati';
  const filename = baseFile + (isCsv ? '.csv' : '.xlsx');
  const ok = downloadSpreadsheetFile_(filename, headers, rows, isCsv ? 'csv' : 'xlsx', getTecnicoExportPreamble_());
  if (ok) {
    showToast(isCsv ? 'Export CSV scaricato!' : 'Export Excel (.xlsx) scaricato!');
  }
}

function esportaExcelAccompagnatoriMaestro() {
  const soc = APP_STATE.maestro.societa;
  const selected = getSelectedAccompagnatori_();
  if (!selected.length) {
    showGlobalMsg('Seleziona almeno un collaboratore/accompagnatore da accreditare prima di esportare.', 'warn');
    return;
  }

  const eventoId = document.getElementById('maeSelectGara')?.value || APP_STATE.maestro.selectedEventId || '';
  const ev = (APP_STATE.gareList || []).find((g) => g.id === eventoId) || null;
  const extEventName = String(APP_STATE.maestro.externalEventName || document.getElementById('maeEventoEsternoNome')?.value || '').trim();
  const turnoStage = ev && ev.tipo === 'STAGE' ? (document.getElementById('maeTurnoStageSelect')?.value || 'INTERO') : '';
  const profiles = loadTecniciProfiles_();

  const headers = [
    'Società',
    'Evento',
    'Tipo Evento',
    'Data Evento',
    'Turno',
    'Accompagnatore',
    'Qualifica / Ruolo',
    'Cintura',
    'N. Tessera',
    'Email',
    'Stato Accredito'
  ];

  const rows = selected.map((s) => {
    const matchedProfile = profiles.find((p) =>
      (s.tecnicoId && p.id === s.tecnicoId) ||
      (s.email && p.email && p.email.toLowerCase() === s.email.toLowerCase()) ||
      (`${p.nome || ''} ${p.cognome || ''}`.trim().toLowerCase() === String(s.nome || '').trim().toLowerCase())
    );
    return [
      (soc && soc.nome) || '',
      ev ? ev.titolo : extEventName,
      ev ? ev.tipo : (extEventName ? 'ESTERNO' : ''),
      ev ? (ev.data || '') : '',
      turnoStage || (ev && ev.tipo === 'GARA' ? 'Gara' : ''),
      s.nome || '',
      s.ruolo || (matchedProfile && matchedProfile.qualifica) || 'Accompagnatore',
      s.cintura || (matchedProfile && matchedProfile.cintura) || '',
      s.tessera || (matchedProfile && matchedProfile.tessera) || '',
      s.email || (matchedProfile && matchedProfile.email) || '',
      'Convocato / Da accreditare'
    ];
  });

  const ok = downloadSpreadsheetFile_(
    getTecnicoExportFileSlug_() ? `sportpass-accompagnatori-${getTecnicoExportFileSlug_()}.xlsx` : 'sportpass-accompagnatori.xlsx',
    headers, rows, 'xlsx', getTecnicoExportPreamble_());
  if (ok) showToast('Export Excel (.xlsx) Accompagnatori scaricato!');
}

function getTecniciLiberiDisponibili_(query) {
  const q = String(query || '').trim().toLowerCase();
  const myEmail = String(APP_STATE.maestro.email || '').trim().toLowerCase();
  const currentStaff = APP_STATE.maestro.staff || [];
  const profiles = loadTecniciProfiles_();

  return profiles.filter((p) => {
    if (!p) return false;
    if (p.societaCollegata && p.societaCollegata.nome) return false;
    if (myEmail && String(p.email || '').trim().toLowerCase() === myEmail) return false;

    const fullName = `${p.nome || ''} ${p.cognome || ''}`.trim().toLowerCase();
    const alreadyInStaff = currentStaff.some((s) =>
      (s.tecnicoId && s.tecnicoId === p.id) ||
      (s.email && p.email && s.email.toLowerCase() === p.email.toLowerCase()) ||
      (fullName && String(s.nome || '').trim().toLowerCase() === fullName)
    );
    if (alreadyInStaff) return false;

    if (!q) return true;
    return [p.nome, p.cognome, p.email, p.qualifica, p.tessera, p.cintura]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
}

function renderRicercaTecniciLiberi_() {
  const container = document.getElementById('maeFreeTecSearchResults');
  if (!container) return;
  const query = (document.getElementById('maeSearchFreeTecInput')?.value || '').trim();

  if (!query) {
    container.innerHTML = '';
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  const freeList = getTecniciLiberiDisponibili_(query);

  if (!freeList.length) {
    container.innerHTML = `
      <div class="free-tec-empty-notice">
        <strong>Nessun tecnico libero trovato per questa ricerca.</strong>
        <p>Se l'allenatore non è presente o non risulta disponibile, deve prima registrare autonomamente il proprio <strong>Profilo Tecnico</strong> sul portale (senza società collegata) per poter comparire nella ricerca.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = freeList.map((p) => {
    const fullName = `${p.nome || ''} ${p.cognome || ''}`.trim() || 'Tecnico SportPass';
    const meta = [p.qualifica || 'Tecnico', p.cintura, p.tessera || p.email].filter(Boolean).join(' · ');
    return `
      <div class="free-tec-item">
        <div class="free-tec-info">
          <div class="compact-name">${escHtml_(fullName)}</div>
          <div class="compact-meta">${escHtml_(meta)}</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm js-mae-add-free-tec" data-tec-id="${escHtml_(p.id)}">+ Aggiungi</button>
      </div>
    `;
  }).join('');
}

function aggiungiTecnicoLiberoComeCollaboratore_(tecId) {
  const soc = APP_STATE.maestro.societa;
  if (!soc || !tecId) return;

  const profiles = loadTecniciProfiles_();
  const idx = profiles.findIndex((p) => p.id === tecId);
  const tec = idx >= 0 ? profiles[idx] : null;
  if (!tec || (tec.societaCollegata && tec.societaCollegata.nome)) {
    showGlobalMsg('Il tecnico selezionato non risulta più disponibile.', 'warn');
    renderRicercaTecniciLiberi_();
    return;
  }

  const fullName = `${tec.nome || ''} ${tec.cognome || ''}`.trim();
  const ruolo = tec.qualifica || 'Allenatore';

  callServer('apiAggiungiStaffMaestro', {
    societa: soc.nome,
    nome: fullName,
    ruolo,
    tecnicoId: tec.id,
    email: tec.email || '',
    cintura: tec.cintura || '',
    tessera: tec.tessera || ''
  })
    .then((res) => {
      profiles[idx].societaCollegata = {
        id: soc.id || '',
        nome: soc.nome,
        ente: soc.ente || 'FIJLKAM',
        citta: soc.citta || '',
        ruolo,
        colore: soc.colore || '#0A84FF',
        colore2: soc.colore2 || '#E2E8F0',
        logo: soc.logo || ''
      };
      saveTecniciProfiles_(profiles);
      const searchInp = document.getElementById('maeSearchFreeTecInput');
      if (searchInp) searchInp.value = '';
      applicaDatiMaestro(res);
      showToast(`${fullName} aggiunto come collaboratore!`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiunta collaboratore.', 'err'));
}

let _pendingRemoveStaffId = '';

function apriConfermaRimozioneStaff_(staffId) {
  if (!staffId) return;
  const target = (APP_STATE.maestro.staff || []).find((s) => s.id === staffId);
  const nome = target ? `${target.nome || ''} ${target.cognome || ''}`.trim() : '';
  _pendingRemoveStaffId = staffId;
  const textEl = document.getElementById('staffRemoveConfirmText');
  if (textEl) {
    textEl.textContent = nome
      ? `Sei sicuro di voler eliminare ${nome} dallo staff?`
      : 'Sei sicuro di voler eliminare questo tecnico dallo staff?';
  }
  document.getElementById('staffRemoveConfirmModal')?.classList.remove('hidden');
}

function chiudiConfermaRimozioneStaff_() {
  _pendingRemoveStaffId = '';
  document.getElementById('staffRemoveConfirmModal')?.classList.add('hidden');
}

function rimuoviCollaboratoreStaff_(staffId, confirmed) {
  if (!confirmed) {
    apriConfermaRimozioneStaff_(staffId);
    return;
  }
  const soc = APP_STATE.maestro.societa;
  if (!soc || !staffId) return;
  const target = (APP_STATE.maestro.staff || []).find((s) => s.id === staffId);

  callServer('apiRimuoviStaffMaestro', { societa: soc.nome, staffId })
    .then((res) => {
      if (target) {
        const key = getStaffKey_(target);
        if (APP_STATE.maestro.selectedStaffKeys) {
          delete APP_STATE.maestro.selectedStaffKeys[key];
        }
        const profiles = loadTecniciProfiles_();
        const pIdx = profiles.findIndex((p) =>
          (target.tecnicoId && p.id === target.tecnicoId) ||
          (target.email && p.email && p.email.toLowerCase() === target.email.toLowerCase())
        );
        if (pIdx >= 0 && profiles[pIdx].societaCollegata && profiles[pIdx].societaCollegata.nome === soc.nome) {
          delete profiles[pIdx].societaCollegata;
          saveTecniciProfiles_(profiles);
        }
      }
      applicaDatiMaestro(res);
      showToast('Collaboratore rimosso dallo staff.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore rimozione collaboratore.', 'err'));
}

function resolveClubByKey_(clubKey) {
  const profile = APP_STATE.maestro.profile;
  const clubs = getSocietaCollegateProfilo_(profile);
  const activeSoc = APP_STATE.maestro.societa;
  const all = clubs.length ? clubs : (activeSoc && activeSoc.nome ? [activeSoc] : []);
  if (!clubKey) return activeSoc || all[0] || null;
  const found = all.find((c) =>
    (c.id && c.id === clubKey) ||
    String(c.nome || '').toLowerCase() === String(clubKey).toLowerCase()
  );
  if (!found) return activeSoc || null;
  const fromCatalog = (APP_STATE.societaList || []).find((s) =>
    (found.id && s.id === found.id) ||
    String(s.nome || '').toLowerCase() === String(found.nome || '').toLowerCase()
  );
  return Object.assign({}, fromCatalog || {}, found, (activeSoc && (activeSoc.id === found.id || String(activeSoc.nome || '').toLowerCase() === String(found.nome || '').toLowerCase())) ? activeSoc : {});
}

function renderSocietaSummaryMaestro_() {
  // Mantenuta come no-op sicuro: i dettagli società sono integrati direttamente in "Le mie Società"
}

function aggiornaAnteprimaLogoFormSocieta_(logoBase64, nomeSoc) {
  const prev = document.getElementById('socLogoFormPreview');
  const hint = document.getElementById('socLogoStatusHint');
  const resolvedLogo = logoBase64 !== undefined ? logoBase64 : _pendingLogoBase64;
  if (prev) {
    if (resolvedLogo) {
      prev.innerHTML = `<img src="${resolvedLogo}" alt="Anteprima logo società">`;
    } else {
      const abbr = String(nomeSoc || 'ASD').split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'ASD';
      prev.textContent = abbr;
    }
  }
  if (hint) {
    if (_pendingLogoBase64) {
      hint.textContent = 'Nuovo logo pronto';
      hint.classList.remove('hidden');
    } else {
      hint.textContent = '';
      hint.classList.add('hidden');
    }
  }
}

function popolaFormModificaSocietaMaestro_(clubKey) {
  const soc = resolveClubByKey_(clubKey || _editingSocKey);
  if (!soc) return;
  _editingSocKey = soc.id || soc.nome || '';
  _pendingLogoBase64 = '';
  const logoInp = document.getElementById('socLogoInput');
  if (logoInp) logoInp.value = '';
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v !== undefined && v !== null ? v : '';
  };
  const titleEl = document.getElementById('maeSocEditFormTitle');
  if (titleEl) titleEl.textContent = `Tutte le info: ${soc.nome || 'Società'}`;
  setVal('editSocNome', soc.nome || '');
  if (typeof impostaEnteSelectInForm_ === 'function') {
    impostaEnteSelectInForm_('editSocEnte', 'editSocEnteCustom', soc.ente || 'FIJLKAM');
  } else {
    setVal('editSocEnte', soc.ente || 'FIJLKAM');
  }
  setVal('editSocCodAff', soc.codAff || '');
  setVal('editSocReferente', soc.referente || '');
  setVal('editSocEmail', soc.email || '');
  setVal('editSocPass', '');
  setVal('editSocContatto', soc.contatto || '');
  setVal('socColoreInput', /^#[0-9A-Fa-f]{6}$/.test(soc.colore || '') ? soc.colore : '#0A84FF');
  setVal('socColore2Input', /^#[0-9A-Fa-f]{6}$/.test(soc.colore2 || '') ? soc.colore2 : '#E2E8F0');
  aggiornaAnteprimaLogoFormSocieta_(soc.logo || '', soc.nome || 'ASD');
  const activeSoc = APP_STATE.maestro.societa;
  const isActive = Boolean(
    activeSoc && (
      (soc.id && activeSoc.id && soc.id === activeSoc.id) ||
      String(soc.nome || '').toLowerCase() === String(activeSoc.nome || '').toLowerCase()
    )
  );
  const activateBtn = document.getElementById('btnImpostaAttivaSocietaMae');
  if (activateBtn) activateBtn.classList.toggle('hidden', isActive);
}

function toggleFormSocietaMaestro_(forceOpen, clubKey) {
  const formBox = document.getElementById('maeSocEditFormBox');
  if (!formBox) return;
  const modal = document.getElementById('spSubsectionModal');
  const isModalOpen = Boolean(modal && modal.classList.contains('open') && formBox.parentNode && formBox.parentNode.id === 'spSubsectionModalBody');
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !isModalOpen;
  if (willOpen) {
    popolaFormModificaSocietaMaestro_(clubKey);
    _expandedClubKey = _editingSocKey || String(clubKey || '');
    renderSocietaCollegateMaestro_();
    const modalTitle = document.getElementById('maeSocEditFormTitle')?.textContent || 'Tutte le info Società';
    if (typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(formBox, modalTitle, {
        onClose: () => {
          _editingSocKey = '';
          _expandedClubKey = '';
          renderSocietaCollegateMaestro_();
        }
      });
    } else {
      formBox.classList.remove('hidden');
      formBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } else {
    if (isModalOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_();
    } else {
      formBox.classList.add('hidden');
      _editingSocKey = '';
      _expandedClubKey = '';
      renderSocietaCollegateMaestro_();
    }
  }
}

function renderSocietaCollegateMaestro_() {
  const box = document.getElementById('maeListaSocietaCollegate');
  if (!box) return;
  const profile = APP_STATE.maestro.profile;
  const activeSoc = APP_STATE.maestro.societa;
  const clubs = getSocietaCollegateProfilo_(profile);

  if (!clubs.length && activeSoc && activeSoc.nome) {
    clubs.push(activeSoc);
  }

  if (!clubs.length) {
    box.innerHTML = '<p class="muted">Nessuna società collegata.</p>';
    return;
  }

  box.innerHTML = clubs.map((rawClub) => {
    const clubKeyRaw = String(rawClub.id || rawClub.nome || '');
    const c = resolveClubByKey_(clubKeyRaw) || rawClub;
    const isActive = Boolean(
      activeSoc && (
        (c.id && activeSoc.id && c.id === activeSoc.id) ||
        String(c.nome || '').toLowerCase() === String(activeSoc.nome || '').toLowerCase()
      )
    );
    const isExp = _expandedClubKey && _expandedClubKey === clubKeyRaw;
    const abbr = String(c.nome || 'ASD').split(/\s+/).filter(Boolean).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'ASD';
    const badgeHtml = c.logo
      ? `<img src="${c.logo}" alt="${escHtml_(c.nome)}">`
      : escHtml_(abbr);
    const metaParts = [c.ente || 'FIJLKAM', c.ruolo, c.citta].filter(Boolean);
    const clubKey = escHtml_(clubKeyRaw);
    return `
      <div class="linked-club-item linked-club-expandable ${isActive ? 'active-club' : ''} ${isExp ? 'is-expanded' : ''}" data-club-key="${clubKey}">
        <div role="button" tabindex="0" class="linked-club-trigger js-mae-toggle-club" data-club-key="${clubKey}" aria-expanded="${isExp ? 'true' : 'false'}">
          <div class="linked-club-main">
            <div class="team-badge-box">${badgeHtml}</div>
            <div class="linked-club-info">
              <div class="linked-club-name-row">
                <span class="linked-club-name">${escHtml_(c.nome)}</span>
                ${isActive ? '<span class="linked-club-active-pill">Attiva</span>' : ''}
              </div>
              <div class="linked-club-meta">${escHtml_(metaParts.join(' · ') || 'Società sportiva')}</div>
            </div>
          </div>
          <span class="compact-expand-ico" aria-hidden="true">${isExp ? '▴' : '▾'}</span>
        </div>
      </div>
    `;
  }).join('');
}

function renderStaffMaestro() {
  renderRichiesteIngressoStaff_();
  const box = document.getElementById('maeListaStaff');
  if (box) {
    const list = APP_STATE.maestro.staff || [];
    box.innerHTML = list.length
      ? list.map((s) => {
          const metaParts = [s.ruolo || 'Collaboratore', s.cintura, s.tessera].filter(Boolean);
          const profs = loadTecniciProfiles_();
          const mp = profs.find((p) =>
            (s.tecnicoId && p.id === s.tecnicoId) ||
            (s.email && p.email && String(p.email).toLowerCase() === String(s.email).toLowerCase()) ||
            (`${p.nome || ''} ${p.cognome || ''}`.trim().toLowerCase() === String(s.nome || '').trim().toLowerCase())
          ) || {};
          const pick = (...v) => { const f = v.find((x) => String(x || '').trim()); return f ? String(f).trim() : ''; };
          const dn = pick(s.dataNascita, mp.dataNascita);
          const anno = pick(s.anno, dn ? String(dn).slice(0, 4) : '');
          const dett = [
            ['Anno di nascita', anno],
            ['Data di nascita', dn && typeof formatDataTecnico_ === 'function' ? formatDataTecnico_(dn) : dn],
            ['N. Tessera / Rif.', pick(s.tessera, mp.tessera)],
            ['Codice Fiscale', pick(s.cf, s.codiceFiscale, mp.cf, mp.codiceFiscale)],
            ['Qualifica', pick(s.ruolo, s.qualifica, mp.qualifica)],
            ['Cintura', pick(s.cintura, mp.cintura)],
            ['Sesso', pick(s.sesso, mp.sesso)],
            ['Nazionalità', pick(s.nazionalita, mp.nazionalita)],
            ['Email', pick(s.email, mp.email)],
            ['Telefono', pick(s.telefono, s.cellulare, mp.telefono, mp.cellulare)]
          ].filter((r) => r[1]);
          const dettHtml = dett.length
            ? dett.map((r) => `<div><strong>${escHtml_(r[0])}:</strong> ${escHtml_(r[1])}</div>`).join('')
            : '<div class="muted">Nessun dato aggiuntivo disponibile.</div>';
          return `
            <div class="athlete-compact staff-acc-card">
              <div class="compact-main">
                <div class="compact-info">
                  <div class="compact-name"><button type="button" class="link-subtle staff-name-toggle js-mae-staff-detail" aria-expanded="false">${escHtml_(s.nome)} <span aria-hidden="true">▾</span></button></div>
                  <div class="compact-meta">${escHtml_(metaParts.join(' · '))}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm js-mae-remove-staff" data-staff-id="${escHtml_(s.id || '')}">Rimuovi</button>
              </div>
              <div class="detail-panel staff-acc-detail hidden">${dettHtml}</div>
            </div>
          `;
        }).join('')
      : '<p class="muted">Nessun collaboratore associato alla società.</p>';
  }

  renderRicercaTecniciLiberi_();
  renderSocietaCollegateMaestro_();
  renderSocietaSummaryMaestro_();
}

function onLogoSocietaScelto(inputOrEvent) {
  const input = inputOrEvent && inputOrEvent.target ? inputOrEvent.target : inputOrEvent;
  const file = input && input.files ? input.files[0] : null;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      _pendingLogoBase64 = canvas.toDataURL('image/png');
      aggiornaAnteprimaLogoFormSocieta_(_pendingLogoBase64, document.getElementById('editSocNome')?.value || 'ASD');
      showToast('Logo caricato, premi Aggiorna informazioni.');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function salvaIdentitaSocieta() {
  const soc = resolveClubByKey_(_editingSocKey) || APP_STATE.maestro.societa;
  if (!soc) return;
  const val = (id) => (document.getElementById(id)?.value || '').trim();

  const nuovoNome = val('editSocNome') || soc.nome;
  const ente = typeof getEnteSelectValore_ === 'function'
    ? (getEnteSelectValore_('editSocEnte', 'editSocEnteCustom') || 'FIJLKAM')
    : (val('editSocEnte') || 'FIJLKAM');
  const codAff = val('editSocCodAff');
  const referente = val('editSocReferente');
  const email = val('editSocEmail');
  const pass = document.getElementById('editSocPass')?.value || '';
  const contatto = val('editSocContatto');
  const colore = document.getElementById('socColoreInput')?.value || soc.colore || '#0A84FF';
  const colore2 = document.getElementById('socColore2Input')?.value || soc.colore2 || '#E2E8F0';

  if (!nuovoNome) {
    showGlobalMsg('Inserisci la denominazione della società.', 'warn');
    return;
  }

  const savedLogo = _pendingLogoBase64 || soc.logo || '';
  const isEditingActive = Boolean(
    APP_STATE.maestro.societa && (
      (soc.id && APP_STATE.maestro.societa.id === soc.id) ||
      String(soc.nome || '').toLowerCase() === String(APP_STATE.maestro.societa.nome || '').toLowerCase()
    )
  );

  callServer('apiSalvaIdentitaSocieta', {
    societaId: soc.id || '',
    societa: soc.nome,
    nuovoNome,
    ente,
    codAff,
    referente,
    email,
    pass,
    contatto,
    colore,
    colore2,
    logo: savedLogo
  })
    .then((res) => {
      _pendingLogoBase64 = '';
      const updatedSoc = Object.assign(
        {},
        soc,
        (res && res.societa) || {},
        { nome: nuovoNome, ente, codAff, referente, email, contatto, colore, colore2, logo: savedLogo || (res && res.societa && res.societa.logo) || soc.logo || '' }
      );
      if (isEditingActive) {
        applicaDatiMaestro(res);
        APP_STATE.maestro.societa = updatedSoc;
      } else if (res && Array.isArray(res.societaList)) {
        APP_STATE.societaList = res.societaList;
        if (typeof popolaSelectSocieta === 'function') popolaSelectSocieta();
      }
      if (APP_STATE.maestro.profile) {
        const prevNome = soc.nome;
        const clubs = getSocietaCollegateProfilo_(APP_STATE.maestro.profile);
        const cIdx = clubs.findIndex(
          (c) => (c.id && updatedSoc.id && c.id === updatedSoc.id) ||
            String(c.nome || '').toLowerCase() === String(prevNome || '').toLowerCase()
        );
        if (cIdx >= 0) {
          clubs[cIdx] = Object.assign({}, clubs[cIdx], updatedSoc);
        } else {
          clubs.push(updatedSoc);
        }
        salvaSocietaCollegateProfilo_(APP_STATE.maestro.profile, clubs, isEditingActive ? updatedSoc : APP_STATE.maestro.societa);
        renderPassaportoTecnico_(APP_STATE.maestro.profile);
        renderSocietaCollegateMaestro_();
      }
      toggleFormSocietaMaestro_(false);
      const credMsg = pass ? ' (incluse nuove credenziali di accesso)' : '';
      showGlobalMsg(`Dati società salvati${credMsg}!`, 'ok');
      showToast('Dati società aggiornati!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio dati società.', 'err'));
}

function initMaestroListeners_() {
  document.getElementById('btnMaeShowLogin')?.addEventListener('click', () => mostraVistaAuthTecnico_('login'));
  document.getElementById('btnMaeShowRegister')?.addEventListener('click', () => {
    mostraVistaAuthTecnico_('register');
    popolaCategoriePesoTecnico_();
  });
  document.getElementById('btnAnnullaEditTecnico')?.addEventListener('click', () => {
    if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecnicoProfileForm' && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_();
      return;
    }
    document.getElementById('maestro-login-card')?.classList.add('hidden');
    document.getElementById('tecnico-profile-view')?.classList.remove('hidden');
  });

  document.getElementById('tecnicoProfileForm')?.addEventListener('submit', salvaProfiloTecnico_);
  document.getElementById('btnToggleTecExtraCampi')?.addEventListener('click', () => {
    toggleExtraCampiTecnico_();
  });
  document.getElementById('tecFotoInput')?.addEventListener('change', onFotoTecnicoScelta_);
  document.getElementById('btnTecUploadPhotoForm')?.addEventListener('click', () => {
    document.getElementById('tecFotoInput')?.click();
  });
  document.getElementById('btnTecChangePhoto')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('tecFotoInput')?.click();
  });
  document.getElementById('tecAvatarPreview')?.addEventListener('click', () => {
    const prof = APP_STATE.maestro.profile;
    if (prof && prof.foto && typeof apriZoomMedia === 'function') {
      apriZoomMedia('Foto Passaporto Tecnico', prof.foto, `${prof.nome || ''} ${prof.cognome || ''}`.trim());
    } else {
      document.getElementById('tecFotoInput')?.click();
    }
  });
  const openTecQrZoom = () => {
    if (!_cachedTecQrSvgDataUri && APP_STATE.maestro.profile) {
      renderPassaportoTecnico_(APP_STATE.maestro.profile);
    }
    if (!_cachedTecQrSvgDataUri) {
      showToast('QR Code non ancora disponibile: completa i dati del profilo.');
      return;
    }
    if (typeof apriZoomMedia === 'function') {
      const idTxt = document.getElementById('tecIdShort')?.textContent || '';
      apriZoomMedia('QR Passaporto Tecnico', _cachedTecQrSvgDataUri, 'ID: ' + idTxt, { isQr: true });
    }
  };
  const tecQrBoxEl = document.getElementById('tecQrBox');
  if (tecQrBoxEl) {
    tecQrBoxEl.addEventListener('click', openTecQrZoom);
    tecQrBoxEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openTecQrZoom();
      }
    });
  }

  document.getElementById('tecNome')?.addEventListener('input', aggiornaAnteprimaFotoFormTecnico_);
  document.getElementById('tecCognome')?.addEventListener('input', aggiornaAnteprimaFotoFormTecnico_);
  document.getElementById('tecDataNascita')?.addEventListener('input', onCambioDataTecnico_);
  document.getElementById('tecDataNascita')?.addEventListener('change', onCambioDataTecnico_);
  document.getElementById('tecSesso')?.addEventListener('change', () => popolaCategoriePesoTecnico_());
  document.getElementById('tecNazionalita')?.addEventListener('change', aggiornaVisibilitaNazionalitaTecnico_);

  document.getElementById('btnApriTaccuinoTec')?.addEventListener('click', () => toggleTaccuinoTecnico_());
  document.getElementById('btnChiudiTaccuinoMae')?.addEventListener('click', () => toggleTaccuinoTecnico_(false));
  document.getElementById('btnApriGiornataGaraTec')?.addEventListener('click', () => apriGiornataGaraTecnico_());
  document.getElementById('tecRaceDayBox')?.addEventListener('click', (e) => {
    const filterBtn = e.target.closest('.tec-rd-filter-btn');
    if (filterBtn) {
      _tecRaceDayFilter = filterBtn.dataset.filter || 'tutti';
      renderTecRaceDayBox_();
      return;
    }
    const statusBtn = e.target.closest('.tec-rd-status-btn');
    if (statusBtn) {
      saveTecRaceDayStatus_(statusBtn.dataset.atlKey || '', statusBtn.dataset.status || 'in_attesa');
      renderTecRaceDayBox_();
    }
  });
  document.getElementById('tecRaceDayBox')?.addEventListener('change', (e) => {
    const evSel = e.target.closest('#tecRaceDayEventSelect');
    if (evSel) {
      _tecRaceDaySelectedEventId = evSel.value || '';
      renderTecRaceDayBox_();
      return;
    }
  });
  if (typeof RaceDayStore !== 'undefined') {
    RaceDayStore.subscribe(() => {
      if (APP_STATE.maestro && APP_STATE.maestro.loggedIn) {
        renderTecRaceDayBox_();
      }
    });
  }
  document.getElementById('btnApriPassaportoTec')?.addEventListener('click', () => {
    const passport = document.getElementById('tecPassportFrame');
    const btn = document.getElementById('btnApriPassaportoTec');
    if (!passport || typeof spOpenSubsectionModal_ !== 'function') return;
    if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === passport) {
      spCloseSubsectionModal_();
      return;
    }
    if (APP_STATE.maestro?.profile && typeof renderPassaportoTecnico_ === 'function') {
      renderPassaportoTecnico_(APP_STATE.maestro.profile);
    }
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(passport, 'Passaporto Tecnico', {
      onClose: () => btn?.setAttribute('aria-expanded', 'false')
    });
  });
  document.getElementById('btnModificaProfiloTec')?.addEventListener('click', apriModificaProfiloTecnico_);
  document.getElementById('btnTecLogout')?.addEventListener('click', logoutMaestro);

  // Collegamento / Registrazione Società, richieste ingresso Staff e gestione "Le mie Società"
  document.getElementById('btnTecOpenClubForm')?.addEventListener('click', () => apriFormCollegaSocieta_(false));
  document.getElementById('btnTecToggleJoinReq')?.addEventListener('click', () => {
    renderStatoRichiestaTecnico_();
    const box = document.getElementById('tecJoinRequestBox');
    if (!box) return;
    if (typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(box, 'Richiedi ingresso Staff');
      document.getElementById('tecJoinReqSocSearch')?.focus();
    } else {
      box.classList.toggle('hidden');
      if (!box.classList.contains('hidden')) {
        document.getElementById('tecJoinReqSocSearch')?.focus();
      }
    }
  });
  document.getElementById('tecJoinReqSocSearch')?.addEventListener('input', (e) => {
    popolaSelectSocietaRichiestaStaff_(e.target.value);
  });
  document.getElementById('tecJoinRequestStatus')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-tec-activate-first-ref');
    if (!btn) return;
    const socNome = (btn.dataset.soc || '').trim();
    const reqId = (btn.dataset.reqId || '').trim();
    if (!socNome) return;
    const ok = window.confirm(
      `Vuoi attivarti subito come referente principale di "${socNome}"?`
    );
    if (ok) {
      collegaTecnicoComePrimoReferente_(socNome, reqId);
    }
  });
  document.getElementById('btnTecCancelJoinReq')?.addEventListener('click', () => {
    if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'tecJoinRequestBox' && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_();
      return;
    }
    document.getElementById('tecJoinRequestBox')?.classList.add('hidden');
  });
  document.getElementById('btnTecSendJoinReq')?.addEventListener('click', inviaRichiestaIngressoStaffTecnico_);

  document.getElementById('maeRichiesteSquadraList')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const acc = targetEl.closest('.js-mae-req-accept');
    if (acc) return gestisciRichiestaIngressoMaestro_(acc.dataset.reqId, acc.dataset.reqType, 'accept', acc.dataset.atlId, acc);
    const rej = targetEl.closest('.js-mae-req-reject');
    if (rej) return gestisciRichiestaIngressoMaestro_(rej.dataset.reqId, rej.dataset.reqType, 'reject', rej.dataset.atlId, rej);
  });

  document.getElementById('maeRichiesteStaffList')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const acc = targetEl.closest('.js-mae-req-accept');
    if (acc) return gestisciRichiestaIngressoMaestro_(acc.dataset.reqId, acc.dataset.reqType, 'accept');
    const rej = targetEl.closest('.js-mae-req-reject');
    if (rej) return gestisciRichiestaIngressoMaestro_(rej.dataset.reqId, rej.dataset.reqType, 'reject');
  });

  document.getElementById('maeListaSocietaCollegate')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const selBtn = targetEl.closest('.js-mae-select-club');
    if (selBtn) return selezionaSocietaAttivaTecnico_(selBtn.dataset.clubKey);
    const editBtn = targetEl.closest('.js-mae-edit-club');
    if (editBtn) return toggleFormSocietaMaestro_(true, editBtn.dataset.clubKey);
    const unlinkBtn = targetEl.closest('.js-mae-unlink-club');
    if (unlinkBtn) return scollegaSocietaTecnico_(unlinkBtn.dataset.clubKey);
    const toggleRow = targetEl.closest('.js-mae-toggle-club');
    if (toggleRow) {
      const k = toggleRow.dataset.clubKey || '';
      const formBox = document.getElementById('maeSocEditFormBox');
      const isAlreadyOpen = formBox && !formBox.classList.contains('hidden') && _editingSocKey === k;
      toggleFormSocietaMaestro_(!isAlreadyOpen, k);
    }
  });
  document.getElementById('maeListaSocietaCollegate')?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const toggleRow = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-mae-toggle-club') : null;
    if (toggleRow) {
      e.preventDefault();
      const k = toggleRow.dataset.clubKey || '';
      const formBox = document.getElementById('maeSocEditFormBox');
      const isAlreadyOpen = formBox && !formBox.classList.contains('hidden') && _editingSocKey === k;
      toggleFormSocietaMaestro_(!isAlreadyOpen, k);
    }
  });
  document.getElementById('editSocEnte')?.addEventListener('change', () => {
    if (typeof aggiornaVisibilitaEnteCustom_ === 'function') {
      aggiornaVisibilitaEnteCustom_('editSocEnte', 'editSocEnteCustom');
    }
  });
  document.getElementById('btnAnnullaCollegaSocieta')?.addEventListener('click', chiudiFormCollegaSocieta_);
  document.getElementById('tecClubLinkForm')?.addEventListener('submit', salvaECollegaSocietaTecnico_);
  document.getElementById('tecSocLogoInput')?.addEventListener('change', onLogoCollegaSocietaScelto_);
  document.getElementById('btnTecSocUploadLogo')?.addEventListener('click', () => {
    document.getElementById('tecSocLogoInput')?.click();
  });
  document.getElementById('tecSocNome')?.addEventListener('input', () => {
    const val = (document.getElementById('tecSocNome')?.value || '').trim();
    const match = (APP_STATE.societaList || []).find((s) => s.nome.toLowerCase() === val.toLowerCase());
    if (match) {
      if (match.colore && document.getElementById('tecSocColore1')) {
        document.getElementById('tecSocColore1').value = match.colore;
      }
      if (match.colore2 && document.getElementById('tecSocColore2')) {
        document.getElementById('tecSocColore2').value = match.colore2;
      }
      if (match.logo && !_pendingTecSocLogoBase64) {
        _pendingTecSocLogoBase64 = match.logo;
      }
    }
    aggiornaPreviewLogoCollegaSoc_(_pendingTecSocLogoBase64, val || 'ASD');
  });

  document.getElementById('btnMaeLogin')?.addEventListener('click', eseguiLoginMaestro);

  document.querySelectorAll('#maestro-dashboard .subtabs .subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchMaestroSubtab(btn.dataset.subtab));
  });

  document.getElementById('maeSearchInput')?.addEventListener('input', renderCardsMaestro);
  document.getElementById('btnToggleFiltriSquadra')?.addEventListener('click', () => {
    togglePannelloFiltri_('maeSquadraFiltriPanel', 'btnToggleFiltriSquadra');
  });
  document.getElementById('btnResetFiltriSquadra')?.addEventListener('click', resetFiltriSquadra_);
  ['maeFiltroEta', 'maeFiltroSesso', 'maeFiltroPeso', 'maeFiltroCategoria', 'maeFiltroCintura', 'maeFiltroQuota', 'maeOrdinaSquadra']
    .forEach((id) => {
      document.getElementById(id)?.addEventListener('change', renderCardsMaestro);
    });

  document.getElementById('btnToggleFiltriGara')?.addEventListener('click', () => {
    togglePannelloFiltri_('maeGaraFiltriPanel', 'btnToggleFiltriGara');
  });
  document.getElementById('btnResetFiltriGara')?.addEventListener('click', resetFiltriGara_);
  ['maeGaraFiltroEta', 'maeGaraFiltroSesso', 'maeGaraFiltroPeso', 'maeGaraFiltroCategoria', 'maeGaraFiltroCintura', 'maeGaraFiltroConvocato', 'maeGaraFiltroQuota']
    .forEach((id) => {
      document.getElementById(id)?.addEventListener('change', renderAtletiFiltratiGara_);
    });
  document.getElementById('maeGaraAtletiFiltrati')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;

    const editInvio = targetEl.closest('.js-mae-gara-edit-invio');
    if (editInvio) return apriModaleEditInvioAtleta_(editInvio.dataset.invio, editInvio.dataset.atl);

    const ritiraInvio = targetEl.closest('.js-mae-gara-ritira-invio');
    if (ritiraInvio) return apriConfermaRitiraGara_(ritiraInvio.dataset.invio, ritiraInvio.dataset.atl);

    const editLocal = targetEl.closest('.js-mae-gara-edit-local');
    if (editLocal) return apriModaleEditLocaleAtletaGara_(editLocal.dataset.id);

    const quota = targetEl.closest('.js-mae-gara-quota');
    if (quota) return onToggleQuotaMaestro(quota.dataset.id);

    const unconv = targetEl.closest('.js-mae-gara-unconv');
    if (unconv) return onToggleConvocazioneMaestro(unconv.dataset.id);
  });

  document.getElementById('listaMaestroCards')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;

    const convBtn = targetEl.closest('.js-mae-conv-btn');
    if (convBtn) {
      e.preventDefault();
      e.stopPropagation();
      return onToggleConvocazioneMaestro(convBtn.dataset.id);
    }

    const quota = targetEl.closest('.js-mae-quota');
    if (quota) {
      e.preventDefault();
      e.stopPropagation();
      return onToggleQuotaMaestro(quota.dataset.id);
    }

    const editToggle = targetEl.closest('.js-mae-edit-toggle');
    if (editToggle) {
      e.preventDefault();
      e.stopPropagation();
      return toggleEditMaestro(editToggle.dataset.id);
    }

    const saveBtn = targetEl.closest('.js-mae-save');
    if (saveBtn) {
      e.preventDefault();
      e.stopPropagation();
      return salvaModificaAtletaMaestro(saveBtn.dataset.id);
    }

    if (targetEl.closest('.detail-panel')) return;

    const det = targetEl.closest('.js-mae-detail') || targetEl.closest('.squadra-row-card');
    if (det) {
      const atlId = det.dataset.id || det.dataset.atlId;
      if (atlId) return toggleDettaglioMaestro(atlId);
    }
  });

  document.getElementById('listaMaestroCards')?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const det = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-mae-detail') : null;
    if (det && det.dataset.id) {
      e.preventDefault();
      toggleDettaglioMaestro(det.dataset.id);
    }
  });

  document.getElementById('listaMaestroCards')?.addEventListener('change', (e) => {
    const conv = e.target.closest('.js-mae-conv');
    if (conv) onToggleConvocazioneMaestro(conv.dataset.id);
  });

  document.getElementById('btnMaeModePortale')?.addEventListener('click', () => impostaModalitaEventoMaestro_('portale'));
  document.getElementById('btnMaeModeEsterno')?.addEventListener('click', () => impostaModalitaEventoMaestro_('esterno', { focusInput: true }));
  document.getElementById('maeSearchEventoInput')?.addEventListener('input', renderRisultatiRicercaEventiMaestro_);
  document.getElementById('maeSearchEventoResults')?.addEventListener('click', (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const item = targetEl.closest('.mae-event-result-item');
    if (item && item.dataset.eventId) {
      return selezionaEventoPortaleMaestro_(item.dataset.eventId);
    }
    const useExt = targetEl.closest('.js-mae-use-external-from-search');
    if (useExt) {
      const q = (document.getElementById('maeSearchEventoInput')?.value || '').trim();
      impostaModalitaEventoMaestro_('esterno', { prefillName: q, focusInput: true });
    }
  });
  document.getElementById('maeEventoEsternoNome')?.addEventListener('input', (e) => {
    APP_STATE.maestro.externalEventName = (e.target.value || '').trim();
    aggiornaBoxEventoEsternoMaestro_();
  });
  document.addEventListener('click', (e) => {
    const wrap = document.getElementById('maeEventoPortaleWrap');
    const resultsBox = document.getElementById('maeSearchEventoResults');
    if (wrap && resultsBox && !wrap.contains(e.target)) {
      resultsBox.classList.add('hidden');
    }
  });

  document.getElementById('maeFiltroTipoEvento')?.addEventListener('change', () => {
    renderGaraMaestro();
    if ((document.getElementById('maeSearchEventoInput')?.value || '').trim()) {
      renderRisultatiRicercaEventiMaestro_();
    }
  });
  document.getElementById('maeSelectGara')?.addEventListener('change', onCambioEventoMaestro);
  document.getElementById('btnApriEventoAppMae')?.addEventListener('click', () => toggleDettaglioEventoAppMaestro_());
  document.getElementById('btnInviaDirettoEventoAppMae')?.addEventListener('click', inviaConvocatiAGara);
  document.getElementById('btnSwitchToEsternoMae')?.addEventListener('click', () => selezionaEventoEsternoMaestro_(true));
  document.getElementById('btnOpenExportModalMae')?.addEventListener('click', apriModaleExportMaestro_);
  document.getElementById('btnOpenExportModalBottomMae')?.addEventListener('click', apriModaleExportMaestro_);
  document.getElementById('btnCloseMaeExportModal')?.addEventListener('click', chiudiModaleExportMaestro_);
  document.getElementById('maeExportModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'maeExportModal') chiudiModaleExportMaestro_();
  });
  document.getElementById('btnInviaGaraMae')?.addEventListener('click', inviaConvocatiAGara);
  document.getElementById('btnExportMae')?.addEventListener('click', () => esportaExcelPersonaleMaestro('xlsx'));
  document.getElementById('btnExportCsvMae')?.addEventListener('click', () => esportaExcelPersonaleMaestro('csv'));
  document.getElementById('btnExportAccompagnatoriMae')?.addEventListener('click', esportaExcelAccompagnatoriMaestro);
  document.getElementById('btnMaeUploadTemplate')?.addEventListener('click', () => {
    document.getElementById('maeTemplateFileInput')?.click();
  });
  document.getElementById('maeTemplateFileInput')?.addEventListener('change', (e) => {
    caricaFileModelloMaestro_(e.target);
  });
  document.getElementById('btnMaeResetTemplate')?.addEventListener('click', resetModelloExportMaestro_);

  document.getElementById('maeStaffChecklist')?.addEventListener('change', (e) => {
    const chk = e.target.closest('.js-mae-staff-chk');
    if (chk) toggleAccompagnatoreConvocato_(chk.dataset.key, chk.checked);
  });
  document.getElementById('maeStaffChecklist')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-mae-staff-toggle');
    if (btn) toggleAccompagnatoreConvocato_(btn.dataset.key);
  });

  document.getElementById('exportColsContainer')?.addEventListener('change', (e) => {
    const activeCols = getActiveExportColsMaestro_();
    const chk = e.target.closest('.js-mae-exp-col');
    if (chk) {
      const idx = parseInt(chk.dataset.idx, 10);
      if (activeCols[idx]) {
        activeCols[idx].enabled = chk.checked;
      }
      return;
    }
    const sel = e.target.closest('.js-mae-tpl-map');
    if (sel) {
      const idx = parseInt(sel.dataset.idx, 10);
      if (activeCols[idx]) {
        activeCols[idx].key = sel.value || '';
        sel.classList.toggle('is-unmatched', !activeCols[idx].key);
        updateMaeTemplateStatusUI_();
      }
    }
  });
  document.getElementById('exportColsContainer')?.addEventListener('click', (e) => {
    const up = e.target.closest('.js-mae-exp-up');
    if (up) return spostaColonnaExportMaestro_(parseInt(up.dataset.idx, 10), -1);
    const down = e.target.closest('.js-mae-exp-down');
    if (down) return spostaColonnaExportMaestro_(parseInt(down.dataset.idx, 10), 1);
  });

  document.getElementById('maeListaInviiGara')?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.js-mae-edit-invio-atl');
    if (editBtn) {
      apriModaleEditInvioAtleta_(editBtn.dataset.invio, editBtn.dataset.atl);
      return;
    }
    const rit = e.target.closest('.js-mae-ritira');
    if (rit) {
      apriConfermaRitiraGara_(rit.dataset.invio, rit.dataset.atl);
    }
  });

  document.getElementById('btnConfermaRitiraGara')?.addEventListener('click', confermaRitiraIscrizioneMaestro_);
  document.getElementById('btnAnnullaRitiraGara')?.addEventListener('click', chiudiConfermaRitiraGara_);
  document.getElementById('btnCloseMaeRitiraModal')?.addEventListener('click', chiudiConfermaRitiraGara_);
  document.getElementById('maeRitiraConfirmModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'maeRitiraConfirmModal') chiudiConfermaRitiraGara_();
  });

  document.getElementById('maeEditInvioAtletaForm')?.addEventListener('submit', salvaModificaDatiInvioMaestro_);
  document.getElementById('btnAnnullaEditInvioAtleta')?.addEventListener('click', chiudiModaleEditInvioAtleta_);
  document.getElementById('btnCloseMaeEditInvioModal')?.addEventListener('click', chiudiModaleEditInvioAtleta_);
  document.getElementById('maeEditInvioAtletaModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'maeEditInvioAtletaModal') chiudiModaleEditInvioAtleta_();
  });
  document.getElementById('maeEditInvSesso')?.addEventListener('change', () => popolaPesiEditInvioAtleta_());
  document.getElementById('maeEditInvFascia')?.addEventListener('change', () => popolaPesiEditInvioAtleta_());

  document.getElementById('maeSearchFreeTecInput')?.addEventListener('input', renderRicercaTecniciLiberi_);
  document.getElementById('maeFreeTecSearchResults')?.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.js-mae-add-free-tec');
    if (addBtn) aggiungiTecnicoLiberoComeCollaboratore_(addBtn.dataset.tecId);
  });
  document.getElementById('maeListaStaff')?.addEventListener('click', (e) => {
    const dBtn = e.target.closest('.js-mae-staff-detail');
    if (dBtn) {
      const panel = dBtn.closest('.staff-acc-card')?.querySelector('.staff-acc-detail');
      if (panel) {
        const open = panel.classList.toggle('hidden') === false;
        dBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      return;
    }
    const rmBtn = e.target.closest('.js-mae-remove-staff');
    if (rmBtn) apriConfermaRimozioneStaff_(rmBtn.dataset.staffId);
  });
  document.getElementById('btnStaffRemoveCancel')?.addEventListener('click', chiudiConfermaRimozioneStaff_);
  document.getElementById('btnStaffRemoveConfirm')?.addEventListener('click', () => {
    const id = _pendingRemoveStaffId;
    chiudiConfermaRimozioneStaff_();
    if (id) rimuoviCollaboratoreStaff_(id, true);
  });
  document.getElementById('staffRemoveConfirmModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'staffRemoveConfirmModal') chiudiConfermaRimozioneStaff_();
  });
  document.getElementById('btnToggleEditSocietaMae')?.addEventListener('click', () => toggleFormSocietaMaestro_());
  document.getElementById('btnAnnullaEditSocietaMae')?.addEventListener('click', () => toggleFormSocietaMaestro_(false));
  document.getElementById('socLogoInput')?.addEventListener('change', onLogoSocietaScelto);
  document.getElementById('btnSocUploadLogoForm')?.addEventListener('click', () => {
    document.getElementById('socLogoInput')?.click();
  });
  document.getElementById('btnSalvaIdentitaSoc')?.addEventListener('click', salvaIdentitaSocieta);
  document.getElementById('btnImpostaAttivaSocietaMae')?.addEventListener('click', () => {
    if (_editingSocKey) {
      selezionaSocietaAttivaTecnico_(_editingSocKey);
      toggleFormSocietaMaestro_(false);
    }
  });
  document.getElementById('btnScollegaSocietaMae')?.addEventListener('click', () => {
    const targetKey = _editingSocKey || (APP_STATE.maestro.societa && (APP_STATE.maestro.societa.id || APP_STATE.maestro.societa.nome)) || '';
    if (targetKey) scollegaSocietaTecnico_(targetKey);
  });

  // Inizializzazione form profilo Tecnico e ripristino eventuale sessione salvata
  ensureDemoFreeTecnici_();
  const tecDataEl = document.getElementById('tecDataNascita');
  if (tecDataEl) {
    tecDataEl.min = '1935-01-01';
    tecDataEl.max = new Date().toISOString().slice(0, 10);
  }
  toggleExtraCampiTecnico_(false);
  popolaCategoriePesoTecnico_();
  aggiornaVisibilitaNazionalitaTecnico_();
  aggiornaAnteprimaFotoFormTecnico_();
  ripristinaSessioneTecnico_();
}
