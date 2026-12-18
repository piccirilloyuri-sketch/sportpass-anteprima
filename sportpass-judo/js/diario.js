/* ==========================================================================
   SportPass - Judo | Modulo Isolato Diario Atleta & Taccuino Tecnico Maestro
   ========================================================================== */

const PESATE_ATLETI_KEY_ = 'sp_pesate_atleti_v1';
let _diarioListenersBound = false;

function loadPesateAtleti_() {
  try {
    const raw = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_(PESATE_ATLETI_KEY_)
      : localStorage.getItem(PESATE_ATLETI_KEY_);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    return parsed.filter((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
      const peso = Number(item.pesoKg);
      if (!isFinite(peso) || peso <= 0) return false;
      const id = String(item.id || '').trim();
      if (id) {
        if (seen.has(id)) return false;
        seen.add(id);
      }
      return true;
    }).map((item, idx) => {
      if (item.id) return item;
      return Object.assign({}, item, { id: 'peso-legacy-' + idx + '-' + String(item.dataOraIso || '') });
    });
  } catch (e) {
    if (typeof spQuarantineCorruptedStorage_ === 'function') {
      try { spQuarantineCorruptedStorage_(PESATE_ATLETI_KEY_, localStorage.getItem(PESATE_ATLETI_KEY_)); } catch (_) {}
    }
    return [];
  }
}

function savePesateAtleti_(list) {
  try {
    const clean = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return;
      const id = String(item.id || '').trim();
      if (id && seen.has(id)) return;
      if (id) seen.add(id);
      clean.push(item);
    });
    const serialized = JSON.stringify(clean);
    if (typeof spSafeSetStorage_ === 'function') {
      spSafeSetStorage_(PESATE_ATLETI_KEY_, serialized);
    } else {
      localStorage.setItem(PESATE_ATLETI_KEY_, serialized);
    }
    if (typeof spRecordAutoSnapshot_ === 'function') {
      spRecordAutoSnapshot_('Aggiornamento pesate atleti');
    }
  } catch (e) {}
}

function formatKgNum_(num) {
  const n = Math.round(Number(num) * 100) / 100;
  if (!isFinite(n)) return '0.0';
  const rounded1 = Math.round(n * 10) / 10;
  return Math.abs(n - rounded1) > 0.001 ? n.toFixed(2) : rounded1.toFixed(1);
}

function getNowDatetimeLocalValue_() {
  const now = new Date();
  const pad = (v) => String(v).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function parseDatetimeLocalToIso_(rawVal) {
  const s = String(rawVal || '').trim();
  if (!s) return new Date().toISOString();
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

function parsePesoInput_(rawVal) {
  const cleaned = String(rawVal || '').trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) {
    return { ok: false, message: 'Inserisci il peso in kg prima di salvare (es. 62.4).' };
  }
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) {
    return { ok: false, message: 'Valore non valido: inserisci solo un numero in kg (es. 62.4).' };
  }
  const num = parseFloat(cleaned);
  if (!isFinite(num) || num < 10 || num > 250) {
    return { ok: false, message: 'Inserisci un peso valido compreso tra 10 e 250 kg.' };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

function setBilanciaFeedback_(elId, message) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!message) {
    el.textContent = '';
    el.classList.add('hidden');
  } else {
    el.textContent = message;
    el.classList.remove('hidden');
  }
}

