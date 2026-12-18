/* ==========================================================================
   SportPass - Judo | Modulo Organizzatore Eventi
   ========================================================================== */

const ORG_EVENTI_META_KEY_ = 'sp_eventi_extra_meta_v1';
const ORG_EVENTI_OPS_KEY_ = 'sp_eventi_ops_meta_v1';
const ORG_ISCR_OPS_KEY_ = 'sp_iscr_ops_meta_v1';
const ORG_SESSION_KEY_ = 'sp_session_organizzatore';
let _lastCreatedOrgEventId = '';
let _editingOrgEventId = '';
let _orgSelectedClassiEta = [];
let _orgSelectedCategorie = [];
let _orgSelectedCinture = [];
let _orgEventSessions = [];
let _orgEventChecklist = [];
let _orgChecklistTouched = false;

function getEventTypePresetOrg_(evOrTipo) {
  if (typeof window.getEventTypePreset === 'function') {
    return window.getEventTypePreset(evOrTipo);
  }
  const raw = (evOrTipo && typeof evOrTipo === 'object') ? evOrTipo.tipo : evOrTipo;
  const k = String(raw || 'gara').trim().toLowerCase();
  return {
    key: k === 'gara' ? 'gara' : k,
    legacyType: String(raw || 'GARA').trim().toUpperCase(),
    label: String(raw || 'Gara'),
    startLabel: 'Inizio evento',
    sessionsLabel: 'Turni / Sessioni',
    description: '',
    requiresWeight: k === 'gara',
    supportsSessions: k === 'stage' || k === 'raduno' || k === 'aggiornamento' || k === 'esame',
    sessionsOptional: k === 'esame',
    attendanceModeDefault: k === 'aggiornamento' ? 'in_out' : (k === 'assemblea' || k === 'riunione' ? 'single' : 'checkin'),
    showsPaymentStatus: k === 'gara' || k === 'stage' || k === 'aggiornamento' || k === 'esame',
    showsExamOutcome: k === 'esame',
    showsQuorumAndDelegations: k === 'assemblea' || k === 'riunione',
    checklistDefaults: []
  };
}

function normalizeEventTypeKeyOrg_(evOrTipo) {
  if (typeof window.normalizeEventTypeKey === 'function') {
    return window.normalizeEventTypeKey(evOrTipo);
  }
  return getEventTypePresetOrg_(evOrTipo).key;
}

