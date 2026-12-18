/* ==========================================================================
   SportPass - Judo | Modulo Atleta & Passaporto Digitale
   ========================================================================== */

let _cachedLogoBase64ForZoom = '';
let _cachedQrSvgDataUri = '';
let _atlEditOpen = false;

function getSocietaByNome_(nome) {
  return (APP_STATE.societaList || []).find((s) => s.nome === nome) || null;
}

function getNazionalitaInfo_(code) {
  const norm = String(code || 'ITA').trim().toUpperCase();
  const list = typeof NAZIONALITA_LIST !== 'undefined' && Array.isArray(NAZIONALITA_LIST)
    ? NAZIONALITA_LIST
    : [];
  const found = list.find((n) =>
    n.code === norm ||
    (n.iso2 && n.iso2 === norm) ||
    String(n.label || '').trim().toUpperCase() === norm
  );
  if (found) return found;
  return { code: norm || 'ITA', flag: '🏳️', label: norm || 'ITA' };
}

function getNazionalitaValore_() {
  const sel = document.getElementById('atlNazionalita');
  if (!sel) return 'ITA';
  if (sel.value === 'ALTRO') {
    const custom = (document.getElementById('atlNazionalitaCustom')?.value || '').trim().toUpperCase();
    return custom || '';
  }
  return String(sel.value || 'ITA').trim().toUpperCase();
}

function aggiornaVisibilitaNazionalitaCustom_() {
  const sel = document.getElementById('atlNazionalita');
  const customInp = document.getElementById('atlNazionalitaCustom');
  if (!sel || !customInp) return;
  const isAltro = sel.value === 'ALTRO';
  customInp.classList.toggle('hidden', !isAltro);
  if (!isAltro) customInp.value = '';
}

function impostaNazionalitaInForm_(valore) {
  const sel = document.getElementById('atlNazionalita');
  const customInp = document.getElementById('atlNazionalitaCustom');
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

function impostaModificaProfiloAtleta_(isOpen, options) {
  const isAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  if (!isAuth) {
    _atlEditOpen = false;
    aggiornaAccessoDiarioAtleta_();
    return;
  }

  const shouldOpen = Boolean(isOpen);
  const opts = options || {};
  _atlEditOpen = shouldOpen;

  if (shouldOpen || opts.restore) {
    caricaAtletaInForm(APP_STATE.atleta.data);
  } else {
    aggiornaAccessoDiarioAtleta_();
  }

  if (shouldOpen) {
    toggleExtraCampiAtleta(false);
    const atlForm = document.getElementById('atletaForm');
    if (atlForm && typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(atlForm, 'Modifica profilo', {
        onClose: () => {
          _atlEditOpen = false;
          atlForm.classList.remove('is-edit-panel');
          document.getElementById('btnModificaProfiloAtl')?.setAttribute('aria-expanded', 'false');
          document.getElementById('btnAnnullaEditAtleta')?.classList.add('hidden');
        }
      });
    }
  } else {
    if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'atletaForm' && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
  }
}

function aggiornaAccessoDiarioAtleta_() {
  const isAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  const isEditingAuth = isAuth && _atlEditOpen;
  const cardTitle = document.getElementById('atlCardTitle');
  if (cardTitle) {
    cardTitle.textContent = isAuth ? 'Portafoglio Atleta' : 'Area Atleta';
  }
  const btnLogout = document.getElementById('btnAtlLogout');
  if (btnLogout) {
    btnLogout.classList.toggle('hidden', !isAuth);
  }
  const btnDiario = document.getElementById('btnApriDiarioAtleta');
  if (btnDiario) {
    btnDiario.classList.toggle('hidden', !isAuth);
    btnDiario.disabled = !isAuth;
  }
  const btnPalmares = document.getElementById('btnAtlTogglePalmaresBox');
  if (btnPalmares) {
    btnPalmares.classList.toggle('hidden', !isAuth);
    btnPalmares.disabled = !isAuth;
  }
  if (typeof aggiornaUiDojoQuestAtleta_ === 'function') {
    aggiornaUiDojoQuestAtleta_();
  }
  const landingActions = document.getElementById('atlLandingActions');
  if (landingActions) {
    landingActions.classList.toggle('hidden', isAuth);
    landingActions.hidden = isAuth;
  }
  const loginBox = document.getElementById('atlLoginFormBox');
  const passport = document.getElementById('atlPassportFrame');
  const btnPassaporto = document.getElementById('btnApriPassaportoAtl');
  const profileActions = document.getElementById('atlProfileActions');
  const raceDayBox = document.getElementById('atlRaceDayBox');
  const palmaresBox = document.getElementById('atlPalmaresBox');
  const btnModifica = document.getElementById('btnModificaProfiloAtl');
  const btnAnnulla = document.getElementById('btnAnnullaEditAtleta');
  const atlForm = document.getElementById('atletaForm');
  const backToLoginRow = document.getElementById('atlBackToLoginRow');
  const gdprBox = document.getElementById('atlGdprConsentBox');
  if (gdprBox) {
    gdprBox.classList.toggle('hidden', isAuth);
  }
  if (typeof spUpdateAtlMinorConsent_ === 'function') {
    spUpdateAtlMinorConsent_();
  }
  const isPassportModalOpen = Boolean(
    passport &&
    typeof _spActiveSubsectionState !== 'undefined' &&
    _spActiveSubsectionState?.el === passport
  );

  if (isAuth) {
    if (loginBox) loginBox.classList.add('hidden');
    if (passport && !isPassportModalOpen) passport.classList.add('hidden');
    if (btnPassaporto) btnPassaporto.classList.remove('hidden');
    if (profileActions) profileActions.classList.remove('hidden');
    if (raceDayBox) raceDayBox.classList.remove('hidden');
    if (btnModifica) btnModifica.setAttribute('aria-expanded', isEditingAuth ? 'true' : 'false');
    if (atlForm) {
      atlForm.classList.toggle('hidden', !isEditingAuth);
      atlForm.classList.toggle('is-edit-panel', isEditingAuth);
    }
    if (btnAnnulla) btnAnnulla.classList.toggle('hidden', !isEditingAuth);
    if (backToLoginRow) backToLoginRow.classList.add('hidden');
  } else {
    _atlEditOpen = false;
    if (isPassportModalOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    if (passport) passport.classList.add('hidden');
    if (btnPassaporto) {
      btnPassaporto.classList.add('hidden');
      btnPassaporto.setAttribute('aria-expanded', 'false');
    }
    if (profileActions) profileActions.classList.add('hidden');
    if (raceDayBox) raceDayBox.classList.add('hidden');
    if (palmaresBox) {
      palmaresBox.classList.add('hidden');
      document.getElementById('btnAtlTogglePalmaresBox')?.setAttribute('aria-expanded', 'false');
    }
    if (typeof spToggleFormPalmares_ === 'function') spToggleFormPalmares_('ATLETA', false);
    if (btnModifica) btnModifica.setAttribute('aria-expanded', 'false');
    if (btnAnnulla) btnAnnulla.classList.add('hidden');
    if (atlForm) atlForm.classList.remove('is-edit-panel');
    const isRegOpen = Boolean(atlForm && !atlForm.classList.contains('hidden'));
    if (!isRegOpen && loginBox && loginBox.classList.contains('hidden')) {
      loginBox.classList.remove('hidden');
    }
    if (backToLoginRow) backToLoginRow.classList.toggle('hidden', !isRegOpen);
  }
}

/* Encoder QR Code ISO/IEC 18004 reale (Byte mode UTF-8, ECC M, versioni 1-10) */
const QR_GF_EXP_ = new Uint8Array(512);
const QR_GF_LOG_ = new Uint8Array(256);
(function initQrGalois_() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP_[i] = x;
    QR_GF_LOG_[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    QR_GF_EXP_[i] = QR_GF_EXP_[i - 255];
  }
})();

// [totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentCoords]
const QR_VERSIONS_M_ = [
  null,
  [16, 10, [[1, 16]], []],
  [28, 16, [[1, 28]], [6, 18]],
  [44, 26, [[1, 44]], [6, 22]],
  [64, 18, [[2, 32]], [6, 26]],
  [86, 24, [[2, 43]], [6, 30]],
  [108, 16, [[4, 27]], [6, 34]],
  [124, 18, [[4, 31]], [6, 22, 38]],
  [154, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  [182, 22, [[3, 36], [2, 37]], [6, 26, 46]],
  [216, 26, [[4, 43], [1, 44]], [6, 28, 50]]
];

function qrUtf8Bytes_(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str));
  }
  const utf8 = unescape(encodeURIComponent(str));
  const out = [];
  for (let i = 0; i < utf8.length; i++) out.push(utf8.charCodeAt(i));
  return out;
}

function qrTruncateUtf8Bytes_(str, maxBytes) {
  const raw = String(str || '');
  const full = qrUtf8Bytes_(raw);
  if (full.length <= maxBytes) return full;
  const out = [];
  for (const ch of Array.from(raw)) {
    const chBytes = qrUtf8Bytes_(ch);
    if (out.length + chBytes.length > maxBytes) break;
    for (let i = 0; i < chBytes.length; i++) out.push(chBytes[i]);
  }
  return out;
}

function qrRsGeneratorPoly_(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = QR_GF_EXP_[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      if (poly[j] !== 0) {
        next[j + 1] ^= QR_GF_EXP_[QR_GF_LOG_[poly[j]] + QR_GF_LOG_[factor]];
      }
    }
    poly = next;
  }
  return poly;
}

function qrRsRemainder_(dataBytes, ecLen) {
  const gen = qrRsGeneratorPoly_(ecLen);
  const rem = new Array(ecLen).fill(0);
  for (let i = 0; i < dataBytes.length; i++) {
    const factor = dataBytes[i] ^ rem.shift();
    rem.push(0);
    if (factor !== 0) {
      const logF = QR_GF_LOG_[factor];
      for (let j = 0; j < ecLen; j++) {
        if (gen[j + 1] !== 0) {
          rem[j] ^= QR_GF_EXP_[logF + QR_GF_LOG_[gen[j + 1]]];
        }
      }
    }
  }
  return rem;
}

function qrBitLength_(val) {
  let n = 0;
  while (val > 0) {
    n++;
    val >>>= 1;
  }
  return n;
}