function formatDataOraPesata_(isoStr) {
  if (!isoStr) return '--/--/---- --:--';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return String(isoStr);
  const pad = (v) => String(v).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getPesataAtletaKey_(entry) {
  if (!entry) return '';
  if (entry.atletaId) return 'id:' + String(entry.atletaId).trim().toLowerCase();
  if (entry.atletaEmail) return 'em:' + String(entry.atletaEmail).trim().toLowerCase();
  return 'nm:' + String(entry.atletaNome || '').trim().toLowerCase();
}

function getAtletaKeyFromRecord_(a) {
  if (!a) return '';
  if (a.id) return 'id:' + String(a.id).trim().toLowerCase();
  if (a.email) return 'em:' + String(a.email).trim().toLowerCase();
  const full = `${a.cognome || ''} ${a.nome || ''}`.trim().toLowerCase();
  return full ? 'nm:' + full : '';
}

function matchPesataToAtleta_(p, a) {
  if (!p || !a) return false;
  if (p.atletaId && a.id && String(a.id).trim().toLowerCase() === String(p.atletaId).trim().toLowerCase()) return true;
  if (p.atletaEmail && a.email && String(a.email).trim().toLowerCase() === String(p.atletaEmail).trim().toLowerCase()) return true;
  const full = `${a.cognome || ''} ${a.nome || ''}`.trim().toLowerCase();
  const rev = `${a.nome || ''} ${a.cognome || ''}`.trim().toLowerCase();
  const pName = String(p.atletaNome || '').trim().toLowerCase();
  if (pName && (pName === full || pName === rev)) return true;
  return false;
}

function parseCategoriaPesoJudo_(catStr) {
  const raw = String(catStr || '').trim();
  if (!raw) return { type: 'none', raw: '', limit: null };
  const m = raw.match(/^([+-])\s*(\d+(?:[.,]\d+)?)/);
  if (!m) return { type: 'none', raw, limit: null };
  const limit = parseFloat(m[2].replace(',', '.'));
  if (!isFinite(limit)) return { type: 'none', raw, limit: null };
  return {
    type: m[1] === '-' ? 'upper' : 'open',
    raw,
    limit
  };
}

function valutaPesoRispettoCategoria_(pesoKg, catStr) {
  const parsed = parseCategoriaPesoJudo_(catStr);
  if (parsed.type === 'upper') {
    const diff = Math.round((pesoKg - parsed.limit) * 100) / 100;
    if (diff > 0) {
      return {
        cls: 'is-over',
        diff,
        limit: parsed.limit,
        shortText: `+${formatKgNum_(diff)} kg oltre limite`,
        text: `Scarto +${formatKgNum_(diff)} kg oltre il limite · cat. ${parsed.raw}`
      };
    }
    if (diff === 0) {
      return {
        cls: 'is-ok',
        diff: 0,
        limit: parsed.limit,
        shortText: 'Al limite (0.0 kg)',
        text: `In linea (al limite 0.0 kg) · cat. ${parsed.raw}`
      };
    }
    return {
      cls: 'is-ok',
      diff,
      limit: parsed.limit,
      shortText: `Margine -${formatKgNum_(Math.abs(diff))} kg`,
      text: `In linea (margine -${formatKgNum_(Math.abs(diff))} kg) · cat. ${parsed.raw}`
    };
  }
  if (parsed.type === 'open') {
    const diff = Math.round((pesoKg - parsed.limit) * 100) / 100;
    if (diff > 0) {
      return {
        cls: 'is-open',
        diff,
        limit: parsed.limit,
        shortText: `+${formatKgNum_(diff)} kg oltre soglia`,
        text: `In categoria aperta (+${formatKgNum_(diff)} kg oltre ${formatKgNum_(parsed.limit)} kg) · cat. ${parsed.raw}`
      };
    }
    return {
      cls: 'is-neutral',
      diff,
      limit: parsed.limit,
      shortText: `-${formatKgNum_(Math.abs(diff))} kg sotto soglia`,
      text: `Sotto soglia di ${formatKgNum_(Math.abs(diff))} kg · cat. ${parsed.raw}`
    };
  }
  return {
    cls: 'is-neutral',
    diff: null,
    limit: null,
    shortText: 'Categoria non impostata',
    text: 'Categoria peso non impostata'
  };
}

function getVariazionePesoInfo_(pesoKg, prevPesoKg) {
  if (typeof prevPesoKg !== 'number' || !isFinite(prevPesoKg)) {
    return { cls: 'is-first', shortText: 'Prima rilevazione', text: '' };
  }
  const delta = Math.round((pesoKg - prevPesoKg) * 100) / 100;
  if (delta > 0) {
    return {
      cls: 'is-up',
      shortText: `↑ +${formatKgNum_(delta)} kg`,
      text: `+${formatKgNum_(delta)} kg rispetto alla precedente`
    };
  }
  if (delta < 0) {
    return {
      cls: 'is-down',
      shortText: `↓ -${formatKgNum_(Math.abs(delta))} kg`,
      text: `-${formatKgNum_(Math.abs(delta))} kg rispetto alla precedente`
    };
  }
  return {
    cls: 'is-same',
    shortText: '= 0.0 kg',
    text: 'Stabile (0.0 kg) rispetto alla precedente'
  };
}

function arricchisciPesateConDelta_(entries) {
  const asc = (entries || []).slice().sort((a, b) => {
    const ta = new Date(a.dataOraIso || 0).getTime() || 0;
    const tb = new Date(b.dataOraIso || 0).getTime() || 0;
    if (ta !== tb) return ta - tb;
    return String(a.id || '').localeCompare(String(b.id || ''));
  });
  const lastByKey = {};
  const enriched = asc.map((item) => {
    const key = item._canonicalKey || getPesataAtletaKey_(item);
    const prevPesoKg = Object.prototype.hasOwnProperty.call(lastByKey, key) ? lastByKey[key] : null;
    lastByKey[key] = Number(item.pesoKg);
    return Object.assign({}, item, { prevPesoKg, _canonicalKey: key });
  });
  const desc = enriched.reverse();
  const seenLatest = new Set();
  return desc.map((item) => {
    const key = item._canonicalKey || getPesataAtletaKey_(item);
    const isLatest = !seenLatest.has(key);
    seenLatest.add(key);
    return Object.assign({}, item, { isLatest });
  });
}

function renderPesoSummaryHtml_(latestEntry, categoriaPeso, totalCount, titleLabel) {
  if (!latestEntry) return '';
  const pesoVal = Number(latestEntry.pesoKg);
  const status = valutaPesoRispettoCategoria_(pesoVal, categoriaPeso);
  const varInfo = getVariazionePesoInfo_(pesoVal, latestEntry.prevPesoKg);
  const countTxt = totalCount === 1 ? '1 rilevazione' : `${totalCount} rilevazioni`;

  return `
    <div class="peso-summary-head">
      <div class="peso-summary-title-wrap">
        <span class="peso-summary-kicker">${escHtml_(titleLabel || 'Ultimo peso rilevato')}</span>
        <span class="peso-summary-date">${escHtml_(formatDataOraPesata_(latestEntry.dataOraIso))}</span>
      </div>
      <span class="peso-summary-count">${escHtml_(countTxt)}</span>
    </div>
    <div class="peso-summary-main">
      <div class="peso-summary-kg">${escHtml_(formatKgNum_(pesoVal))} <span>kg</span></div>
      <span class="peso-delta-pill ${varInfo.cls}">${escHtml_(varInfo.shortText)}</span>
    </div>
    <div class="peso-summary-cat-row">
      <span class="peso-status-pill ${status.cls}">${escHtml_(status.text)}</span>
    </div>
  `;
}

function getCurrentAtletaInfoPerPesata_() {
  const data = (APP_STATE.atleta && APP_STATE.atleta.data) || {};
  const cognome = (data.cognome || document.getElementById('atlCognome')?.value || '').trim();
  const nome = (data.nome || document.getElementById('atlNome')?.value || '').trim();
  const atletaNome = [cognome, nome].filter(Boolean).join(' ') || 'Atleta';
  const atletaEmail = String(data.email || APP_STATE.atleta?.email || document.getElementById('atlEmail')?.value || '').trim().toLowerCase();
  const societa = String(data.societa || document.getElementById('atlSocieta')?.value || '').trim();
  const categoriaPeso = String(data.peso || document.getElementById('atlPeso')?.value || '').trim();
  return {
    atletaId: String(data.id || '').trim(),
    atletaEmail,
    atletaNome,
    societa,
    categoriaPeso
  };
}

function toggleBilanciaAtleta_(forceOpen) {
  const box = document.getElementById('atlBilanciaBox');
  const btn = document.getElementById('btnAtlToggleBilancia');
  if (!box) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : box.classList.contains('hidden');
  box.classList.toggle('hidden', !willOpen);
  if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  setBilanciaFeedback_('atlBilanciaFeedback', '');
  if (willOpen) {
    const info = getCurrentAtletaInfoPerPesata_();
    const metaEl = document.getElementById('atlBilanciaMeta');
    if (metaEl) {
      metaEl.textContent = info.categoriaPeso
        ? `Categoria assegnata: ${info.categoriaPeso} · Data e ora precompilate, sincronizzate con il Tecnico.`
        : 'Data e ora precompilate automaticamente e sincronizzate con il Tecnico.';
    }
    const dtInp = document.getElementById('atlBilanciaDataOra');
    if (dtInp) dtInp.value = getNowDatetimeLocalValue_();
    const pesoInp = document.getElementById('atlBilanciaPeso');
    if (pesoInp) pesoInp.focus();
  }
}

function salvaPesataAtleta_() {
  const pesoEl = document.getElementById('atlBilanciaPeso');
  const dtEl = document.getElementById('atlBilanciaDataOra');
  const notaEl = document.getElementById('atlBilanciaNota');

  const parsedPeso = parsePesoInput_(pesoEl?.value);
  if (!parsedPeso.ok) {
    setBilanciaFeedback_('atlBilanciaFeedback', parsedPeso.message);
    showGlobalMsg(parsedPeso.message, 'warn');
    if (pesoEl) pesoEl.focus();
    return;
  }

  const dataOraIso = parseDatetimeLocalToIso_(dtEl?.value);
  if (!dataOraIso) {
    const msg = 'Data/ora non valida. Controlla il campo data e ora.';
    setBilanciaFeedback_('atlBilanciaFeedback', msg);
    showGlobalMsg(msg, 'warn');
    if (dtEl) dtEl.focus();
    return;
  }

  setBilanciaFeedback_('atlBilanciaFeedback', '');
  const info = getCurrentAtletaInfoPerPesata_();
  const entry = {
    id: 'peso-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    atletaId: info.atletaId,
    atletaEmail: info.atletaEmail,
    atletaNome: info.atletaNome,
    societa: info.societa,
    categoriaPeso: info.categoriaPeso,
    pesoKg: parsedPeso.value,
    nota: String(notaEl?.value || '').trim(),
    dataOraIso,
    registratoDa: 'atleta'
  };

  const list = loadPesateAtleti_();
  list.unshift(entry);
  savePesateAtleti_(list);

  if (pesoEl) pesoEl.value = '';
  if (notaEl) notaEl.value = '';
  if (dtEl) dtEl.value = getNowDatetimeLocalValue_();
  toggleBilanciaAtleta_(false);

  renderStoricoPesateAtleta_();
  renderMonitoraggioPesoMaestro_();
  showToast('Peso registrato e sincronizzato con il Tecnico!');
}

function eliminaPesataById_(pesoId) {
  const targetId = String(pesoId || '').trim();
  if (!targetId) return;
  const list = loadPesateAtleti_();
  const next = list.filter((p) => String(p.id || '') !== targetId);
  if (next.length === list.length) return;
  savePesateAtleti_(next);
  renderStoricoPesateAtleta_();
  renderMonitoraggioPesoMaestro_();
  showToast('Rilevazione peso eliminata.');
}

function renderStoricoPesateAtleta_() {
  const wrap = document.getElementById('atlPesateStoricoWrap');
  const box = document.getElementById('listaPesateAtleta');
  const summaryBox = document.getElementById('atlPesoSummaryBox');
  const catBadge = document.getElementById('atlPesateCatBadge');
  if (!wrap || !box) return;

  const info = getCurrentAtletaInfoPerPesata_();
  const atlRecord = {
    id: info.atletaId,
    email: info.atletaEmail,
    cognome: (APP_STATE.atleta?.data?.cognome || '').trim(),
    nome: (APP_STATE.atleta?.data?.nome || '').trim()
  };
  const canonicalKey = getPesataAtletaKey_(info);

  const all = loadPesateAtleti_();
  const mine = all.filter((p) => {
    if (!p) return false;
    if (matchPesataToAtleta_(p, atlRecord)) return true;
    if (info.atletaId && p.atletaId && String(p.atletaId).trim().toLowerCase() === info.atletaId.toLowerCase()) return true;
    if (info.atletaEmail && p.atletaEmail && String(p.atletaEmail).trim().toLowerCase() === info.atletaEmail) return true;
    if (!info.atletaId && !info.atletaEmail && info.atletaNome && String(p.atletaNome || '').trim().toLowerCase() === info.atletaNome.toLowerCase()) return true;
    return false;
  }).map((p) => Object.assign({}, p, { _canonicalKey: canonicalKey }));

  if (catBadge) {
    catBadge.textContent = info.categoriaPeso ? `Cat. ${info.categoriaPeso}` : 'Cat. non impostata';
  }

  if (!mine.length) {
    wrap.classList.add('hidden');
    if (summaryBox) {
      summaryBox.classList.add('hidden');
      summaryBox.innerHTML = '';
    }
    box.innerHTML = '';
    return;
  }

  wrap.classList.remove('hidden');
  const enriched = arricchisciPesateConDelta_(mine);
  const latest = enriched[0];
  const activeCat = info.categoriaPeso || (latest && latest.categoriaPeso) || '';

  if (summaryBox) {
    summaryBox.innerHTML = renderPesoSummaryHtml_(latest, activeCat, enriched.length, 'Ultimo peso rilevato');
    summaryBox.classList.remove('hidden');
  }

  box.innerHTML = enriched.map((p) => {
    const cat = info.categoriaPeso || p.categoriaPeso || '';
    const status = valutaPesoRispettoCategoria_(Number(p.pesoKg), cat);
    const varInfo = getVariazionePesoInfo_(Number(p.pesoKg), p.prevPesoKg);
    const sourceBadge = p.registratoDa === 'tecnico'
      ? '<span class="peso-source-pill">Registrato dal Tecnico</span>'
      : '';
    return `
      <div class="peso-entry-card${p.isLatest ? ' is-latest' : ''}">
        <div class="peso-entry-top">
          <div class="peso-entry-main-info">
            <div class="peso-entry-title-row">
              <div class="peso-entry-athlete">${escHtml_(formatDataOraPesata_(p.dataOraIso))}</div>
              ${p.isLatest ? '<span class="peso-latest-tag">Più recente</span>' : ''}
            </div>
            ${varInfo.text ? `<div class="peso-entry-delta">${escHtml_(varInfo.text)}</div>` : ''}
          </div>
          <div class="peso-entry-right">
            <div class="peso-entry-value">${escHtml_(formatKgNum_(p.pesoKg))} kg</div>
            <button type="button" class="peso-delete-btn" data-delete-peso-id="${escHtml_(p.id)}" title="Elimina rilevazione" aria-label="Elimina rilevazione del ${escHtml_(formatDataOraPesata_(p.dataOraIso))}">✕</button>
          </div>
        </div>
        <div class="peso-entry-badges">
          <span class="peso-status-pill ${status.cls}">${escHtml_(status.text)}</span>
          ${sourceBadge}
        </div>
        ${p.nota ? `<div class="peso-entry-note">${escHtml_(p.nota)}</div>` : ''}
      </div>
    `;
  }).join('');
}

function getAtletiDisponibiliPerPesoMaestro_() {
  const squadra = Array.isArray(APP_STATE.maestro?.squadra) ? APP_STATE.maestro.squadra : [];
  if (squadra.length) return squadra;
  if (APP_STATE.atleta && APP_STATE.atleta.data) return [APP_STATE.atleta.data];
  return [];
}

function popolaSelectAtletiBilanciaMaestro_(preferredKey) {
  const sel = document.getElementById('maeBilanciaAtleta');
  if (!sel) return;
  const prev = preferredKey !== undefined ? preferredKey : sel.value;
  const atleti = getAtletiDisponibiliPerPesoMaestro_();

  if (!atleti.length) {
    sel.innerHTML = '<option value="">Nessun atleta in squadra</option>';
    return;
  }

  const sorted = atleti.slice().sort((a, b) => {
    const na = `${a.cognome || ''} ${a.nome || ''}`.trim();
    const nb = `${b.cognome || ''} ${b.nome || ''}`.trim();
    return na.localeCompare(nb, 'it');
  });

  sel.innerHTML = sorted.map((a) => {
    const key = getAtletaKeyFromRecord_(a);
    const label = `${a.cognome || ''} ${a.nome || ''}`.trim() || 'Atleta';
    const cat = a.peso ? ` (${a.peso})` : '';
    return `<option value="${escHtml_(key)}">${escHtml_(label + cat)}</option>`;
  }).join('');

  if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
    sel.value = prev;
  }
}

