/* ==========================================================================
   SportPass - Judo | Integrazione Isolata Olimpic Dojo Quest (Cat in Black)
   ========================================================================== */

const DOJO_QUEST_GAME_URL = './games/dojo-quest/index.html';
const DOJO_QUEST_MESSAGE_SOURCE = 'olimpic-dojo-quest';

let _dojoQuestBound = false;
let _dojoQuestSavedScrollY = 0;
let _dojoQuestLastTrigger = null;
let _dojoQuestReturnSection = 'sec-atleta';

function stopDojoQuestIframeSafely_(iframe) {
  if (!iframe) return;
  try {
    const win = iframe.contentWindow;
    if (win) {
      if (win.DojoApp && typeof win.DojoApp.shutdown === 'function') {
        win.DojoApp.shutdown();
      }
      if (typeof win.postMessage === 'function') {
        win.postMessage({ source: 'sportpass-host', type: 'shutdown' }, '*');
      }
    }
  } catch (e) {
    // Fallback silenzioso in caso di restrizioni cross-origin/file://
  }
}

function getAtletaDojoXp_(atl) {
  if (!atl || typeof atl !== 'object') return 0;
  const raw = atl.dojoXp !== undefined ? atl.dojoXp : atl.xp;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

function aggiornaUiDojoQuestAtleta_() {
  const isAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  const xp = isAuth ? getAtletaDojoXp_(APP_STATE.atleta.data) : 0;

  const ctaBox = document.getElementById('atlDojoQuestBox');
  if (ctaBox) {
    ctaBox.classList.toggle('hidden', !isAuth);
  }

  const btnOpen = document.getElementById('btnApriDojoQuest');
  if (btnOpen) {
    btnOpen.disabled = !isAuth;
  }

  const xpText = `${xp} XP`;
  const badgeDash = document.getElementById('atlDojoXpBadge');
  if (badgeDash) badgeDash.textContent = xpText;

  const badgeTopbar = document.getElementById('dojoQuestTopbarXp');
  if (badgeTopbar) badgeTopbar.textContent = xpText;

  const isTecnicoAuth = Boolean(APP_STATE.maestro && APP_STATE.maestro.loggedIn);
  if (!isAuth && !isTecnicoAuth) {
    const panel = document.getElementById('dojoQuestView');
    if (panel && !panel.classList.contains('hidden')) {
      chiudiDojoQuestView({ restoreCard: false });
    }
  }
}

function apriDojoQuestView(eventOrTrigger) {
  const isAtletaAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  const isTecnicoAuth = Boolean(APP_STATE.maestro && APP_STATE.maestro.loggedIn);
  if (!isAtletaAuth && !isTecnicoAuth) {
    showToast('Accedi al tuo profilo per giocare a Judo Quest.');
    return;
  }

  const panel = document.getElementById('dojoQuestView');
  const iframe = document.getElementById('dojoQuestIframe');
  if (!panel || !iframe) return;

  _dojoQuestLastTrigger =
    eventOrTrigger && eventOrTrigger.currentTarget instanceof HTMLElement
      ? eventOrTrigger.currentTarget
      : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  _dojoQuestSavedScrollY = window.scrollY || document.documentElement.scrollTop || 0;

  const fromTecnico = Boolean(
    (_dojoQuestLastTrigger && _dojoQuestLastTrigger.id === 'btnApriDojoQuestTec') ||
    APP_STATE.activeSection === 'sec-maestro' ||
    (!isAtletaAuth && isTecnicoAuth)
  );
  _dojoQuestReturnSection = fromTecnico ? 'sec-maestro' : 'sec-atleta';

  const backText = fromTecnico ? 'Torna al profilo Tecnico' : 'Torna al profilo Atleta';
  const backLabelEl = document.getElementById('dojoQuestBackLabel');
  if (backLabelEl) backLabelEl.textContent = backText;
  const backBtn = document.getElementById('btnChiudiDojoQuest');
  if (backBtn) backBtn.setAttribute('aria-label', backText);

  aggiornaUiDojoQuestAtleta_();
  iframe.src = DOJO_QUEST_GAME_URL;
  panel.classList.remove('hidden');
  document.documentElement.classList.add('dojo-quest-open');
  document.body.classList.add('dojo-quest-open');

  backBtn?.focus();
}

function chiudiDojoQuestView(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const restoreCard = opts.restoreCard !== false;

  const panel = document.getElementById('dojoQuestView');
  const iframe = document.getElementById('dojoQuestIframe');
  const atletaSec = document.getElementById('sec-atleta');
  const maestroSec = document.getElementById('sec-maestro');
  const atletaCard = document.getElementById('atleta-form-card');
  const landing = document.getElementById('atlLandingView');
  const wasOpen = Boolean(panel && !panel.classList.contains('hidden'));

  stopDojoQuestIframeSafely_(iframe);

  document.documentElement.classList.remove('dojo-quest-open');
  document.body.classList.remove('dojo-quest-open');

  if (panel) {
    panel.classList.add('hidden');
  }

  if (iframe && iframe.getAttribute('src') !== 'about:blank') {
    iframe.src = 'about:blank';
  }

  if (restoreCard) {
    if (_dojoQuestReturnSection === 'sec-maestro') {
      APP_STATE.activeSection = 'sec-maestro';
      if (maestroSec) {
        maestroSec.classList.remove('hidden');
        maestroSec.style.display = '';
      }
      if (atletaSec) {
        atletaSec.classList.add('hidden');
        atletaSec.style.display = 'none';
      }
    } else {
      APP_STATE.activeSection = 'sec-atleta';
      if (atletaSec) {
        atletaSec.classList.remove('hidden');
        atletaSec.style.display = '';
      }
      if (maestroSec) {
        maestroSec.classList.add('hidden');
        maestroSec.style.display = 'none';
      }
      if (atletaCard) {
        const isLandingVisible = Boolean(landing && !landing.classList.contains('hidden'));
        if (!isLandingVisible) {
          atletaCard.classList.remove('hidden');
        }
      }
    }
  }

  aggiornaUiDojoQuestAtleta_();

  if (wasOpen && restoreCard) {
    window.scrollTo({ top: _dojoQuestSavedScrollY || 0, behavior: 'auto' });
    const fallbackBtnId = _dojoQuestReturnSection === 'sec-maestro' ? 'btnApriDojoQuestTec' : 'btnApriDojoQuest';
    const focusTarget = _dojoQuestLastTrigger || document.getElementById(fallbackBtnId);
    focusTarget?.focus({ preventScroll: true });
    _dojoQuestLastTrigger = null;
  }
}

function parseDojoQuestMessage_(rawData) {
  if (!rawData) return null;
  let data = rawData;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch (e) {
      return null;
    }
  }
  if (!data || typeof data !== 'object') return null;
  if (data.source !== DOJO_QUEST_MESSAGE_SOURCE) return null;
  return data;
}

