(() => {
  'use strict';

  const W = 7, H = 9;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const RANK = { rat: 1, cat: 2, dog: 3, wolf: 4, leopard: 5, tiger: 6, lion: 7, elephant: 8 };
  const ORDER = ['rat', 'cat', 'dog', 'wolf', 'leopard', 'tiger', 'lion', 'elephant'];
  const NAMES = { rat: '老鼠', cat: '小猫', dog: '小狗', wolf: '小狼', leopard: '小豹', tiger: '老虎', lion: '狮子', elephant: '大象' };
  const VAL = { rat: 12, cat: 3, dog: 5, wolf: 8, leopard: 11, tiger: 14, lion: 17, elephant: 15 };
  const DEN = { red: { x: 3, y: 0 }, blue: { x: 3, y: 8 } };
  const WATER = new Set(['1,3', '2,3', '4,3', '5,3', '1,4', '2,4', '4,4', '5,4']);
  const TRAP_OWNER = { '2,0': 'red', '4,0': 'red', '3,1': 'red', '2,8': 'blue', '4,8': 'blue', '3,7': 'blue' };
  const SETUP = {
    red: [['lion', 0, 0], ['tiger', 6, 0], ['dog', 1, 1], ['cat', 5, 1], ['rat', 0, 2], ['leopard', 2, 2], ['wolf', 4, 2], ['elephant', 6, 2]],
    blue: [['lion', 0, 8], ['tiger', 6, 8], ['dog', 1, 7], ['cat', 5, 7], ['rat', 0, 6], ['leopard', 2, 6], ['wolf', 4, 6], ['elephant', 6, 6]],
  };
  const NO_CAPTURE_LIMIT = 80;

  const $ = (sel) => document.querySelector(sel);
  const el = {
    board: $('#board'), boardFrame: $('#boardFrame'), cells: $('#cells'), pieces: $('#pieces'),
    hints: $('#hints'), fx: $('#fxLayer'), hint: $('#hint'),
    turnPill: $('#turnPill'), turnText: $('#turnText'),
    chipRed: $('#chipRed'), chipBlue: $('#chipBlue'), cntRed: $('#cntRed'), cntBlue: $('#cntBlue'),
    trayRed: $('#trayRed'), trayBlue: $('#trayBlue'),
    ladder: $('#ladder'), ladderLoop: $('#ladderLoop'), rulesLadder: $('#rulesLadder'),
    homeScreen: $('#homeScreen'), rulesScreen: $('#rulesScreen'), endScreen: $('#endScreen'),
    endCard: $('#endCard'), endIcon: $('#endIcon'), endTitle: $('#endTitle'), endDesc: $('#endDesc'), endStats: $('#endStats'),
    soundBtn: $('#soundBtn'), soundIcon: $('#soundIcon'), rulesBtn: $('#rulesBtn'), retryBtn: $('#retryBtn'),
    homeBtn: $('#homeBtn'), fullBtn: $('#fullBtn'),
    listenBtn: $('#listenBtn'), startSolo: $('#startSolo'), startDuo: $('#startDuo'),
    rulesClose: $('#rulesClose'), rulesOk: $('#rulesOk'), againBtn: $('#againBtn'), endHomeBtn: $('#endHomeBtn'),
  };

  /* ============================================================
     RULES ENGINE
     ============================================================ */
  const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
  const isWater = (x, y) => WATER.has(x + ',' + y);
  const trapOwner = (x, y) => TRAP_OWNER[x + ',' + y] || null;
  const isOwnDen = (p, x, y) => x === DEN[p.side].x && y === DEN[p.side].y;

  function pieceAt(st, x, y) {
    for (const p of st.pieces) if (p.alive && p.x === x && p.y === y) return p;
    return null;
  }

  function canCapture(att, def) {
    if (!att || !def || att.side === def.side) return false;
    const owner = trapOwner(def.x, def.y);
    if (owner === att.side) return true;
    const aWater = isWater(att.x, att.y);
    const dWater = isWater(def.x, def.y);
    if (att.type === 'rat' && def.type === 'rat') return true;
    if (att.type === 'rat') {
      if (aWater && !dWater) return false;
      return def.type === 'elephant';
    }
    if (dWater) return false;
    if (att.type === 'elephant' && def.type === 'rat') return false;
    return RANK[att.type] >= RANK[def.type];
  }

  function addMove(st, p, x, y, jump, out) {
    const occ = pieceAt(st, x, y);
    if (!occ) { out.push({ x, y, jump, capture: null }); return; }
    if (canCapture(p, occ)) out.push({ x, y, jump, capture: occ });
  }

  function pseudoMoves(st, p) {
    const moves = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const jumper = p.type === 'lion' || p.type === 'tiger';
    for (const [dx, dy] of dirs) {
      const nx = p.x + dx, ny = p.y + dy;
      if (!inBoard(nx, ny)) continue;
      if (isWater(nx, ny)) {
        if (p.type === 'rat') {
          addMove(st, p, nx, ny, false, moves);
        } else if (jumper && !isWater(p.x, p.y)) {
          let jx = nx, jy = ny, blocked = false;
          while (inBoard(jx, jy) && isWater(jx, jy)) {
            if (pieceAt(st, jx, jy)) { blocked = true; break; }
            jx += dx; jy += dy;
          }
          if (blocked || !inBoard(jx, jy)) continue;
          if (isOwnDen(p, jx, jy)) continue;
          addMove(st, p, jx, jy, true, moves);
        }
        continue;
      }
      if (isOwnDen(p, nx, ny)) continue;
      addMove(st, p, nx, ny, false, moves);
    }
    return moves;
  }

  function legalMovesFor(st, side) {
    const out = [];
    for (const p of st.pieces) {
      if (!p.alive || p.side !== side) continue;
      for (const m of pseudoMoves(st, p)) out.push({ id: p.id, x: m.x, y: m.y, jump: m.jump, capture: m.capture });
    }
    return out;
  }

  function newState(mode) {
    const pieces = [];
    for (const side of ['red', 'blue']) {
      for (const [type, x, y] of SETUP[side]) pieces.push({ id: side + '-' + type, side, type, x, y, alive: true });
    }
    return {
      mode, pieces, turn: 'blue', selected: null, status: 'playing', winner: null, reason: null,
      lastMove: null, captured: { red: [], blue: [] }, plies: 0, noCapture: 0,
      rep: new Map(), aiTimer: null,
    };
  }

  function posKey(st) {
    const arr = st.pieces.filter(p => p.alive).map(p => p.side + '-' + p.type + '-' + p.x + p.y);
    arr.sort();
    return st.turn + '|' + arr.join(',');
  }

  function commitMove(st, move) {
    const p = st.pieces.find(q => q.id === move.id);
    const from = { x: p.x, y: p.y };
    let captured = null;
    const occ = pieceAt(st, move.x, move.y);
    if (occ && occ.side !== p.side) {
      occ.alive = false;
      captured = occ;
      st.captured[occ.side].push(occ.type);
    }
    p.x = move.x;
    p.y = move.y;
    st.selected = null;
    st.plies++;
    st.noCapture = captured ? 0 : st.noCapture + 1;
    st.lastMove = { id: p.id, side: p.side, type: p.type, from, to: { x: p.x, y: p.y }, jump: !!move.jump };

    let result = null;
    const enemy = p.side === 'blue' ? 'red' : 'blue';
    const enemyDen = DEN[enemy];
    if (p.x === enemyDen.x && p.y === enemyDen.y) {
      result = { winner: p.side, reason: 'den' };
    } else if (!st.pieces.some(q => q.alive && q.side === enemy)) {
      result = { winner: p.side, reason: 'noPieces' };
    } else if (legalMovesFor(st, enemy).length === 0) {
      result = { winner: p.side, reason: 'noMoves' };
    }
    if (!result) {
      st.turn = enemy;
      const key = posKey(st);
      st.rep.set(key, (st.rep.get(key) || 0) + 1);
      if (st.rep.get(key) >= 3) result = { winner: 'draw', reason: 'repetition' };
      else if (st.noCapture >= NO_CAPTURE_LIMIT) result = { winner: 'draw', reason: 'noCapture' };
    }
    return { captured, result, mover: p, from };
  }

  /* ============================================================
     AI (computer plays red in solo mode)
     ============================================================ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  let rng = Math.random;
  try {
    const seedParam = new URLSearchParams(location.search).get('seed');
    if (seedParam !== null && seedParam !== '') rng = mulberry32(Number(seedParam) || 1);
  } catch (e) {}

  function clonePieces(st) {
    return st.pieces.map(p => ({ id: p.id, side: p.side, type: p.type, x: p.x, y: p.y, alive: p.alive }));
  }

  function evalState(st) {
    let score = 0;
    for (const p of st.pieces) {
      if (!p.alive) continue;
      const sign = p.side === 'red' ? 1 : -1;
      let v = VAL[p.type];
      if (p.side === 'red') {
        v += p.y * 0.35;
        v -= Math.abs(p.x - 3) * 0.15;
      } else {
        v += (8 - p.y) * 0.35;
        v -= Math.abs(p.x - 3) * 0.15;
      }
      const owner = trapOwner(p.x, p.y);
      if (owner && owner !== p.side) v -= 2.5;
      score += sign * v;
    }
    return score;
  }

  function simMove(st, move) {
    const p = st.pieces.find(q => q.id === move.id);
    const occ = st.pieces.find(q => q.alive && q.x === move.x && q.y === move.y);
    if (occ && occ.side !== p.side) occ.alive = false;
    p.x = move.x;
    p.y = move.y;
    st.turn = p.side === 'red' ? 'blue' : 'red';
    return p;
  }

  function chooseAIMove(st) {
    const moves = legalMovesFor(st, 'red');
    if (!moves.length) return null;
    const scored = [];
    for (const m of moves) {
      if (m.x === DEN.blue.x && m.y === DEN.blue.y) {
        scored.push({ m, score: 100000 + rng() });
        continue;
      }
      const s1 = { pieces: clonePieces(st), turn: 'red' };
      simMove(s1, m);
      if (!s1.pieces.some(p => p.alive && p.side === 'blue')) {
        scored.push({ m, score: 90000 + rng() });
        continue;
      }
      const blueMoves = legalMovesFor(s1, 'blue');
      if (!blueMoves.length) {
        scored.push({ m, score: 80000 + rng() });
        continue;
      }
      let worst = Infinity;
      for (const bm of blueMoves) {
        if (bm.x === DEN.red.x && bm.y === DEN.red.y) { worst = -100000; break; }
        const s2 = { pieces: clonePieces(s1), turn: 'blue' };
        simMove(s2, bm);
        const sc = evalState(s2);
        if (sc < worst) worst = sc;
      }
      scored.push({ m, score: worst + rng() * 0.6 });
    }
    scored.sort((a, b) => b.score - a.score);
    let idx = 0;
    if (scored[0].score < 50000 && scored.length > 1 && rng() < 0.2) {
      const top = Math.min(3, scored.length);
      idx = 1 + Math.floor(rng() * (top - 1));
    }
    return scored[idx].m;
  }

  /* ============================================================
     AUDIO
     ============================================================ */
  const audio = {
    enabled: true,
    current: null,
    _finish: null,
    seqId: 0,
    sayCounter: 0,

    clip(key) {
      return new Promise((resolve) => {
        if (!this.enabled || !key) { resolve(false); return; }
        this._halt();
        const a = new Audio('voice/' + key + '.mp3');
        a.preload = 'auto';
        this.current = a;
        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          a.onended = null; a.onerror = null;
          if (this.current === a) this.current = null;
          if (this._finish === finish) this._finish = null;
          resolve(ok);
        };
        this._finish = finish;
        const timer = setTimeout(() => { try { a.pause(); } catch (e) {} finish(false); }, 8000);
        a.onended = () => finish(true);
        a.onerror = () => finish(false);
        try { a.play().catch(() => finish(false)); } catch (e) { finish(false); }
      });
    },

    _halt() {
      const cur = this.current;
      this.current = null;
      if (cur) {
        cur.onended = null; cur.onerror = null;
        try { cur.pause(); cur.currentTime = 0; } catch (e) {}
      }
      if (this._finish) { const f = this._finish; this._finish = null; f(false); }
    },

    stop() {
      this.seqId++;
      this._halt();
      document.querySelectorAll('.speaking').forEach(n => n.classList.remove('speaking'));
      const lb = document.getElementById('listenBtn');
      if (lb) lb.classList.remove('playing');
    },

    say(key) {
      this.sayCounter++;
      this.stop();
      return this.clip(key);
    },

    async speakSeq(keys, selector) {
      this.stop();
      const my = this.seqId;
      for (const key of keys) {
        if (my !== this.seqId) break;
        const node = document.querySelector(selector + '[data-voice="' + key + '"]');
        if (node) node.classList.add('speaking');
        await this.clip(key);
        if (node) node.classList.remove('speaking');
      }
      document.querySelectorAll('.speaking').forEach(n => n.classList.remove('speaking'));
    },
  };

  let actx = null;
  function sfx(kind) {
    if (!audio.enabled) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime;
      const tone = (freq, start, dur, type = 'sine', vol = 0.15, slideTo = null) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t + start);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + start + dur);
        g.gain.setValueAtTime(0.0001, t + start);
        g.gain.exponentialRampToValueAtTime(vol, t + start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
        o.connect(g).connect(actx.destination);
        o.start(t + start);
        o.stop(t + start + dur + 0.03);
      };
      switch (kind) {
        case 'tap': tone(660, 0, 0.08, 'triangle', 0.12); break;
        case 'select': tone(520, 0, 0.09, 'triangle', 0.14); tone(780, 0.07, 0.1, 'triangle', 0.12); break;
        case 'move': tone(420, 0, 0.11, 'sine', 0.16, 620); break;
        case 'jump': tone(420, 0, 0.16, 'sine', 0.16, 980); tone(980, 0.14, 0.1, 'triangle', 0.1); break;
        case 'capture': tone(700, 0, 0.09, 'square', 0.09); tone(500, 0.08, 0.12, 'square', 0.09, 260); tone(880, 0.2, 0.14, 'triangle', 0.12); break;
        case 'trap': tone(300, 0, 0.2, 'sawtooth', 0.08, 160); break;
        case 'invalid': tone(200, 0, 0.12, 'square', 0.06, 150); tone(180, 0.13, 0.14, 'square', 0.06, 130); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.24, 'triangle', 0.16)); break;
        case 'lose': [440, 392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.26, 'sine', 0.14)); break;
        case 'draw': [440, 440].forEach((f, i) => tone(f, i * 0.22, 0.2, 'triangle', 0.12)); break;
      }
    } catch (e) {}
  }

  function loadSoundPref() {
    try { audio.enabled = localStorage.getItem('forest-sound') !== '0'; } catch (e) { audio.enabled = true; }
  }
  function saveSoundPref() {
    try { localStorage.setItem('forest-sound', audio.enabled ? '1' : '0'); } catch (e) {}
  }
  function updateSoundUI() {
    el.soundIcon.setAttribute('href', audio.enabled ? '#i-sound' : '#i-mute');
    el.soundBtn.classList.toggle('off', !audio.enabled);
    el.soundBtn.setAttribute('aria-label', audio.enabled ? '关闭声音' : '打开声音');
    el.soundBtn.setAttribute('title', audio.enabled ? '关闭声音' : '打开声音');
  }

  /* ============================================================
     STATE
     ============================================================ */
  let S = null;
  let currentMode = 'duo';
  let pieceEls = new Map();
  let endTimer = null;
  let retryArmed = 0;
  let retryTimer = null;
  let aiDelay = 800;

  /* ============================================================
     BOARD / STATIC BUILD
     ============================================================ */
  function buildCells() {
    const frag = document.createDocumentFragment();
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = document.createElement('div');
        d.className = 'cell';
        let kind = 'land';
        if (isWater(x, y)) {
          kind = 'water';
          d.classList.add('water');
        } else if (x === DEN.red.x && y === DEN.red.y) {
          kind = 'den';
          d.classList.add('den', 'den-red');
        } else if (x === DEN.blue.x && y === DEN.blue.y) {
          kind = 'den';
          d.classList.add('den', 'den-blue');
        } else if (trapOwner(x, y)) {
          kind = 'trap';
          d.classList.add('trap', 'trap-' + trapOwner(x, y));
        } else {
          d.classList.add((x + y) % 2 ? 'alt' : 'light');
        }
        d.dataset.x = x;
        d.dataset.y = y;
        d.dataset.kind = kind;
        if (kind === 'den' || kind === 'trap') {
          const svg = document.createElementNS(SVG_NS, 'svg');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('aria-hidden', 'true');
          svg.classList.add('cell-ico');
          const use = document.createElementNS(SVG_NS, 'use');
          use.setAttribute('href', '#i-' + kind);
          svg.appendChild(use);
          d.appendChild(svg);
        }
        frag.appendChild(d);
      }
    }
    el.cells.appendChild(frag);
  }

  function buildLadder() {
    const desc = [...ORDER].reverse();
    el.ladder.innerHTML = '';
    for (const type of desc) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ladder-row';
      b.dataset.type = type;
      b.setAttribute('aria-label', NAMES[type] + '，力量 ' + RANK[type]);
      const r = RANK[type];
      let pips = '';
      for (let i = 1; i <= 8; i++) pips += '<i class="' + (i <= r ? 'on' : '') + '"></i>';
      b.innerHTML = '<span class="l-ico"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-' + type + '"/></svg></span>'
        + '<span class="l-name">' + NAMES[type].slice(1) + '</span>'
        + '<span class="l-pips">' + pips + '</span>';
      el.ladder.appendChild(b);
    }
    el.rulesLadder.innerHTML = '';
    desc.forEach((type, i) => {
      if (i) {
        const gt = document.createElement('span');
        gt.className = 'gt';
        gt.textContent = '»';
        el.rulesLadder.appendChild(gt);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rl';
      b.dataset.type = type;
      b.setAttribute('aria-label', NAMES[type] + '，力量 ' + RANK[type]);
      b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-' + type + '"/></svg>'
        + '<span>' + NAMES[type].slice(1) + '</span><small>' + RANK[type] + '</small>';
      el.rulesLadder.appendChild(b);
    });
  }

  function fitBoard() {
    const f = el.boardFrame;
    const availW = f.clientWidth, availH = f.clientHeight;
    if (!availW || !availH) return;
    const ratio = W / H;
    let w = availW, h = w / ratio;
    if (h > availH) { h = availH; w = h * ratio; }
    w = Math.floor(w);
    h = Math.floor(h);
    el.board.style.width = w + 'px';
    el.board.style.height = h + 'px';
  }

  /* ============================================================
     RENDERING
     ============================================================ */
  function renderPieces(st) {
    for (const p of st.pieces) {
      if (!p.alive) continue;
      let node = pieceEls.get(p.id);
      if (!node) {
        node = document.createElement('div');
        node.className = 'piece';
        node.dataset.id = p.id;
        node.dataset.side = p.side;
        node.dataset.type = p.type;
        const pips = Array.from({ length: RANK[p.type] }, () => '<i></i>').join('');
        node.innerHTML = '<div class="token"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-' + p.type + '"/></svg><span class="pips">' + pips + '</span></div>';
        el.pieces.appendChild(node);
        pieceEls.set(p.id, node);
      }
      node.style.setProperty('--x', p.x);
      node.style.setProperty('--y', p.y);
      node.classList.toggle('selected', st.selected === p.id);
      node.classList.toggle('last', !!(st.lastMove && st.lastMove.id === p.id && st.status === 'playing'));
    }
  }

  function clearHints() { el.hints.innerHTML = ''; }
  function clearFx() { el.fx.innerHTML = ''; }

  function renderHints(st) {
    el.hints.innerHTML = '';
    if (!st || st.status !== 'playing' || !st.selected) return;
    if (st.mode === 'solo' && st.turn === 'red') return;
    const sel = st.pieces.find(q => q.id === st.selected && q.alive);
    if (!sel) return;
    for (const m of pseudoMoves(st, sel)) {
      const d = document.createElement('div');
      d.className = 'hint-dot ' + (m.capture ? 'capture' : 'move');
      d.dataset.x = m.x;
      d.dataset.y = m.y;
      d.style.setProperty('--x', m.x);
      d.style.setProperty('--y', m.y);
      d.setAttribute('aria-label', m.capture ? '吃掉' : '走到这里');
      el.hints.appendChild(d);
    }
  }

  function updateCounts(st) {
    el.cntRed.textContent = st.pieces.filter(p => p.alive && p.side === 'red').length;
    el.cntBlue.textContent = st.pieces.filter(p => p.alive && p.side === 'blue').length;
  }

  function updateTray(st) {
    const fill = (box, arr) => {
      box.innerHTML = '';
      if (!arr.length) {
        box.innerHTML = '<span class="tray-empty">还没有</span>';
        return;
      }
      for (const type of arr) {
        const m = document.createElement('span');
        m.className = 'mini';
        m.dataset.type = type;
        m.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-' + type + '"/></svg>';
        box.appendChild(m);
      }
    };
    fill(el.trayRed, st.captured.red);
    fill(el.trayBlue, st.captured.blue);
  }

  function updateTurnChips(st) {
    const live = st && st.status === 'playing';
    el.chipBlue.classList.toggle('active', !!live && st.turn === 'blue');
    el.chipRed.classList.toggle('active', !!live && st.turn === 'red');
  }

  function updateTurnUI(st) {
    let side = 'none', text = '';
    if (st.status === 'over') {
      if (st.winner === 'draw') {
        side = 'none';
        text = '平局啦';
      } else {
        side = st.winner;
        if (st.mode === 'solo') text = st.winner === 'blue' ? '你赢啦！' : '小电脑赢啦';
        else text = st.winner === 'blue' ? '蓝队赢啦！' : '红队赢啦！';
      }
    } else {
      side = st.turn;
      if (st.mode === 'solo') text = st.turn === 'blue' ? '轮到你啦' : '小电脑在想…';
      else text = st.turn === 'blue' ? '蓝队走' : '红队走';
    }
    el.turnPill.dataset.side = side;
    el.turnText.textContent = text;
    el.turnPill.classList.remove('pulse');
    void el.turnPill.offsetWidth;
    el.turnPill.classList.add('pulse');
    updateTurnChips(st);
  }

  function setHint(text, tone) {
    el.hint.textContent = text;
    el.hint.className = 'hint' + (tone ? ' ' + tone : '');
  }

  function shakeHint() {
    el.hint.classList.remove('shake');
    void el.hint.offsetWidth;
    el.hint.classList.add('shake');
  }

  function spawnPop(text, x, y, cls) {
    const d = document.createElement('div');
    d.className = 'fx-pop ' + (cls || '');
    d.textContent = text;
    d.style.setProperty('--x', x);
    d.style.setProperty('--y', y);
    el.fx.appendChild(d);
    setTimeout(() => d.remove(), 950);
  }

  function flashBad(x, y) {
    const d = document.createElement('div');
    d.className = 'fx-bad';
    d.style.setProperty('--x', x);
    d.style.setProperty('--y', y);
    el.fx.appendChild(d);
    setTimeout(() => d.remove(), 460);
  }

  function defaultHint(st) {
    if (st.mode === 'solo') {
      if (st.turn === 'blue') return { text: '轮到你啦，点一只蓝色的小动物', tone: 'blue' };
      return { text: '小电脑在想…', tone: 'think' };
    }
    if (st.turn === 'blue') return { text: '轮到蓝队啦，点一只蓝色的小动物', tone: 'blue' };
    return { text: '轮到红队啦，点一只红色的小动物', tone: 'red' };
  }

  function refreshSelection(st) {
    renderPieces(st);
    renderHints(st);
    const d = defaultHint(st);
    if (st.selected) {
      const sel = st.pieces.find(q => q.id === st.selected && q.alive);
      const hasCap = sel && pseudoMoves(st, sel).some(m => m.capture);
      setHint(hasCap ? '可以吃掉它！点红色圈圈' : '点绿色圆圈走一步吧', d.tone);
    } else {
      setHint(d.text, d.tone);
    }
    updateTurnChips(st);
  }

  /* ============================================================
     GAME FLOW
     ============================================================ */
  function showIdleBoard() {
    el.pieces.innerHTML = '';
    pieceEls.clear();
    clearHints();
    clearFx();
    const st = newState(currentMode || 'duo');
    renderPieces(st);
    updateCounts(st);
    updateTray(st);
    el.chipBlue.classList.remove('active');
    el.chipRed.classList.remove('active');
    el.turnPill.dataset.side = 'none';
    el.turnText.textContent = '森林斗兽棋';
    setHint('选一个玩法开始吧！', '');
  }

  function startGame(mode) {
    if (S && S.aiTimer) clearTimeout(S.aiTimer);
    clearTimeout(endTimer);
    endTimer = null;
    audio.stop();
    resetRetryConfirm();
    el.homeScreen.classList.remove('show');
    el.rulesScreen.classList.remove('show');
    el.endScreen.classList.remove('show');
    el.pieces.innerHTML = '';
    pieceEls.clear();
    clearHints();
    clearFx();
    const st = newState(mode === 'solo' ? 'solo' : 'duo');
    st.rep.set(posKey(st), 1);
    S = st;
    currentMode = st.mode;
    fitBoard();
    sfx('select');
    startTurn(st);
  }

  function startTurn(st, opts = {}) {
    if (S !== st || st.status !== 'playing') return;
    st.selected = null;
    renderPieces(st);
    clearHints();
    updateCounts(st);
    updateTray(st);
    updateTurnUI(st);
    const turn = st.turn;
    const d = defaultHint(st);
    setHint(d.text, d.tone);
    const isSoloAI = st.mode === 'solo' && turn === 'red';
    let key;
    if (st.mode === 'solo') key = turn === 'red' ? 'turn_ai' : 'turn_blue_solo';
    else key = turn === 'blue' ? 'turn_blue' : 'turn_red';
    if (!opts.silent) {
      const counterAt = audio.sayCounter;
      const speak = () => {
        if (S !== st || st.status !== 'playing' || st.turn !== turn || st.selected) return;
        if (audio.sayCounter !== counterAt) return;
        audio.say(key);
      };
      if (opts.afterVoice) opts.afterVoice.then(() => setTimeout(speak, 150));
      else speak();
    }
    if (isSoloAI) {
      if (st.aiTimer) clearTimeout(st.aiTimer);
      st.aiTimer = setTimeout(() => { st.aiTimer = null; aiMove(st); }, aiDelay);
    }
  }

  function aiMove(st) {
    if (S !== st || st.status !== 'playing' || st.mode !== 'solo' || st.turn !== 'red') return;
    const move = chooseAIMove(st);
    if (!move) {
      finishGame(st, { winner: 'blue', reason: 'noMoves' }, null);
      return;
    }
    executeMove(st, { id: move.id, x: move.x, y: move.y, jump: move.jump }, true);
  }

  function executeMove(st, move, byAI) {
    if (st.aiTimer) { clearTimeout(st.aiTimer); st.aiTimer = null; }
    const beforeTrap = trapOwner(move.x, move.y);
    const info = commitMove(st, move);

    if (info.captured) {
      const cel = pieceEls.get(info.captured.id);
      if (cel) {
        cel.classList.add('dying');
        cel.classList.remove('selected', 'last');
        const deadId = info.captured.id;
        setTimeout(() => {
          cel.remove();
          if (pieceEls.get(deadId) === cel) pieceEls.delete(deadId);
        }, 420);
      }
    }

    let voiceKey = null;
    if (info.captured) {
      voiceKey = 'capture';
      sfx('capture');
      spawnPop('吃掉啦！', move.x, move.y, 'eat');
    } else if (beforeTrap && beforeTrap !== st.lastMove.side) {
      voiceKey = 'trap';
      sfx('trap');
      spawnPop('变弱了…', move.x, move.y, 'trap');
    } else if (move.jump) {
      voiceKey = 'jump';
      sfx('jump');
      spawnPop('嗖～', move.x, move.y, 'jump');
    } else {
      sfx('move');
    }
    const said = voiceKey ? audio.say(voiceKey) : null;

    if (info.result) {
      finishGame(st, info.result, said);
    } else {
      startTurn(st, { afterVoice: said });
    }
  }

  function finishGame(st, result, afterVoice) {
    if (st.aiTimer) { clearTimeout(st.aiTimer); st.aiTimer = null; }
    st.status = 'over';
    st.winner = result.winner;
    st.reason = result.reason;
    st.selected = null;
    renderPieces(st);
    clearHints();
    updateCounts(st);
    updateTray(st);
    updateTurnUI(st);

    const win = result.winner;
    const totalEaten = st.captured.blue.length + st.captured.red.length;
    let title, desc, vkey, sfxKind, cls;
    if (win === 'draw') {
      title = '平局啦';
      desc = result.reason === 'repetition' ? '小动物们转来转去，分不出胜负。' : '小动物们累啦，一起休息一下吧。';
      vkey = 'draw'; sfxKind = 'draw'; cls = 'draw';
    } else if (st.mode === 'solo') {
      if (win === 'blue') {
        title = '你赢啦！'; vkey = 'win_solo'; sfxKind = 'win'; cls = 'blue';
        desc = result.reason === 'den' ? '你的小动物勇敢地冲进了红队的兽穴！'
          : result.reason === 'noPieces' ? '红队的小动物都被你吃光啦！'
          : '红队的小动物都动不了啦！';
      } else {
        title = '小电脑赢啦'; vkey = 'lose_solo'; sfxKind = 'lose'; cls = 'red';
        desc = result.reason === 'den' ? '红队冲进了蓝队的兽穴。没关系，再试一次吧！'
          : result.reason === 'noPieces' ? '蓝队的小动物都被吃光了。没关系，再试一次吧！'
          : '蓝队的小动物动不了啦。没关系，再试一次吧！';
      }
    } else {
      const team = win === 'blue' ? '蓝队' : '红队';
      const other = win === 'blue' ? '红队' : '蓝队';
      title = team + '赢啦！'; vkey = win === 'blue' ? 'win_blue' : 'win_red'; sfxKind = 'win'; cls = win;
      desc = result.reason === 'den' ? team + '的小动物冲进了' + other + '的兽穴！'
        : result.reason === 'noPieces' ? other + '的小动物都被吃光啦！'
        : other + '的小动物都动不了啦！';
    }

    el.endCard.className = 'card end-card ' + cls;
    el.endIcon.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-lion"/></svg>'
      + (win === 'draw' ? '' : '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-crown"/></svg>');
    el.endTitle.textContent = title;
    el.endDesc.textContent = desc;
    el.endStats.innerHTML = '<span>' + (st.mode === 'solo' ? '一个人玩' : '两个人玩') + '</span>'
      + '<span>共走 ' + st.plies + ' 步</span><span>吃掉 ' + totalEaten + ' 只小动物</span>';

    const playEnd = () => {
      if (S !== st || st.status !== 'over') return;
      audio.say(vkey);
    };
    if (afterVoice) {
      const cAt = audio.sayCounter;
      afterVoice.then(() => setTimeout(() => {
        if (S !== st || st.status !== 'over') return;
        if (audio.sayCounter !== cAt) return;
        playEnd();
      }, 180));
    } else {
      playEnd();
    }

    clearTimeout(endTimer);
    endTimer = setTimeout(() => {
      if (S !== st || st.status !== 'over') return;
      if (audio.enabled) sfx(sfxKind);
      el.endScreen.classList.add('show');
    }, 650);
  }

  function invalidTap(x, y, key) {
    sfx('invalid');
    shakeHint();
    flashBad(x, y);
    audio.say(key);
  }

  function onCellClick(x, y) {
    const st = S;
    if (!st || st.status !== 'playing') return;
    if (st.mode === 'solo' && st.turn === 'red') return;
    const p = pieceAt(st, x, y);
    if (st.selected) {
      const sel = st.pieces.find(q => q.id === st.selected && q.alive);
      if (!sel) {
        st.selected = null;
        refreshSelection(st);
        return;
      }
      const target = pseudoMoves(st, sel).find(m => m.x === x && m.y === y);
      if (target) {
        executeMove(st, { id: sel.id, x, y, jump: target.jump }, false);
        return;
      }
      if (p && p.side === st.turn) {
        if (p.id === sel.id) {
          st.selected = null;
          refreshSelection(st);
          sfx('tap');
          return;
        }
        st.selected = p.id;
        refreshSelection(st);
        sfx('select');
        audio.say('select');
        return;
      }
      invalidTap(x, y, 'invalid');
      return;
    }
    if (p) {
      if (p.side !== st.turn) {
        sfx('invalid');
        shakeHint();
        flashBad(x, y);
        audio.say('not_your_piece');
        return;
      }
      st.selected = p.id;
      refreshSelection(st);
      sfx('select');
      audio.say('select');
      return;
    }
    invalidTap(x, y, 'need_select');
  }

  function resetRetryConfirm() {
    retryArmed = 0;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    el.retryBtn.classList.remove('confirm');
    el.retryBtn.setAttribute('aria-label', '重新开始');
    el.retryBtn.setAttribute('title', '重新开始');
  }

  function goHome() {
    if (S && S.aiTimer) clearTimeout(S.aiTimer);
    clearTimeout(endTimer);
    endTimer = null;
    S = null;
    audio.stop();
    resetRetryConfirm();
    el.rulesScreen.classList.remove('show');
    el.endScreen.classList.remove('show');
    el.homeScreen.classList.add('show');
    showIdleBoard();
  }

  /* ============================================================
     EVENTS
     ============================================================ */
  function bindEvents() {
    el.board.addEventListener('click', (e) => {
      if (!S || S.status !== 'playing') return;
      const rect = el.board.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * W);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * H);
      if (!inBoard(x, y)) return;
      onCellClick(x, y);
    });
    el.board.addEventListener('contextmenu', (e) => e.preventDefault());

    el.startSolo.addEventListener('click', () => { sfx('select'); startGame('solo'); });
    el.startDuo.addEventListener('click', () => { sfx('select'); startGame('duo'); });

    el.listenBtn.addEventListener('click', () => {
      if (el.listenBtn.classList.contains('playing')) { audio.stop(); return; }
      sfx('tap');
      const p = audio.speakSeq(['rule_1', 'rule_2', 'rule_3', 'rule_4'], '#homeRules .speakable');
      el.listenBtn.classList.add('playing');
      p.then(() => el.listenBtn.classList.remove('playing'));
    });

    document.querySelectorAll('.speakable').forEach((node) => {
      const play = () => {
        sfx('tap');
        const p = audio.say(node.dataset.voice);
        node.classList.add('speaking');
        p.then(() => node.classList.remove('speaking'));
      };
      node.addEventListener('click', play);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
      });
    });

    const sayAnimal = (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      sfx('tap');
      audio.say('animal_' + b.dataset.type);
    };
    el.ladder.addEventListener('click', sayAnimal);
    el.rulesLadder.addEventListener('click', sayAnimal);
    el.ladderLoop.addEventListener('click', sayAnimal);
    el.ladderLoop.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.ladderLoop.click(); }
    });

    el.soundBtn.addEventListener('click', () => {
      audio.enabled = !audio.enabled;
      if (!audio.enabled) audio.stop();
      else sfx('tap');
      saveSoundPref();
      updateSoundUI();
    });

    el.rulesBtn.addEventListener('click', () => {
      sfx('tap');
      audio.stop();
      el.rulesScreen.classList.add('show');
    });
    const closeRules = () => {
      sfx('tap');
      audio.stop();
      el.rulesScreen.classList.remove('show');
    };
    el.rulesClose.addEventListener('click', closeRules);
    el.rulesOk.addEventListener('click', closeRules);

    el.retryBtn.addEventListener('click', () => {
      if (S && S.status === 'playing') {
        if (retryArmed) { startGame(currentMode); return; }
        retryArmed = 1;
        el.retryBtn.classList.add('confirm');
        el.retryBtn.setAttribute('aria-label', '再点一次确认重新开始');
        el.retryBtn.setAttribute('title', '再点一次确认重新开始');
        sfx('tap');
        setHint('再点一次「重新开始」，就重新玩哦', defaultHint(S).tone);
        retryTimer = setTimeout(() => {
          resetRetryConfirm();
          if (S && S.status === 'playing') refreshSelection(S);
        }, 2600);
        return;
      }
      if (S && S.status === 'over') { startGame(currentMode); return; }
      sfx('tap');
    });

    el.homeBtn.addEventListener('click', () => { sfx('tap'); goHome(); });

    el.fullBtn.addEventListener('click', async () => {
      sfx('tap');
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch (e) {}
    });
    document.addEventListener('fullscreenchange', () => {
      el.fullBtn.setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏');
      el.fullBtn.setAttribute('title', document.fullscreenElement ? '退出全屏' : '全屏');
    });

    el.againBtn.addEventListener('click', () => { sfx('select'); startGame(currentMode); });
    el.endHomeBtn.addEventListener('click', () => { sfx('tap'); goHome(); });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) audio.stop();
    });
  }

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    buildCells();
    buildLadder();
    loadSoundPref();
    updateSoundUI();
    bindEvents();
    showIdleBoard();
    fitBoard();
    if (window.ResizeObserver) new ResizeObserver(() => fitBoard()).observe(el.boardFrame);
    window.addEventListener('resize', fitBoard);
    window.addEventListener('orientationchange', () => setTimeout(fitBoard, 120));
  }

  /* debug / test hooks */
  window.__forest = {
    version: '0.1.0',
    get state() { return S; },
    get mode() { return currentMode; },
    get busy() { return !!(S && S.aiTimer); },
    start: (mode) => startGame(mode === 'solo' ? 'solo' : 'duo'),
    restart: () => { if (S) startGame(currentMode); },
    backHome: goHome,
    clickCell: (x, y) => onCellClick(x, y),
    movesFor: (id) => {
      if (!S) return [];
      const p = S.pieces.find(q => q.id === id && q.alive);
      return p ? pseudoMoves(S, p).map(m => ({ x: m.x, y: m.y, jump: m.jump, capture: m.capture ? m.capture.id : null })) : [];
    },
    legalMoves: () => (S && S.status === 'playing')
      ? legalMovesFor(S, S.turn).map(m => ({ id: m.id, x: m.x, y: m.y, jump: m.jump, capture: m.capture ? m.capture.id : null }))
      : [],
    canCapture: (attId, defId) => {
      if (!S) return false;
      const a = S.pieces.find(q => q.id === attId);
      const d = S.pieces.find(q => q.id === defId);
      return canCapture(a, d);
    },
    chooseAIMove: () => {
      if (!S) return null;
      const m = chooseAIMove(S);
      return m ? { id: m.id, x: m.x, y: m.y, jump: m.jump } : null;
    },
    setAIDelay: (ms) => { aiDelay = Math.max(0, Number(ms) || 0); },
    setSound: (on) => { audio.enabled = !!on; if (!audio.enabled) audio.stop(); updateSoundUI(); },
    setupTest: (pieces, turn = 'blue', mode = 'duo') => {
      if (S && S.aiTimer) clearTimeout(S.aiTimer);
      clearTimeout(endTimer);
      endTimer = null;
      audio.stop();
      resetRetryConfirm();
      el.homeScreen.classList.remove('show');
      el.rulesScreen.classList.remove('show');
      el.endScreen.classList.remove('show');
      el.pieces.innerHTML = '';
      pieceEls.clear();
      clearHints();
      clearFx();
      const st = newState('duo');
      st.mode = mode === 'solo' ? 'solo' : 'duo';
      st.pieces = pieces.map((p, i) => ({ id: p.side + '-' + p.type + '-' + i, side: p.side, type: p.type, x: p.x, y: p.y, alive: true }));
      st.turn = turn === 'red' ? 'red' : 'blue';
      st.rep = new Map([[posKey(st), 1]]);
      S = st;
      currentMode = st.mode;
      startTurn(st, { silent: true });
      return true;
    },
  };

  init();
})();