function aggiornaMetaBilanciaMaestro_() {
  const metaEl = document.getElementById('maeBilanciaMeta');
  const sel = document.getElementById('maeBilanciaAtleta');
  if (!metaEl || !sel) return;
  const key = sel.value;
  const atleti = getAtletiDisponibiliPerPesoMaestro_();
  const target = atleti.find((a) => getAtletaKeyFromRecord_(a) === key);
  if (target) {
    const catTxt = target.peso ? `Categoria assegnata: ${target.peso}` : 'Categoria peso non impostata';
    metaEl.textContent = `${catTxt} · La pesata sarà visibile anche nel diario dell'atleta.`;
  } else {
    metaEl.textContent = 'Seleziona l\'atleta e registra peso, data/ora e nota opzionale.';
  }
}

function toggleBilanciaMaestro_(forceOpen) {
  const box = document.getElementById('maeBilanciaBox');
  const btn = document.getElementById('btnMaeToggleBilancia');
  if (!box) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : box.classList.contains('hidden');
  box.classList.toggle('hidden', !willOpen);
  if (btn) btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  setBilanciaFeedback_('maeBilanciaFeedback', '');
  if (willOpen) {
    const filterKey = document.getElementById('tacMaePesoFiltroAtleta')?.value || '';
    popolaSelectAtletiBilanciaMaestro_(filterKey || undefined);
    aggiornaMetaBilanciaMaestro_();
    const dtInp = document.getElementById('maeBilanciaDataOra');
    if (dtInp) dtInp.value = getNowDatetimeLocalValue_();
    const pesoInp = document.getElementById('maeBilanciaPeso');
    if (pesoInp) pesoInp.focus();
  }
}