function qrFormatBitsM_(mask) {
  // ECC Level M = 00
  const data = (0 << 3) | (mask & 7);
  let rem = data << 10;
  while (qrBitLength_(rem) >= 11) {
    rem ^= 0x537 << (qrBitLength_(rem) - 11);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function qrVersionBits_(ver) {
  let rem = ver << 12;
  while (qrBitLength_(rem) >= 13) {
    rem ^= 0x1f25 << (qrBitLength_(rem) - 13);
  }
  return (ver << 12) | rem;
}

function qrEncodeMatrix_(text) {
  const normalized = String(text || '').trim();
  if (!normalized) return null;
  let bytes = qrTruncateUtf8Bytes_(normalized, 213);
  if (!bytes.length) return null;

  let ver = 1;
  for (; ver <= 10; ver++) {
    const capBits = QR_VERSIONS_M_[ver][0] * 8;
    const countBits = ver <= 9 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= capBits) break;
  }
  if (ver > 10) ver = 10;

  const [totalDataCW, ecPerBlock, blockGroups, alignCoords] = QR_VERSIONS_M_[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  // Mode indicator 0100 (Byte)
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const capBits = totalDataCW * 8;
  const termLen = Math.min(4, capBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCW = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataCW.push(b);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCW.length < totalDataCW) {
    dataCW.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Split into RS blocks & interleave
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let g = 0; g < blockGroups.length; g++) {
    const [numBlocks, dataLen] = blockGroups[g];
    for (let b = 0; b < numBlocks; b++) {
      const blk = dataCW.slice(offset, offset + dataLen);
      offset += dataLen;
      dataBlocks.push(blk);
      ecBlocks.push(qrRsRemainder_(blk, ecPerBlock));
    }
  }

  const finalCW = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) finalCW.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      finalCW.push(ecBlocks[b][i]);
    }
  }

  const size = ver * 4 + 17;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r][c] = dark ? 1 : 0;
    isFunc[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        setFunc(r, c, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  for (let i = 0; i < alignCoords.length; i++) {
    for (let j = 0; j < alignCoords.length; j++) {
      const isTopLeft = i === 0 && j === 0;
      const isTopRight = i === 0 && j === alignCoords.length - 1;
      const isBotLeft = i === alignCoords.length - 1 && j === 0;
      if (isTopLeft || isTopRight || isBotLeft) continue;
      const cr = alignCoords[i];
      const cc = alignCoords[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
  }

  // Reserve format info areas + fixed dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
  }
  for (let i = size - 8; i < size; i++) {
    if (!isFunc[8][i]) setFunc(8, i, false);
    if (!isFunc[i][8]) setFunc(i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info for v >= 7
  if (ver >= 7) {
    const vBits = qrVersionBits_(ver);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Place data bits in zig-zag
  const streamBits = [];
  for (let i = 0; i < finalCW.length; i++) {
    for (let b = 7; b >= 0; b--) streamBits.push((finalCW[i] >>> b) & 1);
  }
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let k = 0; k < 2; k++) {
        const c = right - k;
        if (!isFunc[r][c]) {
          modules[r][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  const applyFormat = (grid, mask) => {
    const fBits = qrFormatBitsM_(mask);
    for (let i = 0; i <= 5; i++) grid[8][i] = (fBits >>> (14 - i)) & 1;
    grid[8][7] = (fBits >>> 8) & 1;
    grid[8][8] = (fBits >>> 7) & 1;
    grid[7][8] = (fBits >>> 6) & 1;
    for (let i = 9; i < 15; i++) grid[14 - i][8] = (fBits >>> (14 - i)) & 1;

    for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (fBits >>> i) & 1;
    for (let i = 8; i < 15; i++) grid[size - 15 + i][8] = (fBits >>> i) & 1;
    grid[size - 8][8] = 1;
  };

  const maskCond = (mask, r, c) => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  const calcPenalty = (grid) => {
    let pen = 0;
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      let runLen = 1;
      for (let c = 0; c < size; c++) {
        if (grid[r][c]) darkCount++;
        if (c > 0) {
          if (grid[r][c] === grid[r][c - 1]) {
            runLen++;
            if (runLen === 5) pen += 3;
            else if (runLen > 5) pen += 1;
          } else {
            runLen = 1;
          }
        }
        if (r < size - 1 && c < size - 1) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) pen += 3;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          runLen++;
          if (runLen === 5) pen += 3;
          else if (runLen > 5) pen += 1;
        } else {
          runLen = 1;
        }
      }
    }
    const hasFinderLike = (line) => {
      let count = 0;
      for (let i = 0; i <= line.length - 11; i++) {
        if (
          line[i] === 1 && line[i + 1] === 0 && line[i + 2] === 1 && line[i + 3] === 1 &&
          line[i + 4] === 1 && line[i + 5] === 0 && line[i + 6] === 1 &&
          line[i + 7] === 0 && line[i + 8] === 0 && line[i + 9] === 0 && line[i + 10] === 0
        ) count++;
        if (
          line[i] === 0 && line[i + 1] === 0 && line[i + 2] === 0 && line[i + 3] === 0 &&
          line[i + 4] === 1 && line[i + 5] === 0 && line[i + 6] === 1 && line[i + 7] === 1 &&
          line[i + 8] === 1 && line[i + 9] === 0 && line[i + 10] === 1
        ) count++;
      }
      return count;
    };
    for (let r = 0; r < size; r++) {
      pen += hasFinderLike(grid[r]) * 40;
    }
    const colBuf = new Uint8Array(size);
    for (let c = 0; c < size; c++) {
      for (let r = 0; r < size; r++) colBuf[r] = grid[r][c];
      pen += hasFinderLike(colBuf) * 40;
    }
    const pct = Math.abs((darkCount * 100) / (size * size) - 50);
    pen += Math.floor(pct / 5) * 10;
    return pen;
  };

  let bestGrid = null;
  let bestPen = Infinity;
  for (let m = 0; m < 8; m++) {
    const candidate = modules.map((row, r) => {
      const copy = row.slice();
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskCond(m, r, c)) copy[c] ^= 1;
      }
      return copy;
    });
    applyFormat(candidate, m);
    const p = calcPenalty(candidate);
    if (p < bestPen) {
      bestPen = p;
      bestGrid = candidate;
    }
  }
  return bestGrid;
}

function buildQrDataUri_(text) {
  try {
    const grid = qrEncodeMatrix_(text);
    if (!grid || !grid.length) return '';
    const size = grid.length;
    const quiet = 4;
    const total = size + quiet * 2;
    const svgPx = total * 8;
    const pathParts = [];
    for (let r = 0; r < size; r++) {
      const row = grid[r];
      let c = 0;
      while (c < size) {
        if (!row[c]) {
          c++;
          continue;
        }
        const start = c;
        while (c < size && row[c]) c++;
        const run = c - start;
        pathParts.push(`M${start + quiet},${r + quiet}h${run}v1h-${run}z`);
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgPx}" height="${svgPx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#FFFFFF"/><path d="${pathParts.join('')}" fill="#000000"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  } catch (err) {
    console.warn('Errore generazione QR Code:', err);
    return '';
  }
}

function renderQrFallbackInBox_(boxEl, message, fallbackCode) {
  if (!boxEl) return;
  boxEl.classList.add('is-fallback');
  boxEl.setAttribute('aria-disabled', 'true');
  boxEl.title = message || 'QR Code non disponibile';
  boxEl.textContent = '';

  const wrap = document.createElement('div');
  wrap.className = 'passport-qr-fallback';
  wrap.setAttribute('role', 'status');

  const titleEl = document.createElement('span');
  titleEl.className = 'passport-qr-fallback-title';
  titleEl.textContent = message || 'QR non disponibile';
  wrap.appendChild(titleEl);

  const cleanCode = String(fallbackCode || '').trim();
  if (cleanCode) {
    const codeEl = document.createElement('span');
    codeEl.className = 'passport-qr-fallback-code';
    codeEl.textContent = cleanCode;
    wrap.appendChild(codeEl);
  }

  boxEl.appendChild(wrap);
}

function renderQrCodeBox_(boxEl, opts) {
  const cfg = opts || {};
  const payload = String(cfg.payload || '').trim();
  const hasData = cfg.hasData !== undefined ? Boolean(cfg.hasData) : Boolean(payload);
  const fallbackCode = String(cfg.fallbackCode || '').trim();
  const missingMsg = cfg.missingMsg || 'Dati QR incompleti';
  const errorMsg = cfg.errorMsg || 'QR non disponibile';
  const altText = cfg.altText || 'QR Code';
  const activeTitle = cfg.title || 'Tocca per ingrandire il QR Code';

  if (!hasData || !payload) {
    renderQrFallbackInBox_(boxEl, missingMsg, fallbackCode);
    return { ok: false, dataUri: '', reason: 'missing-data' };
  }

  const dataUri = buildQrDataUri_(payload);
  if (!dataUri || !dataUri.startsWith('data:image/svg+xml')) {
    renderQrFallbackInBox_(boxEl, errorMsg, fallbackCode);
    return { ok: false, dataUri: '', reason: 'encode-error' };
  }

  if (boxEl) {
    boxEl.classList.remove('is-fallback');
    boxEl.setAttribute('aria-disabled', 'false');
    boxEl.title = activeTitle;
    boxEl.setAttribute('aria-label', cfg.ariaLabel || 'Ingrandisci QR Code');
    boxEl.textContent = '';

    const img = document.createElement('img');
    img.src = dataUri;
    img.alt = altText;
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', () => {
      renderQrFallbackInBox_(boxEl, errorMsg, fallbackCode);
    }, { once: true });
    boxEl.appendChild(img);
  }

  return { ok: true, dataUri };
}

function onCambioSocietaAtleta() {
  const socNome = document.getElementById('atlSocieta')?.value || '';
  const soc = getSocietaByNome_(socNome);
  setAccentColor(soc && soc.colore ? soc.colore : '#0A84FF');
  aggiornaPreviewAtleta();
}

const CINTURA_GRADAZIONE_MAP_ = {
  Bianca: 'Cintura Bianca · 6° Kyu',
  Gialla: 'Cintura Gialla · 5° Kyu',
  Arancione: 'Cintura Arancione · 4° Kyu',
  Verde: 'Cintura Verde · 3° Kyu',
  Blu: 'Cintura Blu · 2° Kyu',
  Marrone: 'Cintura Marrone · 1° Kyu',
  Nera: 'Cintura Nera · Dan'
};

function formatDataItaliana_(isoDate) {
  const s = String(isoDate || '').trim();
  if (!s) return '--/--/----';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}

function aggiornaPreviewAtleta() {
  const cognome = (document.getElementById('atlCognome')?.value || '').trim();
  const nome = (document.getElementById('atlNome')?.value || '').trim();
  const fascia = (document.getElementById('atlFascia')?.value || '').trim();
  const peso = (document.getElementById('atlPeso')?.value || '').trim();
  const dataNascita = (document.getElementById('atlDataNascita')?.value || '').trim();
  const cintura = document.getElementById('atlCintura')?.value || 'Bianca';
  const socNome = document.getElementById('atlSocieta')?.value || '';
  const naz = getNazionalitaValore_() || 'ITA';
  const tessera = (document.getElementById('atlTessera')?.value || '').trim();

  // 1. Foto profilo intera o placeholder moderno
  const avatarEl = document.getElementById('atlAvatarPreview');
  const ini = ((cognome[0] || '') + (nome[0] || '')).toUpperCase() || 'SP';
  if (avatarEl) {
    if (APP_STATE.fotoAtletaBase64) {
      avatarEl.innerHTML = `<img src="${APP_STATE.fotoAtletaBase64}" alt="Foto atleta">`;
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

  const formThumbEl = document.getElementById('atlFotoFormPreview');
  if (formThumbEl) {
    if (APP_STATE.fotoAtletaBase64) {
      formThumbEl.innerHTML = `<img src="${APP_STATE.fotoAtletaBase64}" alt="Foto atleta">`;
    } else {
      formThumbEl.textContent = ini;
    }
  }

  const fotoHint = document.getElementById('atlFotoStatusHint');
  if (fotoHint) {
    fotoHint.textContent = '';
    fotoHint.classList.add('hidden');
  }

  // Nome, Classe d'età e Categoria peso
  const fullNameEl = document.getElementById('atlFullNameDisplay');
  if (fullNameEl) {
    const fullName = [cognome.toUpperCase(), nome].filter(Boolean).join(' ');
    fullNameEl.textContent = fullName || 'Nome Atleta';
  }

  const classEl = document.getElementById('atlClassDisplay');
  if (classEl) {
    classEl.textContent = fascia || 'Classe N/D';
  }

  const weightEl = document.getElementById('atlWeightDisplay');
  if (weightEl) {
    weightEl.textContent = peso || 'Peso N/D';
  }

  // 2. Barra realistica Cintura
  const beltEl = document.getElementById('atlBeltBadge');
  if (beltEl) {
    const gradazione = CINTURA_GRADAZIONE_MAP_[cintura] || ('Cintura ' + cintura);
    beltEl.className = 'passport-belt-bar belt-' + cintura;
    beltEl.innerHTML = `<span class="belt-knot" aria-hidden="true"></span><span class="belt-label-text">${escHtml_(gradazione)}</span>`;
  }

  // 3. Società di Appartenenza & Colori Sociali
  const soc = getSocietaByNome_(socNome);
  const teamEl = document.getElementById('atlTeamBadge');
  if (teamEl) {
    if (soc && soc.logo) {
      _cachedLogoBase64ForZoom = soc.logo;
      teamEl.innerHTML = `<img src="${soc.logo}" alt="${escHtml_(soc.nome)}">`;
    } else {
      _cachedLogoBase64ForZoom = '';
      const words = (socNome || 'ASD').split(/\s+/).filter(Boolean);
      const abbr = words.slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'ASD';
      teamEl.textContent = abbr;
    }
  }

  const teamNameEl = document.getElementById('atlTeamName');
  if (teamNameEl) {
    teamNameEl.textContent = socNome || 'Nessuna società selezionata';
  }

  const primaryColor = (soc && /^#[0-9A-Fa-f]{6}$/.test(soc.colore || '')) ? soc.colore : '#0A84FF';
  const secondaryColor = (soc && /^#[0-9A-Fa-f]{6}$/.test(soc.colore2 || '')) ? soc.colore2 : '#E2E8F0';
  const segPrimary = document.getElementById('atlTeamColorPrimary');
  const segSecondary = document.getElementById('atlTeamColorSecondary');
  if (segPrimary) segPrimary.style.backgroundColor = primaryColor;
  if (segSecondary) segSecondary.style.backgroundColor = secondaryColor;

  // 4. QR Code al centro + Bandiera e Nazionalità direttamente sotto
  const atlIdQr = (APP_STATE.atleta.data && APP_STATE.atleta.data.id) ? String(APP_STATE.atleta.data.id).trim() : '';
  const fullNameQr = [cognome, nome].filter(Boolean).join(' ').trim();
  const hasAtlQrData = Boolean(atlIdQr || fullNameQr || tessera);
  const qrLines = [
    'SPORTPASS JUDO | ATLETA',
    atlIdQr ? `ID: ${atlIdQr}` : '',
    fullNameQr ? `Nome: ${fullNameQr}` : '',
    tessera ? `Tessera: ${tessera}` : '',
    socNome ? `Societa: ${socNome}` : '',
    fascia ? `Classe: ${fascia}` : '',
    peso ? `Peso: ${peso}` : '',
    cintura ? `Cintura: ${cintura}` : '',
    naz ? `Naz: ${naz}` : ''
  ].filter(Boolean);
  const qrPayload = qrLines.join('\n');
  const qrBox = document.getElementById('atlQrBox');
  const qrRes = renderQrCodeBox_(qrBox, {
    payload: qrPayload,
    hasData: hasAtlQrData,
    fallbackCode: tessera || atlIdQr || '',
    missingMsg: 'Completa i dati per il QR',
    errorMsg: 'QR non disponibile',
    altText: 'QR Passaporto Atleta',
    title: 'Tocca per ingrandire il QR Code',
    ariaLabel: 'Ingrandisci QR Code Passaporto Atleta'
  });
  _cachedQrSvgDataUri = qrRes.ok ? qrRes.dataUri : '';

  const raceQrBox = document.getElementById('atlRaceDayQrBox');
  if (raceQrBox) {
    renderQrCodeBox_(raceQrBox, {
      payload: qrPayload,
      hasData: hasAtlQrData,
      fallbackCode: tessera || atlIdQr || '',
      missingMsg: 'QR incompleto',
      errorMsg: 'QR non disp.',
      altText: 'QR Pronto Gara Atleta',
      title: 'Tocca per mostrare il QR a tutto schermo',
      ariaLabel: 'Mostra QR grande per Accredito e Peso'
    });
  }
  const raceQrMeta = document.getElementById('atlRaceDayQrMeta');
  if (raceQrMeta) {
    const codeRef = tessera ? `Tess. ${tessera}` : (atlIdQr ? `ID ${atlIdQr}` : '');
    const catRef = [fascia, peso].filter(Boolean).join(' · ');
    const metaStr = [codeRef, catRef].filter(Boolean).join(' · ');
    raceQrMeta.textContent = metaStr
      ? `${metaStr} — Pronto per la scansione ad Accrediti e Peso.`
      : 'Mostra questo codice ai tavoli Accrediti e Controllo Peso.';
  }

  const nazInfo = getNazionalitaInfo_(naz);
  const flagSvgHtml = typeof renderFlagSvgHtml_ === 'function'
    ? renderFlagSvgHtml_(nazInfo)
    : `<span class="passport-hero-flag-emoji" aria-hidden="true">${nazInfo.flag}</span>`;

  const heroFlagEl = document.getElementById('atlHeroFlagBadge');
  if (heroFlagEl) {
    const heroLabel = String(nazInfo.label || nazInfo.code || 'Italia');
    const heroCode = String(nazInfo.code || naz || 'ITA').toUpperCase();
    heroFlagEl.title = `${heroLabel} (${heroCode})`;
    heroFlagEl.setAttribute('aria-label', `Nazionalità: ${heroLabel}`);
    heroFlagEl.innerHTML = `<span class="passport-flag-icon" aria-hidden="true">${flagSvgHtml}</span><span class="passport-hero-flag-code">${escHtml_(heroCode)}</span>`;
  }

  const flagEl = document.getElementById('atlFlagBadge');
  if (flagEl) {
    const labelUpper = String(nazInfo.label || nazInfo.code || 'ITALIA').toUpperCase();
    flagEl.innerHTML = `<span class="passport-flag-icon" aria-hidden="true">${flagSvgHtml}</span><span class="passport-flag-name">${escHtml_(labelUpper)}</span>`;
  }

  // 5. Dettagli a fondo card: Data di Nascita, Tessera, Stato
  const birthEl = document.getElementById('atlBirthDisplay');
  if (birthEl) {
    birthEl.textContent = formatDataItaliana_(dataNascita);
  }

  const idShortEl = document.getElementById('atlIdShort');
  if (idShortEl) {
    const atlId = APP_STATE.atleta.data && APP_STATE.atleta.data.id ? APP_STATE.atleta.data.id : 'NUOVO';
    idShortEl.textContent = tessera || atlId;
  }

  const verifyEl = document.getElementById('atlVerifyBadge');
  if (verifyEl) {
    const atlData = APP_STATE.atleta && APP_STATE.atleta.data;
    const latestReq = (atlData && typeof getLatestRequesterJoinRequest_ === 'function')
      ? getLatestRequesterJoinRequest_('ATLETA', atlData.id || atlData.email)
      : null;
    const reqAccepted = Boolean(
      latestReq &&
      latestReq.stato === 'ACCETTATA' &&
      (!atlData.societa || String(latestReq.societa || '').toLowerCase() === String(atlData.societa || '').toLowerCase())
    );
    const isPending = Boolean(atlData && atlData.approvato === false && !reqAccepted);
    verifyEl.classList.toggle('verified', !isPending);
    verifyEl.classList.toggle('pending', isPending);
    verifyEl.textContent = isPending ? '● IN ATTESA VERIFICA' : '● VERIFICATO / ATTIVO';
  }

  aggiornaAccessoDiarioAtleta_();
}

function onFotoAtletaScelta(inputOrEvent) {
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
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      APP_STATE.fotoAtletaBase64 = canvas.toDataURL('image/jpeg', 0.78);
      aggiornaPreviewAtleta();
      showToast('Foto SportPass aggiornata.');
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function toggleExtraCampiAtleta(forceShow) {
  const box = document.getElementById('atlExtraCampi');
  const btn = document.getElementById('btnToggleAtlExtraCampi');
  if (!box) return;
  const shouldShow = typeof forceShow === 'boolean' ? forceShow : box.classList.contains('hidden');
  box.classList.toggle('hidden', !shouldShow);
  if (btn) btn.setAttribute('aria-expanded', shouldShow ? 'true' : 'false');
}

function eseguiLoginAtleta() {
  const email = (document.getElementById('atlLoginEmail')?.value || '').trim();
  const password = document.getElementById('atlLoginPass')?.value || '';
  if (!email || !password) {
    showGlobalMsg('Inserisci email e password atleta.', 'warn');
    return;
  }

  const btn = document.getElementById('btnAtlLoginSubmit');
  setBtnBusy(btn, true, 'Accesso...');

  callServer('apiLoginAtleta', { email, password })
    .then((res) => {
      if (res && res.atleta) {
        APP_STATE.atleta = { loggedIn: true, email: res.atleta.email, data: res.atleta };
        try {
          localStorage.setItem('sp_session_atleta', JSON.stringify({ email: res.atleta.email }));
        } catch (e) {}
        _atlEditOpen = false;
        toggleRaceDayAtleta_(false);
        mostraBoxLoginAtleta(false);
        caricaAtletaInForm(res.atleta);
        showToast('Bentornato ' + res.atleta.nome + '!');
      }
    })
    .catch((err) => {
      showGlobalMsg(err.message || 'Errore accesso atleta.', 'err');
    })
    .finally(() => {
      setBtnBusy(btn, false);
    });
}

function caricaAtletaInForm(atl) {
  if (!atl) return;
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val !== undefined && val !== null ? val : '';
  };

  const dataNascitaVal = atl.dataNascita || (atl.anno ? `${atl.anno}-01-01` : '');
  setVal('atlCognome', atl.cognome);
  setVal('atlNome', atl.nome);
  setVal('atlDataNascita', dataNascitaVal);
  setVal('atlSesso', atl.sesso || 'M');
  onCambioAnnoAtleta();
  popolaCategoriePesoPerSesso(atl.sesso || 'M', document.getElementById('atlFascia')?.value || atl.fascia, atl.peso);
  setVal('atlCintura', atl.cintura || 'Bianca');
  popolaSelectSocieta(atl.societa || '');
  setVal('atlSocietaSearch', atl.societa || '');
  setVal('atlScadCert', atl.scadCert);
  setVal('atlScadTess', atl.scadTess);
  setVal('atlEmail', atl.email);
  setVal('atlPassword', '');
  impostaNazionalitaInForm_(atl.nazionalita || 'ITA');
  setVal('atlTessera', atl.tessera);
  setVal('atlCF', atl.cf);
  setVal('atlIdFederale', atl.idFederale);

  APP_STATE.fotoAtletaBase64 = atl.foto || '';

  const passport = document.getElementById('atlPassportFrame');
  const isPassportModalOpen = Boolean(
    passport &&
    typeof _spActiveSubsectionState !== 'undefined' &&
    _spActiveSubsectionState?.el === passport
  );
  if (passport && !isPassportModalOpen) passport.classList.add('hidden');

  toggleExtraCampiAtleta(false);
  aggiornaAccessoDiarioAtleta_();

  const latestReq = typeof getLatestRequesterJoinRequest_ === 'function'
    ? getLatestRequesterJoinRequest_('ATLETA', atl.id || atl.email)
    : null;
  const reqAccepted = Boolean(
    latestReq &&
    latestReq.stato === 'ACCETTATA' &&
    (!atl.societa || String(latestReq.societa || '').toLowerCase() === String(atl.societa || '').toLowerCase())
  );
  if (reqAccepted && atl.approvato === false) {
    atl.approvato = true;
    if (!atl.societa && latestReq.societa) atl.societa = latestReq.societa;
  }

  const banner = document.getElementById('atlStatusBanner');
  if (banner) {
    banner.textContent = '';
    banner.classList.add('hidden');
  }

  onCambioSocietaAtleta();
  aggiornaPreviewAtleta();
  aggiornaServiziGiornoGaraAtleta_();
  if (typeof spCaricaPalmaresScope_ === 'function') {
    spCaricaPalmaresScope_('ATLETA');
  }
}

function confermaESalvaAtleta(event) {
  if (event) event.preventDefault();

  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const dataNascita = val('atlDataNascita');
  const annoEstratto = typeof estraiAnnoDaData_ === 'function' ? estraiAnnoDaData_(dataNascita) : NaN;
  const payload = {
    id: APP_STATE.atleta.data ? APP_STATE.atleta.data.id : undefined,
    cognome: val('atlCognome'),
    nome: val('atlNome'),
    anno: !isNaN(annoEstratto) ? String(annoEstratto) : '',
    fascia: val('atlFascia'),
    sesso: val('atlSesso') || 'M',
    cintura: val('atlCintura') || 'Bianca',
    peso: val('atlPeso'),
    societa: val('atlSocieta'),
    scadCert: val('atlScadCert'),
    scadTess: val('atlScadTess'),
    email: val('atlEmail'),
    password: document.getElementById('atlPassword')?.value || '',
    nazionalita: (getNazionalitaValore_() || 'ITA').toUpperCase(),
    tessera: val('atlTessera'),
    dataNascita,
    cf: val('atlCF').toUpperCase(),
    idFederale: val('atlIdFederale'),
    foto: APP_STATE.fotoAtletaBase64 || ''
  };

  if (!payload.cognome || !payload.nome || !payload.email) {
    if (!payload.email) toggleExtraCampiAtleta(true);
    showGlobalMsg('Cognome, Nome ed Email sono obbligatori.', 'warn');
    return;
  }

  const isEditing = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  if (!isEditing && typeof spValidateGdprConsents_ === 'function' && !spValidateGdprConsents_('atl', { checkMinor: true })) {
    return;
  }

  const btn = document.getElementById('btnSalvaAtleta');
  setBtnBusy(btn, true, 'Salvataggio...');

  callServer('apiSalvaAtleta', payload)
    .then((res) => {
      if (res && res.atleta) {
        APP_STATE.atleta = { loggedIn: true, email: res.atleta.email, data: res.atleta };
        try {
          localStorage.setItem('sp_session_atleta', JSON.stringify({ email: res.atleta.email }));
        } catch (e) {}
        if (res.atleta.societa && res.atleta.approvato === false && typeof upsertClubJoinRequest_ === 'function') {
          upsertClubJoinRequest_({
            tipo: 'ATLETA',
            societa: res.atleta.societa,
            atletaId: res.atleta.id,
            nome: res.atleta.nome,
            cognome: res.atleta.cognome,
            email: res.atleta.email,
            fascia: res.atleta.fascia,
            peso: res.atleta.peso,
            cintura: res.atleta.cintura,
            tessera: res.atleta.tessera,
            stato: 'IN_ATTESA'
          });
        }
        _atlEditOpen = false;
        if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el?.id === 'atletaForm' && typeof spCloseSubsectionModal_ === 'function') {
          spCloseSubsectionModal_({ skipOnClose: true });
        }
        caricaAtletaInForm(res.atleta);
        if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
        if (typeof renderMonitoraggioPesoMaestro_ === 'function') renderMonitoraggioPesoMaestro_();
        document.getElementById('btnApriPassaportoAtl')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        showGlobalMsg(
          res.atleta.societa && res.atleta.approvato === false
            ? `Scheda salvata! Richiesta di ingresso inviata a "${res.atleta.societa}" (in attesa di approvazione).`
            : (res.updated ? 'Scheda atleta aggiornata!' : 'Nuova scheda atleta salvata!'),
          'ok'
        );
        showToast('SportPass salvato!');
      }
    })
    .catch((err) => {
      showGlobalMsg(err.message || 'Errore salvataggio atleta.', 'err');
    })
    .finally(() => {
      setBtnBusy(btn, false);
    });
}

function apriZoomMedia(title, src, caption, opts) {
  const modal = document.getElementById('mediaZoomModal');
  const titleEl = document.getElementById('zoomMediaTitle');
  const imgEl = document.getElementById('zoomMediaImg');
  const capEl = document.getElementById('zoomMediaCaption');
  if (!modal || !imgEl || !src) return;

  const isQr = Boolean(opts && opts.isQr);
  if (titleEl) titleEl.textContent = title || 'Anteprima Media';
  imgEl.classList.toggle('is-qr-zoom', isQr);
  imgEl.alt = title || 'Anteprima ingrandita';
  imgEl.src = src;
  if (capEl) capEl.textContent = caption || '';
  modal.classList.add('open');
}

function apriZoomRawMedia(type) {
  if (type === 'avatar') {
    if (!APP_STATE.fotoAtletaBase64) {
      return;
    }
    const nome = (document.getElementById('atlCognome')?.value || '') + ' ' + (document.getElementById('atlNome')?.value || '');
    apriZoomMedia('Foto SportPass', APP_STATE.fotoAtletaBase64, nome.trim() || 'Atleta SportPass');
  } else if (type === 'logo') {
    if (!_cachedLogoBase64ForZoom) {
      showToast('Logo non caricato per questa società.');
      return;
    }
    const soc = document.getElementById('atlSocieta')?.value || 'Società';
    apriZoomMedia('Logo Società', _cachedLogoBase64ForZoom, soc);
  } else if (type === 'qr') {
    if (!_cachedQrSvgDataUri) aggiornaPreviewAtleta();
    if (!_cachedQrSvgDataUri) {
      showToast('QR Code non ancora disponibile: completa i dati del profilo.');
      return;
    }
    const cognome = (document.getElementById('atlCognome')?.value || '').trim();
    const nome = (document.getElementById('atlNome')?.value || '').trim();
    const fascia = (document.getElementById('atlFascia')?.value || '').trim();
    const peso = (document.getElementById('atlPeso')?.value || '').trim();
    const idTxt = document.getElementById('atlIdShort')?.textContent || '';
    const fullCaption = [
      [cognome.toUpperCase(), nome].filter(Boolean).join(' '),
      [fascia, peso].filter(Boolean).join(' · '),
      idTxt ? `Tess/ID: ${idTxt}` : ''
    ].filter(Boolean).join(' · ');
    apriZoomMedia('QR Passaporto · Accredito & Peso', _cachedQrSvgDataUri, fullCaption || ('ID: ' + idTxt), { isQr: true });
  }
}

function chiudiZoomMedia() {
  const modal = document.getElementById('mediaZoomModal');
  if (modal) modal.classList.remove('open');
}

function ensureAtletaExtraControls_() {
  const passport = document.getElementById('atlPassportFrame');
  let fileInp = document.getElementById('atlFotoInput');
  if (passport && !fileInp) {
    fileInp = document.createElement('input');
    fileInp.type = 'file';
    fileInp.accept = 'image/*';
    fileInp.id = 'atlFotoInput';
    fileInp.className = 'hidden';
    passport.appendChild(fileInp);
  }
  if (fileInp && !fileInp.dataset.boundChange) {
    fileInp.dataset.boundChange = '1';
    fileInp.addEventListener('change', onFotoAtletaScelta);
  }

  const triggerPhotoPicker = () => document.getElementById('atlFotoInput')?.click();

  const btnUploadForm = document.getElementById('btnAtlUploadPhotoForm');
  if (btnUploadForm && !btnUploadForm.dataset.boundPhoto) {
    btnUploadForm.dataset.boundPhoto = '1';
    btnUploadForm.addEventListener('click', triggerPhotoPicker);
  }

  const avatar = document.getElementById('atlAvatarPreview');
  if (avatar && !avatar.dataset.boundPhoto) {
    avatar.dataset.boundPhoto = '1';
    avatar.title = 'Tocca per ingrandire la foto';
    const openAvatarZoom = () => {
      if (APP_STATE.fotoAtletaBase64) {
        apriZoomRawMedia('avatar');
      }
    };
    avatar.addEventListener('click', openAvatarZoom);
    avatar.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAvatarZoom();
      }
    });
  }
}

function renderSocietaSearchResults_(query) {
  const resultsBox = document.getElementById('atlSocietaResults');
  if (!resultsBox) return;

  const q = String(query || '').trim().toLowerCase();
  const list = (APP_STATE.societaList || []).filter((soc) => {
    if (!q) return true;
    const text = (soc.nome + ' ' + (soc.ente || '')).toLowerCase();
    return text.includes(q);
  });

  if (!list.length) {
    resultsBox.innerHTML = '<div class="soc-search-empty">Nessuna società trovata.</div>';
  } else {
    resultsBox.innerHTML = list.map((soc) => `
      <button type="button" class="soc-search-item" role="option" data-soc="${escHtml_(soc.nome)}">
        <span>${escHtml_(soc.nome)}</span>
        ${soc.ente ? `<span class="soc-search-ente">${escHtml_(soc.ente)}</span>` : ''}
      </button>
    `).join('');
  }
  resultsBox.classList.remove('hidden');
}

function initAtletaListeners_() {
  ensureAtletaExtraControls_();

  const socSearchInp = document.getElementById('atlSocietaSearch');
  const socResultsBox = document.getElementById('atlSocietaResults');
  if (socSearchInp && socResultsBox) {
    socSearchInp.addEventListener('focus', () => renderSocietaSearchResults_(socSearchInp.value));
    socSearchInp.addEventListener('input', () => {
      const sel = document.getElementById('atlSocieta');
      if (sel && !socSearchInp.value.trim()) {
        sel.value = '';
        onCambioSocietaAtleta();
      }
      renderSocietaSearchResults_(socSearchInp.value);
    });
    socResultsBox.addEventListener('click', (e) => {
      const item = e.target.closest('.soc-search-item');
      if (!item) return;
      const nome = item.dataset.soc || '';
      socSearchInp.value = nome;
      const sel = document.getElementById('atlSocieta');
      if (sel) sel.value = nome;
      socResultsBox.classList.add('hidden');
      onCambioSocietaAtleta();
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.soc-search-wrap')) {
        socResultsBox.classList.add('hidden');
      }
    });
  }

  document.querySelectorAll('.pass-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.innerHTML = show
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-3.17 4.49"/><path d="M1 1l22 22"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    });
  });

  document.getElementById('btnAtlShowLogin')?.addEventListener('click', () => {
    mostraBoxLoginAtleta(true);
    const atlForm = document.getElementById('atletaForm');
    if (atlForm && !APP_STATE.atleta.loggedIn) atlForm.classList.add('hidden');
    const passport = document.getElementById('atlPassportFrame');
    if (passport && !APP_STATE.atleta.loggedIn) passport.classList.add('hidden');
    aggiornaAccessoDiarioAtleta_();
  });
  document.getElementById('btnAtlShowRegister')?.addEventListener('click', () => {
    mostraBoxLoginAtleta(false);
    toggleExtraCampiAtleta(false);
    const atlForm = document.getElementById('atletaForm');
    if (atlForm) atlForm.classList.remove('hidden');
    const passport = document.getElementById('atlPassportFrame');
    if (passport) passport.classList.remove('hidden');
    aggiornaAccessoDiarioAtleta_();
    aggiornaPreviewAtleta();
  });
  document.getElementById('btnToggleAtlExtraCampi')?.addEventListener('click', () => {
    toggleExtraCampiAtleta();
  });
  document.getElementById('btnAtlLoginSubmit')?.addEventListener('click', eseguiLoginAtleta);
  document.getElementById('atletaForm')?.addEventListener('submit', confermaESalvaAtleta);
  document.getElementById('btnApriPassaportoAtl')?.addEventListener('click', () => {
    const passport = document.getElementById('atlPassportFrame');
    const btn = document.getElementById('btnApriPassaportoAtl');
    if (!passport || typeof spOpenSubsectionModal_ !== 'function') return;
    if (typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === passport) {
      spCloseSubsectionModal_();
      return;
    }
    if (typeof aggiornaPreviewAtleta === 'function') aggiornaPreviewAtleta();
    if (btn) btn.setAttribute('aria-expanded', 'true');
    spOpenSubsectionModal_(passport, 'Passaporto Atleta', {
      onClose: () => btn?.setAttribute('aria-expanded', 'false')
    });
  });

  document.getElementById('btnModificaProfiloAtl')?.addEventListener('click', () => {
    const willOpen = !_atlEditOpen;
    impostaModificaProfiloAtleta_(willOpen, {
      restore: !willOpen,
      scroll: willOpen,
      scrollToPassport: !willOpen
    });
  });
  document.getElementById('btnAnnullaEditAtleta')?.addEventListener('click', () => {
    impostaModificaProfiloAtleta_(false, { restore: true, scrollToPassport: true });
  });

  document.getElementById('atlDataNascita')?.addEventListener('input', () => {
    onCambioAnnoAtleta();
    aggiornaPreviewAtleta();
    if (typeof spUpdateAtlMinorConsent_ === 'function') spUpdateAtlMinorConsent_();
  });
  document.getElementById('atlDataNascita')?.addEventListener('change', () => {
    onCambioAnnoAtleta();
    aggiornaPreviewAtleta();
    if (typeof spUpdateAtlMinorConsent_ === 'function') spUpdateAtlMinorConsent_();
  });
  document.getElementById('atlSesso')?.addEventListener('change', () => {
    popolaCategoriePesoPerSesso();
    aggiornaPreviewAtleta();
  });
  document.getElementById('atlPeso')?.addEventListener('change', aggiornaPreviewAtleta);
  document.getElementById('atlCintura')?.addEventListener('change', aggiornaPreviewAtleta);
  document.getElementById('atlCognome')?.addEventListener('input', aggiornaPreviewAtleta);
  document.getElementById('atlNome')?.addEventListener('input', aggiornaPreviewAtleta);
  document.getElementById('atlSocieta')?.addEventListener('change', onCambioSocietaAtleta);
  document.getElementById('atlNazionalita')?.addEventListener('change', () => {
    aggiornaVisibilitaNazionalitaCustom_();
    aggiornaPreviewAtleta();
  });
  document.getElementById('atlNazionalitaCustom')?.addEventListener('input', aggiornaPreviewAtleta);
  document.getElementById('atlTessera')?.addEventListener('input', aggiornaPreviewAtleta);
  document.getElementById('atlTessera')?.addEventListener('change', aggiornaPreviewAtleta);

  const qrBox = document.getElementById('atlQrBox');
  if (qrBox) {
    qrBox.addEventListener('click', () => apriZoomRawMedia('qr'));
    qrBox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        apriZoomRawMedia('qr');
      }
    });
  }

  document.getElementById('btnAtlLogout')?.addEventListener('click', () => {
    _atlEditOpen = false;
    toggleRaceDayAtleta_(false);
    if (typeof logoutAtleta === 'function') logoutAtleta();
    const atlForm = document.getElementById('atletaForm');
    if (atlForm) atlForm.classList.add('hidden');
    if (typeof mostraBoxLoginAtleta === 'function') mostraBoxLoginAtleta(true);
    aggiornaAccessoDiarioAtleta_();
  });

  document.getElementById('btnApriDiarioAtleta')?.addEventListener('click', () => {
    if (!APP_STATE.atleta.loggedIn || !APP_STATE.atleta.data) return;
    if (typeof switchDiarioMode === 'function') switchDiarioMode('atleta');
    if (typeof renderStoricoPesateAtleta_ === 'function') renderStoricoPesateAtleta_();
    const diarioBox = document.getElementById('diarioBoxAtleta');
    const btn = document.getElementById('btnApriDiarioAtleta');
    if (diarioBox && typeof spOpenSubsectionModal_ === 'function') {
      if (btn) btn.setAttribute('aria-expanded', 'true');
      spOpenSubsectionModal_(diarioBox, 'Diario allenamenti', {
        onClose: () => btn?.setAttribute('aria-expanded', 'false')
      });
    }
  });

  toggleExtraCampiAtleta(false);
  aggiornaVisibilitaNazionalitaCustom_();
  aggiornaAccessoDiarioAtleta_();
  initServiziGiornoGaraAtletaListeners_();
  initCompactInfoBoxes_();
  initBottomNavAutoHide_();

  document.getElementById('btnCloseMediaZoom')?.addEventListener('click', chiudiZoomMedia);
  document.getElementById('mediaZoomModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'mediaZoomModal') chiudiZoomMedia();
  });
}

