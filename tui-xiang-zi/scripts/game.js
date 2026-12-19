/* 小熊推箱子 · 主逻辑 */
(() => {
  'use strict';

  const LEVELS = window.TXZ_LEVELS || [];
  const CHAPTERS = window.TXZ_CHAPTERS || [];
  const PROGRESS_KEY = 'txz_progress_v1';
  const GAME_KEY = 'txz_game_v1';
  const SOUND_KEY = 'txz_sound_v1';
  const SAVE_VERSION = 1;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const DIRS = {
    up: { dr: -1, dc: 0, ch: 'U' },
    down: { dr: 1, dc: 0, ch: 'D' },
    left: { dr: 0, dc: -1, ch: 'L' },
    right: { dr: 0, dc: 1, ch: 'R' },
  };
  const DIR_NAMES = ['up', 'down', 'left', 'right'];
  const CH_TO_DIR = { U: 'up', D: 'down', L: 'left', R: 'right' };

  /* ============ 存储 ============ */
  function readJSON(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
  function removeKey(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function loadProgress() {
    const p = readJSON(PROGRESS_KEY, null);
    const out = { unlocked: 1, stars: {}, lastLevel: 1 };
    if (p && typeof p === 'object') {
      const maxLv = Math.max(1, LEVELS.length);
      out.unlocked = Math.min(Math.max(1, Number(p.unlocked) || 1), maxLv);
      if (p.stars && typeof p.stars === 'object') {
        for (const k of Object.keys(p.stars)) {
          const n = Number(k), v = Math.min(3, Math.max(0, Number(p.stars[k]) || 0));
          if (n >= 1 && n <= LEVELS.length && v > 0) out.stars[n] = v;
        }
      }
      const last = Number(p.lastLevel) || 1;
      out.lastLevel = last >= 1 && last <= LEVELS.length ? last : 1;
    }
    return out;
  }
  let progress = loadProgress();
  function saveProgress() { writeJSON(PROGRESS_KEY, progress); }
  function totalStars() { let t = 0; for (const k in progress.stars) t += progress.stars[k]; return t; }
  function levelById(id) { return LEVELS.find(l => l.id === id) || null; }

  function loadSavedGame() {
    const g = readJSON(GAME_KEY, null);
    if (!g || g.v !== SAVE_VERSION) return null;
    const lv = levelById(g.levelId);
    if (!lv) return null;
    const parsed = parseLevel(lv.grid);
    const key = (r, c) => r + ',' + c;
    if (!g.player || typeof g.player.r !== 'number' || typeof g.player.c !== 'number') return null;
    if (parsed.walls.has(key(g.player.r, g.player.c))) return null;
    if (!Array.isArray(g.boxes) || g.boxes.length !== parsed.boxes.length) return null;
    const seen = new Set();
    for (const b of g.boxes) {
      if (!b || typeof b.r !== 'number' || typeof b.c !== 'number') return null;
      const k = key(b.r, b.c);
      if (parsed.walls.has(k) || seen.has(k)) return null;
      seen.add(k);
    }
    if (seen.has(key(g.player.r, g.player.c))) return null;
    return {
      v: SAVE_VERSION, levelId: lv.id,
      player: { r: g.player.r, c: g.player.c },
      boxes: g.boxes.map(b => ({ r: b.r, c: b.c })),
      moves: Math.max(0, g.moves | 0), pushes: Math.max(0, g.pushes | 0),
      face: g.face === 'left' ? 'left' : 'right',
      history: Array.isArray(g.history) ? g.history : [],
    };
  }
  let savedGame = loadSavedGame();

  /* ============ 声音 ============ */
  let soundOn = (() => { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) { return true; } })();
  const audio = new Audio();
  audio.preload = 'auto';
  let voiceToken = 0;
  const voiceUrls = {};
  const recentVoice = {};
  function clipUrl(key) { return voiceUrls[key] || (voiceUrls[key] = './voice/' + key + '.mp3'); }

  function clearSpeaking() {
    $$('.speakable.speaking, .pill-btn.speaking').forEach(el => el.classList.remove('speaking'));
  }
  function markSpeakingFor(key) {
    clearSpeaking();
    const el = document.querySelector('.speakable[data-voice="' + key + '"]');
    if (el) el.classList.add('speaking');
  }
  function haltVoice() {
    voiceToken++;
    audio._halt = true;
    audio.onended = null;
    audio.onerror = null;
    try { audio.pause(); } catch (e) { /* ignore */ }
    clearSpeaking();
  }

  function say(key, opts = {}) {
    if (!soundOn || !key) return false;
    if (opts.soft && !audio.paused && !audio.ended) return false;
    const now = performance.now();
    const gap = opts.gap != null ? opts.gap : 700;
    if (recentVoice[key] && now - recentVoice[key] < gap) return false;
    recentVoice[key] = now;
    haltVoice();
    const token = voiceToken;
    if (opts.el) { clearSpeaking(); opts.el.classList.add('speaking'); }
    if (opts.markVoice) markSpeakingFor(key);
    audio._halt = false;
    audio.src = clipUrl(key);
    const cleanup = () => {
      if (token !== voiceToken) return;
      if (opts.el) opts.el.classList.remove('speaking');
      if (opts.markVoice) clearSpeaking();
      audio.onended = null;
      audio.onerror = null;
      if (opts.onEnd) opts.onEnd();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    const p = audio.play();
    if (p && p.catch) p.catch(() => cleanup());
    return true;
  }

  function speakSeq(keys) {
    if (!soundOn) return false;
    haltVoice();
    const token = voiceToken;
    let i = 0;
    const finish = () => {
      if (token !== voiceToken) return;
      clearSpeaking();
      audio.onended = null;
      audio.onerror = null;
    };
    const playNext = () => {
      if (token !== voiceToken || !soundOn) { finish(); return; }
      if (i >= keys.length) { finish(); return; }
      const key = keys[i++];
      markSpeakingFor(key);
      audio._halt = false;
      audio.src = clipUrl(key);
      audio.onended = () => { if (token === voiceToken) playNext(); };
      audio.onerror = () => { if (token === voiceToken) setTimeout(() => { if (token === voiceToken) playNext(); }, 200); };
      const p = audio.play();
      if (p && p.catch) p.catch(() => { if (token === voiceToken) setTimeout(() => { if (token === voiceToken) playNext(); }, 250); });
    };
    playNext();
    return true;
  }

  let actx = null;
  function getCtx() {
    if (!soundOn) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  const SFX = {
    click: [{ f: 660, w: 'triangle', d: 0.07, v: 0.14 }],
    step: [{ f: 420, w: 'sine', d: 0.06, v: 0.1 }],
    push: [{ f: 220, w: 'triangle', d: 0.09, v: 0.2 }, { f: 300, w: 'triangle', d: 0.08, v: 0.14, at: 0.06 }],
    bump: [{ f: 140, w: 'sawtooth', d: 0.12, v: 0.12 }],
    ding: [{ f: 880, w: 'triangle', d: 0.12, v: 0.18 }, { f: 1318, w: 'triangle', d: 0.22, v: 0.16, at: 0.09 }],
    undo: [{ f: 520, w: 'sine', d: 0.09, v: 0.14 }, { f: 380, w: 'sine', d: 0.12, v: 0.12, at: 0.07 }],
    hint: [{ f: 784, w: 'sine', d: 0.1, v: 0.14 }, { f: 1046, w: 'sine', d: 0.14, v: 0.14, at: 0.09 }],
    win: [
      { f: 523, w: 'triangle', d: 0.14, v: 0.2 }, { f: 659, w: 'triangle', d: 0.14, v: 0.2, at: 0.13 },
      { f: 784, w: 'triangle', d: 0.14, v: 0.2, at: 0.26 }, { f: 1046, w: 'triangle', d: 0.32, v: 0.22, at: 0.39 },
    ],
    locked: [{ f: 200, w: 'square', d: 0.1, v: 0.07 }, { f: 160, w: 'square', d: 0.14, v: 0.07, at: 0.1 }],
  };
  function sfx(name) {
    if (!soundOn) return;
    const notes = SFX[name];
    if (!notes) return;
    const ctx = getCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = n.w || 'sine';
      osc.frequency.value = n.f;
      const start = t0 + (n.at || 0);
      const dur = n.d || 0.1;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(n.v || 0.15, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    }
  }

  function updateSoundButtons() {
    for (const sel of ['#soundBtn', '#homeSound']) {
      const btn = $(sel);
      if (!btn) continue;
      const ico = btn.querySelector('.ico');
      if (ico) ico.textContent = soundOn ? '🔊' : '🔇';
      btn.classList.toggle('off', !soundOn);
      btn.setAttribute('aria-label', soundOn ? '关闭声音' : '打开声音');
      btn.title = soundOn ? '关闭声音' : '打开声音';
    }
  }
  function setSound(on, opts = {}) {
    soundOn = !!on;
    try { localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!soundOn) haltVoice();
    updateSoundButtons();
    if (soundOn && !opts.silent) sfx('click');
    return soundOn;
  }

  /* ============ 关卡解析 & 求解 ============ */
  function parseLevel(grid) {
    const rows = grid.length;
    let cols = 0;
    for (const line of grid) cols = Math.max(cols, line.length);
    const walls = new Set();
    const goals = [];
    const boxes = [];
    let player = { r: 1, c: 1 };
    for (let r = 0; r < rows; r++) {
      const line = grid[r];
      for (let c = 0; c < cols; c++) {
        const ch = line[c] || ' ';
        if (ch === '#') walls.add(r + ',' + c);
        if (ch === '.' || ch === '*' || ch === '+') goals.push({ r, c });
        if (ch === '$' || ch === '*') boxes.push({ r, c });
        if (ch === '@' || ch === '+') player = { r, c };
      }
    }
    return { rows, cols, walls, goals, boxes, player };
  }

  function permute(arr) {
    if (arr.length <= 1) return [arr];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const rest = arr.slice(0, i).concat(arr.slice(i + 1));
      for (const p of permute(rest)) out.push([arr[i]].concat(p));
    }
    return out;
  }

  function buildCtx(parsed) {
    const { rows, cols, walls, goals } = parsed;
    const N = rows * cols;
    const wall = new Uint8Array(N);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (walls.has(r + ',' + c)) wall[r * cols + c] = 1;
    const DR = [-1, 1, 0, 0], DC = [0, 0, -1, 1];
    const next = new Int32Array(N * 4).fill(-1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (wall[i]) continue;
      for (let d = 0; d < 4; d++) {
        const nr = r + DR[d], nc = c + DC[d];
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        const ni = nr * cols + nc;
        if (!wall[ni]) next[i * 4 + d] = ni;
      }
    }
    const goalIdx = goals.map(g => g.r * cols + g.c).sort((a, b) => a - b);
    const OPP = [1, 0, 3, 2];
    const alive = new Uint8Array(N);
    const q = [];
    for (const g of goalIdx) { if (!wall[g] && !alive[g]) { alive[g] = 1; q.push(g); } }
    let head = 0;
    while (head < q.length) {
      const p = q[head++];
      for (let d = 0; d < 4; d++) {
        const n = next[p * 4 + OPP[d]];
        if (n < 0) continue;
        const br = next[n * 4 + OPP[d]];
        if (br < 0) continue;
        if (!alive[n]) { alive[n] = 1; q.push(n); }
      }
    }
    const nG = goalIdx.length;
    const md = new Int16Array(N * nG);
    for (let i = 0; i < N; i++) {
      const r = (i / cols) | 0, c = i % cols;
      for (let g = 0; g < nG; g++) {
        const gr = (goalIdx[g] / cols) | 0, gc = goalIdx[g] % cols;
        md[i * nG + g] = Math.abs(r - gr) + Math.abs(c - gc);
      }
    }
    const perms = nG > 0 && nG <= 5 ? permute(Array.from({ length: nG }, (_, i) => i)) : [];
    return { rows, cols, N, wall, next, goalIdx, alive, md, nG, perms };
  }

  // A*（箱子状态 + 玩家可达区域去重），返回步数最少路径（字符 U/D/L/R），不可解时 unsolvable=true
  function solvePuzzle(ctx, playerIdx, boxIdxArr, opts = {}) {
    const cap = opts.cap || 20000;
    const { next, goalIdx, nG, md, perms, alive, N } = ctx;
    const DIR_CH = ['U', 'D', 'L', 'R'];
    const OPP = [1, 0, 3, 2];
    const boxes0 = Array.from(boxIdxArr).sort((a, b) => a - b);
    if (boxes0.length === goalIdx.length && boxes0.every((b, i) => b === goalIdx[i])) return { solved: true, path: '', cost: 0, expanded: 0 };
    for (let i = 0; i < boxes0.length; i++) if (!alive[boxes0[i]]) return { solved: false, unsolvable: true, expanded: 0 };

    const manhattan = (bx) => {
      if (perms.length) {
        let best = 1e9;
        for (let pi = 0; pi < perms.length; pi++) {
          const p = perms[pi];
          let s = 0;
          for (let i = 0; i < bx.length; i++) s += md[bx[i] * nG + p[i]];
          if (s < best) best = s;
        }
        return best;
      }
      let s = 0;
      for (let i = 0; i < bx.length; i++) {
        let m = 1e9;
        for (let g = 0; g < nG; g++) { const v = md[bx[i] * nG + g]; if (v < m) m = v; }
        s += m;
      }
      return s;
    };

    const bfsRegion = (start, bx) => {
      const blocked = new Uint8Array(N);
      for (let i = 0; i < bx.length; i++) blocked[bx[i]] = 1;
      const prev = new Int32Array(N).fill(-2);
      const prevDir = new Int8Array(N).fill(-1);
      const q = new Int32Array(N);
      let head = 0, tail = 0, rep = start;
      q[tail++] = start;
      prev[start] = -1;
      while (head < tail) {
        const cur = q[head++];
        if (cur < rep) rep = cur;
        for (let d = 0; d < 4; d++) {
          const ni = next[cur * 4 + d];
          if (ni < 0 || blocked[ni] || prev[ni] !== -2) continue;
          prev[ni] = cur;
          prevDir[ni] = d;
          q[tail++] = ni;
        }
      }
      return { prev, prevDir, rep };
    };

    const heap = [];
    const less = (a, b) => (a.f < b.f) || (a.f === b.f && a.h < b.h);
    const hpush = (node) => {
      heap.push(node);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (!less(heap[i], heap[p])) break;
        const t = heap[p]; heap[p] = heap[i]; heap[i] = t;
        i = p;
      }
    };
    const hpop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heap.length && less(heap[l], heap[m])) m = l;
          if (r < heap.length && less(heap[r], heap[m])) m = r;
          if (m === i) break;
          const t = heap[m]; heap[m] = heap[i]; heap[i] = t;
          i = m;
        }
      }
      return top;
    };

    const visited = new Map();
    const init = bfsRegion(playerIdx, boxes0);
    visited.set(boxes0.join(',') + '|' + init.rep, 0);
    const h0 = manhattan(boxes0);
    hpush({ boxes: boxes0, player: playerIdx, rep: init.rep, g: 0, h: h0, f: h0, path: '' });
    let expanded = 0;

    while (heap.length) {
      const node = hpop();
      const k = node.boxes.join(',') + '|' + node.rep;
      if (visited.get(k) < node.g) continue;
      if (node.boxes.every((b, i) => b === goalIdx[i])) return { solved: true, path: node.path, cost: node.g, expanded };
      if (++expanded > cap) return { solved: false, unsolvable: false, capped: true, expanded };
      const region = bfsRegion(node.player, node.boxes);
      const prev = region.prev, prevDir = region.prevDir;
      const isBox = new Uint8Array(N);
      for (let i = 0; i < node.boxes.length; i++) isBox[node.boxes[i]] = 1;
      for (let bi = 0; bi < node.boxes.length; bi++) {
        const b = node.boxes[bi];
        for (let d = 0; d < 4; d++) {
          const dest = next[b * 4 + d];
          if (dest < 0 || isBox[dest] || !alive[dest]) continue;
          const behind = next[b * 4 + OPP[d]];
          if (behind < 0 || prev[behind] === -2) continue;
          let cur = behind;
          const rev = [];
          while (cur !== node.player) { rev.push(prevDir[cur]); cur = prev[cur]; }
          let walk = '';
          for (let i = rev.length - 1; i >= 0; i--) walk += DIR_CH[rev[i]];
          const nbx = node.boxes.slice();
          nbx[bi] = dest;
          nbx.sort((a, b2) => a - b2);
          const nPlayer = b;
          const info = bfsRegion(nPlayer, nbx);
          const nk = nbx.join(',') + '|' + info.rep;
          const ng = node.g + walk.length + 1;
          const old = visited.get(nk);
          if (old !== undefined && old <= ng) continue;
          visited.set(nk, ng);
          const nh = manhattan(nbx);
          hpush({ boxes: nbx, player: nPlayer, rep: info.rep, g: ng, h: nh, f: ng + nh, path: node.path + walk + DIR_CH[d] });
        }
      }
    }
    return { solved: false, unsolvable: true, expanded };
  }

  /* ============ 状态 ============ */
  const ui = {
    screen: 'home',
    tile: 60,
    queue: [],
    walkTimer: null,
    modal: null,
    restartArmed: false,
    restartTimer: null,
    undoPulseTimer: null,
    winTimer: null,
    stuckTimer: null,
    stateVersion: 0,
    winShown: false,
  };
  let state = null;

  function showScreen(name) {
    ui.screen = name;
    $('#homeScreen').classList.toggle('show', name === 'home');
    $('#gameScreen').classList.toggle('show', name === 'game');
    if (name === 'home') renderHome();
    else requestAnimationFrame(() => fitBoard());
  }

  function cancelQueue() {
    ui.queue = [];
    if (ui.walkTimer) { clearTimeout(ui.walkTimer); ui.walkTimer = null; }
  }
  function queueBusy() { return !!ui.walkTimer; }
  function clearStuckTimer() { if (ui.stuckTimer) { clearTimeout(ui.stuckTimer); ui.stuckTimer = null; } }
  function clearWinTimer() { if (ui.winTimer) { clearTimeout(ui.winTimer); ui.winTimer = null; } }
  function disarmRestart() {
    if (ui.restartTimer) { clearTimeout(ui.restartTimer); ui.restartTimer = null; }
    if (!ui.restartArmed) return;
    ui.restartArmed = false;
    const btn = $('#restartBtn');
    if (btn) {
      btn.classList.remove('armed');
      const lbl = btn.querySelector('.lbl');
      if (lbl) lbl.textContent = '重来';
    }
  }
  function setBubble(text, kind) {
    const el = $('#bubble');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('warn', 'good');
    if (kind) el.classList.add(kind);
  }
  function updateMoveCount() {
    const el = $('#moveCount');
    if (el) el.textContent = String(state ? state.moves : 0);
  }
  function pulseUndo() {
    const btn = $('#undoBtn');
    if (!btn) return;
    btn.classList.remove('pulse');
    void btn.offsetWidth;
    btn.classList.add('pulse');
    if (ui.undoPulseTimer) clearTimeout(ui.undoPulseTimer);
    ui.undoPulseTimer = setTimeout(() => btn.classList.remove('pulse'), 2600);
  }

  function isWallCell(r, c) {
    return r < 0 || c < 0 || r >= state.rows || c >= state.cols || state.wallSet.has(r + ',' + c);
  }
  function boxIndexAt(r, c) {
    for (let i = 0; i < state.boxes.length; i++) if (state.boxes[i].r === r && state.boxes[i].c === c) return i;
    return -1;
  }
  function allOnGoals() {
    for (let i = 0; i < state.boxes.length; i++) if (!state.goalSet.has(state.boxes[i].r + ',' + state.boxes[i].c)) return false;
    return true;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ============ 渲染 ============ */
  function buildBoard() {
    const board = $('#board');
    board.innerHTML = '';
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const k = r + ',' + c;
        const d = document.createElement('div');
        if (state.wallSet.has(k)) {
          d.className = 'tile wall';
        } else {
          d.className = 'tile floor' + ((r + c) % 2 ? ' alt' : '') + (state.goalSet.has(k) ? ' goal' : '');
          if (state.goalSet.has(k)) {
            const star = document.createElementNS(SVG_NS, 'svg');
            star.setAttribute('class', 'goal-star');
            star.setAttribute('viewBox', '0 0 100 100');
            star.setAttribute('aria-hidden', 'true');
            const use = document.createElementNS(SVG_NS, 'use');
            use.setAttribute('href', '#i-star');
            star.appendChild(use);
            d.appendChild(star);
          }
        }
        d.dataset.r = r;
        d.dataset.c = c;
        board.appendChild(d);
      }
    }
    state.boxEls = [];
    for (let i = 0; i < state.boxes.length; i++) {
      const el = document.createElement('div');
      el.className = 'entity box';
      el.innerHTML = '<svg class="box-art" viewBox="0 0 200 200" aria-hidden="true"><use href="#i-box"/></svg><svg class="box-badge" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-star"/></svg>';
      board.appendChild(el);
      state.boxEls.push(el);
    }
    const bear = document.createElement('div');
    bear.className = 'entity bear face-right';
    bear.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#i-bear"/></svg>';
    board.appendChild(bear);
    state.bearEl = bear;

    const hintEl = document.createElement('div');
    hintEl.className = 'hint-arrow';
    hintEl.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#i-arrow"/></svg>';
    board.appendChild(hintEl);
    state.hintEl = hintEl;
  }

  function place(el, r, c) {
    const t = ui.tile;
    el.style.left = (c * t) + 'px';
    el.style.top = (r * t) + 'px';
  }

  function updateHintVisual() {
    if (!state || !state.hintEl) return;
    const el = state.hintEl;
    const show = state.hint && state.status === 'playing' && !state.stuck;
    if (!show) {
      el.className = 'hint-arrow';
      $$('.dpad-btn.hint').forEach(b => b.classList.remove('hint'));
      return;
    }
    el.className = 'hint-arrow show dir-' + state.hint;
    place(el, state.player.r, state.player.c);
    $$('.dpad-btn').forEach(b => b.classList.toggle('hint', b.dataset.dir === state.hint));
  }

  function renderPositions() {
    if (!state) return;
    for (let i = 0; i < state.boxes.length; i++) {
      const b = state.boxes[i];
      const el = state.boxEls[i];
      place(el, b.r, b.c);
      el.classList.toggle('on-goal', state.goalSet.has(b.r + ',' + b.c));
    }
    place(state.bearEl, state.player.r, state.player.c);
    state.bearEl.classList.toggle('face-left', state.face === 'left');
    updateHintVisual();
  }

  function layoutBoard(noAnim) {
    if (!state) return;
    const board = $('#board');
    const t = ui.tile;
    board.classList.toggle('no-anim', !!noAnim);
    board.style.setProperty('--tile', t + 'px');
    board.style.width = (state.cols * t) + 'px';
    board.style.height = (state.rows * t) + 'px';
    const cells = board.querySelectorAll('.tile');
    for (let i = 0; i < cells.length; i++) {
      const el = cells[i];
      el.style.left = (Number(el.dataset.c) * t) + 'px';
      el.style.top = (Number(el.dataset.r) * t) + 'px';
    }
    renderPositions();
    if (noAnim) { void board.offsetWidth; board.classList.remove('no-anim'); }
  }

  function fitBoard() {
    if (!state || ui.screen !== 'game') return;
    const wrap = $('#boardWrap');
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 10 || h < 10) return;
    let t = Math.floor(Math.min(w / state.cols, h / state.rows));
    t = Math.max(20, Math.min(104, t));
    ui.tile = t;
    layoutBoard(true);
  }

  function clearHint() {
    if (state) state.hint = null;
    updateHintVisual();
  }
  function showHintDir(dir) {
    if (!state) return;
    state.hint = dir;
    updateHintVisual();
  }
  function hopBear() {
    if (!state || !state.bearEl) return;
    const el = state.bearEl;
    el.classList.remove('hop');
    void el.offsetWidth;
    el.classList.add('hop');
  }

  function updateHud() {
    const lv = state.level;
    $('#levelChip').textContent = '第 ' + lv.id + ' 关';
    $('#levelName').textContent = lv.name;
    $('#levelPill').dataset.ch = String(lv.chapter);
    updateMoveCount();
  }

  /* ============ 关卡装载 ============ */
  function restoreSnapshot(sg) {
    state.player = { r: sg.player.r, c: sg.player.c };
    state.boxes = sg.boxes.map(b => ({ r: b.r, c: b.c }));
    state.moves = sg.moves | 0;
    state.pushes = sg.pushes | 0;
    state.face = sg.face === 'left' ? 'left' : 'right';
    const hist = [];
    if (Array.isArray(sg.history)) {
      for (const h of sg.history.slice(-200)) {
        if (!h || !h.player || !Array.isArray(h.boxes)) continue;
        if (typeof h.player.r !== 'number' || typeof h.player.c !== 'number') continue;
        if (h.boxes.length !== state.boxes.length) continue;
        if (h.boxes.some(b => !b || typeof b.r !== 'number' || typeof b.c !== 'number')) continue;
        hist.push({ player: { r: h.player.r, c: h.player.c }, boxes: h.boxes.map(b => ({ r: b.r, c: b.c })), moves: h.moves | 0, pushes: h.pushes | 0 });
      }
    }
    state.history = hist;
  }

  function loadLevel(id, opts = {}) {
    const lv = levelById(id);
    if (!lv) return false;
    cancelQueue();
    clearStuckTimer();
    clearWinTimer();
    disarmRestart();
    const parsed = parseLevel(lv.grid);
    const ctx = buildCtx(parsed);
    state = {
      level: lv, id: lv.id, chapter: lv.chapter,
      rows: parsed.rows, cols: parsed.cols,
      wallSet: parsed.walls,
      goalSet: new Set(parsed.goals.map(g => g.r + ',' + g.c)),
      goalList: parsed.goals,
      ctx,
      boxes: parsed.boxes.map(b => ({ r: b.r, c: b.c })),
      player: { r: parsed.player.r, c: parsed.player.c },
      face: 'right',
      moves: 0, pushes: 0, history: [],
      status: 'playing', stuck: false, hint: null, usedUndo: false,
      boxEls: [], bearEl: null, hintEl: null,
    };
    ui.stateVersion++;
    ui.winShown = false;
    if (opts.restore) restoreSnapshot(opts.restore);
    buildBoard();
    renderPositions();
    fitBoard();
    updateHud();
    setBubble(opts.bubble || '帮小熊把礼物箱推到星星垫上吧！');
    if (ui.screen === 'game') saveCurrentGame();
    return true;
  }

  function saveCurrentGame() {
    if (!state || state.status !== 'playing') return;
    savedGame = {
      v: SAVE_VERSION, levelId: state.id,
      player: { r: state.player.r, c: state.player.c },
      boxes: state.boxes.map(b => ({ r: b.r, c: b.c })),
      moves: state.moves, pushes: state.pushes, face: state.face,
      history: state.history.slice(-200),
    };
    writeJSON(GAME_KEY, savedGame);
  }

  function startLevel(id, opts = {}) {
    const lv = levelById(id);
    if (!lv) return false;
    if (!opts.force && id > progress.unlocked) { lockedFeedback(id); return false; }
    closeModal(true);
    cancelQueue();
    clearStuckTimer();
    clearWinTimer();
    disarmRestart();
    showScreen('game');
    const resume = !!(savedGame && savedGame.levelId === id && opts.resume);
    loadLevel(id, resume ? { restore: savedGame } : {});
    progress.lastLevel = id;
    saveProgress();
    saveCurrentGame();
    fitBoard();
    requestAnimationFrame(fitBoard);
    if (opts.voice !== false) {
      if (id === 11) say('chapter_2', { gap: 300 });
      else if (id === 21) say('chapter_3', { gap: 300 });
      else say('start_play', { gap: 900 });
    }
    return true;
  }

  function goHome() {
    cancelQueue();
    clearStuckTimer();
    clearWinTimer();
    disarmRestart();
    closeModal(true);
    if (state && state.status === 'playing') saveCurrentGame();
    haltVoice();
    showScreen('home');
    sfx('click');
  }

  /* ============ 游戏动作 ============ */
  function pushHistory() {
    state.history.push({
      player: { r: state.player.r, c: state.player.c },
      boxes: state.boxes.map(b => ({ r: b.r, c: b.c })),
      moves: state.moves, pushes: state.pushes,
    });
    if (state.history.length > 600) state.history.shift();
  }

  function bumpFeedback(kind) {
    sfx('bump');
    if (kind === 'wall') {
      setBubble('前面走不通哦～', 'warn');
      say('bump_wall', { gap: 1800 });
    } else {
      setBubble('推不动哦，换一个方向试试吧～', 'warn');
      say('push_blocked', { gap: 1800 });
    }
  }

  function tryMove(dir, opts = {}) {
    if (!state || state.status !== 'playing') return false;
    if (ui.screen !== 'game' || ui.modal) return false;
    const d = DIRS[dir];
    if (!d) return false;
    if (!opts.keepQueue) cancelQueue();
    clearStuckTimer();
    if (state.hint) clearHint();
    const nr = state.player.r + d.dr, nc = state.player.c + d.dc;
    if (dir === 'left') state.face = 'left';
    else if (dir === 'right') state.face = 'right';
    if (isWallCell(nr, nc)) {
      renderPositions();
      bumpFeedback('wall');
      return false;
    }
    const bi = boxIndexAt(nr, nc);
    if (bi >= 0) {
      const br = nr + d.dr, bc = nc + d.dc;
      if (isWallCell(br, bc) || boxIndexAt(br, bc) >= 0) {
        renderPositions();
        bumpFeedback('push');
        return false;
      }
      const wasOnGoal = state.goalSet.has(nr + ',' + nc);
      const nowOnGoal = state.goalSet.has(br + ',' + bc);
      pushHistory();
      state.boxes[bi].r = br;
      state.boxes[bi].c = bc;
      state.player.r = nr;
      state.player.c = nc;
      state.moves++;
      state.pushes++;
      state.stuck = false;
      afterMove({ dir, pushed: true, bi, wasOnGoal, nowOnGoal });
      return true;
    }
    pushHistory();
    state.player.r = nr;
    state.player.c = nc;
    state.moves++;
    afterMove({ dir, pushed: false });
    return true;
  }

  function afterMove(info) {
    ui.stateVersion++;
    state.hint = null;
    renderPositions();
    hopBear();
    if (info.pushed) {
      const el = state.boxEls[info.bi];
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      sfx('push');
      say('push_ok', { gap: 1800, soft: true });
    } else {
      sfx('step');
    }
    updateMoveCount();

    if (allOnGoals()) { onWin(); return; }

    if (info.pushed) {
      const b = state.boxes[info.bi];
      const k = b.r + ',' + b.c;
      if (state.goalSet.has(k)) {
        sfx('ding');
        setBubble(pick(['放对啦！', '好棒，放对啦！', '就是这里！']), 'good');
        say('on_target', { gap: 1500 });
      } else if (!state.ctx.alive[b.r * state.cols + b.c]) {
        state.stuck = true;
        setBubble('哎呀，箱子卡住啦！点「撤销」，我们退回去试试～', 'warn');
        say('corner_stuck', { gap: 2200 });
        pulseUndo();
      }
    }
    if (!state.stuck) scheduleStuckCheck();
    saveCurrentGame();
  }

  function solveCurrentOpts(opts = {}) {
    if (!state) return { solved: false, unsolvable: false };
    const pIdx = state.player.r * state.cols + state.player.c;
    const bIdx = state.boxes.map(b => b.r * state.cols + b.c);
    return solvePuzzle(state.ctx, pIdx, bIdx, opts);
  }

  function scheduleStuckCheck() {
    clearStuckTimer();
    const ver = ui.stateVersion;
    const lvlId = state.id;
    ui.stuckTimer = setTimeout(() => {
      ui.stuckTimer = null;
      if (!state || state.status !== 'playing' || ui.stateVersion !== ver || state.id !== lvlId || state.stuck) return;
      if (ui.modal) return;
      const res = solveCurrentOpts({ cap: 4000 });
      if (state && state.status === 'playing' && ui.stateVersion === ver && res.unsolvable && !state.stuck) {
        state.stuck = true;
        if (state.hint) clearHint();
        setBubble('好像走不动啦，点「撤销」退回去，或者重来一次吧～', 'warn');
        say('solver_stuck', { gap: 2200 });
        pulseUndo();
      }
    }, 220);
  }

  function calcStars() {
    const par = state.level.par || 0;
    if (state.moves <= par) return 3;
    if (state.moves <= par + 6) return 2;
    return 1;
  }

  function onWin() {
    state.status = 'won';
    state.stuck = false;
    state.hint = null;
    cancelQueue();
    clearStuckTimer();
    clearHint();
    disarmRestart();
    const lv = state.level;
    const stars = calcStars();
    progress.stars[lv.id] = Math.max(progress.stars[lv.id] || 0, stars);
    if (lv.id + 1 <= LEVELS.length) progress.unlocked = Math.max(progress.unlocked, lv.id + 1);
    else progress.unlocked = Math.max(progress.unlocked, LEVELS.length + 1);
    progress.lastLevel = lv.id;
    saveProgress();
    savedGame = null;
    removeKey(GAME_KEY);
    setBubble('太棒啦！所有礼物箱都到星星垫上啦！', 'good');
    sfx('win');
    ui.winShown = false;
    clearWinTimer();
    ui.winTimer = setTimeout(() => {
      ui.winTimer = null;
      if (state && state.status === 'won') showWinOverlay();
    }, 500);
  }

  function showWinOverlay() {
    if (!state || state.status !== 'won' || ui.winShown) return;
    ui.winShown = true;
    const lv = state.level;
    const stars = calcStars();
    const isLast = lv.id === LEVELS.length;
    const earned = isLast ? 3 : stars;
    $('#winTitle').textContent = isLast ? '全部通关！' : '太棒啦！';
    $('#winInfo').textContent = isLast ? '你真是推箱子小达人！' : ('第 ' + lv.id + ' 关 · ' + lv.name + ' · 用了 ' + state.moves + ' 步');
    const starsBox = $('#winStars');
    if (isLast) {
      starsBox.innerHTML = '<svg class="star earned big" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-star"/></svg>';
      starsBox.setAttribute('aria-label', '全部通关');
    } else {
      let html = '';
      for (let i = 0; i < 3; i++) html += '<svg class="star' + (i < earned ? ' earned' : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-star"/></svg>';
      starsBox.innerHTML = html;
      starsBox.setAttribute('aria-label', '获得 ' + earned + ' 颗星');
    }
    const nextBtn = $('#winNext'), homeBtn = $('#winHome');
    nextBtn.hidden = isLast;
    homeBtn.classList.toggle('primary', isLast);
    homeBtn.classList.toggle('ghost', !isLast);
    $('#winOverlay').hidden = false;
    ui.modal = 'win';
    spawnConfetti();
    say(isLast ? 'win_final' : 'win', { gap: 400 });
  }

  function doUndo() {
    if (!state || state.status !== 'playing') return false;
    if (ui.screen !== 'game' || ui.modal) return false;
    cancelQueue();
    clearStuckTimer();
    disarmRestart();
    if (state.hint) clearHint();
    if (!state.history.length) {
      sfx('bump');
      setBubble('已经回到最开始啦～', 'warn');
      say('undo_none', { gap: 1200 });
      return false;
    }
    const h = state.history.pop();
    state.player = { r: h.player.r, c: h.player.c };
    state.boxes = h.boxes.map(b => ({ r: b.r, c: b.c }));
    state.moves = h.moves;
    state.pushes = h.pushes;
    state.stuck = false;
    state.usedUndo = true;
    state.hint = null;
    ui.stateVersion++;
    renderPositions();
    updateMoveCount();
    sfx('undo');
    setBubble('退回去啦，再想想～');
    say('undo_ok', { gap: 900 });
    saveCurrentGame();
    return true;
  }

  function resetLevel() {
    if (!state) return;
    const id = state.id;
    cancelQueue();
    clearStuckTimer();
    clearWinTimer();
    disarmRestart();
    loadLevel(id, { bubble: '重新开始啦，加油！' });
    sfx('undo');
    say('restart_ok', { gap: 600 });
    saveCurrentGame();
  }

  function onRestartClick() {
    if (!state || ui.screen !== 'game' || ui.modal) return;
    cancelQueue();
    if (ui.restartArmed) { resetLevel(); return; }
    ui.restartArmed = true;
    const btn = $('#restartBtn');
    btn.classList.add('armed');
    const lbl = btn.querySelector('.lbl');
    if (lbl) lbl.textContent = '再点一次';
    setBubble('再点一次「重来」，就重新开始这一关哦～', 'warn');
    sfx('click');
    say('restart_confirm', { gap: 1200 });
    if (ui.restartTimer) clearTimeout(ui.restartTimer);
    ui.restartTimer = setTimeout(() => disarmRestart(), 2800);
  }

  function doHint() {
    if (!state || state.status !== 'playing') return false;
    if (ui.screen !== 'game' || ui.modal) return false;
    cancelQueue();
    disarmRestart();
    if (state.hint) return true;
    if (state.stuck) {
      setBubble('好像走不动啦，我们点「撤销」退回去试试吧～', 'warn');
      say('hint_stuck', { gap: 1800 });
      pulseUndo();
      return false;
    }
    const res = solveCurrentOpts({ cap: 20000 });
    if (res.unsolvable) {
      state.stuck = true;
      setBubble('好像走不动啦，我们点「撤销」退回去试试吧～', 'warn');
      say('hint_stuck', { gap: 1800 });
      pulseUndo();
      return false;
    }
    if (!res.solved || !res.path) {
      setBubble('再想一想，换个方向推推看～', 'warn');
      return false;
    }
    const dir = CH_TO_DIR[res.path[0]];
    showHintDir(dir);
    sfx('hint');
    setBubble('看，闪闪的箭头告诉你往这边走哦～', 'good');
    say('hint_show', { gap: 2200 });
    return true;
  }

  /* ============ 点击寻路 / 自动走 ============ */
  function findWalkPath(from, to, boxesArr) {
    const key = (r, c) => r + ',' + c;
    if (from.r === to.r && from.c === to.c) return [];
    const boxSet = new Set(boxesArr.map(b => key(b.r, b.c)));
    const startK = key(from.r, from.c);
    const goalK = key(to.r, to.c);
    if (boxSet.has(goalK)) return null;
    const prev = new Map();
    prev.set(startK, null);
    const q = [from];
    let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const ck = key(cur.r, cur.c);
      for (const dir of DIR_NAMES) {
        const d = DIRS[dir];
        const nr = cur.r + d.dr, nc = cur.c + d.dc;
        if (nr < 0 || nc < 0 || nr >= state.rows || nc >= state.cols) continue;
        const nk = key(nr, nc);
        if (state.wallSet.has(nk) || boxSet.has(nk) || prev.has(nk)) continue;
        prev.set(nk, { k: ck, dir: d.ch });
        if (nk === goalK) {
          const path = [];
          let k = nk;
          while (prev.get(k)) { const p = prev.get(k); path.push(p.dir); k = p.k; }
          path.reverse();
          return path;
        }
        q.push({ r: nr, c: nc });
      }
    }
    return null;
  }

  function runQueue(actions, onDone) {
    cancelQueue();
    ui.queue = actions.slice();
    const stepDelay = ui.queue.length > 8 ? 75 : 105;
    const step = () => {
      ui.walkTimer = null;
      if (!state || state.status !== 'playing' || ui.modal) { ui.queue = []; return; }
      const ch = ui.queue.shift();
      if (!ch) { if (onDone) onDone(); return; }
      if (!tryMove(CH_TO_DIR[ch], { keepQueue: true })) { ui.queue = []; return; }
      if (state.status !== 'playing') { ui.queue = []; return; }
      if (ui.queue.length) ui.walkTimer = setTimeout(step, stepDelay);
      else if (onDone) onDone();
    };
    step();
  }

  function tapBox(bi) {
    const box = state.boxes[bi];
    const player = state.player;
    const md = (r, c) => {
      let m = 1e9;
      for (const g of state.goalList) { const v = Math.abs(r - g.r) + Math.abs(c - g.c); if (v < m) m = v; }
      return m;
    };
    const cands = [];
    for (const dir of DIR_NAMES) {
      const d = DIRS[dir];
      const sr = box.r - d.dr, sc = box.c - d.dc;
      const dr = box.r + d.dr, dc2 = box.c + d.dc;
      if (isWallCell(sr, sc) || boxIndexAt(sr, sc) >= 0) continue;
      if (isWallCell(dr, dc2) || boxIndexAt(dr, dc2) >= 0) continue;
      const path = findWalkPath(player, { r: sr, c: sc }, state.boxes);
      if (!path) continue;
      const destOnGoal = state.goalSet.has(dr + ',' + dc2);
      const aliveDest = state.ctx.alive[dr * state.cols + dc2];
      const delta = md(box.r, box.c) - md(dr, dc2);
      let score = path.length * 2.2 + 4;
      if (destOnGoal) score -= 14;
      if (!aliveDest) score += 40;
      score -= delta * 2.5;
      cands.push({ dir, dirCh: d.ch, path, score });
    }
    if (!cands.length) {
      const adj = DIR_NAMES.find(dir => {
        const d = DIRS[dir];
        return box.r - d.dr === player.r && box.c - d.dc === player.c;
      });
      if (adj) { cancelQueue(); return tryMove(adj); }
      sfx('bump');
      setBubble('推不动哦，换个方向试试吧～', 'warn');
      say('push_blocked', { gap: 1500 });
      return false;
    }
    cands.sort((a, b) => a.score - b.score);
    const best = cands[0];
    if (state.hint) clearHint();
    runQueue(best.path.concat([best.dirCh]));
    return true;
  }

  function handleTapCell(r, c) {
    if (!state || state.status !== 'playing' || ui.screen !== 'game' || ui.modal) return false;
    cancelQueue();
    disarmRestart();
    if (r < 0 || c < 0 || r >= state.rows || c >= state.cols) return false;
    if (isWallCell(r, c)) return false;
    const bi = boxIndexAt(r, c);
    if (bi >= 0) return tapBox(bi);
    const path = findWalkPath({ r: state.player.r, c: state.player.c }, { r, c }, state.boxes);
    if (!path) {
      sfx('bump');
      setBubble('这里走不过去哦～', 'warn');
      say('tap_unreachable', { gap: 1800 });
      return false;
    }
    if (!path.length) return false;
    if (state.hint) clearHint();
    runQueue(path);
    return true;
  }

  /* ============ 首页 ============ */
  function nextLevelToPlay() {
    if (savedGame && savedGame.levelId) return savedGame.levelId;
    if (progress.unlocked > LEVELS.length) return 1;
    return progress.unlocked;
  }
  function updateStartButton() {
    const el = $('#startBtnText');
    if (!el) return;
    if (savedGame && savedGame.levelId) el.textContent = '继续玩 · 第 ' + savedGame.levelId + ' 关';
    else if (progress.unlocked > 1) el.textContent = progress.unlocked > LEVELS.length ? '再玩一次' : ('继续玩 · 第 ' + progress.unlocked + ' 关');
    else el.textContent = '开始玩';
  }
  function renderHome() {
    updateStartButton();
    const list = $('#chapterList');
    if (!list) return;
    let html = '';
    for (const ch of CHAPTERS) {
      const lvs = LEVELS.filter(l => l.chapter === ch.id);
      const got = lvs.reduce((s, l) => s + (progress.stars[l.id] || 0), 0);
      html += '<div class="chapter" data-ch="' + ch.id + '">' +
        '<div class="chapter-head">' +
        '<span class="chapter-badge">' + ch.id + '</span>' +
        '<h3>' + ch.title + '</h3>' +
        '<span class="ch-sub">' + ch.sub + '</span>' +
        '<span class="chapter-stars">⭐ ' + got + '/' + (lvs.length * 3) + '</span>' +
        '</div><div class="level-grid">';
      for (const lv of lvs) {
        const locked = lv.id > progress.unlocked;
        const stars = progress.stars[lv.id] || 0;
        const done = stars > 0;
        const isNext = !locked && lv.id === progress.unlocked && !done;
        let cls = 'lv-btn';
        if (locked) cls += ' locked';
        if (done) cls += ' done';
        if (isNext) cls += ' is-next';
        let meta;
        if (locked) meta = '<svg class="lv-lock" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-lock"/></svg>';
        else {
          meta = '';
          for (let i = 0; i < 3; i++) meta += '<svg class="lv-star' + (i < stars ? '' : ' empty') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-star"/></svg>';
        }
        const aria = locked ? ('第 ' + lv.id + ' 关 ' + lv.name + '（未解锁）') : ('第 ' + lv.id + ' 关 ' + lv.name + '（' + stars + ' 颗星）');
        html += '<button class="' + cls + '" type="button" data-level="' + lv.id + '" aria-label="' + aria + '"><span class="lv-num">' + lv.id + '</span><span class="lv-stars">' + meta + '</span></button>';
      }
      html += '</div></div>';
    }
    list.innerHTML = html;
    const total = $('#starTotal');
    if (total) total.textContent = '⭐ ' + totalStars() + ' / ' + (LEVELS.length * 3);
  }

  function lockedFeedback(id, btn) {
    sfx('locked');
    say('locked', { gap: 900 });
    if (btn) {
      btn.classList.remove('shake');
      void btn.offsetWidth;
      btn.classList.add('shake');
    }
  }

  /* ============ 弹窗 ============ */
  function openRules() {
    if (ui.modal) return;
    ui.modal = 'rules';
    $('#rulesOverlay').hidden = false;
    const btn = $('#rulesClose');
    if (btn) btn.focus({ preventScroll: true });
  }
  function closeModal(silent) {
    if (ui.modal === 'rules') {
      $('#rulesOverlay').hidden = true;
      ui.modal = null;
      if (!silent) haltVoice();
      clearSpeaking();
    } else if (ui.modal === 'win') {
      $('#winOverlay').hidden = true;
      ui.modal = null;
      if (!silent) haltVoice();
    }
  }

  function spawnConfetti() {
    const layer = $('#confetti');
    if (!layer) return;
    layer.innerHTML = '';
    const colors = ['#ff6b6b', '#ffd23f', '#6fcf5a', '#4dabf7', '#b197fc', '#ff9f43', '#ff8fab'];
    for (let i = 0; i < 44; i++) {
      const d = document.createElement('div');
      d.className = 'confetti-piece';
      d.style.left = (Math.random() * 100) + '%';
      d.style.background = colors[i % colors.length];
      d.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
      d.style.animationDelay = (Math.random() * 0.5) + 's';
      d.style.width = (8 + Math.random() * 8) + 'px';
      d.style.height = (12 + Math.random() * 10) + 'px';
      d.style.borderRadius = Math.random() < 0.4 ? '50%' : '3px';
      layer.appendChild(d);
    }
    setTimeout(() => { if (layer && layer.children.length) layer.innerHTML = ''; }, 3600);
  }

  /* ============ 全屏 ============ */
  function updateFullButtons() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    for (const sel of ['#fullBtn', '#homeFull']) {
      const btn = $(sel);
      if (!btn) continue;
      const ico = btn.querySelector('.ico');
      if (ico) ico.textContent = isFs ? '🔲' : '🔳';
      btn.setAttribute('aria-label', isFs ? '退出全屏' : '全屏');
      btn.title = isFs ? '退出全屏' : '全屏';
    }
  }
  function toggleFullscreen() {
    const doc = document;
    const el = doc.documentElement;
    try {
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) { const p = req.call(el); if (p && p.catch) p.catch(() => {}); }
      } else {
        const ex = doc.exitFullscreen || doc.webkitExitFullscreen;
        if (ex) { const p = ex.call(doc); if (p && p.catch) p.catch(() => {}); }
      }
    } catch (e) { /* ignore */ }
  }

  /* ============ 事件绑定 ============ */
  function bindEvents() {
    $('#startBtn').addEventListener('click', () => {
      sfx('click');
      const target = nextLevelToPlay();
      const resume = !!(savedGame && savedGame.levelId === target);
      startLevel(target, { resume });
    });
    $('#homeRulesBtn').addEventListener('click', () => { sfx('click'); openRules(); });
    $('#homeListen').addEventListener('click', (e) => {
      sfx('click');
      say('home_welcome', { gap: 0, el: e.currentTarget });
    });
    $('#homeSound').addEventListener('click', () => setSound(!soundOn));
    $('#soundBtn').addEventListener('click', () => setSound(!soundOn));
    $('#homeFull').addEventListener('click', () => { sfx('click'); toggleFullscreen(); });
    $('#fullBtn').addEventListener('click', () => { sfx('click'); toggleFullscreen(); });
    document.addEventListener('fullscreenchange', updateFullButtons);
    document.addEventListener('webkitfullscreenchange', updateFullButtons);

    $('#chapterList').addEventListener('click', (e) => {
      const btn = e.target.closest('.lv-btn');
      if (!btn) return;
      const id = Number(btn.dataset.level);
      if (!id) return;
      if (id > progress.unlocked) { lockedFeedback(id, btn); return; }
      sfx('click');
      const resume = !!(savedGame && savedGame.levelId === id);
      startLevel(id, { resume });
    });

    $('#homeBtn').addEventListener('click', () => goHome());
    $('#undoBtn').addEventListener('click', () => doUndo());
    $('#restartBtn').addEventListener('click', () => onRestartClick());
    $('#hintBtn').addEventListener('click', () => doHint());
    $('#rulesBtn').addEventListener('click', () => { sfx('click'); openRules(); });

    // 规则弹窗
    $('#rulesCloseX').addEventListener('click', () => { sfx('click'); closeModal(); });
    $('#rulesClose').addEventListener('click', () => { sfx('click'); closeModal(); });
    $('#rulesListen').addEventListener('click', () => {
      sfx('click');
      if (!soundOn) return;
      const rows = $$('#rulesOverlay .rule-row');
      speakSeq(rows.map(r => r.dataset.voice));
    });
    $$('#rulesOverlay .rule-row').forEach(row => {
      row.addEventListener('click', () => {
        if (!soundOn) return;
        sfx('click');
        say(row.dataset.voice, { gap: 0, markVoice: true });
      });
    });

    // 通关弹窗
    $('#winNext').addEventListener('click', () => {
      if (!state) return;
      sfx('click');
      const nextId = state.id + 1;
      if (nextId <= LEVELS.length) startLevel(nextId);
      else goHome();
    });
    $('#winReplay').addEventListener('click', () => {
      if (!state) return;
      sfx('click');
      const id = state.id;
      startLevel(id, { force: true });
    });
    $('#winHome').addEventListener('click', () => goHome());

    // 方向键
    const dpad = $('#dpad');
    let lastPtr = 0;
    const fireDpad = (btn, e) => {
      if (e && e.cancelable) e.preventDefault();
      const dir = btn.dataset.dir;
      if (!dir) return;
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 110);
      if (!state || state.status !== 'playing' || ui.modal || ui.screen !== 'game') return;
      cancelQueue();
      disarmRestart();
      tryMove(dir);
    };
    dpad.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.dpad-btn');
      if (!btn) return;
      lastPtr = performance.now();
      fireDpad(btn, e);
    });
    dpad.addEventListener('click', (e) => {
      const btn = e.target.closest('.dpad-btn');
      if (!btn) return;
      if (performance.now() - lastPtr < 600) return;
      fireDpad(btn, e);
    });

    // 棋盘点击 / 滑动
    let tapInfo = null;
    const board = $('#board');
    board.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button !== 0) return;
      if (!state || state.status !== 'playing' || ui.modal) return;
      e.preventDefault();
      const rect = board.getBoundingClientRect();
      tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), rect };
      try { board.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    board.addEventListener('pointerup', (e) => {
      if (!tapInfo) return;
      const info = tapInfo;
      tapInfo = null;
      if (!state || state.status !== 'playing' || ui.modal) return;
      const dx = e.clientX - info.x, dy = e.clientY - info.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= 22) {
        const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        cancelQueue();
        disarmRestart();
        tryMove(dir);
        return;
      }
      if (performance.now() - info.t > 800) return;
      const t = ui.tile || 60;
      const col = Math.floor((info.x - info.rect.left) / t);
      const row = Math.floor((info.y - info.rect.top) / t);
      handleTapCell(row, col);
    });
    board.addEventListener('pointercancel', () => { tapInfo = null; });

    // 键盘
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'Escape') {
        if (ui.modal === 'rules') { closeModal(); e.preventDefault(); return; }
        if (ui.modal === 'win') { closeModal(); e.preventDefault(); return; }
        if (ui.screen === 'game' && !ui.modal) { goHome(); e.preventDefault(); }
        return;
      }
      if (ui.modal) return;
      if (ui.screen !== 'game') return;
      const map = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
      };
      if (map[k]) {
        e.preventDefault();
        cancelQueue();
        disarmRestart();
        tryMove(map[k]);
        return;
      }
      const kl = k.toLowerCase();
      if (kl === 'z' || k === 'Backspace') { e.preventDefault(); doUndo(); }
      else if (kl === 'r') { e.preventDefault(); onRestartClick(); }
      else if (kl === 'h') { e.preventDefault(); doHint(); }
      else if (kl === 'm') { e.preventDefault(); setSound(!soundOn); }
    });

    window.addEventListener('resize', () => { if (ui.screen === 'game') fitBoard(); });
    window.addEventListener('orientationchange', () => setTimeout(() => { if (ui.screen === 'game') fitBoard(); }, 120));
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => { if (ui.screen === 'game' && state) fitBoard(); });
      ro.observe($('#boardWrap'));
    }
    window.addEventListener('pagehide', () => { if (ui.screen === 'game' && state && state.status === 'playing') saveCurrentGame(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && ui.screen === 'game' && state && state.status === 'playing') saveCurrentGame();
    });
  }

  /* ============ 调试钩子 ============ */
  function setupDebugHook() {
    window.__txz = {
      get levels() { return LEVELS; },
      state() {
        if (!state) {
          return {
            screen: ui.screen, modal: ui.modal, levelId: null, soundOn, busy: queueBusy(),
            progress: { unlocked: progress.unlocked, stars: Object.assign({}, progress.stars), lastLevel: progress.lastLevel },
            saved: savedGame ? { levelId: savedGame.levelId, moves: savedGame.moves } : null,
          };
        }
        return {
          screen: ui.screen, modal: ui.modal,
          levelId: state.id, chapter: state.chapter, name: state.level.name, par: state.level.par,
          rows: state.rows, cols: state.cols, tile: ui.tile,
          player: { r: state.player.r, c: state.player.c }, face: state.face,
          boxes: state.boxes.map(b => ({ r: b.r, c: b.c, onGoal: state.goalSet.has(b.r + ',' + b.c) })),
          goals: state.goalList.map(g => ({ r: g.r, c: g.c })),
          walls: Array.from(state.wallSet),
          moves: state.moves, pushes: state.pushes, historyLen: state.history.length,
          status: state.status, stuck: state.stuck, hint: state.hint, usedUndo: state.usedUndo,
          winShown: ui.winShown, restartArmed: ui.restartArmed,
          soundOn, busy: queueBusy(),
          bubble: $('#bubble') ? $('#bubble').textContent : '',
          bubbleKind: $('#bubble') ? $('#bubble').className : '',
          progress: { unlocked: progress.unlocked, stars: Object.assign({}, progress.stars), lastLevel: progress.lastLevel },
          saved: savedGame ? { levelId: savedGame.levelId, moves: savedGame.moves } : null,
          solution: state.level.solution,
        };
      },
      start(id, opts) { return startLevel(id, opts || {}); },
      move(dir) { cancelQueue(); disarmRestart(); return tryMove(dir); },
      undo() { return doUndo(); },
      restart() { resetLevel(); return true; },
      restartClick() { onRestartClick(); },
      hint() { return doHint(); },
      tap(r, c) { return handleTapCell(r, c); },
      goHome() { goHome(); },
      setSound(on) { return setSound(on); },
      closeModal() { closeModal(); },
      openRules() { openRules(); return ui.modal; },
      winNext() { const b = $('#winNext'); if (b && !b.hidden) b.click(); },
      winReplay() { $('#winReplay').click(); },
      winHome() { $('#winHome').click(); },
      cancelQueue() { cancelQueue(); },
      solveCurrent(cap) {
        const r = solveCurrentOpts({ cap: cap || 20000 });
        return { solved: !!r.solved, unsolvable: !!r.unsolvable, capped: !!r.capped, path: r.path || '', cost: r.cost, expanded: r.expanded };
      },
      resetProgress() {
        progress = { unlocked: 1, stars: {}, lastLevel: 1 };
        savedGame = null;
        removeKey(PROGRESS_KEY);
        removeKey(GAME_KEY);
        renderHome();
        return true;
      },
      clearSave() { savedGame = null; removeKey(GAME_KEY); renderHome(); return true; },
      maxLevel() { return LEVELS.length; },
    };
  }

  /* ============ 启动 ============ */
  function init() {
    updateSoundButtons();
    updateFullButtons();
    renderHome();
    bindEvents();
    setupDebugHook();
  }

  init();
})();