function salvaPesataMaestro_() {
  const atletaSel = document.getElementById('maeBilanciaAtleta');
  const pesoEl = document.getElementById('maeBilanciaPeso');
  const dtEl = document.getElementById('maeBilanciaDataOra');
  const notaEl = document.getElementById('maeBilanciaNota');

  const selectedKey = atletaSel?.value || '';
  const atleti = getAtletiDisponibiliPerPesoMaestro_();
  const target = atleti.find((a) => getAtletaKeyFromRecord_(a) === selectedKey);
  if (!target) {
    const msg = 'Seleziona un atleta valido prima di salvare la pesata.';
    setBilanciaFeedback_('maeBilanciaFeedback', msg);
    showGlobalMsg(msg, 'warn');
    if (atletaSel) atletaSel.focus();
    return;
  }

  const parsedPeso = parsePesoInput_(pesoEl?.value);
  if (!parsedPeso.ok) {
    setBilanciaFeedback_('maeBilanciaFeedback', parsedPeso.message);
    showGlobalMsg(parsedPeso.message, 'warn');
    if (pesoEl) pesoEl.focus();
    return;
  }

  const dataOraIso = parseDatetimeLocalToIso_(dtEl?.value);
  if (!dataOraIso) {
    const msg = 'Data/ora non valida. Controlla il campo data e ora.';
    setBilanciaFeedback_('maeBilanciaFeedback', msg);
    showGlobalMsg(msg, 'warn');
    if (dtEl) dtEl.focus();
    return;
  }

  setBilanciaFeedback_('maeBilanciaFeedback', '');
  const atletaNome = `${target.cognome || ''} ${target.nome || ''}`.trim() || 'Atleta';
  const entry = {
    id: 'peso-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    atletaId: String(target.id || '').trim(),
    atletaEmail: String(target.email || '').trim().toLowerCase(),
    atletaNome,
    societa: String(target.societa || APP_STATE.maestro?.societa?.nome || '').trim(),
    categoriaPeso: String(target.peso || '').trim(),
    pesoKg: parsedPeso.value,
    nota: String(notaEl?.value || '').trim(),
    dataOraIso,
    registratoDa: 'tecnico'
  };

  const list = loadPesateAtleti_();
  list.unshift(entry);
  savePesateAtleti_(list);

  if (pesoEl) pesoEl.value = '';
  if (notaEl) notaEl.value = '';
  if (dtEl) dtEl.value = getNowDatetimeLocalValue_();
  toggleBilanciaMaestro_(false);

  renderStoricoPesateAtleta_();
  renderMonitoraggioPesoMaestro_();
  showToast(`Pesata salvata per ${atletaNome}!`);
}