/* ==========================================================================
   SERVIZI GIORNO DI GARA NELL'AREA ATLETA (QR, Stato Live, Orari & Checklist)
   ========================================================================== */

const ATL_PREGARA_CHECKLIST_KEY_ = 'sp_atl_pregara_checklist_v1';
let _atlRaceDayGare = [];
let _atlRaceDayIscrizioni = [];
let _atlRaceDaySelectedEventId = '';
let _atlRaceDayOpen = false;

function toggleRaceDayAtleta_(forceOpen) {
  const box = document.getElementById('atlRaceDayBox');
  const body = document.getElementById('atlRaceDayBody');
  const btn = document.getElementById('btnToggleAtlRaceDay');
  if (!box || !body) return;
  const isCurrentlyOpen = typeof _spActiveSubsectionState !== 'undefined' && _spActiveSubsectionState?.el === body;
  const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : !isCurrentlyOpen;
  _atlRaceDayOpen = nextOpen;
  if (nextOpen) {
    if (btn) btn.setAttribute('aria-expanded', 'true');
    if (typeof spOpenSubsectionModal_ === 'function') {
      spOpenSubsectionModal_(body, 'Giorno Evento', {
        onClose: () => {
          _atlRaceDayOpen = false;
          btn?.setAttribute('aria-expanded', 'false');
        }
      });
    }
  } else {
    if (isCurrentlyOpen && typeof spCloseSubsectionModal_ === 'function') {
      spCloseSubsectionModal_({ skipOnClose: true });
    }
    body.classList.add('hidden');
    box.classList.add('is-collapsed');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
}

function loadChecklistPreGaraAtleta_(scopeKey) {
  try {
    const raw = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_(ATL_PREGARA_CHECKLIST_KEY_)
      : localStorage.getItem(ATL_PREGARA_CHECKLIST_KEY_);
    const map = raw ? JSON.parse(raw) : {};
    if (!map || typeof map !== 'object' || Array.isArray(map)) return {};
    return (typeof map[scopeKey] === 'object' && map[scopeKey] && !Array.isArray(map[scopeKey])) ? map[scopeKey] : {};
  } catch (e) {
    return {};
  }
}

function saveChecklistPreGaraAtleta_(scopeKey, itemKey, checked) {
  if (!scopeKey || !itemKey) return;
  try {
    const raw = typeof spSafeGetStorage_ === 'function'
      ? spSafeGetStorage_(ATL_PREGARA_CHECKLIST_KEY_)
      : localStorage.getItem(ATL_PREGARA_CHECKLIST_KEY_);
    let map = {};
    try {
      const parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) map = parsed;
    } catch (_) {}
    if (!map[scopeKey] || typeof map[scopeKey] !== 'object' || Array.isArray(map[scopeKey])) map[scopeKey] = {};
    map[scopeKey][itemKey] = Boolean(checked);
    const serialized = JSON.stringify(map);
    if (typeof spSafeSetStorage_ === 'function') {
      spSafeSetStorage_(ATL_PREGARA_CHECKLIST_KEY_, serialized);
    } else {
      localStorage.setItem(ATL_PREGARA_CHECKLIST_KEY_, serialized);
    }
    if (typeof spRecordAutoSnapshot_ === 'function') {
      spRecordAutoSnapshot_('Aggiornamento checklist pre-gara');
    }
  } catch (e) {}
}