function extractDojoQuestXpPayload_(data) {
  const toNonNegInt = (val) => {
    const n = Number(val);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };

  // Se il gioco invia esplicitamente xpDelta (anche 0 a fine sessione quiz), evita di ri-sommare il totale data.xp
  const hasExplicitDelta =
    data.xpDelta !== undefined ||
    data.deltaXp !== undefined ||
    data.xpGained !== undefined ||
    data.gainedXp !== undefined ||
    data.points !== undefined;

  const xpDelta = hasExplicitDelta
    ? (
        toNonNegInt(data.xpDelta) ||
        toNonNegInt(data.deltaXp) ||
        toNonNegInt(data.xpGained) ||
        toNonNegInt(data.gainedXp) ||
        toNonNegInt(data.points)
      )
    : (data.type !== 'xp_sync' ? toNonNegInt(data.xp) : 0);

  const totalXp =
    toNonNegInt(data.totalXp) ||
    (hasExplicitDelta || data.type === 'xp_sync' ? toNonNegInt(data.xp) : 0);

  return {
    type: String(data.type || '').trim(),
    xpDelta,
    totalXp,
    hasExplicitDelta,
    mode: String(data.mode || data.gameMode || '').trim(),
    levelId: String(data.levelId || data.level || data.stage || '').trim(),
    score: Number.isFinite(Number(data.score)) ? Math.round(Number(data.score)) : 0,
    timestamp: data.timestamp || new Date().toISOString()
  };
}

function salvaXpDojoQuestAtleta_(xpInfo) {
  const isAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  if (!isAuth) return;

  const atl = APP_STATE.atleta.data;
  const prevXp = getAtletaDojoXp_(atl);
  const delta = xpInfo.hasExplicitDelta
    ? xpInfo.xpDelta
    : (xpInfo.xpDelta > 0 ? xpInfo.xpDelta : (xpInfo.totalXp > prevXp ? xpInfo.totalXp - prevXp : 0));

  if (delta <= 0) return;

  const payload = {
    id: atl.id || '',
    email: atl.email || APP_STATE.atleta.email || '',
    xpDelta: delta,
    totalXp: xpInfo.totalXp || undefined,
    mode: xpInfo.mode || '',
    levelId: xpInfo.levelId || '',
    score: xpInfo.score || 0,
    timestamp: xpInfo.timestamp
  };

  callServer('apiAggiungiXpAtleta', payload)
    .then((res) => {
      if (res && res.atleta) {
        APP_STATE.atleta.data = res.atleta;
      } else {
        const nextXp = prevXp + delta;
        APP_STATE.atleta.data.dojoXp = nextXp;
        APP_STATE.atleta.data.xp = nextXp;
      }
      aggiornaUiDojoQuestAtleta_();
      showToast(`⚡ +${delta} XP salvati sul profilo atleta!`);
    })
    .catch((err) => {
      console.error('Errore salvataggio XP Dojo Quest:', err);
    });
}

function handleDojoQuestMessage_(event) {
  if (!event) return;

  // Controllo origin sicuro (consente stessa origine HTTP/HTTPS e file:// locale)
  const expectedOrigin = window.location && window.location.origin ? window.location.origin : '';
  if (expectedOrigin && expectedOrigin !== 'null' && event.origin && event.origin !== 'null' && event.origin !== expectedOrigin) {
    return;
  }

  const data = parseDojoQuestMessage_(event.data);
  if (!data) return;

  const xpInfo = extractDojoQuestXpPayload_(data);
  if (xpInfo.xpDelta <= 0 && xpInfo.totalXp <= 0) return;

  salvaXpDojoQuestAtleta_(xpInfo);
}

function initDojoQuestListeners_() {
  if (_dojoQuestBound) {
    aggiornaUiDojoQuestAtleta_();
    return;
  }
  _dojoQuestBound = true;

  document.getElementById('btnApriDojoQuest')?.addEventListener('click', apriDojoQuestView);
  document.getElementById('btnApriDojoQuestTec')?.addEventListener('click', apriDojoQuestView);
  document.getElementById('btnChiudiDojoQuest')?.addEventListener('click', chiudiDojoQuestView);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const overlay = document.getElementById('dojoQuestView');
      if (overlay && !overlay.classList.contains('hidden')) {
        chiudiDojoQuestView();
      }
    }
  });

  window.addEventListener('message', handleDojoQuestMessage_);
  aggiornaUiDojoQuestAtleta_();
}