function switchTaccuinoMaestroTab_(tab) {
  const target = tab === 'peso' ? 'peso' : 'note';
  const btnNote = document.getElementById('btnTacMaeTabNote');
  const btnPeso = document.getElementById('btnTacMaeTabPeso');
  const secNote = document.getElementById('tacMaeNoteSection');
  const secPeso = document.getElementById('tacMaePesoSection');

  if (btnNote) {
    btnNote.classList.toggle('active', target === 'note');
    btnNote.setAttribute('aria-selected', target === 'note' ? 'true' : 'false');
  }
  if (btnPeso) {
    btnPeso.classList.toggle('active', target === 'peso');
    btnPeso.setAttribute('aria-selected', target === 'peso' ? 'true' : 'false');
  }
  if (secNote) secNote.classList.toggle('hidden', target !== 'note');
  if (secPeso) secPeso.classList.toggle('hidden', target !== 'peso');

  if (target === 'peso') {
    renderMonitoraggioPesoMaestro_();
  }
}

function getPesateSquadraMaestro_() {
  const socNome = String(APP_STATE.maestro?.societa?.nome || '').trim().toLowerCase();
  const squadra = getAtletiDisponibiliPerPesoMaestro_();
  const all = loadPesateAtleti_();

  const findAtletaInSquadra = (p) => squadra.find((a) => matchPesataToAtleta_(p, a));

  return all
    .map((p) => {
      if (!p) return null;
      const matched = findAtletaInSquadra(p);
      const pSoc = String(p.societa || '').trim().toLowerCase();
      if (socNome && !matched && pSoc !== socNome) return null;
      if (!socNome && !squadra.length) return null;
      const nomeRisolto = matched
        ? `${matched.cognome || ''} ${matched.nome || ''}`.trim() || p.atletaNome
        : (p.atletaNome || 'Atleta');
      const categoriaRisolta = matched
        ? String(matched.peso || '').trim()
        : String(p.categoriaPeso || '').trim();
      const canonicalKey = matched ? getAtletaKeyFromRecord_(matched) : getPesataAtletaKey_(p);
      return Object.assign({}, p, {
        atletaNome: nomeRisolto,
        categoriaPeso: categoriaRisolta,
        _canonicalKey: canonicalKey
      });
    })
    .filter(Boolean);
}