function formatOraAtletaGara_(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  } catch (e) {
    return '';
  }
}

function formatKgAtletaGara_(val) {
  const n = Math.round(Number(val) * 100) / 100;
  if (!isFinite(n)) return '';
  const r1 = Math.round(n * 10) / 10;
  return Math.abs(n - r1) > 0.001 ? n.toFixed(2) : r1.toFixed(1);
}

function hydrateGarePerAtleta_(list) {
  if (typeof hydrateEventiWithExtraMeta_ === 'function') {
    return hydrateEventiWithExtraMeta_(list);
  }
  try {
    const raw = localStorage.getItem('sp_eventi_extra_meta_v1');
    const metaMap = raw ? JSON.parse(raw) : {};
    return (Array.isArray(list) ? list : []).map((ev) => (ev && ev.id && metaMap[ev.id]) ? Object.assign({}, ev, metaMap[ev.id]) : ev);
  } catch (e) {
    return Array.isArray(list) ? list : [];
  }
}

function aggiornaServiziGiornoGaraAtleta_(showToastOnDone) {
  const isAuth = Boolean(APP_STATE.atleta && APP_STATE.atleta.loggedIn && APP_STATE.atleta.data);
  const box = document.getElementById('atlRaceDayBox');
  if (!box) return;
  if (!isAuth) {
    box.classList.add('hidden');
    return;
  }
  box.classList.toggle('hidden', _atlEditOpen);

  const atl = APP_STATE.atleta.data;
  const btnRef = document.getElementById('btnAtlRaceDayRefresh');
  if (showToastOnDone && btnRef) setBtnBusy(btnRef, true, '...');

  return callServer('apiGetStatoGiornoGaraAtleta', {
    atletaId: atl.id || '',
    email: atl.email || '',
    cognome: atl.cognome || '',
    nome: atl.nome || '',
    tessera: atl.tessera || ''
  })
    .then((res) => {
      _atlRaceDayGare = hydrateGarePerAtleta_((res && res.gareList) || APP_STATE.gareList || []);
      _atlRaceDayIscrizioni = Array.isArray(res && res.iscrizioniAtleta) ? res.iscrizioniAtleta : [];
      if (typeof RaceDayStore !== 'undefined') {
        _atlRaceDayIscrizioni.forEach((isc) => {
          if (isc && isc.eventoId) RaceDayStore.syncFromIscrizioni(isc.eventoId, [isc]);
        });
      }
      popolaSelectEventoGiornoGaraAtleta_();
      renderDettaglioGiornoGaraAtleta_();
      if (showToastOnDone) showToast('Stato evento aggiornato!');
    })
    .catch(() => {
      _atlRaceDayGare = hydrateGarePerAtleta_(APP_STATE.gareList || []);
      popolaSelectEventoGiornoGaraAtleta_();
      renderDettaglioGiornoGaraAtleta_();
    })
    .finally(() => {
      if (showToastOnDone && btnRef) setBtnBusy(btnRef, false);
    });
}