function loadJsonMapSafeOrg_(key) {
  try {
    const raw = typeof spSafeGetStorage_ === 'function' ? spSafeGetStorage_(key) : localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

function saveJsonMapSafeOrg_(key, map) {
  try {
    const str = JSON.stringify(map || {});
    if (typeof spSafeSetStorage_ === 'function') spSafeSetStorage_(key, str);
    else localStorage.setItem(key, str);
  } catch (e) { /* ignore storage quota */ }
}

function getEventOpsMeta_(eventoId) {
  if (!eventoId) return {};
  const all = loadJsonMapSafeOrg_(ORG_EVENTI_OPS_KEY_);
  return all[String(eventoId)] || {};
}

function saveEventOpsMeta_(eventoId, patch) {
  if (!eventoId || !patch) return;
  const all = loadJsonMapSafeOrg_(ORG_EVENTI_OPS_KEY_);
  all[String(eventoId)] = Object.assign({}, all[String(eventoId)] || {}, patch);
  saveJsonMapSafeOrg_(ORG_EVENTI_OPS_KEY_, all);
}

function getIscrOpsKey_(eventoId, item) {
  if (!eventoId || !item) return '';
  const atlKey = item.atletaId || item.id || item.tessera || `${item.cognome || ''}_${item.nome || ''}`.trim();
  return atlKey ? `${eventoId}::${atlKey}` : '';
}

function getIscrOpsMeta_(eventoId, item) {
  const k = getIscrOpsKey_(eventoId, item);
  if (!k) return {};
  const all = loadJsonMapSafeOrg_(ORG_ISCR_OPS_KEY_);
  return all[k] || {};
}

function saveIscrOpsMeta_(eventoId, item, patch) {
  const k = getIscrOpsKey_(eventoId, item);
  if (!k || !patch) return;
  const all = loadJsonMapSafeOrg_(ORG_ISCR_OPS_KEY_);
  all[k] = Object.assign({}, all[k] || {}, patch);
  saveJsonMapSafeOrg_(ORG_ISCR_OPS_KEY_, all);
}

function mergeIscrOpsMeta_(eventoId, item) {
  if (!item || !eventoId) return item;
  const ops = getIscrOpsMeta_(eventoId, item);
  if (!ops || !Object.keys(ops).length) return item;
  return Object.assign({}, item, ops);
}

function formatPaymentStatusLabel_(val) {
  if (val === 'pagato') return 'Pagato';
  if (val === 'esente') return 'Esente';
  return 'In sospeso';
}

function formatExamOutcomeLabel_(val) {
  if (val === 'idoneo') return 'Idoneo';
  if (val === 'non_idoneo') return 'Non idoneo';
  if (val === 'assente') return 'Assente';
  return 'In attesa';
}

function calcInOutMinutes_(inIso, outIso) {
  if (!inIso || !outIso) return 0;
  const t1 = Date.parse(inIso);
  const t2 = Date.parse(outIso);
  if (!isFinite(t1) || !isFinite(t2) || t2 <= t1) return 0;
  return Math.round((t2 - t1) / 60000);
}

function formatDurationMinutes_(mins) {
  if (!mins || mins <= 0) return '0 min';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

function renderOrgChecklistEditor_() {
  const listEl = document.getElementById('orgEvChecklistList');
  if (!listEl) return;
  if (!_orgEventChecklist.length) {
    listEl.innerHTML = '<p class="muted" style="margin:0; font-size:12px;">Nessuna voce. Aggiungi un requisito se necessario.</p>';
    return;
  }
  listEl.innerHTML = _orgEventChecklist.map((txt, idx) => `
    <div class="org-checklist-edit-row">
      <input type="text" class="js-org-chk-input" data-chk-idx="${idx}" value="${escHtml_(txt)}" maxlength="120" placeholder="Requisito o attività...">
      <button type="button" class="btn btn-secondary btn-sm org-checklist-remove-btn js-org-chk-remove" data-chk-idx="${idx}" aria-label="Rimuovi voce">×</button>
    </div>
  `).join('');
}

function syncOrgChecklistFromPreset_(force) {
  if (_orgChecklistTouched && !force) return;
  const tipo = document.getElementById('orgEvTipo')?.value || 'gara';
  const preset = getEventTypePresetOrg_(tipo);
  _orgEventChecklist = Array.isArray(preset.checklistDefaults) ? preset.checklistDefaults.slice() : [];
  renderOrgChecklistEditor_();
}

const ORG_SESSION_CLASSI_ETA_ = [
  'Bambini', 'Fanciulli', 'Ragazzi', 'Esordienti A', 'Esordienti B', 'Cadetti', 'Juniores', 'Seniores', 'Master'
];
const ORG_SESSION_CINTURE_ = [
  'Bianca', 'Gialla', 'Arancione', 'Verde', 'Blu', 'Marrone', 'Nera'
];

const ORG_SCHEDULE_DEFAULT_TYPES_ = new Set(['stage', 'raduno', 'aggiornamento']);

function isScheduleDefaultForTipo_(tipo) {
  const key = typeof window.normalizeEventTypeKey === 'function'
    ? window.normalizeEventTypeKey(tipo)
    : String(tipo || 'gara').trim().toLowerCase();
  return ORG_SCHEDULE_DEFAULT_TYPES_.has(key);
}

function getSlotWeightOptionsOrg_(ageClasses) {
  if (typeof PESI_JUDO_M === 'undefined' && typeof PESI_JUDO_F === 'undefined') return [];
  const classes = Array.isArray(ageClasses) && ageClasses.length
    ? ageClasses
    : ORG_SESSION_CLASSI_ETA_;
  const opts = [];
  classes.forEach((cls) => {
    if (typeof PESI_JUDO_M !== 'undefined' && Array.isArray(PESI_JUDO_M[cls])) {
      PESI_JUDO_M[cls].forEach((p) => opts.push(`${cls} M · ${p}`));
    }
    if (typeof PESI_JUDO_F !== 'undefined' && Array.isArray(PESI_JUDO_F[cls])) {
      PESI_JUDO_F[cls].forEach((p) => opts.push(`${cls} F · ${p}`));
    }
  });
  return opts;
}

function createEmptyOrgSession_(defaultDate) {
  return {
    id: 'slot-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    date: defaultDate || (document.getElementById('orgEvData')?.value || ''),
    startTime: '',
    endTime: '',
    label: '',
    ageClasses: [],
    belts: [],
    weightClasses: []
  };
}

function normalizeOrgSessions_(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s) => s && typeof s === 'object')
    .map((s, idx) => ({
      id: String(s.id || ('slot-' + idx + '-' + Date.now())),
      date: String(s.date !== undefined ? s.date : (s.data || '')).trim(),
      startTime: String(s.startTime !== undefined ? s.startTime : (s.oraInizio || '')).trim(),
      endTime: String(s.endTime !== undefined ? s.endTime : (s.oraFine || '')).trim(),
      label: String(s.label !== undefined ? s.label : (s.etichetta || '')).trim(),
      ageClasses: parseCategorieAmmesseOrg_(s.ageClasses !== undefined ? s.ageClasses : (s.classiEta || s.classeEta || [])),
      belts: parseCategorieAmmesseOrg_(s.belts !== undefined ? s.belts : (s.cinture || [])),
      weightClasses: parseCategorieAmmesseOrg_(s.weightClasses !== undefined ? s.weightClasses : (s.categoriePeso || []))
    }));
}

function renderOrgDupDayBar_() {
  const bar = document.getElementById('orgEvDupDayBar');
  const srcSel = document.getElementById('orgEvDupSourceDate');
  const tgtInp = document.getElementById('orgEvDupTargetDate');
  if (!bar) return;
  const dates = Array.from(new Set(_orgEventSessions.map((s) => String((s && s.date) || '').trim()).filter(Boolean))).sort();
  bar.classList.toggle('hidden', !dates.length);
  if (!dates.length) return;
  if (srcSel) {
    const prev = srcSel.value;
    srcSel.innerHTML = dates.map((d) => {
      const lbl = typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(d) : d;
      return `<option value="${escHtml_(d)}">${escHtml_(lbl)}</option>`;
    }).join('');
    srcSel.value = prev && dates.includes(prev) ? prev : dates[dates.length - 1];
    srcSel.classList.toggle('hidden', dates.length < 2);
  }
  if (tgtInp && !tgtInp.value) {
    const last = dates[dates.length - 1];
    const dt = new Date(last + 'T00:00:00');
    if (!isNaN(dt.getTime())) {
      dt.setDate(dt.getDate() + 1);
      tgtInp.value = dt.toISOString().slice(0, 10);
    }
  }
}

function duplicaGiornoScheduleOrg_() {
  const dates = Array.from(new Set(_orgEventSessions.map((s) => String((s && s.date) || '').trim()).filter(Boolean))).sort();
  if (!dates.length) {
    showGlobalMsg('Inserisci prima almeno una fascia con una data.', 'warn');
    return;
  }
  const srcSel = document.getElementById('orgEvDupSourceDate');
  const tgtInp = document.getElementById('orgEvDupTargetDate');
  const sourceDate = (srcSel && srcSel.value) || dates[dates.length - 1];
  const targetDate = (tgtInp && tgtInp.value || '').trim();
  if (!targetDate) {
    showGlobalMsg('Seleziona la nuova data su cui duplicare le fasce.', 'warn');
    return;
  }
  const toCopy = _orgEventSessions.filter((s) => s && String(s.date || '').trim() === sourceDate);
  if (!toCopy.length) return;
  const now = Date.now();
  toCopy.forEach((s, i) => {
    _orgEventSessions.push({
      id: 'slot-' + now + '-' + i + '-' + Math.random().toString(36).slice(2, 5),
      date: targetDate,
      startTime: s.startTime || '',
      endTime: s.endTime || '',
      label: s.label || '',
      ageClasses: Array.isArray(s.ageClasses) ? s.ageClasses.slice() : [],
      belts: Array.isArray(s.belts) ? s.belts.slice() : [],
      weightClasses: Array.isArray(s.weightClasses) ? s.weightClasses.slice() : []
    });
  });
  if (tgtInp) tgtInp.value = '';
  renderOrgEventSessions_();
  showToast('Giorno duplicato.');
}

function renderOrgEventSessions_() {
  const listEl = document.getElementById('orgEvSessionsList');
  if (!listEl) return;
  const tipo = document.getElementById('orgEvTipo')?.value || 'gara';
  const isGara = isEventoGaraOrg_(tipo);
  if (!_orgEventSessions.length) {
    listEl.innerHTML = '<p class="muted" style="margin:0; font-size:13px;">Nessuna fascia configurata. Aggiungi una o più fasce per organizzare giorni e orari.</p>';
    renderOrgDupDayBar_();
    return;
  }
  listEl.innerHTML = _orgEventSessions.map((ses, idx) => {
    const weightOpts = isGara ? getSlotWeightOptionsOrg_(ses.ageClasses) : [];
    return `
    <div class="org-session-card" data-ses-idx="${idx}">
      <div class="org-session-card-head">
        <span class="org-session-num">Fascia ${idx + 1}</span>
        <button type="button" class="org-cat-chip-remove js-org-ses-remove" data-ses-idx="${idx}" aria-label="Rimuovi fascia ${idx + 1}" title="Rimuovi fascia">×</button>
      </div>
      <div class="grid-2">
        <div class="field" style="margin-bottom:8px;">
          <label>Data</label>
          <input type="date" class="js-org-ses-field" data-ses-idx="${idx}" data-field="date" value="${escHtml_(ses.date || '')}">
        </div>
        <div class="field" style="margin-bottom:8px;">
          <label>Etichetta</label>
          <input type="text" class="js-org-ses-field" data-ses-idx="${idx}" data-field="label" value="${escHtml_(ses.label || '')}" placeholder="Es. Mattina Esordienti">
        </div>
      </div>
      <div class="grid-2">
        <div class="field" style="margin-bottom:8px;">
          <label>Ora inizio</label>
          <input type="time" class="js-org-ses-field" data-ses-idx="${idx}" data-field="startTime" value="${escHtml_(ses.startTime || '')}">
        </div>
        <div class="field" style="margin-bottom:8px;">
          <label>Ora fine</label>
          <input type="time" class="js-org-ses-field" data-ses-idx="${idx}" data-field="endTime" value="${escHtml_(ses.endTime || '')}">
        </div>
      </div>
      <div class="grid-2">
        <div class="field" style="margin-bottom:${isGara ? '8px' : '0'};">
          <label>Classi d'età</label>
          <select class="js-org-ses-add-chip" data-ses-idx="${idx}" data-chip-type="ageClasses">
            <option value="">+ Classe d'età...</option>
            ${ORG_SESSION_CLASSI_ETA_.map((c) => `<option value="${escHtml_(c)}">${escHtml_(c)}</option>`).join('')}
          </select>
          <div class="org-cat-chips-wrap">
            ${(ses.ageClasses || []).map((c) => `
              <span class="org-cat-chip">
                <span>${escHtml_(c)}</span>
                <button type="button" class="org-cat-chip-remove js-org-ses-del-chip" data-ses-idx="${idx}" data-chip-type="ageClasses" data-val="${escHtml_(c)}" aria-label="Rimuovi ${escHtml_(c)}">×</button>
              </span>
            `).join('')}
          </div>
        </div>
        <div class="field" style="margin-bottom:${isGara ? '8px' : '0'};">
          <label>Cinture ammesse</label>
          <select class="js-org-ses-add-chip" data-ses-idx="${idx}" data-chip-type="belts">
            <option value="">+ Cintura...</option>
            ${ORG_SESSION_CINTURE_.map((c) => `<option value="${escHtml_(c)}">${escHtml_(c)}</option>`).join('')}
          </select>
          <div class="org-cat-chips-wrap">
            ${(ses.belts || []).map((c) => `
              <span class="org-cat-chip">
                <span>${escHtml_(c)}</span>
                <button type="button" class="org-cat-chip-remove js-org-ses-del-chip" data-ses-idx="${idx}" data-chip-type="belts" data-val="${escHtml_(c)}" aria-label="Rimuovi ${escHtml_(c)}">×</button>
              </span>
            `).join('')}
          </div>
        </div>
      </div>
      ${isGara ? `
        <div class="field" style="margin-bottom:0;">
          <label>Categorie di peso (opzionale)</label>
          <select class="js-org-ses-add-chip" data-ses-idx="${idx}" data-chip-type="weightClasses">
            <option value="">+ Categoria peso...</option>
            ${weightOpts.map((w) => `<option value="${escHtml_(w)}">${escHtml_(w)}</option>`).join('')}
          </select>
          <div class="org-cat-chips-wrap">
            ${(ses.weightClasses || []).map((w) => `
              <span class="org-cat-chip">
                <span>${escHtml_(w)}</span>
                <button type="button" class="org-cat-chip-remove js-org-ses-del-chip" data-ses-idx="${idx}" data-chip-type="weightClasses" data-val="${escHtml_(w)}" aria-label="Rimuovi ${escHtml_(w)}">×</button>
              </span>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
  }).join('');
  renderOrgDupDayBar_();
}

function serializeOrgEventSchedule_(isGara) {
  return _orgEventSessions
    .filter((s) => s && (s.date || s.startTime || s.endTime || s.label || (s.ageClasses && s.ageClasses.length) || (s.belts && s.belts.length) || (isGara && s.weightClasses && s.weightClasses.length)))
    .map((s) => {
      const slot = {
        id: s.id,
        date: s.date || '',
        startTime: s.startTime || '',
        endTime: s.endTime || '',
        label: s.label || '',
        ageClasses: Array.isArray(s.ageClasses) ? s.ageClasses.slice() : [],
        belts: Array.isArray(s.belts) ? s.belts.slice() : []
      };
      if (isGara) {
        slot.weightClasses = Array.isArray(s.weightClasses) ? s.weightClasses.slice() : [];
      }
      return slot;
    });
}

function serializeOrgEventSessions_() {
  return serializeOrgEventSchedule_(false).map((s) => ({
    id: s.id,
    data: s.date,
    oraInizio: s.startTime,
    oraFine: s.endTime,
    etichetta: s.label,
    classiEta: s.ageClasses.slice(),
    cinture: s.belts.slice()
  }));
}

const ORG_CATEGORIE_AMMESSE_BASE_ = [
  'Maschile (M)',
  'Femminile (F)'
];

function parseCategorieAmmesseOrg_(raw) {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map((x) => String(x || '').trim()).filter(Boolean)));
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  return Array.from(new Set(str.split(',').map((x) => x.trim()).filter(Boolean)));
}

function getClassiEtaOrgString_() {
  return _orgSelectedClassiEta.join(', ');
}

function getCategorieAmmesseOrgString_() {
  return _orgSelectedCategorie.join(', ');
}

function getCintureOrgString_() {
  return _orgSelectedCinture.join(', ');
}

function renderChipsListOrg_(wrapId, list, removeClass) {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  wrap.innerHTML = list
    .map((item) => `
      <span class="org-cat-chip">
        <span>${escHtml_(item)}</span>
        <button type="button" class="org-cat-chip-remove ${removeClass}" data-val="${escHtml_(item)}" aria-label="Rimuovi ${escHtml_(item)}" title="Rimuovi">×</button>
      </span>
    `)
    .join('');
}

function renderClassiEtaChipsOrg_() {
  renderChipsListOrg_('orgEvClasseEtaChips', _orgSelectedClassiEta, 'js-org-classe-remove');
}

function renderCategorieAmmesseChipsOrg_() {
  renderChipsListOrg_('orgEvCategorieChips', _orgSelectedCategorie, 'js-org-cat-remove');
}

function renderCintureChipsOrg_() {
  renderChipsListOrg_('orgEvCintureChips', _orgSelectedCinture, 'js-org-cintura-remove');
}

function aggiungiValoreUnicoOrg_(list, valore) {
  const val = String(valore || '').trim();
  if (!val || list.includes(val)) return false;
  list.push(val);
  return true;
}

function aggiungiClasseEtaOrg_(valore) {
  if (aggiungiValoreUnicoOrg_(_orgSelectedClassiEta, valore)) {
    renderClassiEtaChipsOrg_();
  }
}

function rimuoviClasseEtaOrg_(valore) {
  const val = String(valore || '').trim();
  _orgSelectedClassiEta = _orgSelectedClassiEta.filter((c) => c !== val);
  renderClassiEtaChipsOrg_();
}

function aggiungiCategoriaAmmessaOrg_(valore) {
  if (aggiungiValoreUnicoOrg_(_orgSelectedCategorie, valore)) {
    renderCategorieAmmesseChipsOrg_();
  }
}

function rimuoviCategoriaAmmessaOrg_(valore) {
  const val = String(valore || '').trim();
  _orgSelectedCategorie = _orgSelectedCategorie.filter((c) => c !== val);
  renderCategorieAmmesseChipsOrg_();
}

function aggiungiCinturaOrg_(valore) {
  if (aggiungiValoreUnicoOrg_(_orgSelectedCinture, valore)) {
    renderCintureChipsOrg_();
  }
}

function rimuoviCinturaOrg_(valore) {
  const val = String(valore || '').trim();
  _orgSelectedCinture = _orgSelectedCinture.filter((c) => c !== val);
  renderCintureChipsOrg_();
}

function impostaSelectValoreOrg_(selectId, valore) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const val = String(valore || '').trim();
  if (!val) {
    sel.value = '';
    return;
  }
  const hasOpt = Array.from(sel.options).some((o) => o.value === val);
  if (!hasOpt) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = val;
    sel.appendChild(opt);
  }
  sel.value = val;
}

function popolaCategorieAmmesseOrg_(classeEta, selectedVal) {
  const sel = document.getElementById('orgEvCategorie');
  if (!sel) return;
  const cls = String(classeEta || '').trim();

  sel.innerHTML = '<option value="">+ Aggiungi categoria ammessa...</option>';
  ORG_CATEGORIE_AMMESSE_BASE_.forEach((label) => {
    const opt = document.createElement('option');
    opt.value = label;
    opt.textContent = label;
    sel.appendChild(opt);
  });

  const isGara = isEventoGaraOrg_(document.getElementById('orgEvTipo')?.value || 'GARA');
  const hasM = isGara && typeof PESI_JUDO_M !== 'undefined' && Array.isArray(PESI_JUDO_M[cls]);
  const hasF = isGara && typeof PESI_JUDO_F !== 'undefined' && Array.isArray(PESI_JUDO_F[cls]);
  if (cls && (hasM || hasF)) {
    const grp = document.createElement('optgroup');
    grp.label = `Categorie peso · ${cls}`;
    if (hasM) {
      PESI_JUDO_M[cls].forEach((p) => {
        const val = `${cls} M · ${p}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        grp.appendChild(opt);
      });
    }
    if (hasF) {
      PESI_JUDO_F[cls].forEach((p) => {
        const val = `${cls} F · ${p}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        grp.appendChild(opt);
      });
    }
    sel.appendChild(grp);
  }

  if (selectedVal !== undefined) {
    _orgSelectedCategorie = parseCategorieAmmesseOrg_(selectedVal);
  }
  sel.value = '';
  renderCategorieAmmesseChipsOrg_();
}

function isEventoGaraOrg_(evOrTipo) {
  return Boolean(getEventTypePresetOrg_(evOrTipo).requiresWeight);
}

function getLabelInizioEventoOrg_(tipo) {
  return getEventTypePresetOrg_(tipo).startLabel || 'Inizio evento';
}

function buildProgrammaOrariStringOrg_(oraAccredito, oraPeso, oraInizio, tipo, oraFineAccredito, noteOrari) {
  const parts = [];
  if (oraAccredito && oraFineAccredito) {
    parts.push(`Accredito ${oraAccredito}–${oraFineAccredito}`);
  } else if (oraAccredito) {
    parts.push(`Accredito ${oraAccredito}`);
  } else if (oraFineAccredito) {
    parts.push(`Chiusura accredito ${oraFineAccredito}`);
  }
  if (oraPeso && isEventoGaraOrg_(tipo)) parts.push(`Peso ${oraPeso}`);
  if (oraInizio) parts.push(`${getLabelInizioEventoOrg_(tipo)} ${oraInizio}`);
  if (noteOrari) parts.push(String(noteOrari).trim());
  return parts.join(' · ');
}

function validaOrariEScadenzeEventoOrg_(dati) {
  if (!dati) return '';
  const { tipo, data, dataFine, scadenzaIscrizioni, scadenzaOra, oraAccredito, oraFineAccredito, oraPeso, oraInizio } = dati;
  const effOraPeso = isEventoGaraOrg_(tipo) ? oraPeso : '';

  if (data && dataFine && dataFine < data) {
    return 'La data di fine evento non può precedere la data di inizio.';
  }
  if (oraAccredito && oraFineAccredito && oraFineAccredito < oraAccredito) {
    return 'La chiusura accredito non può precedere l\'apertura accredito.';
  }
  if (oraAccredito && effOraPeso && effOraPeso < oraAccredito) {
    return 'L\'orario del Peso non può precedere l\'apertura accredito.';
  }
  if (effOraPeso && oraInizio && oraInizio < effOraPeso) {
    return 'L\'orario di Inizio non può precedere l\'orario del Peso.';
  }
  if (oraFineAccredito && oraInizio && oraInizio < oraFineAccredito) {
    return 'L\'orario di Inizio non può precedere la chiusura accredito.';
  }
  if (oraAccredito && !effOraPeso && !oraFineAccredito && oraInizio && oraInizio < oraAccredito) {
    return 'L\'orario di Inizio non può precedere l\'apertura accredito.';
  }
  if (scadenzaIscrizioni && data && scadenzaIscrizioni > data) {
    return 'La scadenza iscrizioni non può essere successiva alla data dell\'evento.';
  }
  if (scadenzaIscrizioni && data && scadenzaIscrizioni === data && scadenzaOra) {
    const limiteEventoOra = oraInizio || effOraPeso || oraFineAccredito || oraAccredito;
    if (limiteEventoOra && scadenzaOra > limiteEventoOra) {
      return 'L\'ora di scadenza iscrizioni non può superare l\'orario di inizio evento.';
    }
  }
  return '';
}

function aggiornaAvvisoValidazioneEventoOrg_() {
  const warnEl = document.getElementById('orgEvScheduleWarn');
  if (!warnEl) return '';
  const msg = validaOrariEScadenzeEventoOrg_({
    tipo: document.getElementById('orgEvTipo')?.value || 'GARA',
    data: document.getElementById('orgEvData')?.value || '',
    dataFine: document.getElementById('orgEvDataFine')?.value || '',
    scadenzaIscrizioni: document.getElementById('orgEvScadIscr')?.value || '',
    scadenzaOra: document.getElementById('orgEvScadOra')?.value || '',
    oraAccredito: document.getElementById('orgEvOraAccredito')?.value || '',
    oraFineAccredito: document.getElementById('orgEvOraFineAccredito')?.value || '',
    oraPeso: document.getElementById('orgEvOraPeso')?.value || '',
    oraInizio: document.getElementById('orgEvOraInizio')?.value || ''
  });
  if (msg) {
    warnEl.textContent = '⚠️ ' + msg;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.textContent = '';
    warnEl.classList.add('hidden');
  }
  return msg;
}

function estraiOrariDaProgrammaLegacyOrg_(programma) {
  const txt = String(programma || '');
  const findTime = (regex) => {
    const m = txt.match(regex);
    return m ? m[1] : '';
  };
  return {
    oraAccredito: findTime(/accredito[^\d]{0,12}(\d{2}:\d{2})/i),
    oraPeso: findTime(/peso[^\d]{0,12}(\d{2}:\d{2})/i),
    oraInizio: findTime(/inizio[^\d]{0,20}(\d{2}:\d{2})/i)
  };
}

function formatDataItOrg_(isoDate) {
  const s = String(isoDate || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}

function addDaysIsoOrg_(isoDate, deltaDays) {
  const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
}

function aggiornaScadenzaDaRegolaOrg_(fromManualInput, argTipo) {
  const tipoEvento = (argTipo || document.getElementById('orgEvTipo')?.value || 'gara').toString().toLowerCase();
  const regolaEl = document.getElementById('orgEvScadRegola');
  const scadDataEl = document.getElementById('orgEvScadIscr');
  const scadOraEl = document.getElementById('orgEvScadOra');
  const previewEl = document.getElementById('orgEvScadPreview');
  if (!regolaEl || !scadDataEl || !scadOraEl) return;

  if (fromManualInput) {
    regolaEl.value = 'MANUALE';
  }

  const regola = regolaEl.value || 'MANUALE';
  const evData = document.getElementById('orgEvData')?.value || '';
  const oraAcc = document.getElementById('orgEvOraAccredito')?.value || '';
  const oraPeso = isEventoGaraOrg_(tipoEvento) ? (document.getElementById('orgEvOraPeso')?.value || '') : '';
  const oraInizio = document.getElementById('orgEvOraInizio')?.value || '';

  if (regola !== 'MANUALE' && evData) {
    if (regola === 'GIORNO_PRIMA_20') {
      scadDataEl.value = addDaysIsoOrg_(evData, -1);
      scadOraEl.value = '20:00';
    } else if (regola === '48H_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -2);
      scadOraEl.value = oraAcc || oraInizio || '20:00';
    } else if (regola === '72H_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -3);
      scadOraEl.value = oraAcc || oraInizio || '20:00';
    } else if (regola === '7G_PRIMA') {
      scadDataEl.value = addDaysIsoOrg_(evData, -7);
      scadOraEl.value = '20:00';
    } else if (regola === 'PRIMA_ACCREDITO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraAcc || '08:30';
    } else if (regola === 'PRIMA_PESO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraPeso || oraAcc || '09:00';
    } else if (regola === 'PRIMA_INIZIO') {
      scadDataEl.value = evData;
      scadOraEl.value = oraInizio || oraPeso || oraAcc || '09:30';
    }
  }

  if (previewEl) {
    const dVal = scadDataEl.value || '';
    const tVal = scadOraEl.value || '';
    if (dVal) {
      const txt = `Chiusura iscrizioni prevista: ${formatDataItOrg_(dVal)}${tVal ? ' alle ' + tVal : ' (fine giornata)'}`;
      previewEl.textContent = txt;
      previewEl.classList.remove('hidden');
    } else if (regola !== 'MANUALE') {
      previewEl.textContent = 'Seleziona la Data inizio evento per calcolare automaticamente la scadenza iscrizioni.';
      previewEl.classList.remove('hidden');
    } else {
      previewEl.textContent = '';
      previewEl.classList.add('hidden');
    }
  }
  aggiornaAvvisoValidazioneEventoOrg_();
}

function getStatoScadenzaIscrizioniOrg_(ev) {
  if (!ev || !ev.scadenzaIscrizioni) {
    return { code: 'NONE', label: 'Scadenza non impostata', cls: 'is-neutral', detail: '' };
  }
  const m = String(ev.scadenzaIscrizioni).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) {
    return { code: 'OPEN', label: 'Scadenza impostata', cls: 'is-open', detail: ev.scadenzaIscrizioni };
  }
  const oraStr = String(ev.scadenzaOra || '').trim();
  const tm = oraStr.match(/^(\d{2}):(\d{2})$/);
  const hh = tm ? parseInt(tm[1], 10) : 23;
  const min = tm ? parseInt(tm[2], 10) : 59;
  const deadline = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), hh, min, 59);
  const now = new Date();
  const diffMs = deadline.getTime() - now.getTime();
  const dateLabel = `${formatDataItOrg_(ev.scadenzaIscrizioni)}${oraStr ? ' · ' + oraStr : ''}`;

  if (diffMs < 0) {
    return { code: 'CLOSED', label: 'Iscrizioni chiuse', cls: 'is-closed', detail: `Scadute il ${dateLabel}` };
  }
  if (diffMs <= 48 * 60 * 60 * 1000) {
    return { code: 'SOON', label: 'In scadenza', cls: 'is-soon', detail: `Chiudono il ${dateLabel}` };
  }
  return { code: 'OPEN', label: 'Iscrizioni aperte', cls: 'is-open', detail: `Fino al ${dateLabel}` };
}

function resetFormEventoOrg_() {
  _editingOrgEventId = '';
  _orgChecklistTouched = false;
  const tipoEl = document.getElementById('orgEvTipo');
  if (tipoEl) tipoEl.value = 'gara';
  ['orgEvTitolo', 'orgEvData', 'orgEvDataFine', 'orgEvScadIscr', 'orgEvScadOra', 'orgEvCitta', 'orgEvLuogo', 'orgEvQuota', 'orgEvOraAccredito', 'orgEvOraFineAccredito', 'orgEvOraPeso', 'orgEvOraInizio', 'orgEvNoteOrari', 'orgEvProgramma', 'orgEvContatti', 'orgEvNote']
    .forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  const limEl = document.getElementById('orgEvLimiteModifiche');
  if (limEl) limEl.value = '3';
  const regolaEl = document.getElementById('orgEvScadRegola');
  if (regolaEl) regolaEl.value = 'MANUALE';
  _orgSelectedClassiEta = [];
  _orgSelectedCinture = [];
  _orgEventSessions = [];
  const schedToggle = document.getElementById('orgEvScheduleToggle');
  if (schedToggle) schedToggle.checked = false;
  const dupTarget = document.getElementById('orgEvDupTargetDate');
  if (dupTarget) dupTarget.value = '';
  renderClassiEtaChipsOrg_();
  renderCintureChipsOrg_();
  renderOrgEventSessions_();
  const selCls = document.getElementById('orgEvClasseEta');
  if (selCls) selCls.value = '';
  const selCin = document.getElementById('orgEvCinture');
  if (selCin) selCin.value = '';
  popolaCategorieAmmesseOrg_('', '');
  const titleEl = document.querySelector('#orgCreaGaraCard .card-title');
  if (titleEl) titleEl.textContent = 'Registra Nuovo Evento';
  const btn = document.getElementById('btnOrgCreaEvento');
  if (btn) {
    btn.textContent = 'Registra e Pubblica Evento';
    btn.dataset.origText = 'Registra e Pubblica Evento';
  }
  onCambioTipoEventoOrg();
  aggiornaScadenzaDaRegolaOrg_(false);
}

function apriModificaEventoOrg_(eventId) {
  const gare = APP_STATE.organizzatore.gare || [];
  const ev = gare.find((g) => String(g.id || '') === String(eventId || '') || String(g.codice || '') === String(eventId || '')) || getSelectedOrgEvent_();
  if (!ev) return;

  _editingOrgEventId = ev.id;
  const card = document.getElementById('orgCreaGaraCard');
  if (!card) return;

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v !== undefined && v !== null ? v : '';
  };

  const preset = getEventTypePresetOrg_(ev.tipo || 'gara');
  setVal('orgEvTipo', preset.key);
  _orgEventChecklist = Array.isArray(ev.checklist) && ev.checklist.length
    ? ev.checklist.slice()
    : (Array.isArray(preset.checklistDefaults) ? preset.checklistDefaults.slice() : []);
  _orgChecklistTouched = Array.isArray(ev.checklist) && ev.checklist.length > 0;
  renderOrgChecklistEditor_();
  setVal('orgEvQuota', ev.quota || '');
  setVal('orgEvTitolo', ev.titolo || '');
  setVal('orgEvData', ev.data || '');
  setVal('orgEvDataFine', ev.dataFine || '');
  setVal('orgEvScadRegola', ev.scadenzaRegola || 'MANUALE');
  setVal('orgEvScadIscr', ev.scadenzaIscrizioni || '');
  setVal('orgEvScadOra', ev.scadenzaOra || '');
  setVal('orgEvLimiteModifiche', ev.limiteModifiche !== undefined && ev.limiteModifiche !== null ? String(ev.limiteModifiche) : '3');
  setVal('orgEvCitta', ev.citta || '');
  setVal('orgEvLuogo', ev.impianto || (!ev.citta ? (ev.luogo || '') : ''));
  _orgSelectedClassiEta = parseCategorieAmmesseOrg_(ev.classeEta || '');
  _orgSelectedCinture = parseCategorieAmmesseOrg_(ev.cinture || '');
  const rawSchedule = Array.isArray(ev.schedule) && ev.schedule.length ? ev.schedule : (ev.sessions || []);
  _orgEventSessions = normalizeOrgSessions_(rawSchedule);
  const schedToggle = document.getElementById('orgEvScheduleToggle');
  if (schedToggle) {
    schedToggle.checked = isScheduleDefaultForTipo_(preset.key) || _orgEventSessions.length > 0;
  }
  renderClassiEtaChipsOrg_();
  renderCintureChipsOrg_();
  renderOrgEventSessions_();
  const selCls = document.getElementById('orgEvClasseEta');
  if (selCls) selCls.value = '';
  const selCin = document.getElementById('orgEvCinture');
  if (selCin) selCin.value = '';
  const lastCls = _orgSelectedClassiEta.length ? _orgSelectedClassiEta[_orgSelectedClassiEta.length - 1] : '';
  popolaCategorieAmmesseOrg_(lastCls, ev.categorie || '', true);
  const legacyTimes = estraiOrariDaProgrammaLegacyOrg_(ev.programma);
  setVal('orgEvOraAccredito', ev.oraAccredito || legacyTimes.oraAccredito || '');
  setVal('orgEvOraFineAccredito', ev.oraFineAccredito || '');
  setVal('orgEvOraPeso', ev.oraPeso || legacyTimes.oraPeso || '');
  setVal('orgEvOraInizio', ev.oraInizio || legacyTimes.oraInizio || '');
  setVal('orgEvNoteOrari', ev.noteOrari || '');
  setVal('orgEvProgramma', ev.programma || '');
  setVal('orgEvContatti', ev.contatti || '');
  setVal('orgEvNote', ev.note || '');

  const titleEl = document.querySelector('#orgCreaGaraCard .card-title');
  if (titleEl) titleEl.textContent = 'Modifica Evento';
  const btn = document.getElementById('btnOrgCreaEvento');
  if (btn) {
    btn.textContent = 'Salva Modifiche Evento';
    btn.dataset.origText = 'Salva Modifiche Evento';
  }
  onCambioTipoEventoOrg();
  aggiornaScadenzaDaRegolaOrg_(false);
  toggleCreaGaraBox(true);
}

function loadEventiExtraMeta_() {
  try {
    const raw = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_(ORG_EVENTI_META_KEY_)
      : localStorage.getItem(ORG_EVENTI_META_KEY_);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      try { spQuarantineCorruptedStorage_(ORG_EVENTI_META_KEY_, localStorage.getItem(ORG_EVENTI_META_KEY_)); } catch (_) {}
    }
    return {};
  }
}

function saveEventoExtraMeta_(eventId, meta) {
  if (!eventId || !meta) return;
  try {
    const all = loadEventiExtraMeta_();
    all[eventId] = meta;
    const serialized = JSON.stringify(all);
    if (typeof spSafeSetStorage_ === 'function') {
      spSafeSetStorage_(ORG_EVENTI_META_KEY_, serialized);
    } else {
      localStorage.setItem(ORG_EVENTI_META_KEY_, serialized);
    }
    if (typeof spRecordAutoSnapshot_ === 'function') {
      spRecordAutoSnapshot_('Aggiornamento metadati evento');
    }
  } catch (e) {}
}

function hydrateEventiWithExtraMeta_(list) {
  if (!Array.isArray(list)) return [];
  const metaMap = loadEventiExtraMeta_();
  return list.map((ev) => {
    if (!ev || !ev.id) return ev;
    const extra = metaMap[ev.id];
    return extra ? Object.assign({}, ev, extra) : ev;
  });
}

function saveOrgSession_(profile) {
  try {
    if (!profile || !profile.email) return;
    localStorage.setItem(ORG_SESSION_KEY_, JSON.stringify({
      email: String(profile.email).trim().toLowerCase(),
      nome: profile.nome || '',
      citta: profile.citta || ''
    }));
  } catch (e) {}
}

function loadOrgSession_() {
  try {
    const raw = localStorage.getItem(ORG_SESSION_KEY_);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && parsed.email ? parsed : null;
  } catch (e) {
    return null;
  }
}

function clearOrgSession_() {
  try {
    localStorage.removeItem(ORG_SESSION_KEY_);
  } catch (e) {}
}

function getOrgInitials_(nome, email) {
  const src = String(nome || email || 'OR').trim();
  const parts = src.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return src.slice(0, 2).toUpperCase() || 'OR';
}

function mostraVistaAuthOrganizzatore_(mode) {
  const isRegister = mode === 'register';
  const loginBox = document.getElementById('orgLoginFormBox');
  const regForm = document.getElementById('orgRegisterForm');
  const createCard = document.getElementById('orgCreaGaraCard');

  if (loginBox) loginBox.classList.toggle('hidden', isRegister);
  if (regForm) {
    regForm.classList.toggle('hidden', !isRegister);
    if (isRegister) {
      document.getElementById('orgRegNome')?.focus();
    }
  }
  if (!APP_STATE.organizzatore.loggedIn && createCard) {
    createCard.classList.add('hidden');
  }
}

function mostraConfermaEventoCreato_(ev) {
  const confirmBox = document.getElementById('orgEventoCreatoConfirm');
  const summaryEl = document.getElementById('orgEventoCreatoSummary');
  const formBody = document.getElementById('orgCreaEventoFormBody');
  if (!confirmBox) return;

  if (!ev) {
    confirmBox.classList.add('hidden');
    if (formBody) formBody.classList.remove('hidden');
    return;
  }

  _lastCreatedOrgEventId = ev.id || '';
  if (summaryEl) {
    const progTxt = buildProgrammaOrariStringOrg_(ev.oraAccredito, ev.oraPeso, ev.oraInizio, ev.tipo, ev.oraFineAccredito, ev.noteOrari) || ev.programma || '';
    const scadTxt = ev.scadenzaIscrizioni
      ? `Scadenza iscrizioni: ${formatDataItOrg_(ev.scadenzaIscrizioni)}${ev.scadenzaOra ? ' · ' + ev.scadenzaOra : ''}`
      : '';
    const parts = [
      ev.titolo || '',
      ev.tipo || '',
      ev.data || '',
      ev.luogo || '',
      ev.classeEta ? `Classe: ${ev.classeEta}` : '',
      ev.categorie ? `Categorie: ${ev.categorie}` : '',
      progTxt ? `Orari: ${progTxt}` : '',
      scadTxt
    ].filter(Boolean);
    summaryEl.textContent = parts.join(' · ');
  }
  confirmBox.classList.remove('hidden');
  if (formBody) formBody.classList.add('hidden');
}

function apriGestioneEventoCreato_() {
  if (_lastCreatedOrgEventId) {
    APP_STATE.organizzatore.selectedEventId = _lastCreatedOrgEventId;
  }
  document.getElementById('org-auth-box')?.classList.add('hidden');
  document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
  document.getElementById('org-dashboard')?.classList.remove('hidden');
  mostraConfermaEventoCreato_(null);

  ricaricaDatiOrganizzatore().then(() => {
    document.getElementById('org-dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function toggleCreaGaraBox(forceShow) {
  const card = document.getElementById('orgCreaGaraCard');
  if (!card) return;
  if (!APP_STATE.organizzatore.loggedIn) {
    showGlobalMsg('Accedi o registra prima il tuo profilo organizzatore per creare un evento.', 'warn');
    mostraVistaAuthOrganizzatore_('login');
    return;
  }
  const isCurrentlyOpen = typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === card;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : !isCurrentlyOpen;
  if (shouldShow) {
    mostraConfermaEventoCreato_(null);
    if (typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(card, _editingOrgEventId ? 'Modifica evento' : 'Registra nuovo evento', {
        onClose: () => { _editingOrgEventId = ''; }
      });
    } else {
      card.classList.remove('hidden');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } else {
    if (isCurrentlyOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    card.classList.add('hidden');
    _editingOrgEventId = '';
  }
}

function onCambioTipoEventoOrg() {
  const tipo = document.getElementById('orgEvTipo')?.value || 'gara';
  const preset = getEventTypePresetOrg_(tipo);
  const isGara = Boolean(preset.requiresWeight);
  const lblInizio = document.getElementById('lblOrgEvOraInizio');
  if (lblInizio) {
    lblInizio.textContent = preset.startLabel || 'Inizio evento';
  }
  const oraPesoField = document.getElementById('orgEvOraPeso')?.closest('.field');
  if (oraPesoField) {
    oraPesoField.classList.toggle('hidden', !isGara);
  }
  const isScheduleDefault = isScheduleDefaultForTipo_(preset.key);
  const toggleWrap = document.getElementById('orgEvScheduleToggleWrap');
  const schedToggle = document.getElementById('orgEvScheduleToggle');
  if (toggleWrap) {
    toggleWrap.classList.toggle('hidden', isScheduleDefault);
  }
  const showSchedule = isScheduleDefault || Boolean(schedToggle && schedToggle.checked);
  const sessionsSec = document.getElementById('orgEvSessionsSection');
  if (sessionsSec) {
    sessionsSec.classList.toggle('hidden', !showSchedule);
  }
  const sessionsTitle = document.getElementById('orgEvSessionsTitle');
  if (sessionsTitle) {
    sessionsTitle.textContent = 'Programma giorni / fasce';
  }
  renderOrgEventSessions_();
  const scadRegolaSel = document.getElementById('orgEvScadRegola');
  if (scadRegolaSel) {
    const optPeso = scadRegolaSel.querySelector('option[value="PRIMA_PESO"]');
    if (optPeso) {
      optPeso.disabled = !isGara;
      optPeso.classList.toggle('hidden', !isGara);
    }
    if (!isGara && scadRegolaSel.value === 'PRIMA_PESO') {
      scadRegolaSel.value = 'MANUALE';
    }
  }
  const lastCls = _orgSelectedClassiEta.length ? _orgSelectedClassiEta[_orgSelectedClassiEta.length - 1] : '';
  popolaCategorieAmmesseOrg_(lastCls);
  syncOrgChecklistFromPreset_(false);
  const sub = document.querySelector('#orgCreaGaraCard .card-sub');
  if (sub) {
    sub.textContent = preset.description || 'Compila i dettagli dell\'evento: verrà collegato al tuo profilo organizzatore.';
  }
}

const SPORTPASS_EXPORT_TEMPLATES_KEY = 'sportpass_export_templates';

let _orgCustomTplState = {
  selectedId: '',
  name: '',
  fileType: 'xlsx',
  headers: [],
  mapping: []
};

function loadOrgExportTemplates_() {
  try {
    const raw = localStorage.getItem(SPORTPASS_EXPORT_TEMPLATES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((t) => t && t.id && Array.isArray(t.headers)) : [];
  } catch (e) {
    return [];
  }
}

function saveOrgExportTemplates_(list) {
  try {
    localStorage.setItem(SPORTPASS_EXPORT_TEMPLATES_KEY, JSON.stringify(list || []));
  } catch (e) {
    showGlobalMsg('Impossibile salvare i modelli in memoria locale.', 'warn');
  }
}

function autoMatchOrgCustomHeader_(headerLabel) {
  const allowedKeys = ORG_EXPORT_FIELD_OPTIONS_.map((f) => f.key);
  let matched = typeof autoMatchHeaderToFieldKey_ === 'function'
    ? autoMatchHeaderToFieldKey_(headerLabel, allowedKeys)
    : '';
  if (!matched) {
    const norm = String(headerLabel || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/\b(note|nota|osservazioni|variazioni)\b/.test(norm)) matched = 'note';
  }
  return matched || '';
}

function renderOrgCustomTplList_() {
  const listEl = document.getElementById('orgCustomTplList');
  if (!listEl) return;
  const templates = loadOrgExportTemplates_();
  if (!templates.length) {
    listEl.innerHTML = '<div class="org-ctpl-empty">Nessun modello salvato. Carica un file .xlsx o .csv per iniziare.</div>';
    return;
  }
  listEl.innerHTML = templates.map((tpl) => {
    const isSel = tpl.id === _orgCustomTplState.selectedId;
    const count = Array.isArray(tpl.headers) ? tpl.headers.length : 0;
    const fType = String(tpl.fileType || 'xlsx').toUpperCase();
    return `
      <div class="org-ctpl-item ${isSel ? 'is-selected' : ''}" data-tpl-id="${escHtml_(tpl.id)}">
        <button type="button" class="org-ctpl-item-btn js-org-ctpl-select" data-tpl-id="${escHtml_(tpl.id)}">
          <span class="org-ctpl-item-name">${escHtml_(tpl.name || 'Modello')}</span>
          <span class="org-ctpl-item-meta">${escHtml_(fType)} · ${count} col</span>
        </button>
        <button type="button" class="org-ctpl-del-btn js-org-ctpl-del" data-tpl-id="${escHtml_(tpl.id)}" aria-label="Elimina ${escHtml_(tpl.name || 'modello')}" title="Elimina">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
        </button>
      </div>
    `;
  }).join('');
}

function renderOrgCustomTplMapping_() {
  const boxEl = document.getElementById('orgCustomTplMappingBox');
  const listEl = document.getElementById('orgCustomTplMappingList');
  const countEl = document.getElementById('orgCustomTplMatchCount');
  const infoEl = document.getElementById('orgCustomTplFileInfo');
  const btnExpF = document.getElementById('btnOrgCustomExpFiltered');
  const btnExpA = document.getElementById('btnOrgCustomExpAll');
  if (!boxEl || !listEl) return;

  const headers = _orgCustomTplState.headers || [];
  const hasHeaders = headers.length > 0;
  boxEl.classList.toggle('hidden', !hasHeaders);
  if (btnExpF) btnExpF.disabled = !hasHeaders;
  if (btnExpA) btnExpA.disabled = !hasHeaders;

  if (!hasHeaders) {
    listEl.innerHTML = '';
    if (countEl) countEl.textContent = '';
    if (infoEl) infoEl.textContent = '';
    return;
  }

  const matchedCount = _orgCustomTplState.mapping.filter(Boolean).length;
  if (countEl) countEl.textContent = `${matchedCount}/${headers.length} abbinate`;
  if (infoEl) infoEl.textContent = `${String(_orgCustomTplState.fileType || 'xlsx').toUpperCase()} · ${headers.length} col`;

  listEl.innerHTML = headers.map((hdr, idx) => {
    const curKey = _orgCustomTplState.mapping[idx] || '';
    return `
      <div class="org-ctpl-map-row">
        <span class="org-ctpl-map-hdr" title="${escHtml_(hdr)}">${escHtml_(hdr)}</span>
        <select class="export-tpl-map-select js-org-ctpl-map ${!curKey ? 'is-unmatched' : ''}" data-idx="${idx}" aria-label="Campo per ${escHtml_(hdr)}">
          <option value="" ${!curKey ? 'selected' : ''}>— Lascia vuoto —</option>
          ${ORG_EXPORT_FIELD_OPTIONS_.map((f) =>
            `<option value="${escHtml_(f.key)}" ${curKey === f.key ? 'selected' : ''}>${escHtml_(f.label)}</option>`
          ).join('')}
        </select>
      </div>
    `;
  }).join('');
}

function selectOrgCustomTpl_(tplId) {
  const tpl = loadOrgExportTemplates_().find((t) => t.id === tplId);
  if (!tpl) return;
  _orgCustomTplState = {
    selectedId: tpl.id,
    name: tpl.name || '',
    fileType: tpl.fileType === 'csv' ? 'csv' : 'xlsx',
    headers: Array.isArray(tpl.headers) ? tpl.headers.slice() : [],
    mapping: Array.isArray(tpl.mapping)
      ? tpl.mapping.slice()
      : (tpl.headers || []).map((h) => autoMatchOrgCustomHeader_(h))
  };
  const nameInput = document.getElementById('orgCustomTplName');
  if (nameInput) nameInput.value = _orgCustomTplState.name;
  renderOrgCustomTplList_();
  renderOrgCustomTplMapping_();
}

function deleteOrgCustomTpl_(tplId) {
  const next = loadOrgExportTemplates_().filter((t) => t.id !== tplId);
  saveOrgExportTemplates_(next);
  if (_orgCustomTplState.selectedId === tplId) {
    _orgCustomTplState.selectedId = '';
  }
  renderOrgCustomTplList_();
  showToast('Modello eliminato.');
}

async function handleOrgCustomTplFile_(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;
  try {
    if (typeof parseSpreadsheetHeadersFromFile_ !== 'function') {
      throw new Error('Modulo lettura modelli non disponibile.');
    }
    const headers = await parseSpreadsheetHeadersFromFile_(file);
    const nameLower = String(file.name || '').toLowerCase();
    const fileType = nameLower.endsWith('.csv') ? 'csv' : 'xlsx';
    const baseName = String(file.name || '').replace(/\.[^.]+$/, '').trim();

    _orgCustomTplState.selectedId = '';
    _orgCustomTplState.fileType = fileType;
    _orgCustomTplState.headers = headers;
    _orgCustomTplState.mapping = headers.map((h) => autoMatchOrgCustomHeader_(h));

    const nameInput = document.getElementById('orgCustomTplName');
    if (nameInput && !nameInput.value.trim() && baseName) {
      nameInput.value = baseName;
      _orgCustomTplState.name = baseName;
    }

    renderOrgCustomTplList_();
    renderOrgCustomTplMapping_();
    const matched = _orgCustomTplState.mapping.filter(Boolean).length;
    showToast(`Intestazioni lette: ${matched}/${headers.length} abbinate.`);
  } catch (err) {
    showGlobalMsg(err.message || 'Errore lettura file modello.', 'warn');
  } finally {
    if (inputEl) inputEl.value = '';
  }
}

function saveCurrentOrgCustomTpl_() {
  const headers = _orgCustomTplState.headers || [];
  if (!headers.length) {
    showGlobalMsg('Carica prima un file modello .xlsx o .csv.', 'warn');
    return;
  }
  const nameInput = document.getElementById('orgCustomTplName');
  const name = (nameInput?.value || _orgCustomTplState.name || '').trim();
  if (!name) {
    showGlobalMsg('Inserisci un nome per il modello.', 'warn');
    nameInput?.focus();
    return;
  }

  const list = loadOrgExportTemplates_();
  const sportId = typeof spGetActiveSportId_ === 'function' ? spGetActiveSportId_() : 'judo';
  const existingIdx = _orgCustomTplState.selectedId
    ? list.findIndex((t) => t.id === _orgCustomTplState.selectedId && t.name === name)
    : -1;

  const record = {
    id: existingIdx >= 0 ? list[existingIdx].id : `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    fileType: _orgCustomTplState.fileType === 'csv' ? 'csv' : 'xlsx',
    headers: headers.slice(),
    mapping: _orgCustomTplState.mapping.slice(),
    sportId,
    createdAt: existingIdx >= 0 ? (list[existingIdx].createdAt || new Date().toISOString()) : new Date().toISOString()
  };

  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
  }
  saveOrgExportTemplates_(list);
  _orgCustomTplState.selectedId = record.id;
  _orgCustomTplState.name = record.name;
  renderOrgCustomTplList_();
  showToast('Modello salvato nell\'elenco.');
}

function exportWithOrgCustomTpl_(mode) {
  const headers = _orgCustomTplState.headers || [];
  if (!headers.length) {
    showGlobalMsg('Seleziona o carica prima un modello.', 'warn');
    return;
  }
  const list = mode === 'all' ? getIscrizioniEventoAttivoOrg_() : getFilteredOrgList();
  if (!list.length) {
    showGlobalMsg('Nessun iscritto da esportare.', 'warn');
    return;
  }
  if (typeof downloadSpreadsheetFile_ !== 'function') {
    showGlobalMsg('Modulo esportazione non disponibile. Ricarica la pagina.', 'err');
    return;
  }

  const mapping = _orgCustomTplState.mapping || [];
  const rows = list.map((item) => headers.map((_, idx) => getValoreCampoIscrittoOrg_(item, mapping[idx] || '')));
  const fmt = _orgCustomTplState.fileType === 'csv' ? 'csv' : 'xlsx';
  const rawName = (document.getElementById('orgCustomTplName')?.value || _orgCustomTplState.name || 'modello').trim();
  const slug = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'modello';
  const suffix = mode === 'all' ? 'tutti' : 'filtrati';
  const filename = `sportpass-${slug}-${suffix}.${fmt}`;

  if (downloadSpreadsheetFile_(filename, headers, rows, fmt)) {
    showToast(`Export ${fmt.toUpperCase()} con modello completato!`);
  }
}

function openOrgCustomExportModal_() {
  const modal = document.getElementById('orgCustomExportModal');
  if (!modal) return;
  renderOrgCustomTplList_();
  renderOrgCustomTplMapping_();
  modal.classList.add('open');
}

function closeOrgCustomExportModal_() {
  document.getElementById('orgCustomExportModal')?.classList.remove('open');
}

function bindOrgCustomExportModal_() {
  const modal = document.getElementById('orgCustomExportModal');
  if (!modal || modal.dataset.boundCustomExport) return;
  modal.dataset.boundCustomExport = '1';

  document.getElementById('btnCloseOrgCustomExportModal')?.addEventListener('click', closeOrgCustomExportModal_);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeOrgCustomExportModal_();
  });

  document.getElementById('orgCustomTplName')?.addEventListener('input', (e) => {
    _orgCustomTplState.name = e.target.value;
  });

  document.getElementById('btnOrgCustomTplUpload')?.addEventListener('click', () => {
    document.getElementById('orgCustomTplFileInput')?.click();
  });
  document.getElementById('orgCustomTplFileInput')?.addEventListener('change', (e) => {
    handleOrgCustomTplFile_(e.target);
  });

  document.getElementById('orgCustomTplList')?.addEventListener('click', (e) => {
    const delBtn = e.target.closest('.js-org-ctpl-del');
    if (delBtn) {
      e.stopPropagation();
      deleteOrgCustomTpl_(delBtn.dataset.tplId);
      return;
    }
    const selBtn = e.target.closest('.js-org-ctpl-select');
    if (selBtn) {
      selectOrgCustomTpl_(selBtn.dataset.tplId);
    }
  });

  document.getElementById('orgCustomTplMappingList')?.addEventListener('change', (e) => {
    const sel = e.target.closest('.js-org-ctpl-map');
    if (!sel) return;
    const idx = Number(sel.dataset.idx);
    if (Number.isInteger(idx) && idx >= 0 && idx < _orgCustomTplState.headers.length) {
      _orgCustomTplState.mapping[idx] = sel.value || '';
      sel.classList.toggle('is-unmatched', !sel.value);
      const countEl = document.getElementById('orgCustomTplMatchCount');
      if (countEl) {
        const matched = _orgCustomTplState.mapping.filter(Boolean).length;
        countEl.textContent = `${matched}/${_orgCustomTplState.headers.length} abbinate`;
      }
    }
  });

  document.getElementById('btnOrgCustomTplSave')?.addEventListener('click', saveCurrentOrgCustomTpl_);
  document.getElementById('btnOrgCustomExpFiltered')?.addEventListener('click', () => exportWithOrgCustomTpl_('filtered'));
  document.getElementById('btnOrgCustomExpAll')?.addEventListener('click', () => exportWithOrgCustomTpl_('all'));
}

function logoutOrganizzatore() {
  clearOrgSession_();
  APP_STATE.organizzatore = {
    loggedIn: false,
    email: '',
    profile: null,
    gare: [],
    iscrizioni: [],
    staffEvento: [],
    tecnici: [],
    tecniciByEventCount: {},
    notifiche: [],
    modificheCount: 0,
    limiteModifiche: 3,
    selectedEventId: '',
    colConfigOpen: false,
    subtab: 'iscrizioni',
    giornoGaraFilter: 'TUTTI'
  };
  switchOrgSubtab_('iscrizioni');
  toggleOrgColConfig(false);
  const passInp = document.getElementById('orgLoginPass');
  if (passInp) passInp.value = '';
  document.getElementById('org-auth-box')?.classList.remove('hidden');
  document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
  document.getElementById('org-dashboard')?.classList.add('hidden');
  mostraVistaAuthOrganizzatore_('login');
  showToast('Disconnesso dal Profilo Organizzatore.');
}

function eseguiRegistrazioneOrganizzatore_(event) {
  if (event) event.preventDefault();
  const nome = (document.getElementById('orgRegNome')?.value || '').trim();
  const email = (document.getElementById('orgRegEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('orgRegPass')?.value || '';
  const citta = (document.getElementById('orgRegCitta')?.value || '').trim();

  if (!nome || !email || !password) {
    showGlobalMsg('Compila nome/denominazione, email e password per registrarti.', 'warn');
    return;
  }
  if (password.length < 6) {
    showGlobalMsg('La password deve contenere almeno 6 caratteri.', 'warn');
    return;
  }
  if (typeof spValidateGdprConsents_ === 'function' && !spValidateGdprConsents_('org')) {
    return;
  }

  const btn = document.getElementById('btnOrgRegisterSubmit');
  setBtnBusy(btn, true, 'Registrazione...');

  callServer('apiRegistraOrganizzatore', { nome, email, password, citta })
    .then((res) => {
      const profile = (res && res.organizzatore) || { nome, email, citta };
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = profile.email || email;
      APP_STATE.organizzatore.profile = profile;
      APP_STATE.organizzatore.selectedEventId = '';
      saveOrgSession_(profile);

      const form = document.getElementById('orgRegisterForm');
      if (form) form.reset();

      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
      showGlobalMsg('Profilo Organizzatore creato! Ora puoi registrare e gestire i tuoi eventi.', 'ok');
      showToast('Profilo Organizzatore attivato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore durante la registrazione del profilo organizzatore.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function confermaCreaGaraOrganizzatore() {
  const orgEmail = String(APP_STATE.organizzatore.email || '').trim().toLowerCase();
  if (!APP_STATE.organizzatore.loggedIn || !orgEmail) {
    showGlobalMsg('Accedi al tuo profilo organizzatore prima di registrare un evento.', 'warn');
    return;
  }

  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const titolo = val('orgEvTitolo');
  const tipoRaw = document.getElementById('orgEvTipo')?.value || 'gara';
  const preset = getEventTypePresetOrg_(tipoRaw);
  const tipo = preset.legacyType || preset.key.toUpperCase();
  const data = document.getElementById('orgEvData')?.value || '';
  const dataFine = document.getElementById('orgEvDataFine')?.value || '';
  const scadenzaRegola = document.getElementById('orgEvScadRegola')?.value || 'MANUALE';
  const scadenzaIscrizioni = document.getElementById('orgEvScadIscr')?.value || '';
  const scadenzaOra = document.getElementById('orgEvScadOra')?.value || '';
  const citta = val('orgEvCitta');
  const impianto = val('orgEvLuogo');
  const luogo = [citta, impianto].filter(Boolean).join(' · ');
  const classeEta = getClassiEtaOrgString_();
  const categorie = getCategorieAmmesseOrgString_();
  const cinture = getCintureOrgString_();
  const quota = val('orgEvQuota');
  const oraAccredito = document.getElementById('orgEvOraAccredito')?.value || '';
  const oraFineAccredito = document.getElementById('orgEvOraFineAccredito')?.value || '';
  const oraPeso = isEventoGaraOrg_(tipoEvento) ? (document.getElementById('orgEvOraPeso')?.value || '') : '';
  const oraInizio = document.getElementById('orgEvOraInizio')?.value || '';
  const noteOrari = val('orgEvNoteOrari');
  const rawLim = document.getElementById('orgEvLimiteModifiche')?.value;
  const parsedLim = rawLim !== undefined && rawLim !== '' ? parseInt(rawLim, 10) : 3;
  const limiteModifiche = isNaN(parsedLim) ? 3 : Math.max(0, Math.min(99, parsedLim));
  const programma = buildProgrammaOrariStringOrg_(oraAccredito, oraPeso, oraInizio, tipo, oraFineAccredito, noteOrari);
  const progHidden = document.getElementById('orgEvProgramma');
  if (progHidden) progHidden.value = programma;
  const contatti = val('orgEvContatti');
  const note = val('orgEvNote');

  if (!titolo || !data) {
    showGlobalMsg('Inserisci almeno titolo e data di inizio dell\'evento.', 'warn');
    return;
  }
  const validationErr = validaOrariEScadenzeEventoOrg_({
    tipo,
    data,
    dataFine,
    scadenzaIscrizioni,
    scadenzaOra,
    oraAccredito,
    oraFineAccredito,
    oraPeso,
    oraInizio
  });
  if (validationErr) {
    aggiornaAvvisoValidazioneEventoOrg_();
    showGlobalMsg(validationErr, 'warn');
    return;
  }

  const isGara = isEventoGaraOrg_(tipo);
  const schedToggle = document.getElementById('orgEvScheduleToggle');
  const scheduleActive = isScheduleDefaultForTipo_(preset.key) || Boolean(schedToggle && schedToggle.checked);
  const schedule = scheduleActive ? serializeOrgEventSchedule_(isGara) : [];
  const sessions = scheduleActive ? serializeOrgEventSessions_() : [];
  const checklist = _orgEventChecklist.map((s) => String(s || '').trim()).filter(Boolean);
  const extraMeta = {
    citta,
    impianto,
    dataFine,
    scadenzaIscrizioni,
    scadenzaOra,
    scadenzaRegola,
    limiteModifiche,
    classeEta,
    categorie,
    cinture,
    quota,
    schedule,
    sessions,
    checklist,
    tipoPresetKey: preset.key,
    attendanceModeDefault: preset.attendanceModeDefault,
    oraAccredito,
    oraFineAccredito,
    oraPeso,
    oraInizio,
    noteOrari,
    programma,
    contatti,
    note,
    organizzatoreEmail: orgEmail
  };

  const isEditing = Boolean(_editingOrgEventId);
  const editingId = _editingOrgEventId;
  const btn = document.getElementById('btnOrgCreaEvento');
  setBtnBusy(btn, true, isEditing ? 'Salvataggio...' : 'Pubblicazione...');

  if (isEditing) {
    callServer('apiModificaEventoOrganizzatore', Object.assign({ id: editingId, titolo, tipo, data, luogo, email: orgEmail }, extraMeta))
      .then((res) => {
        saveEventoExtraMeta_(editingId, extraMeta);
        APP_STATE.organizzatore.selectedEventId = editingId;
        resetFormEventoOrg_();
        toggleCreaGaraBox(false);
        applicaDatiOrganizzatore(res);
        if (typeof renderGaraMaestro === 'function') renderGaraMaestro();
        showGlobalMsg('Evento "' + titolo + '" aggiornato!', 'ok');
        showToast('Modifiche evento salvate!');
      })
      .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio modifiche evento.', 'err'))
      .finally(() => setBtnBusy(btn, false));
    return;
  }

  callServer('apiCreaEventoOrganizzatore', Object.assign({ titolo, tipo, data, luogo, email: orgEmail }, extraMeta))
    .then((res) => {
      const created = (res && res.createdEvent) ||
        (res && Array.isArray(res.orgGareList) && res.orgGareList[0]) ||
        (res && Array.isArray(res.gareList) && res.gareList[0]) || {
          id: 'ev-' + Date.now(),
          titolo,
          tipo,
          data,
          luogo,
          organizzatoreEmail: orgEmail
        };
      saveEventoExtraMeta_(created.id, extraMeta);
      const enrichedCreated = Object.assign({}, created, extraMeta);

      resetFormEventoOrg_();

      APP_STATE.organizzatore.selectedEventId = enrichedCreated.id;
      applicaDatiOrganizzatore(res);
      if (typeof renderGaraMaestro === 'function') renderGaraMaestro();

      mostraConfermaEventoCreato_(enrichedCreated);
      showGlobalMsg('Evento "' + titolo + '" registrato e collegato al tuo profilo!', 'ok');
      showToast('Evento pubblicato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore creazione evento.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function eseguiLoginOrganizzatore() {
  const email = (document.getElementById('orgLoginEmail')?.value || '').trim().toLowerCase();
  const password = document.getElementById('orgLoginPass')?.value || '';
  if (!email || !password) {
    showGlobalMsg('Inserisci email e password organizzatore.', 'warn');
    return;
  }

  const btn = document.getElementById('btnOrgLogin');
  setBtnBusy(btn, true, 'Accesso...');

  callServer('apiLoginOrganizzatore', { email, password })
    .then((res) => {
      const profile = (res && res.organizzatore) || { nome: email, email, citta: '' };
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = profile.email || email;
      APP_STATE.organizzatore.profile = profile;
      APP_STATE.organizzatore.selectedEventId = '';
      saveOrgSession_(profile);

      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
      showToast('Accesso al Profilo Organizzatore effettuato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Credenziali organizzatore non valide.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function ricaricaDatiOrganizzatore() {
  return callServer('apiGetDatiOrganizzatore', { email: APP_STATE.organizzatore.email })
    .then((res) => applicaDatiOrganizzatore(res))
    .catch((err) => showGlobalMsg(err.message || 'Errore caricamento dati evento.', 'err'));
}

function filtraEventiPerEmailOrganizzatore_(allEvents, orgEmail) {
  const norm = String(orgEmail || '').trim().toLowerCase();
  if (!Array.isArray(allEvents)) return [];
  if (!norm) return allEvents;
  return allEvents.filter((ev) => {
    const owner = String((ev && ev.organizzatoreEmail) || '').trim().toLowerCase();
    if (owner) return owner === norm;
    return norm === 'eventi@sportpass.it';
  });
}

function applicaDatiOrganizzatore(res) {
  if (!res) return;
  if (res.organizzatore) {
    APP_STATE.organizzatore.profile = res.organizzatore;
    if (res.organizzatore.email) {
      APP_STATE.organizzatore.email = res.organizzatore.email;
    }
  }
  if (Array.isArray(res.gareList)) {
    const hydratedAll = hydrateEventiWithExtraMeta_(res.gareList);
    APP_STATE.gareList = hydratedAll;
    const rawOrgGare = Array.isArray(res.orgGareList)
      ? hydrateEventiWithExtraMeta_(res.orgGareList)
      : filtraEventiPerEmailOrganizzatore_(hydratedAll, APP_STATE.organizzatore.email);
    APP_STATE.organizzatore.gare = rawOrgGare;
  } else if (Array.isArray(res.orgGareList)) {
    APP_STATE.organizzatore.gare = hydrateEventiWithExtraMeta_(res.orgGareList);
  }

  if (Array.isArray(res.societaList)) {
    APP_STATE.societaList = res.societaList;
    popolaSelectSocieta();
  }

  const orgGare = APP_STATE.organizzatore.gare || [];
  const curSel = APP_STATE.organizzatore.selectedEventId || '';
  if (orgGare.length) {
    const exists = curSel && orgGare.some((g) => g.id === curSel);
    if (!exists) {
      APP_STATE.organizzatore.selectedEventId = orgGare[0].id;
    }
  } else {
    APP_STATE.organizzatore.selectedEventId = '';
  }

  APP_STATE.organizzatore.iscrizioni = typeof dedupeIscrizioniList_ === 'function'
    ? dedupeIscrizioniList_(res.iscrizioni || [])
    : (res.iscrizioni || []);
  APP_STATE.organizzatore.staffEvento = Array.isArray(res.staffEventoList) ? res.staffEventoList : [];
  APP_STATE.organizzatore.tecnici = res.tecnici || [];
  APP_STATE.organizzatore.tecniciByEventCount = res.tecniciByEventCount || {};
  APP_STATE.organizzatore.notifiche = res.notifiche || [];
  APP_STATE.organizzatore.modificheCount = res.modificheCount || 0;
  const selEvAfterLoad = getSelectedOrgEvent_();
  if (selEvAfterLoad && typeof selEvAfterLoad.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEvAfterLoad.limiteModifiche;
  } else if (typeof res.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = res.limiteModifiche;
  }

  ensureOrgExtraControls_();
  renderProfiloOrganizzatore_();
  popolaSelectEventiOrganizzatore_();
  const selEv = getSelectedOrgEvent_();
  if (selEv && typeof selEv.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEv.limiteModifiche;
  }

  aggiornaSogliaBannerOrganizzatore();
  popolaFiltriOrganizzatore();
  renderOrgColsOrderList();
  renderOrganizzatore();
  renderStaffEventoOrganizzatore_();
  renderGiornoGaraOrganizzatore_();
  aggiornaSubtabCountsOrganizzatore_();
}

function getSelectedOrgEvent_() {
  const gare = APP_STATE.organizzatore.gare || [];
  const selId = APP_STATE.organizzatore.selectedEventId || '';
  if (!selId) return gare[0] || null;
  return gare.find((g) => g.id === selId) || gare[0] || null;
}

function getIscrizioniEventoAttivoOrg_() {
  const all = APP_STATE.organizzatore.iscrizioni || [];
  const selEv = getSelectedOrgEvent_();
  if (!selEv) return [];
  const filtered = all.filter((item) => item && item.eventoId === selEv.id);
  const deduped = typeof dedupeIscrizioniList_ === 'function' ? dedupeIscrizioniList_(filtered) : filtered;
  return deduped.map((item) => mergeIscrOpsMeta_(selEv.id, item));
}

function renderProfiloOrganizzatore_() {
  const profile = APP_STATE.organizzatore.profile || {
    nome: APP_STATE.organizzatore.email || 'Organizzatore',
    email: APP_STATE.organizzatore.email || '',
    citta: ''
  };
  const gareCount = (APP_STATE.organizzatore.gare || []).length;

  const avatarEl = document.getElementById('orgProfileAvatar');
  const nameEl = document.getElementById('orgProfileName');
  const emailEl = document.getElementById('orgProfileEmail');
  const metaEl = document.getElementById('orgProfileMeta');
  const countEl = document.getElementById('orgProfileEventsCount');

  if (avatarEl) avatarEl.textContent = getOrgInitials_(profile.nome, profile.email);
  if (nameEl) nameEl.textContent = profile.nome || 'Organizzatore';
  if (emailEl) emailEl.textContent = profile.email || '';
  if (metaEl) {
    if (profile.citta) {
      metaEl.textContent = profile.citta;
      metaEl.classList.remove('hidden');
    } else {
      metaEl.textContent = '';
      metaEl.classList.add('hidden');
    }
  }
  if (countEl) {
    countEl.textContent = gareCount === 1 ? '1 evento' : `${gareCount} eventi`;
  }
}

function popolaSelectEventiOrganizzatore_() {
  const sel = document.getElementById('orgEventSelect');
  if (!sel) return;

  const gare = APP_STATE.organizzatore.gare || [];
  const iscrizioni = APP_STATE.organizzatore.iscrizioni || [];
  const selectedId = APP_STATE.organizzatore.selectedEventId || '';

  if (!gare.length) {
    sel.innerHTML = '<option value="">Nessun evento registrato</option>';
    sel.value = '';
    sel.disabled = true;
    return;
  }

  sel.disabled = false;
  sel.innerHTML = gare.map((g) => {
    const countIscr = iscrizioni.filter((i) => i.eventoId === g.id && i.stato !== 'Ritirato').length;
    const parts = [g.titolo || 'Evento senza titolo'];
    if (g.tipo) parts.push(g.tipo);
    if (g.data) parts.push(g.data);
    const label = `${parts.join(' · ')} (${countIscr} iscr.)`;
    return `<option value="${escHtml_(g.id)}">${escHtml_(label)}</option>`;
  }).join('');

  const validSel = selectedId && gare.some((g) => g.id === selectedId) ? selectedId : gare[0].id;
  APP_STATE.organizzatore.selectedEventId = validSel;
  sel.value = validSel;
}

function onCambioEventoSelezionatoOrg_() {
  const sel = document.getElementById('orgEventSelect');
  if (!sel) return;
  APP_STATE.organizzatore.selectedEventId = sel.value || '';

  const s = document.getElementById('orgFiltroSoc');
  const c = document.getElementById('orgFiltroCat');
  const sx = document.getElementById('orgFiltroSesso');
  const p = document.getElementById('orgFiltroPeso');
  const cin = document.getElementById('orgFiltroCintura');
  if (s) s.value = '';
  if (c) c.value = '';
  if (sx) sx.value = '';
  if (p) p.value = '';
  if (cin) cin.value = '';

  const selEv = getSelectedOrgEvent_();
  if (selEv && typeof selEv.limiteModifiche === 'number') {
    APP_STATE.organizzatore.limiteModifiche = selEv.limiteModifiche;
  }

  aggiornaSogliaBannerOrganizzatore();
  popolaFiltriOrganizzatore();
  renderOrganizzatore();
  renderStaffEventoOrganizzatore_();
  renderGiornoGaraOrganizzatore_();
  aggiornaSubtabCountsOrganizzatore_();
}

function aggiornaSogliaBannerOrganizzatore() {
  const banner = document.getElementById('orgSogliaBanner');
  if (!banner) return;

  const list = getIscrizioniEventoAttivoOrg_();
  const iscrittiAttivi = list.filter((x) => x.stato !== 'Ritirato').length;

  if (iscrittiAttivi > 800) {
    banner.textContent = '🚨 Mega Evento (>800 iscritti): ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €240 / evento (sconto 30% con Pass Stagionale).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 401) {
    banner.textContent = '⚠️ Maxi Evento (401–800 iscritti): ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €160 / evento (sconto 30% con Pass Stagionale).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 201) {
    banner.textContent = '📌 Fascia 201–400 iscritti: ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €90 / evento (incluso nel Pass Stagionale €250/anno).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 101) {
    banner.textContent = '📌 Fascia 101–200 iscritti: ' + iscrittiAttivi + ' iscritti attivi (Gara/Stage) — €45 / evento (incluso nel Pass Stagionale €250/anno).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi >= 80) {
    banner.textContent = 'ℹ️ Vicino alla soglia gratuita (≤100 iscritti): ' + iscrittiAttivi + '/100 iscritti attivi (Gara/Stage) — €0 (oltre 100: €45 / evento).';
    banner.classList.remove('hidden');
  } else if (iscrittiAttivi > 0) {
    banner.textContent = '✅ Fascia gratuita (≤100 iscritti): ' + iscrittiAttivi + '/100 iscritti attivi (Gara/Stage) — €0.';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function popolaFiltriOrganizzatore() {
  const socSel = document.getElementById('orgFiltroSoc');
  const catSel = document.getElementById('orgFiltroCat');
  const pesoSel = document.getElementById('orgFiltroPeso');
  const cinSel = document.getElementById('orgFiltroCintura');
  const list = getIscrizioniEventoAttivoOrg_();

  if (socSel) {
    const prev = socSel.value;
    const societa = Array.from(new Set(list.map((i) => i.societa).filter(Boolean))).sort();
    socSel.innerHTML = '<option value="">Tutte le società</option>' +
      societa.map((s) => `<option value="${escHtml_(s)}">${escHtml_(s)}</option>`).join('');
    if (prev && societa.includes(prev)) socSel.value = prev;
  }

  if (catSel) {
    const prev = catSel.value;
    const cats = Array.from(new Set(list.map((i) => i.fascia).filter(Boolean))).sort();
    catSel.innerHTML = '<option value="">Tutte le classi</option>' +
      cats.map((c) => `<option value="${escHtml_(c)}">${escHtml_(c)}</option>`).join('');
    if (prev && cats.includes(prev)) catSel.value = prev;
  }

  if (pesoSel) {
    const prev = pesoSel.value;
    const pesi = Array.from(new Set(list.map((i) => i.peso).filter(Boolean))).sort();
    pesoSel.innerHTML = '<option value="">Tutti i pesi</option>' +
      pesi.map((p) => `<option value="${escHtml_(p)}">${escHtml_(p)}</option>`).join('');
    if (prev && pesi.includes(prev)) pesoSel.value = prev;
  }

  if (cinSel) {
    const prev = cinSel.value;
    const cinture = Array.from(new Set(list.map((i) => i.cintura).filter(Boolean))).sort();
    cinSel.innerHTML = '<option value="">Tutte le cinture</option>' +
      cinture.map((c) => `<option value="${escHtml_(c)}">${escHtml_(c)}</option>`).join('');
    if (prev && cinture.includes(prev)) cinSel.value = prev;
  }

  const schedField = document.getElementById('orgFiltroScheduleField');
  const schedSel = document.getElementById('orgFiltroSchedule');
  const activeEv = getSelectedOrgEvent_();
  const schedule = typeof getEventSchedule_ === 'function' ? getEventSchedule_(activeEv) : [];
  if (schedField && schedSel) {
    schedField.classList.toggle('hidden', !schedule.length);
    if (!schedule.length) {
      schedSel.value = '';
    } else {
      const prev = schedSel.value;
      const dates = Array.from(new Set(schedule.map((s) => s.date).filter(Boolean))).sort();
      const dayOpts = dates.map((d) => {
        const lbl = typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(d) : d;
        return `<option value="day:${escHtml_(d)}">Giorno ${escHtml_(lbl)}</option>`;
      }).join('');
      const slotOpts = schedule.map((s) => {
        const dt = s.date && typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(s.date) : (s.date || '');
        const tm = s.startTime ? (s.endTime ? `${s.startTime}-${s.endTime}` : s.startTime) : '';
        const text = [dt, tm, s.label || 'Fascia'].filter(Boolean).join(' · ');
        return `<option value="slot:${escHtml_(s.id)}">${escHtml_(text)}</option>`;
      }).join('');
      schedSel.innerHTML = '<option value="">Tutti i giorni / fasce</option>' + dayOpts + slotOpts;
      if (prev && Array.from(schedSel.options).some((o) => o.value === prev)) {
        schedSel.value = prev;
      }
    }
  }
}

function resetFiltriOrganizzatore() {
  const s = document.getElementById('orgFiltroSoc');
  const c = document.getElementById('orgFiltroCat');
  const sx = document.getElementById('orgFiltroSesso');
  const p = document.getElementById('orgFiltroPeso');
  const cin = document.getElementById('orgFiltroCintura');
  const sch = document.getElementById('orgFiltroSchedule');
  if (s) s.value = '';
  if (c) c.value = '';
  if (sx) sx.value = '';
  if (p) p.value = '';
  if (cin) cin.value = '';
  if (sch) sch.value = '';
  clearSearchOrg();
  renderOrganizzatore();
}

function clearSearchOrg() {
  const inp = document.getElementById('orgSearchInput');
  if (inp) inp.value = '';
  renderOrganizzatore();
}

function itemMatchesOrgScheduleFilter_(item, filterVal, schedule) {
  if (!filterVal || !schedule.length) return true;
  const mode = typeof getRegistrationAttendanceMode_ === 'function'
    ? getRegistrationAttendanceMode_(item)
    : String((item && (item.attendanceMode || item.attendance_mode)) || '').toUpperCase();
  if (!mode || mode === 'FULL') return true;
  const selDates = Array.isArray(item.selected_dates) ? item.selected_dates : [];
  const slotIds = typeof getRegistrationSlotIds_ === 'function'
    ? getRegistrationSlotIds_(item)
    : (Array.isArray(item.slotIds) ? item.slotIds : (Array.isArray(item.selected_session_ids) ? item.selected_session_ids : []));
  if (filterVal.startsWith('day:')) {
    const day = filterVal.slice(4);
    if (mode === 'DAY') return selDates.includes(day);
    if (mode === 'SLOTS' || mode === 'SESSIONS') {
      const daySlotIds = new Set(schedule.filter((s) => s.date === day).map((s) => s.id));
      return slotIds.some((id) => daySlotIds.has(id));
    }
  } else if (filterVal.startsWith('slot:')) {
    const sid = filterVal.slice(5);
    if (mode === 'SLOTS' || mode === 'SESSIONS') return slotIds.includes(sid);
    if (mode === 'DAY') {
      const slot = schedule.find((s) => s.id === sid);
      return Boolean(slot && slot.date && selDates.includes(slot.date));
    }
  }
  return true;
}

function getFilteredOrgList() {
  const q = (document.getElementById('orgSearchInput')?.value || '').trim().toLowerCase();
  const soc = document.getElementById('orgFiltroSoc')?.value || '';
  const cat = document.getElementById('orgFiltroCat')?.value || '';
  const sesso = document.getElementById('orgFiltroSesso')?.value || '';
  const peso = document.getElementById('orgFiltroPeso')?.value || '';
  const cintura = document.getElementById('orgFiltroCintura')?.value || '';
  const schedFilter = document.getElementById('orgFiltroSchedule')?.value || '';
  const activeEv = schedFilter ? getSelectedOrgEvent_() : null;
  const schedule = activeEv && typeof getEventSchedule_ === 'function' ? getEventSchedule_(activeEv) : [];

  return getIscrizioniEventoAttivoOrg_().filter((item) => {
    if (soc && item.societa !== soc) return false;
    if (cat && item.fascia !== cat) return false;
    if (sesso && String(item.sesso || '').toUpperCase() !== sesso) return false;
    if (peso && item.peso !== peso) return false;
    if (cintura && item.cintura !== cintura) return false;
    if (schedFilter && schedule.length && !itemMatchesOrgScheduleFilter_(item, schedFilter, schedule)) return false;
    if (q) {
      const hay = [item.cognome, item.nome, item.societa, item.fascia, item.peso, item.evento, item.cintura]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderEventiOrganizzatore_() {
  const box = document.getElementById('orgListaEventiAttivi');
  if (!box) return;
  const gare = APP_STATE.organizzatore.gare || [];
  const selected = getSelectedOrgEvent_();

  if (!gare.length || !selected) {
    box.innerHTML = `
      <div class="org-event-empty-state">
        <strong>Nessun evento ancora registrato</strong>
        <p>Usa <strong>+ Registra nuovo evento</strong> per creare il tuo primo evento: verrà collegato automaticamente alla tua email e comparirà nella tendina qui sopra.</p>
      </div>
    `;
    return;
  }

  const iscrizioniEv = getIscrizioniEventoAttivoOrg_();
  const countIscr = iscrizioniEv.filter((i) => i.stato !== 'Ritirato').length;
  const dateRange = selected.dataFine ? `${selected.data || ''} → ${selected.dataFine}` : (selected.data || '');
  const metaParts = [dateRange, selected.luogo || ''].filter(Boolean);
  const detailsParts = [
    selected.classeEta ? `Classe d'età: ${selected.classeEta}` : '',
    selected.categorie ? `Categorie ammesse: ${selected.categorie}` : '',
    selected.quota ? `Quota: ${selected.quota}` : '',
    selected.contatti ? `Contatti: ${selected.contatti}` : ''
  ].filter(Boolean);

  const scheduleChips = [];
  if (selected.oraAccredito && selected.oraFineAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Accredito:</strong> ${escHtml_(selected.oraAccredito)}–${escHtml_(selected.oraFineAccredito)}</span>`);
  } else if (selected.oraAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Accredito:</strong> ${escHtml_(selected.oraAccredito)}</span>`);
  } else if (selected.oraFineAccredito) {
    scheduleChips.push(`<span class="org-schedule-chip"><strong>Chiusura accredito:</strong> ${escHtml_(selected.oraFineAccredito)}</span>`);
  }
  if (isEventoGaraOrg_(selected) && selected.oraPeso) scheduleChips.push(`<span class="org-schedule-chip"><strong>Peso:</strong> ${escHtml_(selected.oraPeso)}</span>`);
  if (selected.oraInizio) scheduleChips.push(`<span class="org-schedule-chip"><strong>${escHtml_(getLabelInizioEventoOrg_(selected.tipo))}:</strong> ${escHtml_(selected.oraInizio)}</span>`);
  const scheduleHtml = (scheduleChips.length
    ? `<div class="org-event-schedule-strip">${scheduleChips.join('')}</div>`
    : (selected.programma ? `<div class="org-event-card-note"><strong>Programma:</strong> ${escHtml_(selected.programma)}</div>` : '')) +
    (selected.noteOrari ? `<div class="org-event-card-note"><strong>Note orari:</strong> ${escHtml_(selected.noteOrari)}</div>` : '');

  const scadState = getStatoScadenzaIscrizioniOrg_(selected);
  const limMod = typeof selected.limiteModifiche === 'number' ? selected.limiteModifiche : null;
  const limPillHtml = limMod !== null
    ? `<span class="org-deadline-pill ${limMod === 0 ? 'is-closed' : 'is-neutral'}">${limMod === 0 ? 'Modifiche bloccate' : `Max ${limMod} modifiche/ritiri`}</span>`
    : '';
  const scadHtml = `
    <div class="org-deadline-status-row">
      <span class="org-deadline-pill ${scadState.cls}">${escHtml_(scadState.label)}</span>
      ${scadState.detail ? `<span>${escHtml_(scadState.detail)}</span>` : ''}
      ${limPillHtml}
    </div>
  `;

  box.innerHTML = `
    <div class="org-event-card is-selected" data-event-id="${escHtml_(selected.id)}">
      <button type="button" class="org-event-card-toggle js-org-edit-event" data-event-id="${escHtml_(selected.id)}" title="Gestisci e modifica evento">
        <span class="compact-name">${escHtml_(selected.titolo)}</span>
        <svg class="org-event-card-gear" style="pointer-events:none;" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>
    </div>
  `;
}

function formatDataOraNotificaOrg_(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} ${hh}:${min}`;
  } catch (e) {
    return '';
  }
}

function renderNotificheOrganizzatore_() {
  const card = document.getElementById('orgNotificheCard');
  const listEl = document.getElementById('orgNotificheList');
  const badgeEl = document.getElementById('orgNotificheBadge');
  const btnRead = document.getElementById('btnOrgSegnaNotificheLette');
  if (!card || !listEl) return;

  const selEv = getSelectedOrgEvent_();
  const selEvId = selEv ? selEv.id : '';
  const rawList = selEvId
    ? (APP_STATE.organizzatore.notifiche || []).filter((n) => !n.eventoId || n.eventoId === selEvId)
    : [];

  if (!rawList.length) {
    card.classList.add('hidden');
    listEl.innerHTML = '';
    if (badgeEl) badgeEl.classList.add('hidden');
    return;
  }

  const list = rawList.slice().sort((a, b) => {
    const aPend = a.statoRichiesta === 'IN_ATTESA' ? 1 : 0;
    const bPend = b.statoRichiesta === 'IN_ATTESA' ? 1 : 0;
    if (aPend !== bPend) return bPend - aPend;
    return String(b.dataOra || '').localeCompare(String(a.dataOra || ''));
  });

  const pendingCount = list.filter((n) => n.statoRichiesta === 'IN_ATTESA').length;
  const unreadNonPending = list.filter((n) => !n.letta && n.statoRichiesta !== 'IN_ATTESA').length;
  const badgeCount = pendingCount + unreadNonPending;

  card.classList.remove('hidden');
  if (badgeEl) {
    badgeEl.textContent = String(badgeCount);
    badgeEl.classList.toggle('hidden', badgeCount === 0);
  }
  if (btnRead) {
    btnRead.classList.toggle('hidden', unreadNonPending === 0);
  }

  listEl.innerHTML = list.map((n) => {
    const isRitiro = n.tipo === 'RITIRO';
    const isPending = n.statoRichiesta === 'IN_ATTESA';
    const isConfirmed = n.statoRichiesta === 'CONFERMATA';
    const typeShort = isRitiro ? 'Ritiro' : 'Modifica';
    const typeLabel = isRitiro ? 'Richiesta di ritiro' : 'Richiesta di modifica dati';
    const timeTxt = formatDataOraNotificaOrg_(n.dataOra);
    const summaryText = n.dettaglio
      ? n.dettaglio
      : (isRitiro ? `Ritiro da ${n.eventoTitolo || 'gara'}` : `Modifica dati (${n.societa || 'Società'})`);
    const stateLabel = isPending ? 'In attesa' : (isConfirmed ? 'Confermata' : 'Letta');
    const statePillHtml = isPending
      ? '<span class="org-notifica-state-pill is-pending">In attesa</span>'
      : (isConfirmed ? '<span class="org-notifica-state-pill is-confirmed">Confermata</span>' : '');
    const reqId = escHtml_(n.richiestaId || n.id || '');
    const invioId = escHtml_(n.invioId || '');
    const atlId = escHtml_(n.atletaId || '');

    return `
      <div class="org-notifica-item org-notifica-row ${isRitiro ? 'is-ritiro' : 'is-modifica'} ${isPending ? 'is-pending is-unread' : (n.letta ? 'is-read' : 'is-unread')} ${isConfirmed ? 'is-confirmed' : ''}" role="button" tabindex="0" aria-expanded="false">
        <div class="org-notifica-summary">
          <div class="org-notifica-summary-main">
            <span class="org-notifica-type-tag">${typeShort}</span>
            <span class="org-notifica-athlete">${escHtml_(formatNominativoOrg_(n.atletaNome || ''))}</span>
            <span class="org-notifica-brief">${escHtml_(summaryText)}</span>
          </div>
          <div class="org-notifica-summary-side">
            ${isPending ? '<span class="org-row-dot is-pending" title="In attesa"></span>' : ''}
            ${timeTxt ? `<span class="org-notifica-time">${escHtml_(timeTxt)}</span>` : ''}
            <span class="org-row-chevron" aria-hidden="true">›</span>
          </div>
        </div>
        <div class="org-notifica-expanded">
          <div class="org-notifica-top">
            <div class="org-notifica-pills">
              <span class="org-notifica-pill ${isRitiro ? 'is-ritiro' : 'is-modifica'}">${typeLabel}</span>
              ${statePillHtml || `<span class="org-notifica-state-pill">${stateLabel}</span>`}
            </div>
          </div>
          <div class="org-notifica-msg">
            Tecnico <strong>${escHtml_(n.tecnico || 'Tecnico')}</strong> (${escHtml_(n.societa || 'Società')}) · ${escHtml_(n.eventoTitolo || 'gara')}
          </div>
          ${n.dettaglio ? `<div class="org-notifica-detail"><strong>Dettagli:</strong> ${escHtml_(n.dettaglio)}</div>` : ''}
          ${isPending ? `
            <div class="org-notifica-actions">
              <button type="button" class="btn btn-success btn-sm js-org-confirm-req" data-req-id="${reqId}" data-invio-id="${invioId}" data-atl-id="${atlId}">Conferma / Accetta</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function confermaRichiestaOrganizzatore_(reqId, invioId, atletaId, btnEl) {
  if (!reqId && !(invioId && atletaId)) return;
  if (btnEl) setBtnBusy(btnEl, true, 'Conferma...');

  callServer('apiConfermaRichiestaOrganizzatore', {
    richiestaId: reqId || '',
    invioId: invioId || '',
    atletaId: atletaId || '',
    eventoId: APP_STATE.organizzatore.selectedEventId || '',
    email: APP_STATE.organizzatore.email || ''
  })
    .then((res) => {
      applicaDatiOrganizzatore(res);
      if (APP_STATE.maestro && APP_STATE.maestro.loggedIn && typeof ricaricaSquadraMaestro === 'function') {
        ricaricaSquadraMaestro();
      }
      if (APP_STATE.staffGara && APP_STATE.staffGara.active && typeof ricaricaDatiPostazioneStaff_ === 'function') {
        ricaricaDatiPostazioneStaff_(true);
      }
      if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
        aggiornaServiziGiornoGaraAtleta_(false);
      }
      showToast('Richiesta confermata ed elenco iscritti aggiornato!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore durante la conferma della richiesta.', 'err'))
    .finally(() => {
      if (btnEl) setBtnBusy(btnEl, false);
    });
}

function segnaNotificheOrganizzatoreLette_() {
  const evId = APP_STATE.organizzatore.selectedEventId || '';
  callServer('apiSegnaNotificheOrganizzatoreLette', { eventoId: evId, email: APP_STATE.organizzatore.email })
    .then((res) => {
      applicaDatiOrganizzatore(res);
      showToast('Avvisi segnati come letti.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiornamento avvisi.', 'err'));
}

let orgLastFilteredIscrizioni_ = [];

function formatNominativoOrg_(...parts) {
  const raw = parts.map((p) => String(p || '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
  if (!raw) return '';
  return raw
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function getAnnoNascitaOrg_(item) {
  if (!item) return '';
  if (item.anno) return String(item.anno).trim();
  const dn = String(item.dataNascita || '').trim();
  const m = dn.match(/\b(19\d{2}|20\d{2})\b/);
  return m ? m[1] : '';
}

function openOrgIscrittoDetailModal_(item) {
  const modal = document.getElementById('orgIscrittoDetailModal');
  const titleEl = document.getElementById('orgIscrittoDetailTitle');
  const bodyEl = document.getElementById('orgIscrittoDetailBody');
  if (!modal || !bodyEl || !item) return;

  const nominativo = formatNominativoOrg_(item.cognome, item.nome) || 'Iscritto';
  if (titleEl) titleEl.textContent = nominativo;

  const selEv = getSelectedOrgEvent_();
  const isGara = selEv ? isEventoGaraOrg_(selEv) : isEventoGaraOrg_(item.tipoEvento);
  const attSummary = !isGara && typeof formatStageAttendanceSummary_ === 'function'
    ? formatStageAttendanceSummary_(item, selEv)
    : (item.turno || '');
  const anno = getAnnoNascitaOrg_(item);
  const rows = [
    ['Classe / Categoria', [item.fascia, item.sesso ? `(${item.sesso})` : ''].filter(Boolean).join(' ')],
    ...(isGara ? [['Peso', item.peso || '-']] : []),
    ['Anno di nascita', anno || item.dataNascita || '-'],
    ['Cintura', item.cintura || 'Bianca'],
    ['Società', item.societa || '-'],
    ['N. Tessera', item.tessera || '-'],
    ['ID Federale / IJF', item.idFederale || '-'],
    ['Codice Fiscale', item.cf || '-'],
    ['Nazionalità', item.nazionalita || '-'],
    ['Evento / Tipo', [item.evento, attSummary].filter(Boolean).join(' · ') || '-'],
    ['Stato', item.stato || 'Confermato']
  ];
  if (item.variazioneNota) rows.push(['Nota', item.variazioneNota]);
  if (item.accreditato !== undefined) rows.push(['Accredito', item.accreditato ? `Sì${item.oraAccredito ? ' (' + item.oraAccredito + ')' : ''}` : 'No']);
  if (isGara && item.pesoUfficialeKg) rows.push(['Peso ufficiale', `${item.pesoUfficialeKg} kg${item.pesoEsito ? ' (' + item.pesoEsito + ')' : ''}`]);

  bodyEl.innerHTML = `
    <div class="org-iscr-modal-grid">
      ${rows.map(([k, v]) => `
        <div class="org-iscr-modal-row">
          <span class="org-iscr-modal-label">${escHtml_(k)}</span>
          <span class="org-iscr-modal-val">${escHtml_(v)}</span>
        </div>
      `).join('')}
    </div>
  `;
  modal.classList.add('open');
}

function closeOrgIscrittoDetailModal_() {
  document.getElementById('orgIscrittoDetailModal')?.classList.remove('open');
}

function renderOrganizzatore() {
  renderProfiloOrganizzatore_();
  renderEventiOrganizzatore_();
  renderNotificheOrganizzatore_();

  const selEv = getSelectedOrgEvent_();
  const isGara = selEv ? isEventoGaraOrg_(selEv) : true;
  const pesoFilterField = document.getElementById('orgFiltroPeso')?.closest('.field');
  if (pesoFilterField) {
    pesoFilterField.classList.toggle('hidden', !isGara);
  }
  if (!isGara) {
    const pesoSel = document.getElementById('orgFiltroPeso');
    if (pesoSel) pesoSel.value = '';
  }
  const evIscrizioni = getIscrizioniEventoAttivoOrg_();
  const filtered = getFilteredOrgList();
  const tecniciMap = APP_STATE.organizzatore.tecniciByEventCount || {};
  const tecCount = selEv
    ? (typeof tecniciMap[selEv.id] === 'number' ? tecniciMap[selEv.id] : 0)
    : 0;

  const kpiAtl = document.getElementById('orgKpiAtl');
  const kpiTec = document.getElementById('orgKpiTec');
  const kpiMod = document.getElementById('orgKpiMod');
  if (kpiAtl) kpiAtl.textContent = String(filtered.filter((i) => i.stato !== 'Ritirato').length);
  if (kpiTec) kpiTec.textContent = String(tecCount);
  if (kpiMod) {
    kpiMod.textContent = String(selEv
      ? evIscrizioni.filter((i) => i.variazione || (i.richiestaPendente && i.richiestaPendente.stato === 'IN_ATTESA')).length
      : 0);
  }

  const box = document.getElementById('orgListaIscrizioni');
  if (!box) return;

  if (!selEv) {
    box.innerHTML = '<p class="muted">Registra o seleziona un evento dalla tendina per visualizzare le iscrizioni.</p>';
    return;
  }

  if (!filtered.length) {
    box.innerHTML = '<p class="muted">Nessuna iscrizione trovata per questo evento.</p>';
    return;
  }

  orgLastFilteredIscrizioni_ = filtered;
  box.innerHTML = filtered.map((item, idx) => {
    const isRitirato = item.stato === 'Ritirato';
    const pendingReq = item.richiestaPendente && item.richiestaPendente.stato === 'IN_ATTESA' ? item.richiestaPendente : null;
    const isPending = Boolean(pendingReq);
    const statusLabel = isPending ? 'In attesa' : (item.stato || 'Confermato');
    const pendingTitle = pendingReq
      ? (pendingReq.tipo === 'RITIRO' ? 'Richiesta di ritiro gara' : 'Richiesta di modifica dati')
      : '';
    const nominativo = formatNominativoOrg_(item.cognome, item.nome);
    const anno = getAnnoNascitaOrg_(item);
    const presetEv = getEventTypePresetOrg_(selEv);
    const isGaraEv = Boolean(presetEv.requiresWeight);
    const attSummary = !isGaraEv && typeof formatStageAttendanceSummary_ === 'function'
      ? formatStageAttendanceSummary_(item, selEv)
      : (item.turno || '');
    const payLabel = presetEv.showsPaymentStatus ? formatPaymentStatusLabel_(item.paymentStatus || (item.accreditoPagamentoOk || item.quotaSocietaOk ? 'pagato' : 'in_sospeso')) : '';
    const examLabel = presetEv.showsExamOutcome ? formatExamOutcomeLabel_(item.examOutcome || 'in_attesa') : '';
    const delegCount = presetEv.showsQuorumAndDelegations ? (parseInt(item.delegationsCount, 10) || 0) : 0;
    const subParts = [
      [item.fascia, item.sesso ? `(${item.sesso})` : ''].filter(Boolean).join(' '),
      isGaraEv ? (item.peso || '') : attSummary,
      anno ? `Anno ${anno}` : '',
      payLabel ? `Pag: ${payLabel}` : '',
      examLabel ? `Esito: ${examLabel}` : '',
      delegCount > 0 ? `Deleghe: ${delegCount}` : ''
    ].filter(Boolean);

    return `
      <div class="org-iscr-row ${isRitirato ? 'is-ritirato' : ''} ${isPending ? 'has-pending-req' : ''}" data-iscr-idx="${idx}" role="button" tabindex="0" aria-expanded="false">
        <div class="org-iscr-row-head">
          <div class="org-iscr-row-main">
            <div class="org-iscr-row-name">${escHtml_(nominativo)}</div>
            <div class="org-iscr-row-sub">${escHtml_(subParts.join(' · '))}</div>
          </div>
          <div class="org-iscr-row-side">
            ${isPending ? '<span class="org-row-dot is-pending" title="In attesa"></span>' : (isRitirato ? '<span class="org-row-dot is-ritirato" title="Ritirato"></span>' : '')}
            <span class="org-row-chevron" aria-hidden="true">›</span>
          </div>
        </div>
        <div class="org-iscr-preview">
          <div class="org-iscr-preview-grid">
            <span><strong>Cintura:</strong> ${escHtml_(item.cintura || 'Bianca')}</span>
            <span><strong>Società:</strong> ${escHtml_(item.societa || '-')}</span>
            <span><strong>Tessera:</strong> ${escHtml_(item.tessera || '-')}</span>
            <span><strong>Evento / Tipo:</strong> ${escHtml_([item.evento, attSummary].filter(Boolean).join(' · ') || '-')}</span>
            <span><strong>Stato:</strong> ${escHtml_(statusLabel)}</span>
            ${item.idFederale ? `<span><strong>ID Federale / IJF:</strong> ${escHtml_(item.idFederale)}</span>` : ''}
            ${item.cf ? `<span><strong>Codice Fiscale:</strong> ${escHtml_(item.cf)}</span>` : ''}
            ${item.nazionalita ? `<span><strong>Nazionalità:</strong> ${escHtml_(item.nazionalita)}</span>` : ''}
            ${item.variazioneNota ? `<span><strong>Note / Storico:</strong> ${escHtml_(item.variazioneNota)}</span>` : ''}
          </div>
          ${renderBadgeLiveGiornoGaraInlineOrg_(item, isGaraEv)}
          ${!isRitirato ? renderInlineOpsControlsOrg_(item, selEv, 'list') : ''}
          ${isPending ? `
            <div class="org-iscr-pending-box ${pendingReq.tipo === 'RITIRO' ? 'is-ritiro' : 'is-modifica'}">
              <div class="org-iscr-pending-text">
                <strong>${escHtml_(pendingTitle)}:</strong> ${escHtml_(pendingReq.dettaglio || '')}
              </div>
              <button type="button" class="btn btn-success btn-sm js-org-confirm-req" data-req-id="${escHtml_(pendingReq.id || '')}" data-invio-id="${escHtml_(item.invioId || '')}" data-atl-id="${escHtml_(item.atletaId || item.id || '')}">Conferma / Accetta</button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

const ORG_EXPORT_FIELD_OPTIONS_ = [
  { key: 'societa', label: 'Società' },
  { key: 'cognome', label: 'Cognome' },
  { key: 'nome', label: 'Nome' },
  { key: 'anno', label: 'Anno di nascita' },
  { key: 'dataNascita', label: 'Data di nascita' },
  { key: 'fascia', label: 'Classe / Fascia' },
  { key: 'sesso', label: 'Sesso' },
  { key: 'cintura', label: 'Cintura' },
  { key: 'peso', label: 'Categoria Peso' },
  { key: 'evento', label: 'Evento' },
  { key: 'turno', label: 'Turno' },
  { key: 'tessera', label: 'N. Tessera' },
  { key: 'idFederale', label: 'ID Federale / IJF' },
  { key: 'cf', label: 'Codice Fiscale' },
  { key: 'nazionalita', label: 'Nazionalità' },
  { key: 'stato', label: 'Stato' },
  { key: 'accreditato', label: 'Accreditato' },
  { key: 'oraAccredito', label: 'Ora Accredito' },
  { key: 'pesoUfficialeKg', label: 'Peso Ufficiale (kg)' },
  { key: 'pesoEsito', label: 'Esito Peso' },
  { key: 'note', label: 'Note' }
];

/* Struttura preset gestionali facilmente estendibile con nuovi formati in futuro */
const ORG_EXPORT_PRESETS_ = [
  {
    id: 'standard',
    label: 'Standard SportPass (Completo)',
    cols: [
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
    ]
  },
  {
    id: 'gara_base',
    label: 'Gara Base (Società, Atleta, Classe, Peso)',
    cols: [
      { key: 'societa', label: 'Società', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'anno', label: 'Anno', enabled: true },
      { key: 'sesso', label: 'Sesso', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'peso', label: 'Categoria Peso', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true }
    ]
  },
  {
    id: 'gestionale_federale',
    label: 'Gestionale Federale (Tessera, Cognome, Nome, Peso, Società)',
    cols: [
      { key: 'tessera', label: 'N. Tessera', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'anno', label: 'Anno', enabled: true },
      { key: 'sesso', label: 'Sesso', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'peso', label: 'Peso', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true },
      { key: 'societa', label: 'Società', enabled: true }
    ]
  },
  {
    id: 'gestionale_internazionale',
    label: 'Gestionale Internazionale (First/Last Name, Gender, Weight, Club)',
    cols: [
      { key: 'nome', label: 'First Name', enabled: true },
      { key: 'cognome', label: 'Last Name', enabled: true },
      { key: 'sesso', label: 'Gender', enabled: true },
      { key: 'anno', label: 'Birth Year', enabled: true },
      { key: 'fascia', label: 'Division', enabled: true },
      { key: 'peso', label: 'Weight', enabled: true },
      { key: 'cintura', label: 'Belt', enabled: true },
      { key: 'societa', label: 'Club', enabled: true },
      { key: 'nazionalita', label: 'Country', enabled: true },
      { key: 'idFederale', label: 'Federation ID', enabled: true }
    ]
  },
  {
    id: 'stage_accredito',
    label: 'Stage / Collegiale (Accredito e Turni)',
    cols: [
      { key: 'societa', label: 'Società', enabled: true },
      { key: 'cognome', label: 'Cognome', enabled: true },
      { key: 'nome', label: 'Nome', enabled: true },
      { key: 'cintura', label: 'Cintura', enabled: true },
      { key: 'fascia', label: 'Classe', enabled: true },
      { key: 'turno', label: 'Turno', enabled: true },
      { key: 'stato', label: 'Stato', enabled: true }
    ]
  }
];

let _orgActivePresetId = 'standard';
let _orgTemplateFileName = '';
let _orgIsCustomTemplate = false;

function popolaOrgExportPresetsSelect_() {
  const sel = document.getElementById('orgExportPresetSelect');
  if (!sel) return;
  const opts = ORG_EXPORT_PRESETS_.map((p) =>
    `<option value="${escHtml_(p.id)}">${escHtml_(p.label)}</option>`
  );
  if (_orgIsCustomTemplate) {
    opts.push(`<option value="__custom_template__">File esempio: ${escHtml_(_orgTemplateFileName || 'personalizzato')}</option>`);
  }
  sel.innerHTML = opts.join('');
  sel.value = _orgIsCustomTemplate ? '__custom_template__' : _orgActivePresetId;
}

function updateOrgTemplateStatusUI_() {
  const statusBox = document.getElementById('orgTemplateStatusBox');
  const statusText = document.getElementById('orgTemplateStatusText');
  if (!statusBox || !statusText) return;
  if (_orgIsCustomTemplate) {
    const cols = APP_STATE.exportColsOrg || [];
    const matched = cols.filter((c) => Boolean(c.key)).length;
    statusText.textContent = `File esempio attivo: ${_orgTemplateFileName || 'modello'} (${matched}/${cols.length} colonne abbinate)`;
    statusBox.classList.remove('hidden');
  } else {
    statusText.textContent = '';
    statusBox.classList.add('hidden');
  }
}

function applicaPresetExportOrg_(presetId) {
  if (presetId === '__custom_template__') return;
  const preset = ORG_EXPORT_PRESETS_.find((p) => p.id === presetId) || ORG_EXPORT_PRESETS_[0];
  if (!preset) return;
  _orgActivePresetId = preset.id;
  _orgIsCustomTemplate = false;
  _orgTemplateFileName = '';
  APP_STATE.exportColsOrg = preset.cols.map((c) => ({ ...c }));
  popolaOrgExportPresetsSelect_();
  renderOrgColsOrderList();
  showToast(`Modello impostato: ${preset.label}`);
}

async function caricaFileEsempioOrg_(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  if (!file) return;
  try {
    if (typeof parseSpreadsheetHeadersFromFile_ !== 'function') {
      throw new Error('Modulo lettura modelli non disponibile.');
    }
    const headers = await parseSpreadsheetHeadersFromFile_(file);
    const allowedKeys = ORG_EXPORT_FIELD_OPTIONS_.map((f) => f.key);
    APP_STATE.exportColsOrg = headers.map((h) => ({
      label: h,
      key: typeof autoMatchHeaderToFieldKey_ === 'function' ? autoMatchHeaderToFieldKey_(h, allowedKeys) : '',
      enabled: true
    }));
    _orgIsCustomTemplate = true;
    _orgTemplateFileName = file.name || 'modello';
    popolaOrgExportPresetsSelect_();
    renderOrgColsOrderList();
    const matched = APP_STATE.exportColsOrg.filter((c) => Boolean(c.key)).length;
    showToast(`File esempio caricato: ${matched}/${APP_STATE.exportColsOrg.length} colonne abbinate.`);
  } catch (err) {
    showGlobalMsg(err.message || 'Errore lettura file esempio.', 'warn');
  } finally {
    if (inputEl) inputEl.value = '';
  }
}

function updateOrgExportSummary_() {
  const summaryEl = document.getElementById('orgExportColsSummary');
  if (!summaryEl) return;
  const cols = APP_STATE.exportColsOrg || [];
  const enabledCount = cols.filter((c) => c.enabled).length;
  summaryEl.textContent = `${enabledCount}/${cols.length} colonne attive · Ordine ed export Excel / CSV`;
}

function toggleOrgColConfig(forceOpen) {
  const nextOpen = typeof forceOpen === 'boolean'
    ? forceOpen
    : !Boolean(APP_STATE.organizzatore.colConfigOpen);
  APP_STATE.organizzatore.colConfigOpen = nextOpen;

  const panelEl = document.getElementById('orgExportPanel');
  const btnEl = document.getElementById('btnToggleOrgExportPanel');
  const listEl = document.getElementById('orgColsOrderList');

  if (panelEl) {
    panelEl.classList.toggle('hidden', !nextOpen);
  } else if (listEl) {
    listEl.classList.toggle('hidden', !nextOpen);
  }
  if (btnEl) {
    btnEl.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    btnEl.classList.toggle('is-open', nextOpen);
  }
  if (nextOpen) {
    popolaOrgExportPresetsSelect_();
    renderOrgColsOrderList();
  }
}

function renderOrgColsOrderList() {
  const listEl = document.getElementById('orgColsOrderList');
  if (!listEl) return;
  const cols = APP_STATE.exportColsOrg || [];
  updateOrgTemplateStatusUI_();

  listEl.innerHTML = cols
    .map((col, idx) => {
      const mapSelectHtml = _orgIsCustomTemplate
        ? `
          <select class="export-tpl-map-select js-org-tpl-map ${!col.key ? 'is-unmatched' : ''}" data-idx="${idx}" aria-label="Campo per colonna ${escHtml_(col.label)}">
            <option value="" ${!col.key ? 'selected' : ''}>— Lascia vuoto —</option>
            ${ORG_EXPORT_FIELD_OPTIONS_.map((f) =>
              `<option value="${escHtml_(f.key)}" ${col.key === f.key ? 'selected' : ''}>${escHtml_(f.label)}</option>`
            ).join('')}
          </select>
        `
        : '';
      return `
        <div class="col-order-row mae-export-col-row ${_orgIsCustomTemplate ? 'is-template-row' : ''}" data-idx="${idx}">
          <label class="mae-export-col-check">
            <input type="checkbox" class="js-org-col-chk" data-idx="${idx}" ${col.enabled ? 'checked' : ''}>
            <span>${escHtml_(col.label)}</span>
          </label>
          ${mapSelectHtml}
          <div class="mae-export-col-moves">
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-org-col-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} su" title="Sposta su">↑</button>
            <button type="button" class="btn btn-secondary btn-sm mae-col-move-btn js-org-col-down" data-idx="${idx}" ${idx === cols.length - 1 ? 'disabled' : ''} aria-label="Sposta ${escHtml_(col.label)} giù" title="Sposta giù">↓</button>
          </div>
        </div>
      `;
    })
    .join('');
  updateOrgExportSummary_();
}

function moveOrgCol(index, direction) {
  const cols = APP_STATE.exportColsOrg;
  const target = index + direction;
  if (index < 0 || index >= cols.length || target < 0 || target >= cols.length) return;
  const tmp = cols[index];
  cols[index] = cols[target];
  cols[target] = tmp;
  renderOrgColsOrderList();
}

function getValoreCampoIscrittoOrg_(item, key) {
  if (!key || !item) return '';
  if (key === 'nazionalita') return item.nazionalita || 'ITA';
  if (key === 'cf') return item.cf || item.codiceFiscale || '';
  if (key === 'evento') return item.evento || (getSelectedOrgEvent_() && getSelectedOrgEvent_().titolo) || '';
  if (key === 'turno') {
    const selEv = getSelectedOrgEvent_();
    if ((!selEv || !isEventoGaraOrg_(selEv)) && typeof formatStageAttendanceSummary_ === 'function') {
      return formatStageAttendanceSummary_(item, selEv);
    }
    return item.turno || '';
  }
  if (key === 'accreditato') return item.accreditato ? 'SI' : 'NO';
  if (key === 'oraAccredito') return item.accreditoDataOra ? formatDataOraNotificaOrg_(item.accreditoDataOra) : '';
  if (key === 'pesoUfficialeKg') {
    const hasP = item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '';
    return hasP ? formatKgValueOrg_(item.pesoUfficialeKg) : '';
  }
  if (key === 'pesoEsito') {
    if (!item.pesoEsito) return '';
    return item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO';
  }
  if (key === 'anno') {
    if (item.anno) return item.anno;
    if (item.dataNascita && typeof estraiAnnoDaData_ === 'function') {
      const y = estraiAnnoDaData_(item.dataNascita);
      return Number.isFinite(y) ? String(y) : '';
    }
    return '';
  }
  if (key === 'note') return item.variazioneNota || item.note || '';
  return item[key] ?? '';
}

function esportaGaraOrganizzatore(mode) {
  const cols = (APP_STATE.exportColsOrg || []).filter((c) => c.enabled);
  if (!cols.length) {
    showGlobalMsg('Seleziona almeno una colonna da esportare.', 'warn');
    return;
  }

  const list = mode === 'all' ? getIscrizioniEventoAttivoOrg_() : getFilteredOrgList();
  if (!list.length) {
    showGlobalMsg('Nessun iscritto da esportare.', 'warn');
    return;
  }

  const headers = cols.map((c) => c.label);
  const rows = list.map((item) => cols.map((c) => getValoreCampoIscrittoOrg_(item, c.key)));
  const isCsv = mode === 'csv';
  const filename = isCsv ? 'sportpass-evento.csv' : (mode === 'all' ? 'sportpass-evento-tutti.xlsx' : 'sportpass-evento-filtrati.xlsx');

  if (typeof downloadSpreadsheetFile_ !== 'function') {
    showGlobalMsg('Modulo esportazione non disponibile. Ricarica la pagina.', 'err');
    return;
  }
  const ok = downloadSpreadsheetFile_(filename, headers, rows, isCsv ? 'csv' : 'xlsx');
  if (ok) {
    showToast('Export ' + (isCsv ? 'CSV' : 'Excel (.xlsx)') + ' completato!');
  }
}

function ensureOrgExtraControls_() {
  const btnReset = document.getElementById('btnOrgResetFiltri');
  if (btnReset && !btnReset.dataset.boundOrg) {
    btnReset.dataset.boundOrg = '1';
    btnReset.addEventListener('click', resetFiltriOrganizzatore);
  }
  const btnToggleReq = document.getElementById('btnOrgToggleReqFmt');
  if (btnToggleReq && !btnToggleReq.dataset.boundOrg) {
    btnToggleReq.dataset.boundOrg = '1';
    btnToggleReq.addEventListener('click', openOrgCustomExportModal_);
  }
  bindOrgCustomExportModal_();
}

function ripristinaSessioneOrganizzatore_() {
  const saved = loadOrgSession_();
  if (!saved || !saved.email) return;

  callServer('apiGetDatiOrganizzatore', { email: saved.email })
    .then((res) => {
      if (!res || !res.organizzatore) {
        clearOrgSession_();
        return;
      }
      APP_STATE.organizzatore.loggedIn = true;
      APP_STATE.organizzatore.email = res.organizzatore.email || saved.email;
      APP_STATE.organizzatore.profile = res.organizzatore;
      document.getElementById('org-auth-box')?.classList.add('hidden');
      document.getElementById('orgCreaGaraCard')?.classList.add('hidden');
      document.getElementById('org-dashboard')?.classList.remove('hidden');
      toggleOrgColConfig(false);
      applicaDatiOrganizzatore(res);
    })
    .catch(() => {});
}

function initOrganizzatoreListeners_() {
  if (window.__spOrgListenersBound) return;
  window.__spOrgListenersBound = true;
  document.getElementById('btnOrgShowRegister')?.addEventListener('click', () => mostraVistaAuthOrganizzatore_('register'));
  document.getElementById('btnOrgBackToLogin')?.addEventListener('click', () => mostraVistaAuthOrganizzatore_('login'));
  document.getElementById('orgRegisterForm')?.addEventListener('submit', eseguiRegistrazioneOrganizzatore_);
  document.getElementById('btnOrgProfileLogout')?.addEventListener('click', logoutOrganizzatore);
  document.getElementById('orgEventSelect')?.addEventListener('change', onCambioEventoSelezionatoOrg_);

  document.getElementById('btnOrgChiudiCrea')?.addEventListener('click', () => {
    resetFormEventoOrg_();
    toggleCreaGaraBox(false);
  });
  document.getElementById('btnOrgDashNuovoEvento')?.addEventListener('click', () => {
    try {
      resetFormEventoOrg_();
      toggleCreaGaraBox(true);
    } catch (err) {
      console.error('[ORG-CLICK] Errore apertura nuovo evento:', err);
    }
  });
  document.getElementById('orgListaEventiAttivi')?.addEventListener('click', (e) => {
    try {
      const target = e.target && typeof e.target.closest === 'function' ? e.target.closest('[data-event-id]') : null;
      if (!target) return;
      e.preventDefault();
      const eventId = target.getAttribute('data-event-id') || target.dataset?.eventId || '';
      const gare = APP_STATE?.organizzatore?.gare || [];
      const ev = gare.find((g) => String(g.id || '') === String(eventId) || String(g.codice || '') === String(eventId)) || null;
      console.log('[ORG-CLICK] orgListaEventiAttivi', { eventId, found: Boolean(ev), fn: 'apriModificaEventoOrg_' });
      if (!eventId) return;
      const sel = document.getElementById('orgEventSelect');
      if (sel && sel.value !== eventId) sel.value = eventId;
      apriModificaEventoOrg_(eventId);
    } catch (err) {
      console.error('[ORG-CLICK] Errore apertura evento:', err);
    }
  }, true);
  document.getElementById('btnOrgGestisciEventoCreato')?.addEventListener('click', apriGestioneEventoCreato_);
  document.getElementById('btnOrgCreaAltroEvento')?.addEventListener('click', () => {
    resetFormEventoOrg_();
    mostraConfermaEventoCreato_(null);
    document.getElementById('orgEvTitolo')?.focus();
  });

  document.getElementById('btnOrgLogin')?.addEventListener('click', eseguiLoginOrganizzatore);
  ['orgLoginEmail', 'orgLoginPass'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        eseguiLoginOrganizzatore();
      }
    });
  });

  document.getElementById('orgEvTipo')?.addEventListener('change', onCambioTipoEventoOrg);
  document.getElementById('btnOrgAddChecklistItem')?.addEventListener('click', () => {
    _orgChecklistTouched = true;
    _orgEventChecklist.push('');
    renderOrgChecklistEditor_();
    const inputs = document.querySelectorAll('#orgEvChecklistList .js-org-chk-input');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });
  const chkListEl = document.getElementById('orgEvChecklistList');
  if (chkListEl) {
    chkListEl.addEventListener('input', (e) => {
      const inp = e.target.closest('.js-org-chk-input');
      if (!inp) return;
      const idx = parseInt(inp.dataset.chkIdx, 10);
      if (!isNaN(idx) && _orgEventChecklist[idx] !== undefined) {
        _orgChecklistTouched = true;
        _orgEventChecklist[idx] = inp.value;
      }
    });
    chkListEl.addEventListener('click', (e) => {
      const delBtn = e.target.closest('.js-org-chk-remove');
      if (!delBtn) return;
      const idx = parseInt(delBtn.dataset.chkIdx, 10);
      if (!isNaN(idx)) {
        _orgChecklistTouched = true;
        _orgEventChecklist.splice(idx, 1);
        renderOrgChecklistEditor_();
      }
    });
  }
  document.getElementById('orgEvScheduleToggle')?.addEventListener('change', () => {
    onCambioTipoEventoOrg();
  });
  document.getElementById('btnOrgAddSession')?.addEventListener('click', () => {
    _orgEventSessions.push(createEmptyOrgSession_());
    renderOrgEventSessions_();
  });
  document.getElementById('btnOrgDupScheduleDay')?.addEventListener('click', duplicaGiornoScheduleOrg_);
  const sessionsListEl = document.getElementById('orgEvSessionsList');
  if (sessionsListEl) {
    sessionsListEl.addEventListener('input', (e) => {
      const inp = e.target.closest('.js-org-ses-field');
      if (!inp) return;
      const idx = parseInt(inp.dataset.sesIdx, 10);
      const field = inp.dataset.field;
      if (_orgEventSessions[idx] && field) {
        _orgEventSessions[idx][field] = inp.value;
        if (field === 'date') renderOrgDupDayBar_();
      }
    });
    sessionsListEl.addEventListener('change', (e) => {
      const sel = e.target.closest('.js-org-ses-add-chip');
      if (!sel) return;
      const idx = parseInt(sel.dataset.sesIdx, 10);
      const chipType = sel.dataset.chipType;
      const val = (sel.value || '').trim();
      if (_orgEventSessions[idx] && chipType && val) {
        if (!Array.isArray(_orgEventSessions[idx][chipType])) _orgEventSessions[idx][chipType] = [];
        if (!_orgEventSessions[idx][chipType].includes(val)) {
          _orgEventSessions[idx][chipType].push(val);
        }
        renderOrgEventSessions_();
      }
      sel.value = '';
    });
    sessionsListEl.addEventListener('click', (e) => {
      const delSes = e.target.closest('.js-org-ses-remove');
      if (delSes) {
        const idx = parseInt(delSes.dataset.sesIdx, 10);
        if (!isNaN(idx)) {
          _orgEventSessions.splice(idx, 1);
          renderOrgEventSessions_();
        }
        return;
      }
      const delChip = e.target.closest('.js-org-ses-del-chip');
      if (delChip) {
        const idx = parseInt(delChip.dataset.sesIdx, 10);
        const chipType = delChip.dataset.chipType;
        const val = delChip.dataset.val;
        if (_orgEventSessions[idx] && Array.isArray(_orgEventSessions[idx][chipType])) {
          _orgEventSessions[idx][chipType] = _orgEventSessions[idx][chipType].filter((x) => x !== val);
          renderOrgEventSessions_();
        }
      }
    });
  }
  document.getElementById('orgEvClasseEta')?.addEventListener('change', (e) => {
    const chosen = e.target.value || '';
    if (chosen) {
      aggiungiClasseEtaOrg_(chosen);
      popolaCategorieAmmesseOrg_(chosen);
      e.target.value = '';
    }
  });
  document.getElementById('orgEvCategorie')?.addEventListener('change', (e) => {
    const chosen = e.target.value || '';
    if (chosen) {
      aggiungiCategoriaAmmessaOrg_(chosen);
      e.target.value = '';
    }
  });
  document.getElementById('orgEvCinture')?.addEventListener('change', (e) => {
    const chosen = e.target.value || '';
    if (chosen) {
      aggiungiCinturaOrg_(chosen);
      e.target.value = '';
    }
  });
  document.getElementById('orgEvClasseEtaChips')?.addEventListener('click', (e) => {
    const btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-org-classe-remove') : null;
    if (btn) {
      rimuoviClasseEtaOrg_(btn.dataset.val || '');
      const lastCls = _orgSelectedClassiEta.length ? _orgSelectedClassiEta[_orgSelectedClassiEta.length - 1] : '';
      popolaCategorieAmmesseOrg_(lastCls);
    }
  });
  document.getElementById('orgEvCategorieChips')?.addEventListener('click', (e) => {
    const btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-org-cat-remove') : null;
    if (btn) rimuoviCategoriaAmmessaOrg_(btn.dataset.val || '');
  });
  document.getElementById('orgEvCintureChips')?.addEventListener('click', (e) => {
    const btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('.js-org-cintura-remove') : null;
    if (btn) rimuoviCinturaOrg_(btn.dataset.val || '');
  });
  popolaCategorieAmmesseOrg_('', '');
  document.getElementById('orgEvScadRegola')?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(false));
  ['orgEvData', 'orgEvDataFine', 'orgEvOraAccredito', 'orgEvOraFineAccredito', 'orgEvOraPeso', 'orgEvOraInizio'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(false));
    document.getElementById(id)?.addEventListener('input', () => aggiornaScadenzaDaRegolaOrg_(false));
  });
  ['orgEvScadIscr', 'orgEvScadOra'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => aggiornaScadenzaDaRegolaOrg_(true));
    document.getElementById(id)?.addEventListener('input', () => aggiornaScadenzaDaRegolaOrg_(true));
  });
  document.getElementById('btnOrgCreaEvento')?.addEventListener('click', confermaCreaGaraOrganizzatore);

  document.getElementById('orgSearchInput')?.addEventListener('input', renderOrganizzatore);
  document.getElementById('orgFiltroSoc')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroCat')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroSesso')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroPeso')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroCintura')?.addEventListener('change', renderOrganizzatore);
  document.getElementById('orgFiltroSchedule')?.addEventListener('change', renderOrganizzatore);

  document.getElementById('btnToggleOrgExportPanel')?.addEventListener('click', () => toggleOrgColConfig());
  document.getElementById('orgExportPresetSelect')?.addEventListener('change', (e) => {
    applicaPresetExportOrg_(e.target.value);
  });
  document.getElementById('btnOrgUploadTemplate')?.addEventListener('click', () => {
    document.getElementById('orgTemplateFileInput')?.click();
  });
  document.getElementById('orgTemplateFileInput')?.addEventListener('change', (e) => {
    caricaFileEsempioOrg_(e.target);
  });
  document.getElementById('btnOrgResetTemplate')?.addEventListener('click', () => {
    applicaPresetExportOrg_('standard');
  });
  document.getElementById('btnExpOrgFilter')?.addEventListener('click', () => esportaGaraOrganizzatore('filtered'));
  document.getElementById('btnExpOrgAll')?.addEventListener('click', () => esportaGaraOrganizzatore('all'));
  document.getElementById('btnExpOrgCsv')?.addEventListener('click', () => esportaGaraOrganizzatore('csv'));
  document.getElementById('btnOrgSegnaNotificheLette')?.addEventListener('click', segnaNotificheOrganizzatoreLette_);

  const handleConfirmReqClick_ = (e) => {
    const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;
    const btn = targetEl.closest('.js-org-confirm-req');
    if (btn) {
      e.stopPropagation();
      confermaRichiestaOrganizzatore_(btn.dataset.reqId, btn.dataset.invioId, btn.dataset.atlId, btn);
      return;
    }
    if (targetEl.closest('.org-inline-ops-row, select, input, button')) return;
    const row = targetEl.closest('.org-iscr-row, .org-notifica-row');
    if (row) {
      const expanded = row.classList.toggle('is-expanded');
      row.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
  };
  document.getElementById('orgNotificheList')?.addEventListener('click', handleConfirmReqClick_);
  document.getElementById('orgListaIscrizioni')?.addEventListener('click', handleConfirmReqClick_);

  const bindInlineOpsContainer_ = (containerEl, getCtx) => {
    if (!containerEl) return;
    containerEl.addEventListener('change', (e) => {
      const paySel = e.target.closest('.js-org-ops-pay');
      const examSel = e.target.closest('.js-org-ops-exam');
      const ctx = getCtx();
      if (!ctx || !ctx.eventoId) return;
      if (paySel && paySel.dataset.iscrId) {
        if (handleIscrOpsActionOrg_(ctx.eventoId, paySel.dataset.iscrId, 'pay', paySel.value, ctx.list)) {
          ctx.refresh();
        }
      } else if (examSel && examSel.dataset.iscrId) {
        if (handleIscrOpsActionOrg_(ctx.eventoId, examSel.dataset.iscrId, 'exam', examSel.value, ctx.list)) {
          ctx.refresh();
        }
      }
    });
    containerEl.addEventListener('click', (e) => {
      const inoutBtn = e.target.closest('.js-org-ops-inout');
      const singleBtn = e.target.closest('.js-org-ops-single');
      const delegBtn = e.target.closest('.js-org-ops-deleg');
      if (!inoutBtn && !singleBtn && !delegBtn) return;
      e.stopPropagation();
      const ctx = getCtx();
      if (!ctx || !ctx.eventoId) return;
      if (inoutBtn) {
        if (handleIscrOpsActionOrg_(ctx.eventoId, inoutBtn.dataset.iscrId, 'inout', inoutBtn.dataset.step, ctx.list)) {
          ctx.refresh();
        }
      } else if (singleBtn) {
        if (handleIscrOpsActionOrg_(ctx.eventoId, singleBtn.dataset.iscrId, 'single', '', ctx.list)) {
          ctx.refresh();
        }
      } else if (delegBtn) {
        if (handleIscrOpsActionOrg_(ctx.eventoId, delegBtn.dataset.iscrId, 'deleg', delegBtn.dataset.delta, ctx.list)) {
          ctx.refresh();
        }
      }
    });
  };

  bindInlineOpsContainer_(document.getElementById('orgListaIscrizioni'), () => {
    const selEv = getSelectedOrgEvent_();
    return selEv ? { eventoId: selEv.id, list: null, refresh: () => { renderOrganizzatore(); renderGiornoGaraOrganizzatore_(); } } : null;
  });
  bindInlineOpsContainer_(document.getElementById('orgGgListaAtleti'), () => {
    const selEv = getSelectedOrgEvent_();
    return selEv ? { eventoId: selEv.id, list: null, refresh: () => renderGiornoGaraOrganizzatore_() } : null;
  });

  const ggTypeOpsBar = document.getElementById('orgGgTypeOpsBar');
  if (ggTypeOpsBar) {
    ggTypeOpsBar.addEventListener('click', (e) => {
      const modeBtn = e.target.closest('.js-org-att-mode-btn');
      if (!modeBtn) return;
      const selEv = getSelectedOrgEvent_();
      if (!selEv) return;
      saveEventOpsMeta_(selEv.id, { attendanceMode: modeBtn.dataset.attMode });
      renderGiornoGaraOrganizzatore_();
    });
    ggTypeOpsBar.addEventListener('change', (e) => {
      const qInp = e.target.closest('#orgQuorumTargetInput');
      if (!qInp) return;
      const selEv = getSelectedOrgEvent_();
      if (!selEv) return;
      const val = Math.max(1, parseInt(qInp.value, 10) || 1);
      saveEventOpsMeta_(selEv.id, { quorumTarget: val });
      renderGiornoGaraOrganizzatore_();
    });
  }
  document.getElementById('btnCloseOrgIscrittoDetailModal')?.addEventListener('click', closeOrgIscrittoDetailModal_);
  document.getElementById('orgIscrittoDetailModal')?.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'orgIscrittoDetailModal') closeOrgIscrittoDetailModal_();
  });
  bindOrgCustomExportModal_();
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeOrgIscrittoDetailModal_();
      closeOrgCustomExportModal_();
    }
  });

  const colsList = document.getElementById('orgColsOrderList');
  if (colsList) {
    colsList.addEventListener('change', (e) => {
      const chk = e.target.closest('.js-org-col-chk');
      if (chk) {
        const idx = parseInt(chk.dataset.idx, 10);
        if (APP_STATE.exportColsOrg[idx]) {
          APP_STATE.exportColsOrg[idx].enabled = chk.checked;
          updateOrgExportSummary_();
        }
        return;
      }
      const sel = e.target.closest('.js-org-tpl-map');
      if (sel) {
        const idx = parseInt(sel.dataset.idx, 10);
        if (APP_STATE.exportColsOrg[idx]) {
          APP_STATE.exportColsOrg[idx].key = sel.value || '';
          sel.classList.toggle('is-unmatched', !APP_STATE.exportColsOrg[idx].key);
          updateOrgTemplateStatusUI_();
        }
      }
    });
    colsList.addEventListener('click', (e) => {
      const up = e.target.closest('.js-org-col-up');
      if (up) return moveOrgCol(parseInt(up.dataset.idx, 10), -1);
      const down = e.target.closest('.js-org-col-down');
      if (down) return moveOrgCol(parseInt(down.dataset.idx, 10), 1);
    });
  }

  popolaOrgExportPresetsSelect_();
  ensureOrgExtraControls_();
  toggleOrgColConfig(false);
  initGiornoGaraEStaffListeners_();
  initOrgDesktopWideObserver_();
  ripristinaSessioneOrganizzatore_();
  ripristinaSessioneStaffGara_();
}

let _orgDesktopWideObserverBound = false;

function syncOrgDesktopWideClass_() {
  const secOrg = document.getElementById('sec-organizzatore');
  if (!secOrg) return;
  const isOrgVisible = !secOrg.classList.contains('hidden');
  document.body.classList.toggle('org-desktop-wide', isOrgVisible);
}

function initOrgDesktopWideObserver_() {
  if (_orgDesktopWideObserverBound) {
    syncOrgDesktopWideClass_();
    return;
  }
  const secOrg = document.getElementById('sec-organizzatore');
  if (!secOrg) return;
  _orgDesktopWideObserverBound = true;
  syncOrgDesktopWideClass_();
  if (typeof MutationObserver === 'function') {
    const obs = new MutationObserver(() => syncOrgDesktopWideClass_());
    obs.observe(secOrg, { attributes: true, attributeFilter: ['class'] });
  }
}

/* ==========================================================================
   GESTIONE STAFF EVENTO, VISTA GIORNO DI GARA & MODALITÀ OPERATIVA STAFF
   ========================================================================== */

const STAFF_GARA_SESSION_KEY_ = 'sp_staff_gara_session_v1';
const STAFF_RUOLI_CONFIG_ = {
  ACCREDITI: {
    key: 'ACCREDITI',
    label: 'Accrediti',
    badge: 'POSTAZIONE ACCREDITI',
    desc: 'Verifica iscrizione, documenti, quota e conferma accredito'
  },
  PESO: {
    key: 'PESO',
    label: 'Controllo Peso',
    badge: 'CONTROLLO PESO UFFICIALE',
    desc: 'Inserimento peso rilevato, confronto categoria ed esito'
  },
  TATAMI: {
    key: 'TATAMI',
    label: 'Area Gara / Tatami',
    badge: 'AREA GARA · TATAMI',
    desc: 'Chiamata e verifica rapida dati essenziali atleta'
  },
  ARBITRI: {
    key: 'ARBITRI',
    label: 'Arbitri',
    badge: 'TAVOLO ARBITRALE',
    desc: 'Consultazione rapida categoria, accredito ed esito peso'
  }
};

let _staffQrStream = null;
let _staffQrScanTimer = null;
let _staffQrScanningActive = false;
let _staffPesoManualEsitoOverride = '';
let _staffLastUnregisteredScan = null;

function formatKgValueOrg_(val) {
  const n = Math.round(Number(val) * 100) / 100;
  if (!isFinite(n)) return '';
  const r1 = Math.round(n * 10) / 10;
  return Math.abs(n - r1) > 0.001 ? n.toFixed(2) : r1.toFixed(1);
}

function formatScartoKgOrg_(val) {
  if (val === null || val === undefined || val === '' || !isFinite(Number(val))) return '';
  const n = Math.round(Number(val) * 100) / 100;
  if (n === 0) return '0.0 kg';
  return (n > 0 ? '+' : '-') + formatKgValueOrg_(Math.abs(n)) + ' kg';
}

function formatOraBreveOrg_(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  } catch (e) {
    return '';
  }
}

function hasPesoRilevatoGara_(item) {
  return Boolean(item && item.pesoUfficialeKg !== undefined && item.pesoUfficialeKg !== null && item.pesoUfficialeKg !== '' && isFinite(Number(item.pesoUfficialeKg)));
}

function getStatoTatamiAtleta_(item, tipoEvento) {
  if (!item) return { code: 'NONE', label: 'N/D', cls: 'is-neutral' };
  if (item.stato === 'Ritirato') {
    return { code: 'RITIRATO', label: 'RITIRATO DALLA GARA', short: 'Ritirato', cls: 'is-over' };
  }
  const isGara = isEventoGaraOrg_(tipoEvento || item.tipoEvento);
  const accOk = Boolean(item.accreditato);
  const pesato = hasPesoRilevatoGara_(item);
  const inPeso = pesato && item.pesoEsito !== 'FUORI_PESO';
  const fuoriPeso = pesato && item.pesoEsito === 'FUORI_PESO';

  if (!isGara) {
    return accOk
      ? { code: 'IDONEO', label: 'IDONEO · ACCREDITATO', short: 'Idoneo', cls: 'is-ok' }
      : { code: 'DA_ACCREDITARE', label: 'ACCREDITO MANCANTE', short: 'Da accreditare', cls: 'is-warn' };
  }
  if (fuoriPeso) {
    return { code: 'FUORI_PESO', label: 'FUORI PESO · NON IN CATEGORIA', short: 'Fuori peso', cls: 'is-over' };
  }
  if (accOk && inPeso) {
    return { code: 'IDONEO', label: 'IDONEO AL TATAMI (ACCREDITATO + IN PESO)', short: 'Idoneo gara', cls: 'is-ok' };
  }
  if (!accOk && inPeso) {
    return { code: 'MANCA_ACC', label: 'IN PESO · MANCA CONFERMA ACCREDITO', short: 'Manca accredito', cls: 'is-warn' };
  }
  if (accOk && !pesato) {
    return { code: 'DA_PESARE', label: 'ACCREDITATO · IN ATTESA DI PESO', short: 'Da pesare', cls: 'is-warn' };
  }
  return { code: 'INCOMPLETO', label: 'DA ACCREDITARE E PESARE', short: 'Da verificare', cls: 'is-neutral' };
}

function renderBadgeLiveGiornoGaraInlineOrg_(item, isGara = true) {
  if (!item || item.stato === 'Ritirato') return '';
  const hasAcc = Boolean(item.accreditato);
  const hasPeso = isGara && hasPesoRilevatoGara_(item);
  if (!hasAcc && !hasPeso) return '';

  const pills = [];
  if (hasAcc) {
    const ora = formatOraBreveOrg_(item.accreditoDataOra);
    pills.push(`<span class="gg-mini-pill is-ok">✓ Accreditato${ora ? ' ' + escHtml_(ora) : ''}</span>`);
  }
  if (hasPeso) {
    const isFuori = item.pesoEsito === 'FUORI_PESO';
    const kgTxt = formatKgValueOrg_(item.pesoUfficialeKg);
    pills.push(`<span class="gg-mini-pill ${isFuori ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(kgTxt)} kg · ${isFuori ? 'Fuori peso' : 'In peso'}</span>`);
  }
  return `<div class="gg-inline-pills-row">${pills.join('')}</div>`;
}

function switchOrgSubtab_(targetSubtab) {
  const valid = ['iscrizioni', 'staff', 'giornogara'];
  const next = valid.includes(targetSubtab) ? targetSubtab : 'iscrizioni';
  APP_STATE.organizzatore.subtab = next;

  const iscrView = document.getElementById('orgSubtabIscrizioniView');
  const staffView = document.getElementById('orgSubtabStaffView');
  const ggView = document.getElementById('orgSubtabGiornoGaraView');

  if (iscrView) iscrView.classList.remove('hidden');

  document.querySelectorAll('#orgDashboardSubtabs .subtab-btn').forEach((btn) => {
    const isAct = btn.dataset.orgSubtab === next;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  });

  if (next === 'iscrizioni') {
    if (typeof _spActiveSubsectionState !== 'undefined' && (_spActiveSubsectionState?.el === staffView || _spActiveSubsectionState?.el === ggView) && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    if (staffView) staffView.classList.add('hidden');
    if (ggView) ggView.classList.add('hidden');
    return;
  }

  if (next === 'staff') {
    renderStaffEventoOrganizzatore_();
    if (staffView && typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(staffView, 'Staff evento', {
        onClose: () => switchOrgSubtab_('iscrizioni')
      });
    }
  } else if (next === 'giornogara') {
    renderGiornoGaraOrganizzatore_();
    if (ggView && typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(ggView, 'Giorno Evento', {
        onClose: () => switchOrgSubtab_('iscrizioni')
      });
    }
  }
}

function getStaffEventoAttivoOrg_() {
  const selEv = getSelectedOrgEvent_();
  if (!selEv) return [];
  return (APP_STATE.organizzatore.staffEvento || []).filter((s) => s && s.eventoId === selEv.id);
}

function aggiornaSubtabCountsOrganizzatore_() {
  const evIscr = getIscrizioniEventoAttivoOrg_();
  const attivi = evIscr.filter((i) => i && i.stato !== 'Ritirato');
  const staffEv = getStaffEventoAttivoOrg_();
  const staffAttivi = staffEv.filter((s) => s.attivo).length;
  const accreditati = attivi.filter((i) => i.accreditato).length;

  const iscrBadge = document.getElementById('orgSubtabIscrCount');
  const staffBadge = document.getElementById('orgSubtabStaffCount');
  const ggBadge = document.getElementById('orgSubtabGgCount');

  if (iscrBadge) iscrBadge.textContent = String(attivi.length);
  if (staffBadge) {
    staffBadge.textContent = String(staffAttivi);
    staffBadge.classList.toggle('has-selected', staffAttivi > 0);
  }
  if (ggBadge) {
    ggBadge.textContent = `${accreditati}/${attivi.length}`;
    ggBadge.classList.toggle('has-selected', accreditati > 0);
  }
}

function renderStaffEventoOrganizzatore_() {
  const listEl = document.getElementById('orgListaStaffEvento');
  const subEl = document.getElementById('orgStaffEventSubtitle');
  const badgeEl = document.getElementById('orgStaffActiveBadge');
  if (!listEl) return;

  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    if (subEl) subEl.textContent = 'Registra o seleziona un evento per abilitare lo staff operativo.';
    if (badgeEl) badgeEl.textContent = '0 attivi';
    listEl.innerHTML = '<p class="muted">Nessun evento selezionato.</p>';
    return;
  }

  const list = getStaffEventoAttivoOrg_();
  const attiviCount = list.filter((s) => s.attivo).length;
  if (subEl) {
    subEl.textContent = `Evento attivo: ${selEv.titolo} · Assegna ruoli e postazioni operative.`;
  }
  if (badgeEl) {
    badgeEl.textContent = `${attiviCount}/${list.length} attivi`;
    badgeEl.classList.toggle('has-selected', attiviCount > 0);
  }

  if (!list.length) {
    listEl.innerHTML = `
      <div class="org-event-empty-state" style="margin-top: 10px;">
        <strong>Nessun membro dello staff configurato per questo evento</strong>
        <p>Compila il modulo qui sopra per aggiungere addetti ad Accrediti, Controllo Peso, Tatami o Arbitri e generare il loro codice operativo.</p>
      </div>
    `;
    return;
  }

  const roleKeys = Object.keys(STAFF_RUOLI_CONFIG_);
  listEl.innerHTML = list.map((st) => {
    const roleCfg = STAFF_RUOLI_CONFIG_[st.ruolo] || STAFF_RUOLI_CONFIG_.ACCREDITI;
    const roleOpts = roleKeys.map((rk) =>
      `<option value="${rk}" ${st.ruolo === rk ? 'selected' : ''}>${escHtml_(STAFF_RUOLI_CONFIG_[rk].label)}</option>`
    ).join('');

    return `
      <div class="org-staff-card ${st.attivo ? 'is-active' : 'is-disabled'}" data-staff-id="${escHtml_(st.id)}">
        <div class="org-staff-card-top">
          <div class="org-staff-identity">
            <div class="org-staff-name-row">
              <span class="org-staff-name">${escHtml_(st.nome)}</span>
              <span class="staff-state-dot ${st.attivo ? 'is-on' : 'is-off'}">${st.attivo ? '● Abilitato' : '○ Disattivato'}</span>
            </div>
            <div class="org-staff-sub">
              <span class="staff-role-pill role-${escHtml_(st.ruolo)}">${escHtml_(roleCfg.label)}</span>
              ${st.postazione ? `<span>· ${escHtml_(st.postazione)}</span>` : ''}
            </div>
          </div>
          <button type="button" class="org-staff-code-chip js-org-copy-staff-code" data-code="${escHtml_(st.codice)}" title="Tocca per copiare il codice operativo">
            <span>Codice:</span>
            <strong>${escHtml_(st.codice)}</strong>
          </button>
        </div>

        <div class="org-staff-controls-row">
          <div class="org-staff-role-field">
            <label class="sr-only" for="staffRoleSel-${escHtml_(st.id)}">Ruolo postazione</label>
            <select id="staffRoleSel-${escHtml_(st.id)}" class="js-org-staff-role-change" data-staff-id="${escHtml_(st.id)}" aria-label="Cambia ruolo per ${escHtml_(st.nome)}">
              ${roleOpts}
            </select>
          </div>
          <div class="org-staff-btns">
            <button type="button" class="btn ${st.attivo ? 'btn-primary' : 'btn-secondary'} btn-sm js-org-launch-staff" data-staff-id="${escHtml_(st.id)}" ${st.attivo ? '' : 'disabled'} title="${st.attivo ? 'Apri vista operativa sul campo' : 'Abilita lo staff per aprire la postazione'}">
              Apri Postazione
            </button>
            <button type="button" class="btn btn-secondary btn-sm js-org-toggle-staff" data-staff-id="${escHtml_(st.id)}">
              ${st.attivo ? 'Disattiva' : 'Attiva'}
            </button>
            <button type="button" class="btn btn-secondary btn-sm btn-danger-outline js-org-remove-staff" data-staff-id="${escHtml_(st.id)}" aria-label="Rimuovi ${escHtml_(st.nome)}">
              Rimuovi
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function generaCodiceStaffUnivoco_(ruolo) {
  const prefixMap = {
    ACCREDITI: 'ACC',
    PESO: 'PES',
    TATAMI: 'TAT',
    ARBITRI: 'ARB'
  };
  const prefix = prefixMap[ruolo] || 'STF';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const used = new Set(
    getStaffEventoAttivoOrg_().map((s) => (s.codice || '').trim().toUpperCase()).filter(Boolean)
  );
  for (let attempt = 0; attempt < 40; attempt++) {
    let suffix = '';
    for (let i = 0; i < 3; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const candidate = `${prefix}-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${prefix}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function aggiungiStaffEventoOrganizzatore_(event) {
  if (event) event.preventDefault();
  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    showGlobalMsg('Registra o seleziona prima un evento.', 'warn');
    return;
  }
  const nome = (document.getElementById('orgStaffNome')?.value || '').trim();
  const ruolo = document.getElementById('orgStaffRuolo')?.value || 'ACCREDITI';
  const postazione = (document.getElementById('orgStaffPostazione')?.value || '').trim();
  const codice = (document.getElementById('orgStaffCodice')?.value || '').trim().toUpperCase();

  if (!nome) {
    showGlobalMsg('Inserisci nome e cognome del membro dello staff.', 'warn');
    document.getElementById('orgStaffNome')?.focus();
    return;
  }

  if (!codice) {
    showGlobalMsg('Inserisci o genera un codice accesso per lo staff.', 'warn');
    document.getElementById('orgStaffCodice')?.focus();
    return;
  }

  const staffEsistente = getStaffEventoAttivoOrg_();
  const codiceUsato = staffEsistente.some((s) => (s.codice || '').trim().toUpperCase() === codice);
  if (codiceUsato) {
    showGlobalMsg(`Codice accesso "${codice}" già in uso da un altro membro dello staff.`, 'warn');
    document.getElementById('orgStaffCodice')?.focus();
    return;
  }

  const btn = document.getElementById('btnOrgAddStaffEvento');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiSalvaStaffEventoOrganizzatore', {
    eventoId: selEv.id,
    nome,
    ruolo,
    postazione,
    codice,
    attivo: true,
    email: APP_STATE.organizzatore.email
  })
    .then((res) => {
      document.getElementById('orgStaffEventoForm')?.reset();
      const ruoloEl = document.getElementById('orgStaffRuolo');
      if (ruoloEl) ruoloEl.value = ruolo;
      applicaDatiOrganizzatore(res);
      showToast(`Staff "${nome}" abilitato (${STAFF_RUOLI_CONFIG_[ruolo]?.label || ruolo})!`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio membro staff.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function aggiornaStatoORuoloStaffOrg_(staffId, extraPayload) {
  if (!staffId) return;
  callServer('apiToggleStaffEventoOrganizzatore', Object.assign({
    staffId,
    email: APP_STATE.organizzatore.email
  }, extraPayload || {}))
    .then((res) => {
      applicaDatiOrganizzatore(res);
      showToast('Configurazione staff aggiornata.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore aggiornamento staff.', 'err'));
}

function rimuoviStaffEventoOrg_(staffId) {
  if (!staffId) return;
  callServer('apiRimuoviStaffEventoOrganizzatore', {
    staffId,
    email: APP_STATE.organizzatore.email
  })
    .then((res) => {
      if (APP_STATE.staffGara && APP_STATE.staffGara.staff && APP_STATE.staffGara.staff.id === staffId) {
        APP_STATE.staffGara.active = false;
        APP_STATE.staffGara.staff = null;
      }
      applicaDatiOrganizzatore(res);
      showToast('Membro dello staff rimosso dall\'evento.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore rimozione staff.', 'err'));
}

/* --- Vista Organizzatore: Giorno di Gara & Elenchi Scaricabili --- */

function calcolaRiepilogoLocaleOrg_(list) {
  if (typeof calcolaRiepilogoGiornoGara_ === 'function') {
    return calcolaRiepilogoGiornoGara_(list);
  }
  const attivi = (list || []).filter((i) => i && i.stato !== 'Ritirato');
  const accreditati = attivi.filter((i) => Boolean(i.accreditato)).length;
  const pesatiList = attivi.filter((i) => hasPesoRilevatoGara_(i));
  return {
    totaleIscritti: attivi.length,
    ritirati: (list || []).length - attivi.length,
    accreditati,
    mancantiAccredito: Math.max(0, attivi.length - accreditati),
    pesati: pesatiList.length,
    inPeso: pesatiList.filter((i) => i.pesoEsito !== 'FUORI_PESO').length,
    fuoriPeso: pesatiList.filter((i) => i.pesoEsito === 'FUORI_PESO').length,
    mancantiPeso: Math.max(0, attivi.length - pesatiList.length)
  };
}

function renderInlineOpsControlsOrg_(item, ev, context) {
  if (!item || !ev) return '';
  const preset = getEventTypePresetOrg_(ev);
  const opsMeta = getEventOpsMeta_(ev.id);
  const isAgg = preset.key === 'aggiornamento';
  const attMode = opsMeta.attendanceMode || preset.attendanceModeDefault || 'checkin';
  const iscrId = escHtml_(item.id || item.atletaId || '');
  const parts = [];

  if (preset.showsPaymentStatus) {
    const payVal = item.paymentStatus || (item.accreditoPagamentoOk || item.quotaSocietaOk ? 'pagato' : 'in_sospeso');
    parts.push(`
      <label class="org-ops-field-inline">
        <span>Pagamento</span>
        <select class="org-ops-select js-org-ops-pay" data-iscr-id="${iscrId}">
          <option value="in_sospeso" ${payVal === 'in_sospeso' ? 'selected' : ''}>In sospeso</option>
          <option value="pagato" ${payVal === 'pagato' ? 'selected' : ''}>Pagato</option>
          <option value="esente" ${payVal === 'esente' ? 'selected' : ''}>Esente</option>
        </select>
      </label>
    `);
  }

  if (preset.showsExamOutcome) {
    const examVal = item.examOutcome || 'in_attesa';
    parts.push(`
      <label class="org-ops-field-inline">
        <span>Esito</span>
        <select class="org-ops-select js-org-ops-exam" data-iscr-id="${iscrId}">
          <option value="in_attesa" ${examVal === 'in_attesa' ? 'selected' : ''}>In attesa</option>
          <option value="idoneo" ${examVal === 'idoneo' ? 'selected' : ''}>Idoneo</option>
          <option value="non_idoneo" ${examVal === 'non_idoneo' ? 'selected' : ''}>Non idoneo</option>
          <option value="assente" ${examVal === 'assente' ? 'selected' : ''}>Assente</option>
        </select>
      </label>
    `);
  }

  if (isAgg && context !== 'list') {
    if (attMode === 'in_out') {
      const hasIn = Boolean(item.checkInTime);
      const hasOut = Boolean(item.checkOutTime);
      const mins = calcInOutMinutes_(item.checkInTime, item.checkOutTime);
      parts.push(`
        <button type="button" class="btn btn-sm ${hasIn ? 'btn-success' : 'btn-secondary'} js-org-ops-inout" data-iscr-id="${iscrId}" data-step="in">
          ${hasIn ? `✓ Entrata ${escHtml_(formatOraBreveOrg_(item.checkInTime))}` : 'Segna Entrata'}
        </button>
        <button type="button" class="btn btn-sm ${hasOut ? 'btn-success' : 'btn-secondary'} js-org-ops-inout" data-iscr-id="${iscrId}" data-step="out" ${!hasIn ? 'disabled' : ''}>
          ${hasOut ? `✓ Uscita ${escHtml_(formatOraBreveOrg_(item.checkOutTime))}` : 'Segna Uscita'}
        </button>
        ${mins > 0 ? `<span class="gg-mini-pill is-ok">${escHtml_(formatDurationMinutes_(mins))}</span>` : ''}
      `);
    } else {
      const present = Boolean(item.accreditato || item.attendanceSingle);
      parts.push(`
        <button type="button" class="btn btn-sm ${present ? 'btn-success' : 'btn-secondary'} js-org-ops-single" data-iscr-id="${iscrId}">
          ${present ? '✓ Presente' : 'Segna Presenza'}
        </button>
      `);
    }
  }

  if (preset.showsQuorumAndDelegations) {
    const deleg = Math.max(0, parseInt(item.delegationsCount, 10) || 0);
    if (context !== 'list') {
      const present = Boolean(item.accreditato || item.attendanceSingle);
      parts.push(`
        <button type="button" class="btn btn-sm ${present ? 'btn-success' : 'btn-secondary'} js-org-ops-single" data-iscr-id="${iscrId}">
          ${present ? '✓ Presente' : 'Segna Presenza'}
        </button>
      `);
    }
    parts.push(`
      <span class="org-ops-field-inline">
        <span>Deleghe: <strong>${deleg}</strong></span>
        <button type="button" class="btn btn-secondary btn-sm org-ops-step-btn js-org-ops-deleg" data-iscr-id="${iscrId}" data-delta="-1" aria-label="Rimuovi delega">−</button>
        <button type="button" class="btn btn-secondary btn-sm org-ops-step-btn js-org-ops-deleg" data-iscr-id="${iscrId}" data-delta="1" aria-label="Aggiungi delega">+</button>
      </span>
    `);
  }

  if (!parts.length) return '';
  return `<div class="org-inline-ops-row">${parts.join('')}</div>`;
}

function renderGgTypeOpsBar_(selEv, evIscr) {
  const bar = document.getElementById('orgGgTypeOpsBar');
  if (!bar) return;
  if (!selEv) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }
  const preset = getEventTypePresetOrg_(selEv);
  const opsMeta = getEventOpsMeta_(selEv.id);
  const attivi = (evIscr || []).filter((i) => i && i.stato !== 'Ritirato');

  if (preset.key === 'aggiornamento') {
    const attMode = opsMeta.attendanceMode || preset.attendanceModeDefault || 'in_out';
    const conEntrata = attivi.filter((i) => Boolean(i.checkInTime || i.accreditato)).length;
    const conUscita = attivi.filter((i) => Boolean(i.checkOutTime)).length;
    const totalMins = attivi.reduce((sum, i) => sum + calcInOutMinutes_(i.checkInTime, i.checkOutTime), 0);
    const completedCount = attivi.filter((i) => calcInOutMinutes_(i.checkInTime, i.checkOutTime) > 0).length;
    const avgMins = completedCount ? Math.round(totalMins / completedCount) : 0;

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="org-type-ops-head">
        <span class="org-type-ops-title">Rilevazione Presenze Corso</span>
        <div class="org-att-mode-switch" role="group" aria-label="Modalità scansione presenze">
          <button type="button" class="org-att-mode-btn js-org-att-mode-btn ${attMode === 'in_out' ? 'active' : ''}" data-att-mode="in_out">Entrata + Uscita</button>
          <button type="button" class="org-att-mode-btn js-org-att-mode-btn ${attMode === 'single' ? 'active' : ''}" data-att-mode="single">Presenza unica</button>
        </div>
      </div>
      <div class="org-type-ops-summary">
        <span>Presenti / Entrata: <strong>${conEntrata}/${attivi.length}</strong></span>
        ${attMode === 'in_out' ? `
          <span>Uscita registrata: <strong>${conUscita}</strong></span>
          <span>Ore totali: <strong>${escHtml_(formatDurationMinutes_(totalMins))}</strong>${avgMins ? ` (media ${escHtml_(formatDurationMinutes_(avgMins))})` : ''}</span>
        ` : ''}
      </div>
    `;
    return;
  }

  if (preset.showsQuorumAndDelegations) {
    const presenti = attivi.filter((i) => Boolean(i.accreditato || i.attendanceSingle)).length;
    const deleghe = attivi.reduce((sum, i) => sum + Math.max(0, parseInt(i.delegationsCount, 10) || 0), 0);
    const totaleVoti = presenti + deleghe;
    const defaultTarget = Math.max(1, Math.ceil(attivi.length / 2));
    const quorumTarget = Math.max(1, parseInt(opsMeta.quorumTarget, 10) || defaultTarget);
    const quorumOk = totaleVoti >= quorumTarget;

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="org-type-ops-head">
        <span class="org-type-ops-title">Presenze, Quorum e Deleghe</span>
        <label class="org-quorum-target-wrap">
          <span>Quorum</span>
          <input type="number" id="orgQuorumTargetInput" min="1" max="9999" value="${quorumTarget}">
          <span class="gg-mini-pill ${quorumOk ? 'is-ok' : 'is-warn'}">${quorumOk ? 'Raggiunto' : `Mancano ${quorumTarget - totaleVoti}`}</span>
        </label>
      </div>
      <div class="org-quorum-grid">
        <div class="org-quorum-tile"><span class="org-quorum-val">${presenti}</span><span class="org-quorum-lbl">Presenti</span></div>
        <div class="org-quorum-tile"><span class="org-quorum-val">${deleghe}</span><span class="org-quorum-lbl">Deleghe</span></div>
        <div class="org-quorum-tile"><span class="org-quorum-val">${totaleVoti}</span><span class="org-quorum-lbl">Totale voti</span></div>
        <div class="org-quorum-tile"><span class="org-quorum-val">${attivi.length}</span><span class="org-quorum-lbl">Aventi diritto</span></div>
      </div>
    `;
    return;
  }

  bar.classList.add('hidden');
  bar.innerHTML = '';
}

function handleIscrOpsActionOrg_(eventoId, iscrizioneId, action, value, sourceList) {
  if (!eventoId || !iscrizioneId) return false;
  const list = sourceList || getIscrizioniEventoAttivoOrg_();
  const item = list.find((i) => i && (i.id === iscrizioneId || i.atletaId === iscrizioneId));
  if (!item) return false;

  const patch = {};
  if (action === 'pay') {
    patch.paymentStatus = value;
    patch.accreditoPagamentoOk = value === 'pagato' || value === 'esente';
  } else if (action === 'exam') {
    patch.examOutcome = value;
  } else if (action === 'inout') {
    const nowIso = new Date().toISOString();
    if (value === 'in') {
      patch.checkInTime = nowIso;
      patch.accreditato = true;
      patch.accreditoDataOra = nowIso;
    } else if (value === 'out') {
      patch.checkOutTime = nowIso;
    }
  } else if (action === 'single') {
    const nextPresent = !(item.accreditato || item.attendanceSingle);
    patch.attendanceSingle = nextPresent;
    patch.accreditato = nextPresent;
    patch.accreditoDataOra = nextPresent ? new Date().toISOString() : '';
  } else if (action === 'deleg') {
    const cur = Math.max(0, parseInt(item.delegationsCount, 10) || 0);
    patch.delegationsCount = Math.max(0, cur + (parseInt(value, 10) || 0));
  }

  saveIscrOpsMeta_(eventoId, item, patch);
  Object.assign(item, patch);
  return true;
}

function renderGiornoGaraOrganizzatore_() {
  const selEv = getSelectedOrgEvent_();
  const subEl = document.getElementById('orgGgEventSubtitle');
  const listEl = document.getElementById('orgGgListaAtleti');
  const countBadge = document.getElementById('orgGgListCountBadge');
  const quickBar = document.getElementById('orgGgQuickStationsBar');
  if (!listEl) return;

  const evIscr = getIscrizioniEventoAttivoOrg_();
  if (selEv && selEv.id && typeof RaceDayStore !== 'undefined') {
    RaceDayStore.syncFromIscrizioni(selEv.id, evIscr);
  }
  renderGgTypeOpsBar_(selEv, evIscr);
  const riep = calcolaRiepilogoLocaleOrg_(evIscr);

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };
  const isGara = selEv ? isEventoGaraOrg_(selEv) : true;
  setTxt('orgGgKpiIscritti', riep.totaleIscritti);
  setTxt('orgGgKpiAccreditati', riep.accreditati);
  setTxt('orgGgKpiMancantiAcc', riep.mancantiAccredito);
  setTxt('orgGgKpiPesati', riep.pesati);
  setTxt('orgGgKpiInPeso', riep.inPeso);
  setTxt('orgGgKpiFuoriPeso', riep.fuoriPeso);

  ['orgGgKpiPesati', 'orgGgKpiInPeso', 'orgGgKpiFuoriPeso'].forEach((id) => {
    document.getElementById(id)?.closest('.gg-kpi-tile')?.classList.toggle('hidden', !isGara);
  });
  document.getElementById('orgGgExpPesoMeta')?.closest('.gg-export-item')?.classList.toggle('hidden', !isGara);
  ['IN_PESO', 'FUORI_PESO', 'DA_PESARE'].forEach((fKey) => {
    document.querySelector(`#orgGgFilterChips .gg-filter-chip[data-gg-filter="${fKey}"]`)?.classList.toggle('hidden', !isGara);
  });
  if (!isGara && ['IN_PESO', 'FUORI_PESO', 'DA_PESARE'].includes(APP_STATE.organizzatore.giornoGaraFilter)) {
    APP_STATE.organizzatore.giornoGaraFilter = 'TUTTI';
  }

  const exportSub = document.getElementById('orgGgExportSub');
  const accTitle = document.getElementById('orgGgExpAccTitle');
  const genTitle = document.getElementById('orgGgExpGenTitle');
  const accMeta = document.getElementById('orgGgExpAccMeta');
  const pesoMeta = document.getElementById('orgGgExpPesoMeta');
  const genMeta = document.getElementById('orgGgExpGenMeta');
  const searchInput = document.getElementById('orgGgSearchInput');
  if (exportSub) {
    exportSub.textContent = isGara
      ? 'Esporta file aggiornati in Excel (.xlsx) o CSV pronti per tabelloni, gestionali di gara e fogli esterni.'
      : 'Esporta file aggiornati in Excel (.xlsx) o CSV per presenze, turni/giornate e gestione evento.';
  }
  if (accTitle) accTitle.textContent = isGara ? '1. Elenco Atleti Accreditati' : '1. Elenco Presenze / Accreditati';
  if (genTitle) genTitle.textContent = isGara ? '3. Elenco Generale Stato Evento' : '2. Elenco Generale Stato Evento';
  if (accMeta) {
    accMeta.textContent = isGara
      ? `${riep.accreditati} atleti accreditati pronti per l'esportazione (${riep.mancantiAccredito} mancanti).`
      : `${riep.accreditati} presenze accreditate pronte per l'esportazione (${riep.mancantiAccredito} mancanti).`;
  }
  if (pesoMeta) pesoMeta.textContent = `${riep.pesati} atleti pesati (${riep.inPeso} in peso · ${riep.fuoriPeso} fuori peso · ${riep.mancantiPeso} da pesare).`;
  if (genMeta) genMeta.textContent = isGara
    ? `${evIscr.length} righe totali aggiornate (iscritti attivi, stato accredito, peso ed esito gara).`
    : `${evIscr.length} righe totali aggiornate (iscritti attivi, turno/giornata e presenze).`;
  if (searchInput) {
    searchInput.placeholder = isGara
      ? 'Filtra per nome, società, tessera, peso...'
      : 'Filtra per nome, società, tessera, turno...';
  }

  if (!selEv) {
    if (subEl) subEl.textContent = 'Seleziona un evento per visualizzare il riepilogo operativo.';
    if (quickBar) quickBar.innerHTML = '';
    if (countBadge) countBadge.textContent = '0 atleti';
    listEl.innerHTML = '<p class="muted">Nessun evento selezionato.</p>';
    return;
  }

  if (subEl) {
    subEl.textContent = isGara
      ? `${selEv.titolo} · ${riep.accreditati}/${riep.totaleIscritti} accreditati · ${riep.pesati}/${riep.totaleIscritti} pesati`
      : `${selEv.titolo} · ${riep.accreditati}/${riep.totaleIscritti} presenze / accreditati`;
  }

  if (quickBar) {
    const activeStaff = getStaffEventoAttivoOrg_().filter((s) => s.attivo);
    if (activeStaff.length) {
      quickBar.innerHTML = `
        <div class="gg-quick-stations-title">Avvio rapido postazione sul campo:</div>
        <div class="gg-quick-stations-btns">
          ${activeStaff.map((s) => {
            const rLbl = STAFF_RUOLI_CONFIG_[s.ruolo]?.label || s.ruolo;
            return `<button type="button" class="btn btn-secondary btn-sm js-org-launch-staff" data-staff-id="${escHtml_(s.id)}">🎯 ${escHtml_(rLbl)} (${escHtml_(s.nome)})</button>`;
          }).join('')}
        </div>
      `;
    } else {
      quickBar.innerHTML = `
        <div class="gg-quick-stations-empty">
          <span>Nessuna postazione staff attiva per questo evento.</span>
          <button type="button" class="link-subtle" id="btnGgGoToStaffSubtab">Configura Staff →</button>
        </div>
      `;
      document.getElementById('btnGgGoToStaffSubtab')?.addEventListener('click', () => switchOrgSubtab_('staff'));
    }
  }

  const curFilter = APP_STATE.organizzatore.giornoGaraFilter || 'TUTTI';
  document.querySelectorAll('#orgGgFilterChips .gg-filter-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.ggFilter === curFilter);
  });

  const q = (document.getElementById('orgGgSearchInput')?.value || '').trim().toLowerCase();
  const filtered = evIscr.filter((item) => {
    if (!item) return false;
    const isAttivo = item.stato !== 'Ritirato';
    if (curFilter === 'ACCREDITATI' && (!isAttivo || !item.accreditato)) return false;
    if (curFilter === 'MANCANTI_ACC' && (!isAttivo || item.accreditato)) return false;
    if (curFilter === 'IN_PESO' && (!isAttivo || !hasPesoRilevatoGara_(item) || item.pesoEsito === 'FUORI_PESO')) return false;
    if (curFilter === 'FUORI_PESO' && (!isAttivo || !hasPesoRilevatoGara_(item) || item.pesoEsito !== 'FUORI_PESO')) return false;
    if (curFilter === 'DA_PESARE' && (!isAttivo || hasPesoRilevatoGara_(item))) return false;

    if (q) {
      const hay = [item.cognome, item.nome, item.societa, item.fascia, item.peso, item.tessera, item.cintura]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (countBadge) {
    countBadge.textContent = filtered.length === 1 ? '1 atleta' : `${filtered.length} atleti`;
  }

  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted" style="margin-top: 8px;">Nessun atleta corrisponde al filtro selezionato.</p>';
    return;
  }

  listEl.innerHTML = filtered.map((item) => {
    const beltCls = 'belt-' + escHtml_(item.cintura || 'Bianca');
    const tatamiSt = getStatoTatamiAtleta_(item, selEv.tipo);
    const presetEv = getEventTypePresetOrg_(selEv);
    const accPill = item.accreditato
      ? `<span class="gg-mini-pill is-ok">✓ Accreditato${item.accreditoDataOra ? ' ' + escHtml_(formatOraBreveOrg_(item.accreditoDataOra)) : ''}</span>`
      : '<span class="gg-mini-pill is-warn">⏳ Da accreditare</span>';
    const pesoPill = !isGara
      ? ''
      : (hasPesoRilevatoGara_(item)
        ? `<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg · ${item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}</span>`
        : '<span class="gg-mini-pill is-neutral">⚖️ Da pesare</span>');
    const payVal = item.paymentStatus || (item.accreditoPagamentoOk || item.quotaSocietaOk ? 'pagato' : 'in_sospeso');
    const payPill = presetEv.showsPaymentStatus
      ? `<span class="gg-mini-pill ${payVal === 'pagato' || payVal === 'esente' ? 'is-ok' : 'is-warn'}">${escHtml_(formatPaymentStatusLabel_(payVal))}</span>`
      : '';
    const examVal = item.examOutcome || 'in_attesa';
    const examPill = presetEv.showsExamOutcome
      ? `<span class="gg-mini-pill ${examVal === 'idoneo' ? 'is-ok' : (examVal === 'non_idoneo' || examVal === 'assente' ? 'is-over' : 'is-neutral')}">${escHtml_(formatExamOutcomeLabel_(examVal))}</span>`
      : '';

    return `
      <div class="athlete-compact ${item.stato === 'Ritirato' ? 'is-ritirato' : ''}">
        <div class="compact-main">
          <div class="compact-info">
            <div class="compact-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)}${isGara ? ` · ${escHtml_(item.peso || 'N/D')}` : ''}</div>
            <div class="compact-meta">
              <span class="${beltCls}">${escHtml_(item.cintura || 'Bianca')}</span>
              <span>${escHtml_(item.societa || '')}</span>
              <span>${escHtml_(item.fascia || '')} (${escHtml_(item.sesso || 'M')})</span>
              ${item.tessera ? `<span>· Tess: ${escHtml_(item.tessera)}</span>` : ''}
            </div>
          </div>
          <span class="gg-tatami-pill ${tatamiSt.cls}">${escHtml_(tatamiSt.short || tatamiSt.label)}</span>
        </div>
        <div class="gg-inline-pills-row">
          ${item.stato === 'Ritirato' ? '<span class="gg-mini-pill is-over">Ritirato</span>' : `${accPill}${pesoPill}${payPill}${examPill}`}
        </div>
        ${item.stato !== 'Ritirato' ? renderInlineOpsControlsOrg_(item, selEv, 'gg') : ''}
      </div>
    `;
  }).join('');
}

function buildSlugEventoExport_(ev) {
  const raw = String((ev && ev.titolo) || 'evento').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return raw.slice(0, 36) || 'evento';
}

function ordinaIscrizioniOperativeExport_(list) {
  return (list || []).slice().sort((a, b) => {
    const sCmp = String(a.societa || '').localeCompare(String(b.societa || ''), 'it');
    if (sCmp !== 0) return sCmp;
    const fCmp = String(a.fascia || '').localeCompare(String(b.fascia || ''), 'it');
    if (fCmp !== 0) return fCmp;
    const pCmp = String(a.peso || '').localeCompare(String(b.peso || ''), 'it');
    if (pCmp !== 0) return pCmp;
    const cCmp = String(a.cognome || '').localeCompare(String(b.cognome || ''), 'it');
    if (cCmp !== 0) return cCmp;
    return String(a.nome || '').localeCompare(String(b.nome || ''), 'it');
  });
}

function esportaElencoGiornoGaraOrg_(tipoElenco, format) {
  const selEv = getSelectedOrgEvent_();
  if (!selEv) {
    showGlobalMsg('Seleziona prima un evento.', 'warn');
    return;
  }
  if (typeof downloadSpreadsheetFile_ !== 'function') {
    showGlobalMsg('Modulo esportazione non disponibile. Ricarica la pagina.', 'err');
    return;
  }

  const allIscr = ordinaIscrizioniOperativeExport_(getIscrizioniEventoAttivoOrg_());
  const isGara = isEventoGaraOrg_(selEv);
  const slug = buildSlugEventoExport_(selEv);
  const fmt = format === 'csv' ? 'csv' : 'xlsx';
  let headers = [];
  let rows = [];
  let baseFilename = '';

  if (tipoElenco === 'accreditati') {
    const list = allIscr.filter((i) => i && i.stato !== 'Ritirato' && Boolean(i.accreditato));
    if (!list.length) {
      showGlobalMsg('Nessun atleta risulta ancora accreditato per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-accreditati-${slug}`;
    headers = isGara
      ? [
        'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
        'Categoria Peso', 'N. Tessera', 'ID Federale', 'Turno',
        'Pagamento / Quota', 'Stato Accredito', 'Ora Accredito', 'Operatore Accredito', 'Note Accredito'
      ]
      : [
        'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
        'N. Tessera', 'ID Federale', 'Turno / Giornata',
        'Pagamento / Quota', 'Presenza / Accredito', 'Ora Accredito', 'Operatore Accredito', 'Note Accredito'
      ];
    rows = list.map((i) => {
      const base = [
        i.societa || '',
        i.cognome || '',
        i.nome || '',
        i.sesso || 'M',
        getValoreCampoIscrittoOrg_(i, 'anno'),
        i.fascia || '',
        i.cintura || ''
      ];
      if (isGara) base.push(i.peso || '');
      return base.concat([
        i.tessera || '',
        i.idFederale || '',
        i.turno || '',
        (i.accreditoPagamentoOk || i.quotaSocietaOk) ? 'Regolare' : 'Da verificare',
        'ACCREDITATO',
        formatDataOraNotificaOrg_(i.accreditoDataOra),
        i.accreditoOperatore || '',
        i.accreditoNota || ''
      ]);
    });
  } else if (tipoElenco === 'pesati') {
    const list = allIscr.filter((i) => i && i.stato !== 'Ritirato' && hasPesoRilevatoGara_(i));
    if (!list.length) {
      showGlobalMsg('Nessun atleta ha ancora effettuato il controllo peso per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-controllo-peso-${slug}`;
    headers = [
      'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
      'Categoria Iscritta', 'Peso Rilevato (kg)', 'Scarto (kg)', 'Esito Peso',
      'Stato Accredito', 'Ora Peso', 'Operatore Peso', 'Note Peso', 'N. Tessera'
    ];
    rows = list.map((i) => [
      i.societa || '',
      i.cognome || '',
      i.nome || '',
      i.sesso || 'M',
      getValoreCampoIscrittoOrg_(i, 'anno'),
      i.fascia || '',
      i.cintura || '',
      i.peso || '',
      formatKgValueOrg_(i.pesoUfficialeKg),
      formatScartoKgOrg_(i.pesoScartoKg),
      i.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO',
      i.accreditato ? 'ACCREDITATO' : 'DA ACCREDITARE',
      formatDataOraNotificaOrg_(i.pesoDataOra),
      i.pesoOperatore || '',
      i.pesoNota || '',
      i.tessera || ''
    ]);
  } else {
    if (!allIscr.length) {
      showGlobalMsg('Nessun iscritto presente per questo evento.', 'warn');
      return;
    }
    baseFilename = `sportpass-stato-evento-${slug}`;
    headers = isGara
      ? [
        'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
        'Categoria Peso', 'N. Tessera', 'ID Federale', 'Turno',
        'Stato Iscrizione', 'Pagamento / Quota', 'Accreditato', 'Ora Accredito',
        'Peso Rilevato (kg)', 'Scarto (kg)', 'Esito Peso', 'Idoneità Gara / Tatami'
      ]
      : [
        'Società', 'Cognome', 'Nome', 'Sesso', 'Anno', 'Classe', 'Cintura',
        'N. Tessera', 'ID Federale', 'Turno / Giornata',
        'Stato Iscrizione', 'Pagamento / Quota', 'Presenza / Accredito', 'Ora Accredito',
        'Stato Operativo'
      ];
    rows = allIscr.map((i) => {
      const tatamiSt = getStatoTatamiAtleta_(i, selEv.tipo);
      const base = [
        i.societa || '',
        i.cognome || '',
        i.nome || '',
        i.sesso || 'M',
        getValoreCampoIscrittoOrg_(i, 'anno'),
        i.fascia || '',
        i.cintura || ''
      ];
      if (isGara) base.push(i.peso || '');
      base.push(
        i.tessera || '',
        i.idFederale || '',
        i.turno || '',
        i.stato || 'Confermato',
        (i.accreditoPagamentoOk || i.quotaSocietaOk) ? 'Regolare' : 'Da verificare',
        i.accreditato ? 'SI' : 'NO',
        formatDataOraNotificaOrg_(i.accreditoDataOra)
      );
      if (isGara) {
        const hasP = hasPesoRilevatoGara_(i);
        const esitoP = hasP ? (i.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO') : 'DA PESARE';
        base.push(
          hasP ? formatKgValueOrg_(i.pesoUfficialeKg) : '',
          hasP ? formatScartoKgOrg_(i.pesoScartoKg) : '',
          esitoP
        );
      }
      base.push(tatamiSt.short || tatamiSt.label);
      return base;
    });
  }

  const ok = downloadSpreadsheetFile_(baseFilename + '.' + fmt, headers, rows, fmt);
  if (ok) {
    showToast(`File ${fmt.toUpperCase()} scaricato (${rows.length} atleti)!`);
  }
}

/* ==========================================================================
   MODALITÀ OPERATIVA STAFF (#sec-staffGara) - SCANNER QR & FALLBACK MANUALE
   ========================================================================== */

function saveSessioneStaffGara_(staff, fromOrg) {
  try {
    if (!staff || !staff.id) return;
    sessionStorage.setItem(STAFF_GARA_SESSION_KEY_, JSON.stringify({
      staffId: staff.id,
      eventoId: staff.eventoId,
      codice: staff.codice,
      fromOrganizzatore: Boolean(fromOrg)
    }));
  } catch (e) {}
}

function clearSessioneStaffGara_() {
  try {
    sessionStorage.removeItem(STAFF_GARA_SESSION_KEY_);
  } catch (e) {}
}

function ripristinaSessioneStaffGara_() {
  try {
    const raw = sessionStorage.getItem(STAFF_GARA_SESSION_KEY_);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || (!saved.staffId && !saved.codice)) return;
    callServer('apiGetDatiStaffGara', {
      staffId: saved.staffId || '',
      eventoId: saved.eventoId || '',
      codice: saved.codice || ''
    })
      .then((res) => {
        if (res && res.staff && res.evento) {
          applicaStatoPostazioneStaff_(res, Boolean(saved.fromOrganizzatore), false);
        }
      })
      .catch(() => clearSessioneStaffGara_());
  } catch (e) {}
}

function apriVistaAccessoStaffGara_() {
  switchTab('sec-staffGara');
  if (APP_STATE.staffGara && APP_STATE.staffGara.active && APP_STATE.staffGara.staff) {
    mostraModalitaOperativaStaffUI_(true);
    ricaricaDatiPostazioneStaff_(true);
    return;
  }
  mostraModalitaOperativaStaffUI_(false);
  callServer('apiGetEventiPerAccessoStaff', {})
    .then((res) => {
      const sel = document.getElementById('staffLoginEventoSelect');
      if (!sel) return;
      const gare = hydrateEventiWithExtraMeta_((res && res.gareList) || APP_STATE.gareList || []);
      sel.innerHTML = '<option value="">Riconosci automaticamente dal codice</option>' +
        gare.map((g) => `<option value="${escHtml_(g.id)}">${escHtml_(g.titolo || 'Evento')} (${escHtml_(g.data || g.tipo || '')})</option>`).join('');
    })
    .catch(() => {});
  setTimeout(() => document.getElementById('staffLoginCodiceInput')?.focus(), 80);
}

function avviaPostazioneStaffDaOrg_(staffId) {
  const selEv = getSelectedOrgEvent_();
  if (!staffId || !selEv) return;

  callServer('apiAccessoStaffGara', {
    staffId,
    eventoId: selEv.id
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, true, true);
      showToast(`Postazione ${STAFF_RUOLI_CONFIG_[res.staff.ruolo]?.label || res.staff.ruolo} attiva!`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Impossibile avviare la postazione staff.', 'warn'));
}

function eseguiLoginStaffGara_(event) {
  if (event) event.preventDefault();
  const eventoId = document.getElementById('staffLoginEventoSelect')?.value || '';
  const codice = (document.getElementById('staffLoginCodiceInput')?.value || '').trim().toUpperCase();
  if (!codice) {
    showGlobalMsg('Inserisci il Codice Operativo assegnato dall\'Organizzatore.', 'warn');
    document.getElementById('staffLoginCodiceInput')?.focus();
    return;
  }

  const btn = document.getElementById('btnStaffGaraLogin');
  setBtnBusy(btn, true, 'Verifica...');

  callServer('apiAccessoStaffGara', { eventoId, codice })
    .then((res) => {
      const inp = document.getElementById('staffLoginCodiceInput');
      if (inp) inp.value = '';
      applicaStatoPostazioneStaff_(res, false, true);
      showToast(`Benvenuto ${res.staff.nome} · ${STAFF_RUOLI_CONFIG_[res.staff.ruolo]?.label || res.staff.ruolo}`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Codice operativo non valido o postazione disattivata.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function applicaStatoPostazioneStaff_(res, fromOrganizzatore, navigateNow) {
  if (!res || !res.staff || !res.evento) return;
  const prevRole = APP_STATE.staffGara && APP_STATE.staffGara.staff ? APP_STATE.staffGara.staff.ruolo : '';
  const prevSelId = APP_STATE.staffGara ? APP_STATE.staffGara.selectedIscrizioneId : '';
  const roleChanged = prevRole !== res.staff.ruolo;

  const defaultFilterByRole = {
    ACCREDITI: 'DA_ACCREDITARE',
    PESO: 'DA_PESARE',
    TATAMI: 'TUTTI',
    ARBITRI: 'TUTTI'
  };

  APP_STATE.staffGara = {
    active: true,
    fromOrganizzatore: Boolean(fromOrganizzatore),
    staff: res.staff,
    evento: res.evento,
    iscrizioni: Array.isArray(res.iscrizioni)
      ? res.iscrizioni.map((it) => mergeIscrOpsMeta_(res.evento ? res.evento.id : '', it))
      : [],
    riepilogo: res.riepilogo || calcolaRiepilogoLocaleOrg_(res.iscrizioni || []),
    selectedIscrizioneId: roleChanged ? '' : prevSelId,
    listFilter: roleChanged
      ? (defaultFilterByRole[res.staff.ruolo] || 'TUTTI')
      : (APP_STATE.staffGara?.listFilter || defaultFilterByRole[res.staff.ruolo] || 'TUTTI')
  };

  saveSessioneStaffGara_(res.staff, fromOrganizzatore);

  if (typeof RaceDayStore !== 'undefined' && res.evento && res.evento.id) {
    RaceDayStore.syncFromIscrizioni(res.evento.id, APP_STATE.staffGara.iscrizioni);
  }

  if (navigateNow) {
    switchTab('sec-staffGara');
  }
  mostraModalitaOperativaStaffUI_(true);
  renderPostazioneOperativaStaff_();
}

function ricaricaDatiPostazioneStaff_(silent) {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff) return Promise.resolve();

  return callServer('apiGetDatiStaffGara', {
    staffId: sg.staff.id,
    eventoId: sg.staff.eventoId,
    codice: sg.staff.codice
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
    })
    .catch((err) => {
      if (!silent) showGlobalMsg(err.message || 'Sessione postazione terminata.', 'warn');
      esciPostazioneStaffGara_();
    });
}

function mostraModalitaOperativaStaffUI_(isOperational) {
  document.getElementById('staffGaraAuthCard')?.classList.toggle('hidden', Boolean(isOperational));
  document.getElementById('staffGaraOperativaView')?.classList.toggle('hidden', !isOperational);
  const camHelp = document.getElementById('staffQrCamHelpBox');
  if (camHelp && !isOperational) camHelp.classList.add('hidden');
}

function esciPostazioneStaffGara_() {
  fermaFotocameraQrStaff_();
  const returnToOrg = Boolean(APP_STATE.staffGara && APP_STATE.staffGara.fromOrganizzatore && APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn);
  clearSessioneStaffGara_();
  _staffLastUnregisteredScan = null;
  _staffPesoManualEsitoOverride = '';
  APP_STATE.staffGara = {
    active: false,
    fromOrganizzatore: false,
    staff: null,
    evento: null,
    iscrizioni: [],
    riepilogo: null,
    selectedIscrizioneId: '',
    listFilter: 'TUTTI'
  };
  mostraModalitaOperativaStaffUI_(false);
  if (returnToOrg) {
    switchTab('sec-organizzatore');
  } else {
    switchTab('home');
  }
}

/* --- Fotocamera QR con controllo esplicito e gestione permessi/errori --- */

function fermaFotocameraQrStaff_() {
  _staffQrScanningActive = false;
  if (_staffQrScanTimer) {
    clearTimeout(_staffQrScanTimer);
    _staffQrScanTimer = null;
  }
  if (_staffQrStream) {
    try {
      _staffQrStream.getTracks().forEach((t) => t.stop());
    } catch (e) {}
    _staffQrStream = null;
  }
  const video = document.getElementById('staffQrVideo');
  if (video) {
    try {
      video.pause();
      video.srcObject = null;
    } catch (e) {}
  }
  document.getElementById('staffQrScannerWrap')?.classList.add('hidden');
  document.getElementById('btnStaffStopQrCam')?.classList.add('hidden');
  document.getElementById('btnStaffStartQrCam')?.classList.remove('hidden');
}

function mostraIstruzioniSbloccoFotocameraStaff_(titolo, descrizione) {
  const box = document.getElementById('staffQrCamHelpBox');
  const titleEl = document.getElementById('staffQrCamHelpTitle');
  const descEl = document.getElementById('staffQrCamHelpDesc');
  if (titleEl) titleEl.textContent = titolo || 'Permesso fotocamera negato o non disponibile';
  if (descEl) {
    descEl.textContent = descrizione || 'Sblocca il permesso fotocamera dal browser seguendo i passaggi rapidi, oppure usa subito la ricerca manuale qui sotto.';
  }
  if (box) box.classList.remove('hidden');
  document.getElementById('staffManualSearchInput')?.focus();
}

let _jsQrLoadPromise = null;

function loadJsQrFallback_() {
  if (typeof window.jsQR === 'function') return Promise.resolve(window.jsQR);
  if (_jsQrLoadPromise) return _jsQrLoadPromise;
  _jsQrLoadPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
    script.async = true;
    const timer = setTimeout(() => {
      _jsQrLoadPromise = null;
      resolve(null);
    }, 5000);
    script.onload = () => {
      clearTimeout(timer);
      const fn = typeof window.jsQR === 'function' ? window.jsQR : null;
      if (!fn) _jsQrLoadPromise = null;
      resolve(fn);
    };
    script.onerror = () => {
      clearTimeout(timer);
      _jsQrLoadPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });
  return _jsQrLoadPromise;
}

async function avviaFotocameraQrStaff_() {
  fermaFotocameraQrStaff_();
  document.getElementById('staffQrCamHelpBox')?.classList.add('hidden');

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    mostraIstruzioniSbloccoFotocameraStaff_(
      'Fotocamera non supportata su questo browser/connessione',
      'L\'accesso fotocamera richiede HTTPS o localhost su un browser compatibile. Usa subito la ricerca manuale rapida qui sotto per nome, tessera o codice.'
    );
    return;
  }

  const btnStart = document.getElementById('btnStaffStartQrCam');
  setBtnBusy(btnStart, true, 'Richiesta permesso...');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    _staffQrStream = stream;
    const video = document.getElementById('staffQrVideo');
    const wrap = document.getElementById('staffQrScannerWrap');
    const statusEl = document.getElementById('staffQrScanStatus');

    if (video) {
      video.srcObject = stream;
      await video.play().catch(() => {});
    }
    if (wrap) wrap.classList.remove('hidden');
    document.getElementById('btnStaffStartQrCam')?.classList.add('hidden');
    document.getElementById('btnStaffStopQrCam')?.classList.remove('hidden');

    if (typeof window.BarcodeDetector !== 'function') {
      if (statusEl) {
        statusEl.textContent = 'Caricamento lettore QR compatibile...';
      }
      const jsQrFn = await loadJsQrFallback_();
      if (!_staffQrStream) return;
      if (typeof jsQrFn !== 'function') {
        if (statusEl) {
          statusEl.textContent = 'Fotocamera attiva. Scansione automatica non disponibile offline: usa la ricerca rapida qui sotto.';
        }
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (statusEl) statusEl.textContent = 'Inquadra il QR code del Passaporto Atleta...';
      _staffQrScanningActive = true;

      const scanCanvasTick = () => {
        if (!_staffQrScanningActive || !_staffQrStream) return;
        try {
          if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && ctx) {
            const maxDim = 720;
            const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
            const w = Math.max(1, Math.round(video.videoWidth * scale));
            const h = Math.max(1, Math.round(video.videoHeight * scale));
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const code = jsQrFn(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
            const rawVal = code && code.data ? String(code.data).trim() : '';
            if (rawVal) {
              try {
                if (navigator.vibrate) navigator.vibrate(60);
              } catch (e) {}
              fermaFotocameraQrStaff_();
              gestisciScansioneOCodiceAtletaStaff_(rawVal, true);
              return;
            }
          }
        } catch (e) {}
        if (_staffQrScanningActive) {
          _staffQrScanTimer = setTimeout(scanCanvasTick, 240);
        }
      };
      _staffQrScanTimer = setTimeout(scanCanvasTick, 240);
      return;
    }

    let detector = null;
    try {
      detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    } catch (e) {
      detector = new window.BarcodeDetector();
    }

    if (statusEl) statusEl.textContent = 'Inquadra il QR code del Passaporto Atleta...';
    _staffQrScanningActive = true;

    const scanTick = async () => {
      if (!_staffQrScanningActive || !_staffQrStream) return;
      try {
        if (video && video.readyState >= 2) {
          const codes = await detector.detect(video);
          if (Array.isArray(codes) && codes.length > 0 && codes[0].rawValue) {
            const rawVal = String(codes[0].rawValue).trim();
            if (rawVal) {
              try {
                if (navigator.vibrate) navigator.vibrate(60);
              } catch (e) {}
              fermaFotocameraQrStaff_();
              gestisciScansioneOCodiceAtletaStaff_(rawVal, true);
              return;
            }
          }
        }
      } catch (e) {}
      if (_staffQrScanningActive) {
        _staffQrScanTimer = setTimeout(scanTick, 220);
      }
    };
    _staffQrScanTimer = setTimeout(scanTick, 220);
  } catch (err) {
    fermaFotocameraQrStaff_();
    const errName = String((err && err.name) || '');
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Permesso fotocamera negato',
        'Hai negato o bloccato l\'accesso alla fotocamera. Sbloccalo dalle impostazioni del browser o cerca subito l\'atleta manualmente qui sotto.'
      );
    } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Nessuna fotocamera rilevata sul dispositivo',
        'Non è stata trovata una fotocamera disponibile. Usa subito la ricerca rapida qui sotto per nome, tessera o codice.'
      );
    } else {
      mostraIstruzioniSbloccoFotocameraStaff_(
        'Impossibile avviare la fotocamera',
        'La fotocamera potrebbe essere occupata da un\'altra applicazione. Puoi riprovare o usare subito la ricerca manuale qui sotto.'
      );
    }
  } finally {
    setBtnBusy(btnStart, false);
  }
}

/* --- Parsing QR Passaporto SportPass e Ricerca Rapida Atleta --- */

function parsePayloadQrSportPass_(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt) return null;

  const parsed = {
    isSportPassQr: /SPORTPASS\s+JUDO/i.test(txt),
    id: '',
    nomeCompleto: '',
    tessera: '',
    societa: '',
    fascia: '',
    peso: '',
    cintura: '',
    raw: txt
  };

  if (txt.includes('\n') || parsed.isSportPassQr) {
    txt.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^([A-Za-zÀ-ÿ\s]+):\s*(.+)$/);
      if (!m) return;
      const k = m[1].trim().toLowerCase();
      const v = m[2].trim();
      if (k === 'id') parsed.id = v;
      else if (k === 'nome') parsed.nomeCompleto = v;
      else if (k === 'tessera') parsed.tessera = v;
      else if (k === 'societa' || k === 'società') parsed.societa = v;
      else if (k === 'classe') parsed.fascia = v;
      else if (k === 'peso') parsed.peso = v;
      else if (k === 'cintura') parsed.cintura = v;
    });
    return parsed;
  }

  parsed.id = txt;
  parsed.tessera = txt;
  parsed.nomeCompleto = txt;
  return parsed;
}

function gestisciScansioneOCodiceAtletaStaff_(rawText, fromQr) {
  const info = parsePayloadQrSportPass_(rawText);
  if (!info) return;
  const list = (APP_STATE.staffGara && APP_STATE.staffGara.iscrizioni) || [];
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const qId = norm(info.id);
  const qTess = norm(info.tessera);
  const qName = norm(info.nomeCompleto);

  let found = null;
  if (qId) {
    found = list.find((i) => i && (norm(i.atletaId) === qId || norm(i.id) === qId)) || null;
  }
  if (!found && qTess) {
    found = list.find((i) => i && (norm(i.tessera) === qTess || norm(i.idFederale) === qTess || norm(i.cf) === qTess)) || null;
  }
  if (!found && qName) {
    found = list.find((i) => {
      if (!i) return false;
      const cn = norm(`${i.cognome || ''} ${i.nome || ''}`);
      const nc = norm(`${i.nome || ''} ${i.cognome || ''}`);
      return cn === qName || nc === qName;
    }) || null;
  }

  if (found) {
    _staffLastUnregisteredScan = null;
    selezionaAtletaOperativoStaff_(found.id, true);
    showToast(fromQr ? `QR letto: ${found.cognome} ${found.nome}` : `Atleta selezionato: ${found.cognome} ${found.nome}`);
    return;
  }

  if (info.isSportPassQr) {
    _staffLastUnregisteredScan = info;
    APP_STATE.staffGara.selectedIscrizioneId = '__UNREGISTERED__';
    renderSchedaOperativaAtletaStaff_();
    document.getElementById('staffAtletaCardWrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showGlobalMsg(`Atleta "${info.nomeCompleto || info.tessera || info.id}" non risulta iscritto a questo evento.`, 'warn');
    return;
  }

  const searchInp = document.getElementById('staffManualSearchInput');
  if (searchInp) {
    searchInp.value = info.raw;
    renderRisultatiRicercaManualeStaff_();
  }
  showGlobalMsg('Nessun iscritto trovato con questo codice.', 'warn');
}

function selezionaAtletaOperativoStaff_(iscrizioneId, scrollCard) {
  if (!APP_STATE.staffGara) return;
  _staffLastUnregisteredScan = null;
  _staffPesoManualEsitoOverride = '';
  APP_STATE.staffGara.selectedIscrizioneId = String(iscrizioneId || '');
  renderRisultatiRicercaManualeStaff_();
  renderSchedaOperativaAtletaStaff_();
  if (scrollCard) {
    setTimeout(() => {
      document.getElementById('staffAtletaCardWrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  }
}

function getQuickFiltersPerRuoloStaff_(ruolo, isGara = true) {
  if (ruolo === 'ACCREDITI') {
    return [
      { key: 'DA_ACCREDITARE', label: 'Da accreditare' },
      { key: 'ACCREDITATI', label: 'Accreditati' },
      { key: 'TUTTI', label: 'Tutti' }
    ];
  }
  if (ruolo === 'PESO' && isGara) {
    return [
      { key: 'DA_PESARE', label: 'Da pesare' },
      { key: 'IN_PESO', label: 'In peso' },
      { key: 'FUORI_PESO', label: 'Fuori peso' },
      { key: 'TUTTI', label: 'Tutti' }
    ];
  }
  return [
    { key: 'TUTTI', label: 'Tutti gli iscritti' },
    { key: 'IDONEI', label: isGara ? 'Idonei gara' : 'Idonei' },
    { key: 'ATTENZIONE', label: isGara ? 'Incompleti / Fuori peso' : 'Da accreditare' }
  ];
}

function renderPostazioneOperativaStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;

  const roleCfg = STAFF_RUOLI_CONFIG_[sg.staff.ruolo] || STAFF_RUOLI_CONFIG_.ACCREDITI;
  const roleBadge = document.getElementById('staffStationRoleBadge');
  const evTitle = document.getElementById('staffStationEventTitle');
  const opMeta = document.getElementById('staffStationOperatorMeta');
  const exitBtn = document.getElementById('btnStaffGaraExit');
  const countersEl = document.getElementById('staffStationCounters');
  const quickFiltersEl = document.getElementById('staffStationQuickFilters');

  if (roleBadge) {
    roleBadge.className = `staff-role-pill role-${sg.staff.ruolo}`;
    roleBadge.textContent = roleCfg.badge;
  }
  if (evTitle) evTitle.textContent = sg.evento.titolo || 'Evento';
  if (opMeta) {
    const parts = [`Operatore: ${sg.staff.nome}`, sg.staff.postazione || '', `Codice ${sg.staff.codice}`].filter(Boolean);
    opMeta.textContent = parts.join(' · ');
  }
  if (exitBtn) {
    exitBtn.textContent = (sg.fromOrganizzatore && APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn)
      ? '← Torna a Organizzatore'
      : 'Esci Postazione';
  }

  const isGara = isEventoGaraOrg_(sg.evento);
  const riep = sg.riepilogo || calcolaRiepilogoLocaleOrg_(sg.iscrizioni);
  if (countersEl) {
    countersEl.innerHTML = `
      <span class="staff-counter-chip">Iscritti: <strong>${riep.totaleIscritti}</strong></span>
      <span class="staff-counter-chip is-ok">Accreditati: <strong>${riep.accreditati}/${riep.totaleIscritti}</strong></span>
      ${isGara ? `<span class="staff-counter-chip is-blue">Pesati: <strong>${riep.pesati}/${riep.totaleIscritti}</strong></span>` : ''}
      ${isGara && riep.fuoriPeso > 0 ? `<span class="staff-counter-chip is-over">Fuori peso: <strong>${riep.fuoriPeso}</strong></span>` : ''}
    `;
  }

  if (quickFiltersEl) {
    const chips = getQuickFiltersPerRuoloStaff_(sg.staff.ruolo, isGara);
    if (!chips.some((c) => c.key === sg.listFilter)) {
      sg.listFilter = chips[0].key;
    }
    quickFiltersEl.innerHTML = chips.map((c) =>
      `<button type="button" class="gg-filter-chip ${sg.listFilter === c.key ? 'active' : ''}" data-staff-filter="${c.key}">${escHtml_(c.label)}</button>`
    ).join('');
  }

  renderRisultatiRicercaManualeStaff_();
  renderSchedaOperativaAtletaStaff_();
}

function getFilteredStaffAthleteList_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !Array.isArray(sg.iscrizioni)) return [];
  const rawQ = (document.getElementById('staffManualSearchInput')?.value || '').trim();
  const q = rawQ.toLowerCase();
  const clearBtn = document.getElementById('btnStaffClearSearch');
  if (clearBtn) clearBtn.classList.toggle('hidden', !rawQ);

  const flt = sg.listFilter || 'TUTTI';
  const tipoEv = sg.evento ? sg.evento.tipo : 'GARA';

  return sg.iscrizioni.filter((item) => {
    if (!item) return false;
    // Se l'operatore digita una ricerca diretta, cerca su tutti gli iscritti dell'evento senza nascondere nessuno
    if (!q) {
      const att = item.stato !== 'Ritirato';
      if (flt === 'DA_ACCREDITARE' && (!att || item.accreditato)) return false;
      if (flt === 'ACCREDITATI' && (!att || !item.accreditato)) return false;
      if (flt === 'DA_PESARE' && (!att || hasPesoRilevatoGara_(item))) return false;
      if (flt === 'IN_PESO' && (!att || !hasPesoRilevatoGara_(item) || item.pesoEsito === 'FUORI_PESO')) return false;
      if (flt === 'FUORI_PESO' && (!att || !hasPesoRilevatoGara_(item) || item.pesoEsito !== 'FUORI_PESO')) return false;
      if (flt === 'IDONEI' && getStatoTatamiAtleta_(item, tipoEv).code !== 'IDONEO') return false;
      if (flt === 'ATTENZIONE' && getStatoTatamiAtleta_(item, tipoEv).code === 'IDONEO') return false;
    } else {
      const hay = [
        item.cognome,
        item.nome,
        `${item.cognome || ''} ${item.nome || ''}`,
        `${item.nome || ''} ${item.cognome || ''}`,
        item.tessera,
        item.atletaId,
        item.id,
        item.idFederale,
        item.societa,
        item.fascia,
        item.peso
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderRisultatiRicercaManualeStaff_() {
  const box = document.getElementById('staffManualResultsList');
  const sg = APP_STATE.staffGara;
  if (!box || !sg) return;

  const list = getFilteredStaffAthleteList_();
  if (!list.length) {
    box.innerHTML = '<div class="staff-manual-empty">Nessun atleta trovato con questo criterio.</div>';
    return;
  }

  const selId = sg.selectedIscrizioneId || '';
  box.innerHTML = list.slice(0, 30).map((item) => {
    const isSel = item.id === selId;
    const isRit = item.stato === 'Ritirato';
    const hasP = hasPesoRilevatoGara_(item);
    const rightBadges = [];
    if (isRit) {
      rightBadges.push('<span class="gg-mini-pill is-over">Ritirato</span>');
    } else {
      if (item.accreditato) rightBadges.push('<span class="gg-mini-pill is-ok">✓ Acc.</span>');
      if (hasP) {
        rightBadges.push(`<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg</span>`);
      }
    }

    return `
      <button type="button" class="staff-athlete-pick-btn ${isSel ? 'is-selected' : ''}" role="option" aria-selected="${isSel ? 'true' : 'false'}" data-iscr-id="${escHtml_(item.id)}">
        <div class="staff-pick-main">
          <span class="staff-pick-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)}</span>
          <span class="staff-pick-meta">${escHtml_(item.societa || '')} · ${escHtml_(item.fascia || '')} · <strong>${escHtml_(item.peso || 'N/D')}</strong>${item.tessera ? ` · Tess. ${escHtml_(item.tessera)}` : ''}</span>
        </div>
        <div class="staff-pick-badges">${rightBadges.join('')}</div>
      </button>
    `;
  }).join('');
}

function renderSchedaOperativaAtletaStaff_() {
  const wrap = document.getElementById('staffAtletaCardWrap');
  const sg = APP_STATE.staffGara;
  if (!wrap || !sg || !sg.staff) return;

  if (sg.selectedIscrizioneId === '__UNREGISTERED__' && _staffLastUnregisteredScan) {
    const u = _staffLastUnregisteredScan;
    wrap.classList.remove('hidden');
    wrap.innerHTML = `
      <div class="staff-op-alert is-over">
        <strong>✕ ATLETA NON ISCRITTO A QUESTO EVENTO</strong>
        <p>Il QR letto è valido su SportPass ma l'atleta non risulta nell'elenco iscritti di <strong>${escHtml_(sg.evento?.titolo || 'questa gara')}</strong>.</p>
      </div>
      <div class="staff-essential-grid">
        <div class="staff-ess-item"><span class="staff-ess-lbl">Nominativo QR</span><span class="staff-ess-val">${escHtml_(u.nomeCompleto || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Tessera / ID</span><span class="staff-ess-val">${escHtml_(u.tessera || u.id || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Società</span><span class="staff-ess-val">${escHtml_(u.societa || 'N/D')}</span></div>
        <div class="staff-ess-item"><span class="staff-ess-lbl">Classe / Categoria</span><span class="staff-ess-val">${escHtml_([u.fascia, u.peso].filter(Boolean).join(' · ') || 'N/D')}</span></div>
      </div>
      <button type="button" class="btn btn-secondary staff-big-btn" id="btnStaffNextAtleta" style="margin-top: 12px;">Nuova Scansione / Cerca Altro Atleta</button>
    `;
    return;
  }

  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId) || null;
  if (!item) {
    wrap.classList.add('hidden');
    wrap.innerHTML = '';
    return;
  }

  wrap.classList.remove('hidden');
  const ruolo = sg.staff.ruolo;
  const tipoEv = sg.evento ? sg.evento.tipo : 'GARA';
  const isGaraEv = isEventoGaraOrg_(tipoEv);
  const isRitirato = item.stato === 'Ritirato';
  const hasPeso = isGaraEv && hasPesoRilevatoGara_(item);
  const beltCls = 'belt-' + escHtml_(item.cintura || 'Bianca');
  const tatamiSt = getStatoTatamiAtleta_(item, tipoEv);
  const todayIso = new Date().toISOString().slice(0, 10);
  const certScaduto = Boolean(item.scadCert && item.scadCert < todayIso);

  const accBadgeHtml = item.accreditato
    ? `<span class="gg-mini-pill is-ok">✓ Accreditato${item.accreditoDataOra ? ' ore ' + escHtml_(formatOraBreveOrg_(item.accreditoDataOra)) : ''}</span>`
    : '<span class="gg-mini-pill is-warn">⏳ Non ancora accreditato</span>';

  const pesoBadgeHtml = !isGaraEv
    ? ''
    : (hasPeso
      ? `<span class="gg-mini-pill ${item.pesoEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok'}">⚖️ ${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg · ${item.pesoEsito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}</span>`
      : '<span class="gg-mini-pill is-neutral">⚖️ Peso non registrato</span>');

  let roleBodyHtml = '';

  if (isRitirato) {
    roleBodyHtml = `
      <div class="staff-op-alert is-over">
        <strong>✕ ATLETA RITIRATO DALLA GARA</strong>
        <p>Questa iscrizione risulta ritirata. Non sono abilitate conferme di accredito o peso.</p>
      </div>
    `;
  } else if (ruolo === 'ACCREDITI') {
    const pagChecked = item.accreditato ? Boolean(item.accreditoPagamentoOk) : Boolean(item.quotaSocietaOk || !sg.evento?.quota);
    const docChecked = item.accreditato ? (item.accreditoDocOk !== false) : true;
    const quotaInfo = sg.evento?.quota ? `Quota evento: ${sg.evento.quota}` : ' Evento gratuito / Quota gestita da società';

    roleBodyHtml = `
      <div class="staff-role-action-box">
        <div class="staff-role-box-title">Operazioni Postazione Accrediti</div>
        <div class="staff-doc-hints">
          <span>Iscrizione: <strong>${escHtml_(item.stato || 'Confermato')}</strong></span>
          <span>· ${escHtml_(quotaInfo)}</span>
          ${item.scadCert ? `<span>· Cert. medico: <strong class="${certScaduto ? 'text-danger' : ''}">${escHtml_(formatDataItOrg_(item.scadCert))}${certScaduto ? ' (SCADUTO)' : ''}</strong></span>` : ''}
        </div>

        <label class="staff-big-check-row" for="staffAccCheckDoc">
          <input type="checkbox" id="staffAccCheckDoc" ${docChecked ? 'checked' : ''}>
          <span>Dati anagrafici, iscrizione e tessera/documenti verificati</span>
        </label>

        <label class="staff-big-check-row" for="staffAccCheckPag">
          <input type="checkbox" id="staffAccCheckPag" ${pagChecked ? 'checked' : ''}>
          <span>Pagamento / quota iscrizione verificata${item.quotaSocietaOk ? ' (già segnata OK dalla società)' : ''}</span>
        </label>

        <div class="field" style="margin-top: 8px; margin-bottom: 10px;">
          <label for="staffAccNotaInput">Nota accredito (opzionale)</label>
          <input type="text" id="staffAccNotaInput" value="${escHtml_(item.accreditoNota || '')}" placeholder="Es. Saldo quota al tavolo / Doc verificato">
        </div>

        <button type="button" class="btn btn-success staff-big-btn" id="btnStaffConfermaAccredito">
          ${item.accreditato ? '✓ Aggiorna Accredito Confermato' : '✓ CONFERMA ACCREDITO ATLETA'}
        </button>
        ${item.accreditato ? `
          <button type="button" class="btn btn-secondary btn-sm" id="btnStaffAnnullaAccredito" style="width: 100%; margin-top: 8px;">
            Annulla accredito (riporta in attesa)
          </button>
        ` : ''}
      </div>
    `;
  } else if (ruolo === 'PESO') {
    const curPesoVal = hasPeso ? formatKgValueOrg_(item.pesoUfficialeKg) : '';
    const initEval = hasPeso && typeof valutaPesoUfficialeGara_ === 'function'
      ? valutaPesoUfficialeGara_(item.pesoUfficialeKg, item.peso)
      : null;
    const activeEsito = hasPeso
      ? (item.pesoEsito === 'FUORI_PESO' ? 'FUORI_PESO' : 'IN_PESO')
      : (initEval ? initEval.esito : '');

    roleBodyHtml = `
      <div class="staff-role-action-box">
        <div class="staff-role-box-title">Operazioni Controllo Peso Ufficiale</div>
        ${!item.accreditato ? `
          <div class="staff-op-alert is-warn" style="margin-bottom: 10px;">
            <strong>⚠️ Nota:</strong> l'atleta non risulta ancora passato al tavolo Accrediti.
          </div>
        ` : ''}

        <div class="staff-peso-cat-banner">
          <span>Categoria iscritta:</span>
          <strong>${escHtml_(item.peso || 'Non specificata')}</strong>
        </div>

        <div class="field" style="margin-bottom: 8px;">
          <label for="staffPesoInputKg" class="staff-peso-input-lbl">Peso ufficiale rilevato sulla bilancia (kg)</label>
          <input type="text" id="staffPesoInputKg" class="staff-peso-giant-input" inputmode="decimal" autocomplete="off" value="${escHtml_(curPesoVal)}" placeholder="Es. 65.4">
        </div>

        <div id="staffPesoLiveCompareBox" class="staff-peso-compare-box ${initEval ? (activeEsito === 'FUORI_PESO' ? 'is-over' : 'is-ok') : 'is-neutral'}">
          ${initEval
            ? `<strong>${activeEsito === 'FUORI_PESO' ? '✕ FUORI PESO' : '✓ IN PESO'}</strong><span>${escHtml_(initEval.detail)}</span>`
            : `<span>Inserisci il peso in kg per il confronto immediato con la categoria <strong>${escHtml_(item.peso || 'N/D')}</strong>.</span>`
          }
        </div>

        <div class="staff-esito-toggle-grid" role="group" aria-label="Esito controllo peso">
          <button type="button" class="staff-esito-btn is-in ${activeEsito === 'IN_PESO' ? 'active' : ''}" id="btnStaffEsitoInPeso" data-esito="IN_PESO">
            ✓ IN PESO
          </button>
          <button type="button" class="staff-esito-btn is-out ${activeEsito === 'FUORI_PESO' ? 'active' : ''}" id="btnStaffEsitoFuoriPeso" data-esito="FUORI_PESO">
            ✕ FUORI PESO
          </button>
        </div>

        <div class="field" style="margin-top: 8px; margin-bottom: 10px;">
          <label for="staffPesoNotaInput">Nota controllo peso (opzionale)</label>
          <input type="text" id="staffPesoNotaInput" value="${escHtml_(item.pesoNota || '')}" placeholder="Es. Tolleranza regolamento / 2ª prova">
        </div>

        <button type="button" class="btn btn-primary staff-big-btn" id="btnStaffSalvaPeso">
          ⚖️ SALVA PESO ED ESITO UFFICIALE
        </button>
      </div>
    `;
  } else {
    // AREA GARA / TATAMI e ARBITRI: sola consultazione essenziale pulita, zero azioni amministrative
    roleBodyHtml = `
      <div class="staff-tatami-semaphore ${tatamiSt.cls}">
        <div class="staff-tatami-sem-kicker">${ruolo === 'ARBITRI' ? 'Verifica Tavolo Arbitrale' : 'Chiamata & Verifica Area Tatami'}</div>
        <div class="staff-tatami-sem-label">${escHtml_(tatamiSt.label)}</div>
      </div>
    `;
  }

  wrap.innerHTML = `
    <div class="staff-op-athlete-head">
      <div>
        <span class="staff-op-kicker">Scheda Essenziale Atleta</span>
        <h3 class="staff-op-athlete-name">${escHtml_(item.cognome)} ${escHtml_(item.nome)}</h3>
      </div>
      <span class="${beltCls}">${escHtml_(item.cintura || 'Bianca')}</span>
    </div>

    <div class="gg-inline-pills-row" style="margin-bottom: 10px;">
      ${accBadgeHtml}
      ${pesoBadgeHtml}
    </div>

    <div class="staff-essential-grid">
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Società</span>
        <span class="staff-ess-val">${escHtml_(item.societa || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Classe &amp; Sesso</span>
        <span class="staff-ess-val">${escHtml_(item.fascia || '—')} (${escHtml_(item.sesso || 'M')})${item.anno ? ' · ' + escHtml_(item.anno) : ''}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Categoria Peso</span>
        <span class="staff-ess-val is-accent">${escHtml_(item.peso || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Peso Rilevato</span>
        <span class="staff-ess-val">${hasPeso ? `${escHtml_(formatKgValueOrg_(item.pesoUfficialeKg))} kg (${item.pesoEsito === 'FUORI_PESO' ? 'Fuori peso' : 'In peso'})` : 'Non rilevato'}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Tessera / ID Fed.</span>
        <span class="staff-ess-val">${escHtml_([item.tessera, item.idFederale].filter(Boolean).join(' · ') || '—')}</span>
      </div>
      <div class="staff-ess-item">
        <span class="staff-ess-lbl">Turno / Stato</span>
        <span class="staff-ess-val">${escHtml_([item.turno, item.stato || 'Confermato'].filter(Boolean).join(' · '))}</span>
      </div>
    </div>

    ${roleBodyHtml}

    ${!isRitirato && sg.evento ? renderInlineOpsControlsOrg_(item, sg.evento, 'staff') : ''}

    <button type="button" class="btn btn-secondary staff-big-btn" id="btnStaffNextAtleta" style="margin-top: 10px;">
      Prossimo Atleta / Nuova Ricerca
    </button>
  `;
}

function aggiornaPreviewConfrontoPesoLiveStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.selectedIscrizioneId) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const inp = document.getElementById('staffPesoInputKg');
  const box = document.getElementById('staffPesoLiveCompareBox');
  const btnIn = document.getElementById('btnStaffEsitoInPeso');
  const btnOut = document.getElementById('btnStaffEsitoFuoriPeso');
  if (!inp || !box) return;

  const raw = String(inp.value || '').trim().replace(',', '.');
  const num = parseFloat(raw);
  if (!raw || !/^[+-]?\d+(?:\.\d+)?$/.test(raw) || !isFinite(num) || num < 10 || num > 250) {
    box.className = 'staff-peso-compare-box is-neutral';
    box.innerHTML = `<span>Inserisci un peso valido in kg (es. 65.4) per confrontarlo con <strong>${escHtml_(item.peso || 'N/D')}</strong>.</span>`;
    return;
  }

  const cmp = typeof valutaPesoUfficialeGara_ === 'function'
    ? valutaPesoUfficialeGara_(num, item.peso)
    : { ok: true, esito: 'IN_PESO', detail: '' };

  const effectiveEsito = _staffPesoManualEsitoOverride || cmp.esito || 'IN_PESO';
  const isOut = effectiveEsito === 'FUORI_PESO';
  box.className = `staff-peso-compare-box ${isOut ? 'is-over' : 'is-ok'}`;
  box.innerHTML = `
    <strong>${isOut ? '✕ FUORI PESO' : '✓ IN PESO'}</strong>
    <span>${escHtml_(cmp.detail)}</span>
  `;

  if (btnIn) btnIn.classList.toggle('active', !isOut);
  if (btnOut) btnOut.classList.toggle('active', isOut);
}

function salvaAccreditoDaPostazioneStaff_(conferma) {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const docOk = Boolean(document.getElementById('staffAccCheckDoc')?.checked);
  const pagamentoOk = Boolean(document.getElementById('staffAccCheckPag')?.checked);
  const nota = (document.getElementById('staffAccNotaInput')?.value || '').trim();

  if (conferma && !docOk) {
    showGlobalMsg('Spunta la verifica di dati/iscrizione/documenti prima di confermare l\'accredito.', 'warn');
    return;
  }

  const btn = document.getElementById(conferma ? 'btnStaffConfermaAccredito' : 'btnStaffAnnullaAccredito');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiAggiornaAccreditoGara', {
    eventoId: sg.evento.id,
    staffId: sg.staff.id,
    iscrizioneId: item.id,
    atletaId: item.atletaId || item.id,
    accreditato: Boolean(conferma),
    pagamentoOk,
    docOk,
    nota
  })
    .then((res) => {
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
      sincronizzaVisteDopoOperazioneGara_();
      showToast(conferma ? `Accredito confermato per ${item.cognome} ${item.nome}!` : 'Accredito annullato.');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio accredito.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function salvaPesoUfficialeDaPostazioneStaff_() {
  const sg = APP_STATE.staffGara;
  if (!sg || !sg.active || !sg.staff || !sg.evento) return;
  const item = (sg.iscrizioni || []).find((i) => i && i.id === sg.selectedIscrizioneId);
  if (!item) return;

  const rawPeso = (document.getElementById('staffPesoInputKg')?.value || '').trim().replace(',', '.');
  const pesoNum = parseFloat(rawPeso);
  if (!rawPeso || !/^[+-]?\d+(?:\.\d+)?$/.test(rawPeso) || !isFinite(pesoNum) || pesoNum < 10 || pesoNum > 250) {
    showGlobalMsg('Inserisci un peso ufficiale valido in kg (tra 10 e 250 kg).', 'warn');
    document.getElementById('staffPesoInputKg')?.focus();
    return;
  }

  const cmp = typeof valutaPesoUfficialeGara_ === 'function'
    ? valutaPesoUfficialeGara_(pesoNum, item.peso)
    : { esito: 'IN_PESO' };
  const btnOutActive = document.getElementById('btnStaffEsitoFuoriPeso')?.classList.contains('active');
  const btnInActive = document.getElementById('btnStaffEsitoInPeso')?.classList.contains('active');
  const esito = btnOutActive ? 'FUORI_PESO' : (btnInActive ? 'IN_PESO' : (cmp.esito || 'IN_PESO'));
  const nota = (document.getElementById('staffPesoNotaInput')?.value || '').trim();

  const btn = document.getElementById('btnStaffSalvaPeso');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiRegistraPesoUfficialeGara', {
    eventoId: sg.evento.id,
    staffId: sg.staff.id,
    iscrizioneId: item.id,
    atletaId: item.atletaId || item.id,
    pesoKg: Math.round(pesoNum * 100) / 100,
    esito,
    nota
  })
    .then((res) => {
      _staffPesoManualEsitoOverride = '';
      applicaStatoPostazioneStaff_(res, sg.fromOrganizzatore, false);
      sincronizzaVisteDopoOperazioneGara_();
      showToast(`Peso salvato: ${formatKgValueOrg_(pesoNum)} kg · ${esito === 'FUORI_PESO' ? 'FUORI PESO' : 'IN PESO'}`);
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio peso ufficiale.', 'err'))
    .finally(() => setBtnBusy(btn, false));
}

function sincronizzaVisteDopoOperazioneGara_() {
  if (APP_STATE.organizzatore && APP_STATE.organizzatore.loggedIn) {
    ricaricaDatiOrganizzatore();
  }
  if (APP_STATE.atleta && APP_STATE.atleta.loggedIn && typeof aggiornaServiziGiornoGaraAtleta_ === 'function') {
    aggiornaServiziGiornoGaraAtleta_();
  }
  if (APP_STATE.maestro && APP_STATE.maestro.loggedIn && typeof renderTecRaceDayBox_ === 'function') {
    renderTecRaceDayBox_();
  }
  if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
  if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
}

function initGiornoGaraEStaffListeners_() {
  // Subtabs Organizzatore
  document.getElementById('orgDashboardSubtabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.subtab-btn');
    if (btn && btn.dataset.orgSubtab) {
      switchOrgSubtab_(btn.dataset.orgSubtab);
    }
  });

  // Form aggiunta Staff Evento
  document.getElementById('orgStaffEventoForm')?.addEventListener('submit', aggiungiStaffEventoOrganizzatore_);
  document.getElementById('btnOrgGenStaffCode')?.addEventListener('click', () => {
    const ruolo = document.getElementById('orgStaffRuolo')?.value || 'ACCREDITI';
    const codiceEl = document.getElementById('orgStaffCodice');
    if (codiceEl) {
      codiceEl.value = generaCodiceStaffUnivoco_(ruolo);
      codiceEl.focus();
    }
  });

  // Azioni Lista Staff Evento
  const staffListEl = document.getElementById('orgListaStaffEvento');
  if (staffListEl) {
    staffListEl.addEventListener('change', (e) => {
      const roleSel = e.target.closest('.js-org-staff-role-change');
      if (roleSel) {
        aggiornaStatoORuoloStaffOrg_(roleSel.dataset.staffId, { ruolo: roleSel.value });
      }
    });
    staffListEl.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('.js-org-copy-staff-code');
      if (copyBtn) {
        const code = copyBtn.dataset.code || '';
        if (code && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => showToast(`Codice ${code} copiato!`)).catch(() => showToast(`Codice: ${code}`));
        } else {
          showToast(`Codice operativo: ${code}`);
        }
        return;
      }
      const launchBtn = e.target.closest('.js-org-launch-staff');
      if (launchBtn) {
        avviaPostazioneStaffDaOrg_(launchBtn.dataset.staffId);
        return;
      }
      const toggleBtn = e.target.closest('.js-org-toggle-staff');
      if (toggleBtn) {
        aggiornaStatoORuoloStaffOrg_(toggleBtn.dataset.staffId, {});
        return;
      }
      const remBtn = e.target.closest('.js-org-remove-staff');
      if (remBtn) {
        rimuoviStaffEventoOrg_(remBtn.dataset.staffId);
      }
    });
  }

  // Vista Giorno Evento Organizzatore
  document.getElementById('btnOrgRefreshGiornoGara')?.addEventListener('click', () => {
    ricaricaDatiOrganizzatore().then(() => showToast('Riepilogo Giorno Evento aggiornato.'));
  });
  document.getElementById('orgGgQuickStationsBar')?.addEventListener('click', (e) => {
    const launchBtn = e.target.closest('.js-org-launch-staff');
    if (launchBtn) avviaPostazioneStaffDaOrg_(launchBtn.dataset.staffId);
  });
  document.getElementById('orgGgFilterChips')?.addEventListener('click', (e) => {
    const chip = e.target.closest('.gg-filter-chip');
    if (chip && chip.dataset.ggFilter) {
      APP_STATE.organizzatore.giornoGaraFilter = chip.dataset.ggFilter;
      renderGiornoGaraOrganizzatore_();
    }
  });
  document.getElementById('orgGgSearchInput')?.addEventListener('input', renderGiornoGaraOrganizzatore_);

  // Export Elenchi Operativi Giorno di Gara
  document.getElementById('btnExpGgAccreditatiXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('accreditati', 'xlsx'));
  document.getElementById('btnExpGgAccreditatiCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('accreditati', 'csv'));
  document.getElementById('btnExpGgPesatiXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('pesati', 'xlsx'));
  document.getElementById('btnExpGgPesatiCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('pesati', 'csv'));
  document.getElementById('btnExpGgGeneraleXlsx')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('generale', 'xlsx'));
  document.getElementById('btnExpGgGeneraleCsv')?.addEventListener('click', () => esportaElencoGiornoGaraOrg_('generale', 'csv'));

  // Modalità Operativa Staff (#sec-staffGara)
  document.getElementById('staffGaraLoginForm')?.addEventListener('submit', eseguiLoginStaffGara_);
  document.getElementById('btnStaffGaraBackHome')?.addEventListener('click', () => switchTab('home'));
  document.getElementById('btnStaffGaraExit')?.addEventListener('click', esciPostazioneStaffGara_);

  document.getElementById('btnStaffStartQrCam')?.addEventListener('click', avviaFotocameraQrStaff_);
  document.getElementById('btnStaffRetryQrCam')?.addEventListener('click', avviaFotocameraQrStaff_);
  document.getElementById('btnStaffStopQrCam')?.addEventListener('click', fermaFotocameraQrStaff_);

  const staffSearchInp = document.getElementById('staffManualSearchInput');
  if (staffSearchInp) {
    staffSearchInp.addEventListener('input', renderRisultatiRicercaManualeStaff_);
    staffSearchInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = staffSearchInp.value.trim();
        if (!raw) return;
        const matches = getFilteredStaffAthleteList_();
        if (matches.length === 1) {
          selezionaAtletaOperativoStaff_(matches[0].id, true);
          showToast(`Selezionato: ${matches[0].cognome} ${matches[0].nome}`);
        } else {
          gestisciScansioneOCodiceAtletaStaff_(raw, false);
        }
      }
    });
  }
  document.getElementById('btnStaffClearSearch')?.addEventListener('click', () => {
    if (staffSearchInp) {
      staffSearchInp.value = '';
      renderRisultatiRicercaManualeStaff_();
      staffSearchInp.focus();
    }
  });

  document.getElementById('staffStationQuickFilters')?.addEventListener('click', (e) => {
    const chip = e.target.closest('.gg-filter-chip');
    if (chip && chip.dataset.staffFilter && APP_STATE.staffGara) {
      APP_STATE.staffGara.listFilter = chip.dataset.staffFilter;
      renderPostazioneOperativaStaff_();
    }
  });

  document.getElementById('staffManualResultsList')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.staff-athlete-pick-btn');
    if (btn && btn.dataset.iscrId) {
      selezionaAtletaOperativoStaff_(btn.dataset.iscrId, true);
    }
  });

  const opCardWrap = document.getElementById('staffAtletaCardWrap');
  if (opCardWrap) {
    opCardWrap.addEventListener('change', (e) => {
      const paySel = e.target.closest('.js-org-ops-pay');
      const examSel = e.target.closest('.js-org-ops-exam');
      const sg = APP_STATE.staffGara;
      if (!sg || !sg.evento) return;
      if (paySel && paySel.dataset.iscrId) {
        if (handleIscrOpsActionOrg_(sg.evento.id, paySel.dataset.iscrId, 'pay', paySel.value, sg.iscrizioni)) {
          renderSchedaOperativaAtletaStaff_();
        }
      } else if (examSel && examSel.dataset.iscrId) {
        if (handleIscrOpsActionOrg_(sg.evento.id, examSel.dataset.iscrId, 'exam', examSel.value, sg.iscrizioni)) {
          renderSchedaOperativaAtletaStaff_();
        }
      }
    });
    opCardWrap.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'staffPesoInputKg') {
        _staffPesoManualEsitoOverride = '';
        aggiornaPreviewConfrontoPesoLiveStaff_();
      }
    });
    opCardWrap.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'staffPesoInputKg' && e.key === 'Enter') {
        e.preventDefault();
        salvaPesoUfficialeDaPostazioneStaff_();
      }
    });
    opCardWrap.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;
      if (target.id === 'btnStaffConfermaAccredito') {
        salvaAccreditoDaPostazioneStaff_(true);
      } else if (target.id === 'btnStaffAnnullaAccredito') {
        salvaAccreditoDaPostazioneStaff_(false);
      } else if (target.id === 'btnStaffEsitoInPeso' || target.id === 'btnStaffEsitoFuoriPeso') {
        _staffPesoManualEsitoOverride = target.dataset.esito || '';
        document.getElementById('btnStaffEsitoInPeso')?.classList.toggle('active', _staffPesoManualEsitoOverride === 'IN_PESO');
        document.getElementById('btnStaffEsitoFuoriPeso')?.classList.toggle('active', _staffPesoManualEsitoOverride === 'FUORI_PESO');
        aggiornaPreviewConfrontoPesoLiveStaff_();
      } else if (target.id === 'btnStaffSalvaPeso') {
        salvaPesoUfficialeDaPostazioneStaff_();
      } else if (target.id === 'btnStaffNextAtleta') {
        if (APP_STATE.staffGara) APP_STATE.staffGara.selectedIscrizioneId = '';
        _staffLastUnregisteredScan = null;
        _staffPesoManualEsitoOverride = '';
        renderRisultatiRicercaManualeStaff_();
        renderSchedaOperativaAtletaStaff_();
        document.querySelector('.staff-scanner-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (target.closest('.js-org-ops-inout, .js-org-ops-single, .js-org-ops-deleg')) {
        const sg = APP_STATE.staffGara;
        if (!sg || !sg.evento) return;
        const action = target.classList.contains('js-org-ops-inout')
          ? 'inout'
          : (target.classList.contains('js-org-ops-single') ? 'single' : 'deleg');
        const val = action === 'inout' ? target.dataset.step : (action === 'deleg' ? target.dataset.delta : '');
        if (handleIscrOpsActionOrg_(sg.evento.id, target.dataset.iscrId, action, val, sg.iscrizioni)) {
          renderPostazioneOperativaStaff_();
        }
      }
    });
  }
}