function renderMonitoraggioPesoMaestro_() {
  const box = document.getElementById('listaPesateMaestro');
  const summaryBox = document.getElementById('maePesoSummaryBox');
  const countBadge = document.getElementById('tacMaePesoCount');
  const filterSel = document.getElementById('tacMaePesoFiltroAtleta');

  const squadra = getAtletiDisponibiliPerPesoMaestro_();
  const pesate = getPesateSquadraMaestro_();
  if (countBadge) {
    countBadge.textContent = String(pesate.length);
    countBadge.classList.toggle('hidden', pesate.length === 0);
  }

  popolaSelectAtletiBilanciaMaestro_();

  const namesMap = new Map();
  const atletaByKey = new Map();
  squadra.forEach((a) => {
    const k = getAtletaKeyFromRecord_(a);
    const label = `${a.cognome || ''} ${a.nome || ''}`.trim() || 'Atleta';
    if (k && !namesMap.has(k)) {
      namesMap.set(k, label);
      atletaByKey.set(k, a);
    }
  });
  pesate.forEach((p) => {
    const k = p._canonicalKey || getPesataAtletaKey_(p);
    if (k && !namesMap.has(k)) namesMap.set(k, p.atletaNome || 'Atleta');
  });

  if (filterSel) {
    const prev = filterSel.value;
    filterSel.innerHTML = '<option value="">Tutti gli atleti</option>' +
      Array.from(namesMap.entries())
        .sort((a, b) => a[1].localeCompare(b[1], 'it'))
        .map(([k, label]) => `<option value="${escHtml_(k)}">${escHtml_(label)}</option>`)
        .join('');
    if (prev && namesMap.has(prev)) {
      filterSel.value = prev;
    } else {
      filterSel.value = '';
    }
  }

  if (!box) return;

  const enrichedAll = arricchisciPesateConDelta_(pesate);
  const selectedKey = filterSel ? filterSel.value : '';
  const visible = selectedKey
    ? enrichedAll.filter((p) => (p._canonicalKey || getPesataAtletaKey_(p)) === selectedKey)
    : enrichedAll;

  if (summaryBox) {
    if (selectedKey) {
      const targetAtl = atletaByKey.get(selectedKey);
      const targetName = namesMap.get(selectedKey) || 'Atleta';
      const targetCat = targetAtl ? String(targetAtl.peso || '').trim() : (visible[0]?.categoriaPeso || '');
      if (visible.length) {
        summaryBox.innerHTML = renderPesoSummaryHtml_(visible[0], targetCat, visible.length, `${targetName} · Ultimo peso`);
        summaryBox.classList.remove('hidden');
      } else {
        summaryBox.innerHTML = `
          <div class="peso-summary-head">
            <div class="peso-summary-title-wrap">
              <span class="peso-summary-kicker">${escHtml_(targetName)}</span>
              <span class="peso-summary-date">${targetCat ? `Categoria assegnata: ${escHtml_(targetCat)}` : 'Categoria peso non impostata'}</span>
            </div>
            <span class="peso-summary-count">0 rilevazioni</span>
          </div>
          <p class="muted" style="margin: 4px 0 0; font-size: 12px;">Nessuna pesata registrata per questo atleta. Usa "Sali sulla bilancia" per inserirne una.</p>
        `;
        summaryBox.classList.remove('hidden');
      }
    } else if (enrichedAll.length) {
      const latestPerAthlete = enrichedAll.filter((p) => p.isLatest);
      let inLinea = 0;
      let fuoriLimite = 0;
      latestPerAthlete.forEach((p) => {
        const st = valutaPesoRispettoCategoria_(Number(p.pesoKg), p.categoriaPeso);
        if (st.cls === 'is-over') fuoriLimite++;
        else if (st.cls === 'is-ok' || st.cls === 'is-open') inLinea++;
      });
      summaryBox.innerHTML = `
        <div class="peso-summary-head">
          <div class="peso-summary-title-wrap">
            <span class="peso-summary-kicker">Riepilogo squadra</span>
            <span class="peso-summary-date">Ultimo aggiornamento: ${escHtml_(formatDataOraPesata_(enrichedAll[0].dataOraIso))}</span>
          </div>
          <span class="peso-summary-count">${latestPerAthlete.length} ${latestPerAthlete.length === 1 ? 'atleta' : 'atleti'}</span>
        </div>
        <div class="peso-entry-badges" style="margin-top: 6px;">
          <span class="peso-status-pill is-ok">In linea: ${inLinea}</span>
          ${fuoriLimite > 0 ? `<span class="peso-status-pill is-over">Oltre limite: ${fuoriLimite}</span>` : ''}
          <span class="peso-status-pill is-neutral">Tot. pesate: ${enrichedAll.length}</span>
        </div>
      `;
      summaryBox.classList.remove('hidden');
    } else {
      summaryBox.classList.add('hidden');
      summaryBox.innerHTML = '';
    }
  }

  if (!visible.length) {
    box.innerHTML = selectedKey
      ? '<p class="muted">Nessuna pesata registrata per l\'atleta selezionato.</p>'
      : '<p class="muted">Nessuna pesata comunicata dagli atleti della squadra.</p>';
    return;
  }

  box.innerHTML = visible.map((p) => {
    const status = valutaPesoRispettoCategoria_(Number(p.pesoKg), p.categoriaPeso);
    const varInfo = getVariazionePesoInfo_(Number(p.pesoKg), p.prevPesoKg);
    const sourceBadge = p.registratoDa === 'tecnico'
      ? '<span class="peso-source-pill">Tecnico</span>'
      : '';
    return `
      <div class="peso-entry-card${p.isLatest ? ' is-latest' : ''}">
        <div class="peso-entry-top">
          <div class="peso-entry-main-info">
            <div class="peso-entry-title-row">
              <div class="peso-entry-athlete">${escHtml_(p.atletaNome || 'Atleta')}</div>
              ${p.isLatest ? '<span class="peso-latest-tag">Più recente</span>' : ''}
            </div>
            <div class="peso-entry-date">${escHtml_(formatDataOraPesata_(p.dataOraIso))}</div>
          </div>
          <div class="peso-entry-right">
            <div class="peso-entry-value">${escHtml_(formatKgNum_(p.pesoKg))} kg</div>
            <button type="button" class="peso-delete-btn" data-delete-peso-id="${escHtml_(p.id)}" title="Elimina rilevazione" aria-label="Elimina rilevazione di ${escHtml_(p.atletaNome || 'Atleta')}">✕</button>
          </div>
        </div>
        <div class="peso-entry-badges">
          <span class="peso-status-pill ${status.cls}">${escHtml_(status.text)}</span>
          ${varInfo.text ? `<span class="peso-entry-delta">${escHtml_(varInfo.text)}</span>` : ''}
          ${sourceBadge}
        </div>
        ${p.nota ? `<div class="peso-entry-note">${escHtml_(p.nota)}</div>` : ''}
      </div>
    `;
  }).join('');
}