function popolaSelectEventoGiornoGaraAtleta_() {
  const sel = document.getElementById('atlRaceDayEventSelect');
  if (!sel) return;

  const enrolledIds = new Set(_atlRaceDayIscrizioni.map((i) => i && i.eventoId).filter(Boolean));
  const sortedGare = _atlRaceDayGare.slice().sort((a, b) => {
    const aEnr = enrolledIds.has(a.id) ? 1 : 0;
    const bEnr = enrolledIds.has(b.id) ? 1 : 0;
    if (aEnr !== bEnr) return bEnr - aEnr;
    return String(a.data || '').localeCompare(String(b.data || ''));
  });

  if (!sortedGare.length) {
    sel.innerHTML = '<option value="">Nessun evento attivo in calendario</option>';
    sel.disabled = true;
    _atlRaceDaySelectedEventId = '';
    return;
  }

  sel.disabled = false;
  sel.innerHTML = sortedGare.map((ev) => {
    const isEnr = enrolledIds.has(ev.id);
    const prefix = isEnr ? '✓ Iscritto · ' : '';
    const dt = ev.data ? ` (${formatDataItaliana_(ev.data)})` : '';
    return `<option value="${escHtml_(ev.id)}">${escHtml_(prefix + (ev.titolo || 'Evento') + dt)}</option>`;
  }).join('');

  const hasCur = _atlRaceDaySelectedEventId && sortedGare.some((g) => g.id === _atlRaceDaySelectedEventId);
  if (!hasCur) {
    const firstEnrolled = sortedGare.find((g) => enrolledIds.has(g.id));
    _atlRaceDaySelectedEventId = firstEnrolled ? firstEnrolled.id : sortedGare[0].id;
  }
  sel.value = _atlRaceDaySelectedEventId;
}