function switchDiarioMode(mode) {
  const target = mode === 'maestro' ? 'maestro' : 'atleta';
  APP_STATE.diario.mode = target;

  const tabAtl = document.getElementById('diarioTabAtleta');
  const tabMae = document.getElementById('diarioTabMaestro');
  const boxAtl = document.getElementById('diarioBoxAtleta');
  const boxMae = document.getElementById('diarioBoxMaestro');

  if (tabAtl) tabAtl.classList.toggle('active', target === 'atleta');
  if (tabMae) tabMae.classList.toggle('active', target === 'maestro');
  if (boxAtl) boxAtl.classList.toggle('hidden', target !== 'atleta');
  if (boxMae) boxMae.classList.toggle('hidden', target !== 'maestro');

  if (target === 'atleta') {
    caricaStoricoDiarioAtleta();
    renderStoricoPesateAtleta_();
  } else {
    popolaSelectAtletiTaccuino();
    caricaStoricoTaccuinoMaestro();
    renderMonitoraggioPesoMaestro_();
  }
}

function popolaSelectAtletiTaccuino() {
  const sel = document.getElementById('tacMaeAtleta');
  if (!sel) return;
  const prev = sel.value;

  let list = APP_STATE.maestro.squadra || [];
  if (!list.length && APP_STATE.atleta.data) {
    list = [APP_STATE.atleta.data];
  }

  sel.innerHTML = list.length
    ? list.map((a) => `<option value="${escHtml_(a.cognome + ' ' + a.nome)}">${escHtml_(a.cognome)} ${escHtml_(a.nome)} (${escHtml_(a.peso || '-')})</option>`).join('')
    : '<option value="Atleta Generico">Atleta Generico</option>';

  if (prev) sel.value = prev;
}

function aggiungiLogAtleta() {
  const data = document.getElementById('logAtlData')?.value || new Date().toISOString().slice(0, 10);
  const tipo = document.getElementById('logAtlTipo')?.value || 'Tecnica';
  const durata = document.getElementById('logAtlDurata')?.value || '';
  const rpe = document.getElementById('logAtlRpe')?.value || '';
  const fc = document.getElementById('logAtlFc')?.value || '';
  const area = document.getElementById('logAtlArea')?.value || 'Tachi-waza';
  const nota = (document.getElementById('logAtlNota')?.value || '').trim();

  if (!durata && !nota) {
    showGlobalMsg('Inserisci almeno la durata o una nota tecnica.', 'warn');
    return;
  }

  const payload = {
    atletaEmail: APP_STATE.atleta.email || '',
    data,
    tipo,
    durata,
    rpe,
    fc,
    area,
    nota
  };

  callServer('apiAggiungiLogDiarioAtleta', payload)
    .then((res) => {
      APP_STATE.diario.logsAtleta = (res && res.logs) || [];
      const notaEl = document.getElementById('logAtlNota');
      if (notaEl) notaEl.value = '';
      renderStoricoDiarioAtleta_();
      showToast('Seduta salvata nel diario!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio diario.', 'err'));
}

function caricaStoricoDiarioAtleta() {
  const dateInp = document.getElementById('logAtlData');
  if (dateInp && !dateInp.value) {
    dateInp.value = new Date().toISOString().slice(0, 10);
  }

  callServer('apiGetDiarioAtleta', { atletaEmail: APP_STATE.atleta.email || '' })
    .then((res) => {
      APP_STATE.diario.logsAtleta = (res && res.logs) || [];
      renderStoricoDiarioAtleta_();
    })
    .catch(() => renderStoricoDiarioAtleta_());
}

function renderStoricoDiarioAtleta_() {
  const box = document.getElementById('listaLogAtleta');
  if (!box) return;
  const logs = APP_STATE.diario.logsAtleta || [];
  if (!logs.length) {
    box.innerHTML = '<p class="muted">Nessuna seduta registrata nel diario.</p>';
    return;
  }
  box.innerHTML = logs.map((l) => `
    <div class="athlete-compact">
      <div class="compact-main">
        <div class="compact-info">
          <div class="compact-name">${escHtml_(l.data)} · ${escHtml_(l.tipo)} (${escHtml_(l.area)})</div>
          <div class="compact-meta">
            ${l.durata ? `<span>⏱️ ${escHtml_(l.durata)} min</span>` : ''}
            ${l.rpe ? `<span>🔥 RPE ${escHtml_(l.rpe)}/10</span>` : ''}
            ${l.fc ? `<span>❤️ ${escHtml_(l.fc)} bpm</span>` : ''}
          </div>
        </div>
      </div>
      ${l.nota ? `<div class="detail-panel">${escHtml_(l.nota)}</div>` : ''}
    </div>
  `).join('');
}

function aggiungiNotaTaccuinoMaestro() {
  const atleta = document.getElementById('tacMaeAtleta')?.value || 'Atleta';
  const contesto = document.getElementById('tacMaeContesto')?.value || 'Allenamento';
  const area = document.getElementById('tacMaeArea')?.value || 'Tachi-waza';
  const priorita = document.getElementById('tacMaePriorita')?.value || 'Media';
  const nota = (document.getElementById('tacMaeNota')?.value || '').trim();

  if (!nota) {
    showGlobalMsg('Inserisci un\'osservazione tecnica.', 'warn');
    return;
  }

  callServer('apiAggiungiNotaTaccuinoMaestro', { atleta, contesto, area, priorita, nota })
    .then((res) => {
      APP_STATE.diario.noteMaestro = (res && res.note) || [];
      const notaEl = document.getElementById('tacMaeNota');
      if (notaEl) notaEl.value = '';
      renderStoricoTaccuinoMaestro_();
      showToast('Nota aggiunta al Taccuino!');
    })
    .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio nota.', 'err'));
}

function caricaStoricoTaccuinoMaestro() {
  callServer('apiGetTaccuinoMaestro', {})
    .then((res) => {
      APP_STATE.diario.noteMaestro = (res && res.note) || [];
      renderStoricoTaccuinoMaestro_();
    })
    .catch(() => renderStoricoTaccuinoMaestro_());
}

function renderStoricoTaccuinoMaestro_() {
  const box = document.getElementById('listaTaccuinoMaestro');
  if (!box) return;
  const note = APP_STATE.diario.noteMaestro || [];
  if (!note.length) {
    box.innerHTML = '<p class="muted">Nessuna nota nel taccuino tecnico.</p>';
    return;
  }
  box.innerHTML = note.map((n) => `
    <div class="athlete-compact ${n.priorita === 'Alta' ? 'has-var' : ''}">
      <div class="compact-main">
        <div class="compact-info">
          <div class="compact-name">${escHtml_(n.atleta)} · ${escHtml_(n.area)}</div>
          <div class="compact-meta">
            <span>${escHtml_(n.data || '')}</span>
            <span>${escHtml_(n.contesto)}</span>
            <span>Priorità: <strong>${escHtml_(n.priorita)}</strong></span>
          </div>
        </div>
      </div>
      <div class="detail-panel">${escHtml_(n.nota)}</div>
    </div>
  `).join('');
}

function chiudiDiarioAllenamenti_() {
  if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'diarioBoxAtleta' && typeof spCloseSubsectionModal_ === 'function') {
    spCloseSubsectionModal_();
    return;
  }
  const secDiario = document.getElementById('sec-diarioIsolato');
  if (secDiario) {
    secDiario.classList.add('hidden');
    secDiario.style.display = 'none';
  }
  if (typeof switchTab === 'function') {
    switchTab('sec-atleta');
  }
  const landing = document.getElementById('atlLandingView');
  const card = document.getElementById('atleta-form-card');
  const loginBox = document.getElementById('atlLoginFormBox');
  if (landing) landing.classList.add('hidden');
  if (card) card.classList.remove('hidden');
  if (loginBox) loginBox.classList.add('hidden');
}