let _atlStageAttendanceState = null;

function bindAtlStageAttendanceCard_(ev) {
  const card = document.getElementById('atlStageAttendanceCard');
  if (!card || !ev) return;
  card.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('[data-atl-att-mode]');
    if (modeBtn) {
      _atlStageAttendanceState.mode = modeBtn.dataset.atlAttMode || 'FULL';
      renderDettaglioGiornoGaraAtleta_();
      return;
    }
    const dateBtn = e.target.closest('[data-atl-att-date]');
    if (dateBtn) {
      const d = dateBtn.dataset.atlAttDate;
      if (d) {
        _atlStageAttendanceState.dates = _atlStageAttendanceState.dates.includes(d) ? [] : [d];
        renderDettaglioGiornoGaraAtleta_();
      }
      return;
    }
    const saveBtn = e.target.closest('#btnAtlSaveStageAttendance');
    if (saveBtn) {
      const mode = _atlStageAttendanceState.mode || 'FULL';
      if (mode === 'DAY' && !_atlStageAttendanceState.dates.length) {
        showGlobalMsg('Seleziona un giorno.', 'warn');
        return;
      }
      if ((mode === 'SLOTS' || mode === 'SESSIONS') && !_atlStageAttendanceState.sessionIds.length) {
        showGlobalMsg('Seleziona almeno una fascia.', 'warn');
        return;
      }
      const atl = (APP_STATE.atleta && APP_STATE.atleta.data) || {};
      setBtnBusy(saveBtn, true, 'Salvataggio...');
      callServer('apiSalvaIscrizioneStageAtleta', {
        eventoId: ev.id,
        atleta: atl,
        attendanceMode: mode,
        attendance_mode: mode,
        selected_dates: _atlStageAttendanceState.dates.slice(),
        slotIds: _atlStageAttendanceState.sessionIds.slice(),
        selected_session_ids: _atlStageAttendanceState.sessionIds.slice()
      })
        .then(() => {
          showToast('Partecipazione salvata!');
          aggiornaServiziGiornoGaraAtleta_(false);
        })
        .catch((err) => showGlobalMsg(err.message || 'Errore salvataggio partecipazione.', 'err'))
        .finally(() => setBtnBusy(saveBtn, false));
    }
  });
  card.addEventListener('change', (e) => {
    const chk = e.target.closest('.js-atl-att-ses');
    if (!chk) return;
    const sid = chk.value;
    if (chk.checked) {
      if (!_atlStageAttendanceState.sessionIds.includes(sid)) _atlStageAttendanceState.sessionIds.push(sid);
    } else {
      _atlStageAttendanceState.sessionIds = _atlStageAttendanceState.sessionIds.filter((id) => id !== sid);
    }
    chk.closest('.stage-att-ses-chip')?.classList.toggle('active', chk.checked);
    const warnEl = document.getElementById('atlScheduleMismatchWarn');
    if (warnEl && typeof checkScheduleSlotMismatches_ === 'function') {
      const atl = (APP_STATE.atleta && APP_STATE.atleta.data) || {};
      const mismatches = checkScheduleSlotMismatches_(ev, [atl], _atlStageAttendanceState.mode, _atlStageAttendanceState.dates, _atlStageAttendanceState.sessionIds);
      warnEl.innerHTML = mismatches.length
        ? '<div class="org-validation-warn" role="status" style="margin-top:8px;">Avviso: classe, cintura o peso non combacia con la fascia scelta (salvataggio comunque consentito).</div>'
        : '';
    }
  });
}

function renderDettaglioGiornoGaraAtleta_() {
  const statusEl = document.getElementById('atlRaceDayLiveStatus');
  const schedEl = document.getElementById('atlRaceDaySchedule');
  const checkEl = document.getElementById('atlRaceDayChecklist');
  const checkProgEl = document.getElementById('atlRaceDayCheckProgress');
  if (!statusEl || !schedEl || !checkEl) return;

  const atl = (APP_STATE.atleta && APP_STATE.atleta.data) || {};
  const ev = _atlRaceDayGare.find((g) => g && g.id === _atlRaceDaySelectedEventId) || null;
  const iscr = ev
    ? (_atlRaceDayIscrizioni.find((i) => i && i.eventoId === ev.id) || null)
    : null;

  // 1. Stato in tempo reale di accredito, peso ufficiale ed esito categoria
  if (!ev) {
    statusEl.innerHTML = '<div class="atl-rd-status-card is-neutral"><span class="atl-rd-lbl">Stato evento</span><strong class="atl-rd-val">Nessun evento selezionato</strong></div>';
    schedEl.innerHTML = '';
  } else {
    const tipoEv = String(ev.tipo || 'GARA').toUpperCase();
    const isGara = tipoEv === 'GARA';
    const isStage = tipoEv === 'STAGE';
    const sharedRd = typeof RaceDayStore !== 'undefined'
      ? RaceDayStore.getState(ev.id, iscr || atl)
      : null;
    const isRitirato = Boolean((iscr && iscr.stato === 'Ritirato') || (sharedRd && sharedRd.ritirato));
    const catRef = isGara ? ((iscr && iscr.peso) || atl.peso || 'N/D') : '';
    const clsRef = (iscr && iscr.fascia) || atl.fascia || '';

    let iscrHtml = '';
    if (!iscr) {
      iscrHtml = `
        <div class="atl-rd-status-card is-neutral">
          <span class="atl-rd-lbl">Iscrizione Evento</span>
          <strong class="atl-rd-val">Non ancora inviata dalla società</strong>
          <span class="atl-rd-sub">Profilo pronto: ${escHtml_([clsRef, catRef].filter(Boolean).join(' · ') || 'Profilo atleta')}</span>
        </div>
      `;
    } else if (isRitirato) {
      iscrHtml = `
        <div class="atl-rd-status-card is-over">
          <span class="atl-rd-lbl">Iscrizione Evento</span>
          <strong class="atl-rd-val">✕ Ritirato dalla gara</strong>
          <span class="atl-rd-sub">Società: ${escHtml_(iscr.societa || atl.societa || '—')}</span>
        </div>
      `;
    } else {
      const stageAttStr = isStage && typeof formatStageAttendanceSummary_ === 'function'
        ? formatStageAttendanceSummary_(iscr, ev)
        : (iscr.turno ? 'Turno: ' + iscr.turno : '');
      iscrHtml = `
        <div class="atl-rd-status-card is-ok">
          <span class="atl-rd-lbl">${isGara ? 'Iscrizione &amp; Categoria' : 'Iscrizione Evento'}</span>
          <strong class="atl-rd-val">✓ Iscritto${[clsRef, catRef].filter(Boolean).length ? ' · ' + escHtml_([clsRef, catRef].filter(Boolean).join(' ')) : ''}</strong>
          <span class="atl-rd-sub">${escHtml_(iscr.societa || atl.societa || '')}${stageAttStr ? ' · ' + escHtml_(stageAttStr) : ''}</span>
        </div>
      `;
    }

    let accHtml = '';
    const accOk = sharedRd ? sharedRd.accredito === 'ok' : Boolean(iscr && iscr.accreditato);
    const accAttenzione = sharedRd ? (sharedRd.accredito === 'attenzione' && !isRitirato) : false;
    const accOraIso = (sharedRd && sharedRd.accreditoDataOra) || (iscr && iscr.accreditoDataOra) || '';
    const accPagOk = Boolean((sharedRd && sharedRd.accreditoPagamentoOk) || (iscr && (iscr.accreditoPagamentoOk || iscr.quotaSocietaOk)));
    if (accOk && !isRitirato) {
      const oraAcc = formatOraAtletaGara_(accOraIso);
      accHtml = `
        <div class="atl-rd-status-card is-ok">
          <span class="atl-rd-lbl">Accredito Gara</span>
          <strong class="atl-rd-val">✓ ACCREDITATO</strong>
          <span class="atl-rd-sub">Confermato${oraAcc ? ' alle ' + escHtml_(oraAcc) : ''}${accPagOk ? ' · Quota regolare' : ''}</span>
        </div>
      `;
    } else if (accAttenzione) {
      accHtml = `
        <div class="atl-rd-status-card is-over">
          <span class="atl-rd-lbl">Accredito Gara</span>
          <strong class="atl-rd-val">! Attenzione accredito</strong>
          <span class="atl-rd-sub">${escHtml_((sharedRd && sharedRd.accreditoNota) || 'Verifica richiesta al tavolo Accrediti.')}</span>
        </div>
      `;
    } else {
      accHtml = `
        <div class="atl-rd-status-card ${iscr && !isRitirato ? 'is-warn' : 'is-neutral'}">
          <span class="atl-rd-lbl">Accredito Gara</span>
          <strong class="atl-rd-val">⏳ In attesa di accredito</strong>
          <span class="atl-rd-sub">Presenta il QR Code qui sopra al tavolo Accrediti.</span>
        </div>
      `;
    }

    let pesoHtml = '';
    const sharedPesoKg = sharedRd ? sharedRd.pesoKg : null;
    const effPesoKg = (sharedPesoKg !== null && sharedPesoKg !== undefined && isFinite(Number(sharedPesoKg)))
      ? sharedPesoKg
      : (iscr && iscr.pesoUfficialeKg);
    const hasPeso = Boolean(effPesoKg !== undefined && effPesoKg !== null && effPesoKg !== '' && isFinite(Number(effPesoKg)));
    const effPesoEsito = (sharedRd && sharedRd.pesoEsito) || (iscr && iscr.pesoEsito) || '';
    const effPesoOra = (sharedRd && sharedRd.pesoDataOra) || (iscr && iscr.pesoDataOra) || '';
    if (!isGara) {
      pesoHtml = '';
    } else if (hasPeso && !isRitirato) {
      const isFuori = effPesoEsito === 'FUORI_PESO' || (sharedRd && sharedRd.peso === 'attenzione');
      const kgStr = formatKgAtletaGara_(effPesoKg);
      const cmp = typeof valutaPesoUfficialeGara_ === 'function'
        ? valutaPesoUfficialeGara_(effPesoKg, catRef)
        : null;
      const oraP = formatOraAtletaGara_(effPesoOra);
      pesoHtml = `
        <div class="atl-rd-status-card ${isFuori ? 'is-over' : 'is-ok'}">
          <span class="atl-rd-lbl">Peso Ufficiale &amp; Esito Categoria</span>
          <strong class="atl-rd-val">${escHtml_(kgStr)} kg · ${isFuori ? '! FUORI PESO' : '✓ IN PESO'}</strong>
          <span class="atl-rd-sub">${escHtml_(cmp ? cmp.detail : `Cat. ${catRef}`)}${oraP ? ' · ore ' + escHtml_(oraP) : ''}</span>
        </div>
      `;
    } else {
      pesoHtml = `
        <div class="atl-rd-status-card ${iscr && !isRitirato ? 'is-warn' : 'is-neutral'}">
          <span class="atl-rd-lbl">Peso Ufficiale &amp; Esito Categoria</span>
          <strong class="atl-rd-val">⏳ Da rilevare in gara</strong>
          <span class="atl-rd-sub">Categoria: <strong>${escHtml_(catRef)}</strong> · Mostra il QR al Controllo Peso.</span>
        </div>
      `;
    }

    let stageAttHtml = '';
    const evSchedule = typeof getEventSchedule_ === 'function' ? getEventSchedule_(ev) : [];
    if (evSchedule.length > 0 && !isRitirato) {
      if (!_atlStageAttendanceState || _atlStageAttendanceState.eventId !== ev.id) {
        const initMode = iscr
          ? (typeof getRegistrationAttendanceMode_ === 'function' ? getRegistrationAttendanceMode_(iscr) : String(iscr.attendanceMode || iscr.attendance_mode || '').toUpperCase())
          : '';
        const initSlots = iscr
          ? (typeof getRegistrationSlotIds_ === 'function' ? getRegistrationSlotIds_(iscr) : (iscr.slotIds || iscr.selected_session_ids || []))
          : [];
        _atlStageAttendanceState = {
          eventId: ev.id,
          mode: initMode || 'FULL',
          dates: (iscr && Array.isArray(iscr.selected_dates)) ? iscr.selected_dates.slice() : [],
          sessionIds: Array.isArray(initSlots) ? initSlots.slice() : []
        };
      }
      const stMode = _atlStageAttendanceState.mode || 'FULL';
      const dates = typeof getEventSessionDates_ === 'function' ? getEventSessionDates_(ev) : [];
      const atlMismatches = typeof checkScheduleSlotMismatches_ === 'function'
        ? checkScheduleSlotMismatches_(ev, [atl], stMode, _atlStageAttendanceState.dates, _atlStageAttendanceState.sessionIds)
        : [];
      stageAttHtml = `
        <div id="atlStageAttendanceCard" class="atl-rd-status-card is-neutral" style="grid-column: 1 / -1;">
          <span class="atl-rd-lbl">Partecipazione</span>
          <div class="stage-att-modes" style="margin-top:6px;">
            <button type="button" class="stage-att-mode-btn ${stMode === 'FULL' ? 'active' : ''}" data-atl-att-mode="FULL">Tutto l'evento</button>
            <button type="button" class="stage-att-mode-btn ${stMode === 'DAY' ? 'active' : ''}" data-atl-att-mode="DAY">Giorno specifico</button>
            <button type="button" class="stage-att-mode-btn ${stMode === 'SLOTS' || stMode === 'SESSIONS' ? 'active' : ''}" data-atl-att-mode="SLOTS">Fascia / Fasce</button>
          </div>
          ${stMode === 'DAY' ? `
            <div class="stage-att-subwrap">
              <div class="stage-att-chips">
                ${dates.map((d) => {
                  const active = _atlStageAttendanceState.dates.includes(d);
                  const lbl = typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(d) : d;
                  return `<button type="button" class="stage-att-chip ${active ? 'active' : ''}" data-atl-att-date="${escHtml_(d)}">${escHtml_(lbl)}</button>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
          ${(stMode === 'SLOTS' || stMode === 'SESSIONS') ? `
            <div class="stage-att-subwrap">
              <div class="stage-att-sessions-list">
                ${evSchedule.map((s) => {
                  const active = _atlStageAttendanceState.sessionIds.includes(s.id);
                  const dt = s.date && typeof formatStageDateShort_ === 'function' ? formatStageDateShort_(s.date) : (s.date || '');
                  const tm = s.startTime ? (s.endTime ? `${s.startTime}–${s.endTime}` : s.startTime) : '';
                  const tags = [].concat(s.ageClasses || [], s.belts || [], s.weightClasses || []).join(' · ');
                  return `
                    <label class="stage-att-ses-chip ${active ? 'active' : ''}">
                      <input type="checkbox" class="js-atl-att-ses" value="${escHtml_(s.id)}" ${active ? 'checked' : ''}>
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
          <div id="atlScheduleMismatchWarn">${atlMismatches.length ? '<div class="org-validation-warn" role="status" style="margin-top:8px;">Avviso: classe, cintura o peso non combacia con la fascia scelta (salvataggio comunque consentito).</div>' : ''}</div>
          <button type="button" class="btn btn-primary btn-sm" id="btnAtlSaveStageAttendance" style="margin-top:8px;">
            ${iscr ? 'Salva partecipazione' : 'Iscriviti'}
          </button>
        </div>
      `;
    }

    statusEl.innerHTML = iscrHtml + accHtml + pesoHtml + stageAttHtml;
    bindAtlStageAttendanceCard_(ev);

    // 2. Orari chiave dell'evento selezionato
    const legacyOrari = typeof estraiOrariDaProgrammaLegacyOrg_ === 'function'
      ? estraiOrariDaProgrammaLegacyOrg_(ev.programma)
      : { oraAccredito: '', oraPeso: '', oraInizio: '' };
    const tAcc = ev.oraAccredito || legacyOrari.oraAccredito || '';
    const tAccStr = (tAcc && ev.oraFineAccredito) ? `${tAcc}–${ev.oraFineAccredito}` : (tAcc || 'Da programma');
    const tPeso = !isGara ? '' : (ev.oraPeso || legacyOrari.oraPeso || 'Da programma');
    const tInizio = ev.oraInizio || legacyOrari.oraInizio || 'Da programma';
    const lblInizio = isStage ? 'Inizio Stage' : (ev.tipo === 'COLLEGIALE' ? 'Inizio Collegiale' : 'Inizio Gara');
    const luogoData = [ev.data ? formatDataItaliana_(ev.data) : '', ev.luogo || ev.citta || ''].filter(Boolean).join(' · ');

    schedEl.innerHTML = `
      <div class="atl-rd-schedule-head">
        <span class="atl-raceday-subhead">Orari chiave evento</span>
        ${luogoData ? `<span class="atl-rd-venue">${escHtml_(luogoData)}</span>` : ''}
      </div>
      <div class="atl-rd-times-grid">
        <div class="atl-rd-time-tile">
          <span class="atl-rd-time-lbl">Accredito</span>
          <strong class="atl-rd-time-val">${escHtml_(tAccStr)}</strong>
        </div>
        ${isGara ? `
        <div class="atl-rd-time-tile">
          <span class="atl-rd-time-lbl">Peso</span>
          <strong class="atl-rd-time-val">${escHtml_(tPeso)}</strong>
        </div>` : ''}
        <div class="atl-rd-time-tile">
          <span class="atl-rd-time-lbl">${escHtml_(lblInizio)}</span>
          <strong class="atl-rd-time-val">${escHtml_(tInizio)}</strong>
        </div>
      </div>
      ${ev.noteOrari ? `<div class="atl-rd-schedule-note">${escHtml_(ev.noteOrari)}</div>` : ''}
    `;
  }

  // 3. Rapida checklist pre-gara
  const scopeKey = `${atl.id || atl.email || 'atl'}::${(ev && ev.id) || 'default'}`;
  const savedChecks = loadChecklistPreGaraAtleta_(scopeKey);
  const todayIso = new Date().toISOString().slice(0, 10);
  const certValido = Boolean(atl.scadCert && atl.scadCert >= todayIso);
  const certHint = atl.scadCert
    ? (certValido ? `Valido fino al ${formatDataItaliana_(atl.scadCert)}` : `Scaduto il ${formatDataItaliana_(atl.scadCert)}!`)
    : 'Verifica di avere copia del certificato agonistico';

  const items = [
    {
      key: 'qr_pronto',
      title: 'QR Passaporto SportPass pronto sullo smartphone',
      hint: _cachedQrSvgDataUri ? '✓ QR attivo e pronto per la scansione' : 'Completa i dati per generare il QR'
    },
    {
      key: 'doc_tessera',
      title: 'Documento d\'identità e Tessera federale',
      hint: atl.tessera ? `Tessera registrata: ${atl.tessera}` : 'Tieni a portata documento valido'
    },
    {
      key: 'cert_medico',
      title: 'Certificato medico agonistico in corso di validità',
      hint: certHint,
      warn: Boolean(atl.scadCert && !certValido)
    },
    {
      key: 'judogi_cintura',
      title: 'Judogi conforme (bianco / blu) e cintura',
      hint: `Gradazione profilo: Cintura ${atl.cintura || 'Bianca'}`
    },
    {
      key: 'cintura_bianca',
      title: 'Cintura bianca',
      hint: 'Obbligatoria per gli incontri sul lato bianco (Shiro)'
    },
    {
      key: 'cintura_rossa',
      title: 'Cintura rossa',
      hint: 'Obbligatoria per gli incontri sul lato rosso (Aka)'
    },
    {
      key: 'kit_tatami',
      title: 'Ciabatte per bordo tatami, acqua e orari controllati',
      hint: 'Presentati in anticipo rispetto a chiusura accredito e peso'
    }
  ];

  let doneCount = 0;
  checkEl.innerHTML = items.map((it) => {
    const isChecked = Boolean(savedChecks[it.key]);
    if (isChecked) doneCount++;
    return `
      <label class="atl-rd-check-item ${isChecked ? 'is-done' : ''}">
        <input type="checkbox" class="js-atl-rd-check" data-scope="${escHtml_(scopeKey)}" data-check-key="${escHtml_(it.key)}" ${isChecked ? 'checked' : ''}>
        <span class="atl-rd-check-body">
          <span class="atl-rd-check-title">${escHtml_(it.title)}</span>
          <span class="atl-rd-check-hint ${it.warn ? 'is-warn' : ''}">${escHtml_(it.hint)}</span>
        </span>
      </label>
    `;
  }).join('');

  if (checkProgEl) {
    checkProgEl.textContent = `${doneCount}/${items.length}`;
    checkProgEl.classList.toggle('has-selected', doneCount === items.length);
  }
}

function initServiziGiornoGaraAtletaListeners_() {
  toggleRaceDayAtleta_(false);

  document.getElementById('btnToggleAtlRaceDay')?.addEventListener('click', () => {
    toggleRaceDayAtleta_();
  });

  document.getElementById('atlRaceDayEventSelect')?.addEventListener('change', (e) => {
    _atlRaceDaySelectedEventId = e.target.value || '';
    renderDettaglioGiornoGaraAtleta_();
  });

  document.getElementById('btnAtlRaceDayRefresh')?.addEventListener('click', () => {
    aggiornaServiziGiornoGaraAtleta_(true);
  });

  const openQrZoom = () => apriZoomRawMedia('qr');
  document.getElementById('btnAtlRaceDayQrZoom')?.addEventListener('click', openQrZoom);
  const raceQrBox = document.getElementById('atlRaceDayQrBox');
  if (raceQrBox) {
    raceQrBox.addEventListener('click', openQrZoom);
    raceQrBox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openQrZoom();
      }
    });
  }

  document.getElementById('atlRaceDayChecklist')?.addEventListener('change', (e) => {
    const chk = e.target.closest('.js-atl-rd-check');
    if (!chk) return;
    saveChecklistPreGaraAtleta_(chk.dataset.scope || '', chk.dataset.checkKey || '', chk.checked);
    renderDettaglioGiornoGaraAtleta_();
  });

  if (typeof RaceDayStore !== 'undefined') {
    RaceDayStore.subscribe(() => {
      if (APP_STATE.atleta && APP_STATE.atleta.loggedIn) {
        renderDettaglioGiornoGaraAtleta_();
      }
    });
  }
}

/* ==========================================================================
   UI GLOBALE: BOX INFORMATIVI COMPATTI & AUTO-HIDE BARRA INFERIORE
   ========================================================================== */

let _spCompactBoxesBound = false;
let _spBottomNavHideBound = false;

function setCompactInfoBoxState_(box, open) {
  if (!box) return;
  const isOpen = Boolean(open);
  const preview = box.querySelector('.sp-compact-preview');
  const full = box.querySelector('.sp-compact-full');
  const toggleBtn = box.querySelector('.sp-compact-toggle-btn');
  box.classList.toggle('is-expanded', isOpen);
  if (preview) preview.classList.toggle('hidden', isOpen);
  if (full) full.classList.toggle('hidden', !isOpen);
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function initCompactInfoBoxes_() {
  if (_spCompactBoxesBound) return;
  _spCompactBoxesBound = true;

  document.addEventListener('click', (e) => {
    const target = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
    if (!target || typeof target.closest !== 'function') return;

    const collapseBtn = target.closest('.sp-compact-collapse-btn');
    if (collapseBtn) {
      const box = collapseBtn.closest('.sp-compact-info-box');
      if (box) setCompactInfoBoxState_(box, false);
      return;
    }

    const toggleBtn = target.closest('.sp-compact-toggle-btn');
    if (toggleBtn) {
      const box = toggleBtn.closest('.sp-compact-info-box');
      if (box) setCompactInfoBoxState_(box, !box.classList.contains('is-expanded'));
      return;
    }

    const preview = target.closest('.sp-compact-preview');
    if (preview) {
      const box = preview.closest('.sp-compact-info-box');
      if (box) setCompactInfoBoxState_(box, true);
      return;
    }

    const expandedHead = target.closest('.sp-compact-info-box.is-expanded .role-benefits-head');
    if (expandedHead) {
      const box = expandedHead.closest('.sp-compact-info-box');
      if (box) setCompactInfoBoxState_(box, false);
    }
  });
}

function initBottomNavAutoHide_() {
  if (_spBottomNavHideBound) return;
  const nav = document.querySelector('.bottom-nav');
  if (!nav) return;
  _spBottomNavHideBound = true;

  const header = document.querySelector('.app-header');
  const revealBtn = document.getElementById('bottomNavRevealBtn');
  let isNavHidden = false;
  let lastScrollY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
  let ticking = false;

  const setNavHidden = (hide) => {
    const next = Boolean(hide);
    if (next === isNavHidden) return;
    isNavHidden = next;
    nav.classList.toggle('is-hidden-scroll', next);
    if (header) header.classList.toggle('is-hidden-scroll', next);
    document.body.classList.toggle('bottom-nav-hidden', next);
    if (revealBtn) {
      revealBtn.classList.toggle('is-visible', next);
      revealBtn.setAttribute('aria-hidden', next ? 'false' : 'true');
    }
  };

  if (revealBtn) {
    revealBtn.setAttribute('aria-hidden', 'true');
    revealBtn.addEventListener('click', () => {
      setNavHidden(false);
    });
  }

  nav.addEventListener('click', (e) => {
    if (e.target && e.target.closest('.nav-btn')) {
      setNavHidden(false);
      lastScrollY = 0;
    }
  });

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      if (document.body.classList.contains('dojo-quest-open')) return;
      const curY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      const delta = curY - lastScrollY;
      if (curY <= 24) {
        setNavHidden(false);
      } else if (delta > 6 && curY > 56) {
        setNavHidden(true);
      } else if (delta < -4) {
        setNavHidden(false);
      }
      lastScrollY = curY;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initCompactInfoBoxes_();
    initBottomNavAutoHide_();
  });
} else {
  initCompactInfoBoxes_();
  initBottomNavAutoHide_();
}