function initDiarioListeners_() {
  if (_diarioListenersBound) return;
  _diarioListenersBound = true;

  document.getElementById('diarioTabAtleta')?.addEventListener('click', () => switchDiarioMode('atleta'));
  document.getElementById('diarioTabMaestro')?.addEventListener('click', () => switchDiarioMode('maestro'));
  document.getElementById('btnSalvaLogAtleta')?.addEventListener('click', aggiungiLogAtleta);
  document.getElementById('btnSalvaTaccuinoMae')?.addEventListener('click', aggiungiNotaTaccuinoMaestro);
  document.getElementById('btnDiarioClose')?.addEventListener('click', chiudiDiarioAllenamenti_);
  document.getElementById('btnAtlToggleBilancia')?.addEventListener('click', () => toggleBilanciaAtleta_());
  document.getElementById('btnAnnullaPesataAtleta')?.addEventListener('click', () => toggleBilanciaAtleta_(false));
  document.getElementById('btnSalvaPesataAtleta')?.addEventListener('click', salvaPesataAtleta_);
  document.getElementById('btnMaeToggleBilancia')?.addEventListener('click', () => toggleBilanciaMaestro_());
  document.getElementById('btnAnnullaPesataMaestro')?.addEventListener('click', () => toggleBilanciaMaestro_(false));
  document.getElementById('btnSalvaPesataMaestro')?.addEventListener('click', salvaPesataMaestro_);
  document.getElementById('maeBilanciaAtleta')?.addEventListener('change', aggiornaMetaBilanciaMaestro_);
  document.getElementById('btnTacMaeTabNote')?.addEventListener('click', () => switchTaccuinoMaestroTab_('note'));
  document.getElementById('btnTacMaeTabPeso')?.addEventListener('click', () => switchTaccuinoMaestroTab_('peso'));
  document.getElementById('tacMaePesoFiltroAtleta')?.addEventListener('change', renderMonitoraggioPesoMaestro_);

  ['atlBilanciaPeso', 'atlBilanciaDataOra'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => setBilanciaFeedback_('atlBilanciaFeedback', ''));
  });
  ['maeBilanciaPeso', 'maeBilanciaDataOra', 'maeBilanciaAtleta'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => setBilanciaFeedback_('maeBilanciaFeedback', ''));
    document.getElementById(id)?.addEventListener('change', () => setBilanciaFeedback_('maeBilanciaFeedback', ''));
  });

  ['atlBilanciaPeso', 'atlBilanciaNota'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        salvaPesataAtleta_();
      }
    });
  });
  ['maeBilanciaPeso', 'maeBilanciaNota'].forEach((id) => {
    document.getElementById(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        salvaPesataMaestro_();
      }
    });
  });

  const bindDeleteDelegation = (listId) => {
    const el = document.getElementById(listId);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('.peso-delete-btn[data-delete-peso-id]');
      if (!btn) return;
      eliminaPesataById_(btn.dataset.deletePesoId);
    });
  };
  bindDeleteDelegation('listaPesateAtleta');
  bindDeleteDelegation('listaPesateMaestro');

  window.addEventListener('storage', (e) => {
    if (e.key === PESATE_ATLETI_KEY_) {
      renderStoricoPesateAtleta_();
      renderMonitoraggioPesoMaestro_();
    }
  });
}
