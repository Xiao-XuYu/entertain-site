/* 小飞机飞行棋 · 游戏引擎与界面 */
(function () {
  'use strict';

  // ===================== 常量 =====================
  var COLORS = ['red', 'green', 'yellow', 'blue'];
  var NAMES = ['红队', '绿队', '黄队', '蓝队'];
  var SEAT_COLORS = ['#ff5a6e', '#34c77b', '#ffb82e', '#4aa8ff'];
  var TINT = ['#ffe3e7', '#daf6e7', '#fff0cf', '#ddeeff'];

  // 52 格环形跑道 (r,c)，顺时针
  var TRACK = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [5, 6], [4, 6], [3, 6], [2, 6], [1, 6],
    [0, 6], [0, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 9], [6, 10],
    [6, 11], [6, 12], [6, 13], [6, 14], [7, 14], [8, 14], [8, 13], [8, 12], [8, 11], [8, 10],
    [8, 9], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6], [13, 6],
    [12, 6], [11, 6], [10, 6], [9, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0]
  ];
  var START_IDX = [0, 13, 26, 39];
  var LANES = [
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
  ];
  var HANGAR_SLOTS = [
    [[170, 170], [290, 170], [170, 290], [290, 290]],
    [[730, 170], [850, 170], [730, 290], [850, 290]],
    [[730, 730], [850, 730], [730, 850], [850, 850]],
    [[170, 730], [290, 730], [170, 850], [290, 850]]
  ];
  var BASE_RECTS = [
    [62, 62, 336, 336], [602, 62, 336, 336],
    [602, 602, 336, 336], [62, 602, 336, 336]
  ];
  var GOAL_SLOTS = [
    [[444, 484], [444, 516], [461, 491], [461, 509]],
    [[484, 444], [516, 444], [491, 461], [509, 461]],
    [[556, 484], [556, 516], [539, 491], [539, 509]],
    [[484, 556], [516, 556], [491, 539], [509, 539]]
  ];
  var ARROWS = [
    '64,486 64,514 98,500',
    '486,64 514,64 500,98',
    '936,486 936,514 902,500',
    '486,936 514,936 500,902'
  ];
  var PLANE_PATH = 'M0-20c3 0 5 4 5 10v6l14 10v5L5 6v7l6 5v3L0 16l-11 5v-3l6-5v-7l-14 5v-5l14-10v-6c0-6 2-10 5-10z';
  var GOAL = 56;

  var VOICE_KEYS = [
    'home_welcome', 'rule_1', 'rule_2', 'rule_3', 'rule_4',
    'turn_red', 'turn_green', 'turn_yellow', 'turn_blue',
    'roll6', 'takeoff', 'choose_prompt', 'tap_bad', 'tap_dice_first',
    'jump', 'capture', 'home_one', 'no_move', 'extra_roll',
    'win_red', 'win_green', 'win_yellow', 'win_blue',
    'new_game', 'confirm_new', 'resume', 'back_home'
  ];

  var SAVE_KEY = 'fxq_save_v1';
  var SOUND_KEY = 'fxq_sound_v1';
  var ROLE_CYCLE = ['human', 'ai', 'off'];
  var ROLE_LABELS = { human: '我来玩', ai: '小电脑', off: '不参加' };
  var PIPS = {
    0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
  };

  // ===================== 状态 =====================
  var setup = ['human', 'ai', 'ai', 'ai'];
  var state = null;
  var rolling = false;
  var moving = false;
  var epoch = 0;
  var speed = 1;
  var diceQueue = [];
  var muted = false;
  var welcomed = false;

  function absIdx(seat, p) { return (START_IDX[seat] + p) % 52; }
  function absCell(seat, p) { return TRACK[absIdx(seat, p)]; }
  function cellXY(r, c) { return [80 + c * 60, 80 + r * 60]; }
  function currentSeat() { return state ? state.order[state.turnIdx] : 0; }
  function roleOf(seat) { return state ? state.setup[seat] : setup[seat]; }

  // ===================== 规则引擎 =====================
  // planes[seat][i]：-1 停机坪，0..50 跑道，51..55 回家通道，56 到家
  function computeMove(planes, seat, idx, die) {
    if (!planes || !Number.isInteger(die) || die < 1 || die > 6) return null;
    var from = planes[seat][idx];
    if (from === GOAL) return null;
    var to, jump = false;
    if (from === -1) {
      if (die !== 6) return null;
      to = 0;
    } else {
      to = from + die >= GOAL ? GOAL : from + die;
      if (to <= 50 && to % 4 === 0 && to + 4 <= 50) {
        to += 4;
        jump = true;
      }
    }
    var capture = [];
    if (to <= 50) {
      var target = absIdx(seat, to);
      for (var s = 0; s < 4; s++) {
        if (s === seat) continue;
        for (var j = 0; j < 4; j++) {
          var p = planes[s][j];
          if (p >= 0 && p <= 50 && absIdx(s, p) === target) capture.push({ seat: s, plane: j });
        }
      }
    }
    return { idx: idx, from: from, to: to, jump: jump, home: to === GOAL, capture: capture, die: die };
  }

  function legalFor(planes, seat, die) {
    var moves = {};
    var legal = [];
    for (var i = 0; i < 4; i++) {
      var m = computeMove(planes, seat, i, die);
      if (m) { moves[i] = m; legal.push(i); }
    }
    return { legal: legal, moves: moves };
  }

  function pickAIMove() {
    if (!state) return null;
    var best = null;
    var bestScore = -Infinity;
    for (var k = 0; k < state.legal.length; k++) {
      var idx = state.legal[k];
      var m = state.moves[idx];
      var s = 0;
      if (m.capture.length) s += 1000 + m.capture.length * 50 + Math.max(0, m.to);
      if (m.home) s += 800;
      if (m.jump) s += 400;
      if (m.from === -1) s += 500;
      if (!m.home) s += Math.max(0, m.to) * 2;
      if (s > bestScore) { bestScore = s; best = idx; }
    }
    return best;
  }

  // ===================== DOM =====================
  var $ = function (id) { return document.getElementById(id); };
  var homeScreen, gameScreen, seatRow, setupHint, btnStart, btnResume, btnRulesHome, btnSoundHome;
  var btnHome, btnRules, btnRestart, btnSound, btnFull, dice, dicePips, bubble, turnChip, turnText, playersEl;
  var modalRules, modalWin, modalConfirm, confettiEl, winBadge, winTitle, winSub, confirmText;
  var board, planeEls = [], baseEls = [], pipEls = [];

  // ===================== 音频 =====================
  var voiceCache = {};
  var currentAudio = null;
  var speakToken = 0;
  var lastVoice = null;
  var voiceLog = [];
  var actx = null;

  function logVoice(key) {
    lastVoice = key;
    voiceLog.push(key);
    if (voiceLog.length > 120) voiceLog.splice(0, voiceLog.length - 120);
  }

  function getAudio(key) {
    if (!voiceCache[key]) {
      var a = new Audio('voice/' + key + '.mp3');
      a.preload = 'auto';
      voiceCache[key] = a;
    }
    return voiceCache[key];
  }

  function stopVoice() {
    speakToken++;
    if (currentAudio) {
      var a = currentAudio;
      currentAudio = null;
      try { a.onended = null; a.onerror = null; a.pause(); a.currentTime = 0; } catch (e) { /* ignore */ }
    }
  }

  // 顺序播放一串语音；新一轮会打断上一轮
  function speakSeq(keys) {
    if (!Array.isArray(keys)) keys = [keys];
    stopVoice();
    var token = speakToken;
    if (muted || !keys.length) {
      for (var m = 0; m < keys.length; m++) if (VOICE_KEYS.indexOf(keys[m]) >= 0) logVoice(keys[m]);
      return;
    }
    var i = 0;
    function next() {
      if (token !== speakToken) return;
      if (i >= keys.length) return;
      var key = keys[i++];
      if (VOICE_KEYS.indexOf(key) < 0) { next(); return; }
      logVoice(key);
      var a = getAudio(key);
      var finished = false;
      function done() {
        if (finished) return;
        finished = true;
        a.onended = null;
        a.onerror = null;
        if (currentAudio === a) currentAudio = null;
        next();
      }
      currentAudio = a;
      a.onended = done;
      a.onerror = done;
      try {
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(done);
      } catch (e) { done(); }
    }
    next();
  }
  function speak(key) { speakSeq([key]); }

  function ac() {
    if (muted) return null;
    try {
      if (!actx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        actx = new Ctx();
      }
      if (actx.state === 'suspended') actx.resume().catch(function () {});
      return actx;
    } catch (e) { return null; }
  }

  function tone(freq, dur, type, when, vol, slideTo) {
    var c = ac();
    if (!c) return;
    try {
      var t0 = c.currentTime + (when || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (e) { /* ignore */ }
  }

  function sfx(name) {
    if (muted) return;
    try {
      switch (name) {
        case 'tap': tone(620, 0.07, 'triangle', 0, 0.07, 880); break;
        case 'roll':
          for (var i = 0; i < 4; i++) tone(420 + i * 70, 0.05, 'square', i * 0.09, 0.035);
          break;
        case 'move': tone(520, 0.16, 'sine', 0, 0.07, 760); break;
        case 'takeoff':
          tone(440, 0.18, 'sine', 0, 0.08, 880);
          tone(660, 0.18, 'sine', 0.1, 0.07, 1100);
          break;
        case 'jump':
          [523, 659, 784, 1047].forEach(function (f, k) { tone(f, 0.11, 'triangle', k * 0.07, 0.08); });
          break;
        case 'capture': tone(260, 0.28, 'sawtooth', 0, 0.07, 110); break;
        case 'home':
          [523, 659, 784].forEach(function (f, k) { tone(f, 0.2, 'sine', k * 0.09, 0.08); });
          break;
        case 'win':
          [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, k) { tone(f, 0.22, 'triangle', k * 0.11, 0.09); });
          break;
        case 'six': tone(880, 0.12, 'triangle', 0, 0.08, 1175); break;
        case 'bad': tone(220, 0.12, 'square', 0, 0.045, 160); break;
      }
    } catch (e) { /* ignore */ }
  }

  function applySoundUI() {
    var t = muted ? '声音：关' : '声音：开';
    if (btnSound) btnSound.textContent = t;
    if (btnSoundHome) btnSoundHome.textContent = t;
  }

  function setSound(on) {
    muted = !on;
    try { localStorage.setItem(SOUND_KEY, muted ? '0' : '1'); } catch (e) { /* ignore */ }
    if (muted) stopVoice(); else sfx('tap');
    applySoundUI();
  }

  // ===================== 计时 =====================
  function wait(ms) {
    return new Promise(function (res) { setTimeout(res, Math.max(0, ms / speed)); });
  }
  function later(ms, fn) {
    var e = epoch;
    setTimeout(function () {
      if (e !== epoch) return;
      fn();
    }, Math.max(0, ms / speed));
  }

  // ===================== 存档 =====================
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  function saveState() {
    if (!state || !state.playing) return;
    if (state.phase !== 'roll' && state.phase !== 'move') return;
    var snap = {
      v: 1,
      setup: state.setup.slice(),
      turnIdx: state.turnIdx,
      phase: state.phase,
      die: state.phase === 'move' ? state.die : 0,
      planes: state.planes.map(function (a) { return a.slice(); })
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); } catch (e) { /* ignore */ }
  }

  function loadSave() {
    var raw;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
    if (!raw) return null;
    var s;
    try { s = JSON.parse(raw); } catch (e) { return null; }
    if (!s || s.v !== 1) return null;
    if (!Array.isArray(s.setup) || s.setup.length !== 4) return null;
    if (!s.setup.every(function (r) { return r === 'human' || r === 'ai' || r === 'off'; })) return null;
    var order = [0, 1, 2, 3].filter(function (i) { return s.setup[i] !== 'off'; });
    if (!order.length || !order.some(function (i) { return s.setup[i] === 'human'; })) return null;
    if (!Array.isArray(s.planes) || s.planes.length !== 4) return null;
    if (!s.planes.every(function (a) {
      return Array.isArray(a) && a.length === 4 && a.every(function (p) { return Number.isInteger(p) && p >= -1 && p <= GOAL; });
    })) return null;
    if (!Number.isInteger(s.turnIdx) || s.turnIdx < 0 || s.turnIdx >= order.length) return null;
    if (order.some(function (seat) { return s.planes[seat].every(function (p) { return p === GOAL; }); })) return null;
    var phase = s.phase === 'move' ? 'move' : 'roll';
    var die = phase === 'move' ? s.die : 0;
    if (phase === 'move' && !(die >= 1 && die <= 6)) { phase = 'roll'; die = 0; }
    var planes = s.planes.map(function (a) { return a.slice(); });
    var legal = [];
    var moves = {};
    if (phase === 'move') {
      var seat = order[s.turnIdx];
      for (var i = 0; i < 4; i++) {
        var m = computeMove(planes, seat, i, die);
        if (m) { moves[i] = m; legal.push(i); }
      }
      if (!legal.length) { phase = 'roll'; die = 0; moves = {}; }
    }
    return {
      setup: s.setup.slice(), order: order, turnIdx: s.turnIdx,
      phase: phase, die: die, planes: planes, legal: legal, moves: moves
    };
  }

  // ===================== 棋盘绘制 =====================
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function buildBoard() {
    board.innerHTML = '';
    planeEls = [];
    baseEls = [];
    svgEl('rect', { x: 14, y: 14, width: 972, height: 972, rx: 44, fill: '#bfe4ff' }, board);
    var r, c, s;
    for (r = 0; r < 15; r++) {
      for (c = 0; c < 15; c++) {
        svgEl('rect', {
          x: 52 + c * 60, y: 52 + r * 60, width: 56, height: 56, rx: 11,
          fill: (r + c) % 2 ? '#f3fbff' : '#ffffff', stroke: '#cfe6f7', 'stroke-width': 1.5
        }, board);
      }
    }
    for (s = 0; s < 4; s++) {
      var br = BASE_RECTS[s];
      var g = svgEl('g', { 'class': 'base', 'data-seat': s }, board);
      svgEl('rect', { x: br[0], y: br[1], width: br[2], height: br[3], rx: 44, fill: TINT[s], stroke: SEAT_COLORS[s], 'stroke-width': 7 }, g);
      svgEl('rect', { x: br[0] + 30, y: br[1] + 30, width: br[2] - 60, height: br[3] - 60, rx: 30, fill: '#ffffff', 'fill-opacity': 0.9 }, g);
      for (var h = 0; h < 4; h++) {
        svgEl('circle', {
          cx: HANGAR_SLOTS[s][h][0], cy: HANGAR_SLOTS[s][h][1], r: 38, fill: TINT[s],
          stroke: SEAT_COLORS[s], 'stroke-width': 4, 'stroke-dasharray': '12 9', 'stroke-linecap': 'round'
        }, g);
      }
      baseEls.push(g);
    }
    TRACK.forEach(function (rc, idx) {
      var xy = cellXY(rc[0], rc[1]);
      svgEl('rect', { x: xy[0] - 27, y: xy[1] - 27, width: 54, height: 54, rx: 13, fill: SEAT_COLORS[idx % 4], stroke: '#ffffff', 'stroke-width': 3 }, board);
    });
    for (s = 0; s < 4; s++) {
      for (var l = 0; l < LANES[s].length; l++) {
        var lxy = cellXY(LANES[s][l][0], LANES[s][l][1]);
        svgEl('rect', { x: lxy[0] - 27, y: lxy[1] - 27, width: 54, height: 54, rx: 13, fill: TINT[s], stroke: SEAT_COLORS[s], 'stroke-width': 4 }, board);
      }
    }
    var cg = svgEl('g', {}, board);
    svgEl('rect', { x: 410, y: 410, width: 180, height: 180, rx: 30, fill: '#ffffff' }, cg);
    svgEl('polygon', { points: '410,410 410,590 500,500', fill: SEAT_COLORS[0], stroke: '#ffffff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, cg);
    svgEl('polygon', { points: '410,410 590,410 500,500', fill: SEAT_COLORS[1], stroke: '#ffffff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, cg);
    svgEl('polygon', { points: '590,410 590,590 500,500', fill: SEAT_COLORS[2], stroke: '#ffffff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, cg);
    svgEl('polygon', { points: '410,590 590,590 500,500', fill: SEAT_COLORS[3], stroke: '#ffffff', 'stroke-width': 3, 'stroke-linejoin': 'round' }, cg);
    svgEl('circle', { cx: 500, cy: 500, r: 36, fill: '#ffffff', stroke: '#ffd23f', 'stroke-width': 6 }, cg);
    svgEl('polygon', { points: '500,480 505.3,492.7 519,493.8 508.6,502.8 511.8,516.2 500,509 488.2,516.2 491.4,502.8 481,493.8 494.7,492.7', fill: '#ffd23f' }, cg);
    for (s = 0; s < 4; s++) {
      for (var gs = 0; gs < 4; gs++) {
        svgEl('circle', { cx: GOAL_SLOTS[s][gs][0], cy: GOAL_SLOTS[s][gs][1], r: 19, fill: '#ffffff', stroke: SEAT_COLORS[s], 'stroke-width': 4 }, board);
      }
    }
    for (s = 0; s < 4; s++) {
      svgEl('polygon', { points: ARROWS[s], fill: SEAT_COLORS[s], stroke: '#ffffff', 'stroke-width': 4, 'stroke-linejoin': 'round' }, board);
    }
    var layer = svgEl('g', { 'class': 'planes' }, board);
    for (s = 0; s < 4; s++) {
      planeEls.push([]);
      for (var i = 0; i < 4; i++) {
        var pg = svgEl('g', { 'class': 'plane', 'data-seat': s, 'data-idx': i }, layer);
        svgEl('circle', { 'class': 'hit', r: 34, fill: 'none', 'pointer-events': 'all' }, pg);
        svgEl('circle', { 'class': 'halo-bg', r: 26, fill: '#ffffff', 'fill-opacity': 0.88 }, pg);
        svgEl('circle', { 'class': 'halo', r: 26, fill: 'none', stroke: '#ffd23f', 'stroke-width': 5 }, pg);
        var body = svgEl('g', { 'class': 'plane-body' }, pg);
        svgEl('path', { d: PLANE_PATH, fill: SEAT_COLORS[s], stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, body);
        svgEl('circle', { cx: -3, cy: -7, r: 1.9, fill: '#ffffff', 'fill-opacity': 0.9 }, body);
        svgEl('circle', { cx: 3, cy: -7, r: 1.9, fill: '#ffffff', 'fill-opacity': 0.9 }, body);
        planeEls[s].push(pg);
      }
    }
    var empty = [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
    layoutPlanes(empty, {});
  }

  function layoutPlanes(planes, legalSet) {
    var groups = {};
    function place(it, dx, dy, mul) {
      var el = planeEls[it.seat][it.idx];
      if (!el) return;
      el.style.transform = 'translate(' + (it.x + dx) + 'px,' + (it.y + dy) + 'px) scale(' + (it.sc * mul).toFixed(3) + ')';
      el.classList.toggle('legal', !!legalSet[it.seat + ':' + it.idx]);
    }
    for (var seat = 0; seat < 4; seat++) {
      for (var idx = 0; idx < 4; idx++) {
        var p = planes[seat][idx];
        var it = { seat: seat, idx: idx, x: 0, y: 0, sc: 1 };
        var key = null;
        if (p === -1) {
          it.x = HANGAR_SLOTS[seat][idx][0];
          it.y = HANGAR_SLOTS[seat][idx][1];
        } else if (p === GOAL) {
          it.x = GOAL_SLOTS[seat][idx][0];
          it.y = GOAL_SLOTS[seat][idx][1];
          it.sc = 0.66;
        } else {
          var rc = p <= 50 ? absCell(seat, p) : LANES[seat][p - 51];
          it.x = 80 + rc[1] * 60;
          it.y = 80 + rc[0] * 60;
          it.sc = 0.94;
          key = seat + ':' + p;
        }
        if (key === null) place(it, 0, 0, 1);
        else {
          if (!groups[key]) groups[key] = [];
          groups[key].push(it);
        }
      }
    }
    for (var gk in groups) {
      var arr = groups[gk];
      var n = arr.length;
      var offs;
      if (n === 1) offs = [[0, 0, 1]];
      else if (n === 2) offs = [[-12, 0, 0.86], [12, 0, 0.86]];
      else if (n === 3) offs = [[-13, -8, 0.78], [13, -8, 0.78], [0, 12, 0.78]];
      else offs = [[-13, -13, 0.74], [13, -13, 0.74], [-13, 13, 0.74], [13, 13, 0.74]];
      for (var k = 0; k < n; k++) {
        var o = offs[Math.min(k, offs.length - 1)];
        place(arr[k], o[0], o[1], o[2]);
      }
    }
  }

  // ===================== 渲染 =====================
  function setDiceFace(n) {
    dice.dataset.face = String(n);
    var on = PIPS[n] || [];
    for (var i = 0; i < pipEls.length; i++) pipEls[i].classList.toggle('on', on.indexOf(i) >= 0);
  }

  function renderDice(seat) {
    dice.dataset.seat = String(seat);
    dice.classList.remove('idle', 'waiting', 'enabled', 'rolling');
    if (rolling) { dice.classList.add('rolling'); return; }
    if (!state) return;
    if (state.phase === 'roll') {
      if (roleOf(seat) === 'human') { dice.classList.add('idle', 'enabled'); setDiceFace(5); }
      else { dice.classList.add('waiting'); setDiceFace(0); }
    } else if (state.phase === 'wait') {
      dice.classList.add('waiting');
      setDiceFace(0);
    } else if (state.phase === 'anim') {
      setDiceFace(state.die);
    } else {
      setDiceFace(state.die);
    }
  }

  function renderPlayers(seat) {
    var html = '';
    state.order.forEach(function (s) {
      var isCur = s === seat && state.playing;
      var home = state.planes[s].filter(function (p) { return p === GOAL; }).length;
      html += '<div class="p-card' + (isCur ? ' current' : '') + '" data-seat="' + s + '" style="--c:' + SEAT_COLORS[s] + '">' +
        '<span class="p-dot"></span>' +
        '<span class="p-name">' + NAMES[s] + '</span>' +
        '<span class="p-role">' + (state.setup[s] === 'ai' ? '小电脑' : '小朋友') + '</span>' +
        '<span class="p-prog">到家 ' + home + '/4</span>' +
        '</div>';
    });
    playersEl.innerHTML = html;
  }

  function renderTurn(seat) {
    turnChip.style.setProperty('--chip', SEAT_COLORS[seat]);
    turnText.textContent = NAMES[seat] + ' · ' + (state.setup[seat] === 'ai' ? '小电脑' : '你的回合');
  }

  function render() {
    if (!state) return;
    var seat = currentSeat();
    for (var s = 0; s < 4; s++) {
      if (baseEls[s]) baseEls[s].classList.toggle('off', state.order.indexOf(s) < 0);
    }
    renderTurn(seat);
    renderPlayers(seat);
    renderDice(seat);
    var legalSet = {};
    if (state.phase === 'move') {
      for (var i = 0; i < state.legal.length; i++) legalSet[seat + ':' + state.legal[i]] = true;
    }
    layoutPlanes(state.planes, legalSet);
  }

  function say(text) {
    bubble.textContent = text;
    bubble.classList.remove('pop');
    void bubble.offsetWidth;
    bubble.classList.add('pop');
  }

  function popPlane(seat, idx) {
    var el = planeEls[seat] && planeEls[seat][idx];
    if (!el) return;
    el.classList.remove('pop');
    void el.getBoundingClientRect();
    el.classList.add('pop');
    setTimeout(function () { el.classList.remove('pop'); }, 450 / Math.min(speed, 1) + 60);
  }

  function shakePlane(seat, idx) {
    var el = planeEls[seat] && planeEls[seat][idx];
    if (!el) return;
    el.classList.remove('shake');
    void el.getBoundingClientRect();
    el.classList.add('shake');
    setTimeout(function () { el.classList.remove('shake'); }, 480);
  }

  function shakeDice() {
    dice.classList.remove('shake');
    void dice.offsetWidth;
    dice.classList.add('shake');
    setTimeout(function () { dice.classList.remove('shake'); }, 480);
  }

  // ===================== 首页 =====================
  function isValidSetup(cfg) {
    var act = cfg.filter(function (r) { return r !== 'off'; });
    return act.length >= 1 && act.some(function (r) { return r === 'human'; });
  }

  function hintText() {
    var humans = [];
    for (var i = 0; i < 4; i++) if (setup[i] === 'human') humans.push(NAMES[i]);
    var ai = setup.filter(function (r) { return r === 'ai'; }).length;
    var t = humans.join('、') + (humans.length > 1 ? ' 一起玩' : ' 自己玩');
    if (ai) t += ' · ' + ai + ' 个小电脑陪玩';
    return t;
  }

  function renderHome() {
    var html = '';
    for (var s = 0; s < 4; s++) {
      var role = setup[s];
      html += '<button type="button" class="seat-card" data-seat="' + s + '" data-role="' + role + '" style="--c:' + SEAT_COLORS[s] + '" aria-label="' + NAMES[s] + '：' + ROLE_LABELS[role] + '">' +
        '<svg class="s-plane" viewBox="-24 -24 48 48" aria-hidden="true"><path d="' + PLANE_PATH + '" fill="' + SEAT_COLORS[s] + '" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>' +
        '<span class="s-name">' + NAMES[s] + '</span>' +
        '<span class="s-role">' + ROLE_LABELS[role] + '</span>' +
        '</button>';
    }
    seatRow.innerHTML = html;
    setupHint.textContent = hintText();
    btnResume.hidden = !loadSave();
  }

  function cycleSeat(s) {
    var cur = ROLE_CYCLE.indexOf(setup[s]);
    for (var k = 1; k <= 3; k++) {
      var next = ROLE_CYCLE[(cur + k) % 3];
      if (next === setup[s]) continue;
      var cand = setup.slice();
      cand[s] = next;
      if (isValidSetup(cand)) { setup = cand; break; }
    }
    sfx('tap');
    renderHome();
  }

  // ===================== 回合流程 =====================
  function showScreen(which) {
    if (which === 'game') {
      homeScreen.classList.add('hidden');
      gameScreen.classList.remove('hidden');
    } else {
      gameScreen.classList.add('hidden');
      homeScreen.classList.remove('hidden');
    }
  }

  function scheduleAI(delay) {
    later(delay, function () {
      if (!state || !state.playing) return;
      if (!modalRules.classList.contains('hidden')) { scheduleAI(300); return; }
      if (state.phase === 'roll' && roleOf(currentSeat()) === 'ai') doRoll();
    });
  }

  function sayTurn() {
    var seat = currentSeat();
    if (roleOf(seat) === 'ai') {
      say('轮到' + NAMES[seat] + '的小电脑啦，它正在想…');
      scheduleAI(800);
    } else {
      say('轮到' + NAMES[seat] + '啦，点一下大骰子吧！');
    }
  }

  function startGame(cfg, opts) {
    epoch++;
    rolling = false;
    moving = false;
    stopVoice();
    var c = (cfg || setup).slice();
    if (!isValidSetup(c)) c = ['human', 'ai', 'ai', 'ai'];
    setup = c.slice();
    var order = [0, 1, 2, 3].filter(function (i) { return c[i] !== 'off'; });
    state = {
      version: 1,
      setup: c,
      order: order,
      turnIdx: 0,
      phase: 'roll',
      die: 0,
      planes: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]],
      legal: [],
      moves: {},
      winner: null,
      playing: true
    };
    closeAllModals();
    showScreen('game');
    render();
    saveState();
    var seat = currentSeat();
    say('新的一局开始啦！轮到' + NAMES[seat] + '咯。');
    speakSeq(['new_game', 'turn_' + COLORS[seat]]);
    if (roleOf(seat) === 'ai') scheduleAI(900);
    return state;
  }

  function resumeGame() {
    var snap = loadSave();
    if (!snap) { renderHome(); return null; }
    epoch++;
    rolling = false;
    moving = false;
    stopVoice();
    setup = snap.setup.slice();
    state = {
      version: 1,
      setup: snap.setup,
      order: snap.order,
      turnIdx: snap.turnIdx,
      phase: snap.phase,
      die: snap.die,
      planes: snap.planes,
      legal: snap.legal,
      moves: snap.moves,
      winner: null,
      playing: true
    };
    closeAllModals();
    showScreen('game');
    render();
    saveState();
    var seat = currentSeat();
    if (state.phase === 'move') {
      if (roleOf(seat) === 'ai') {
        say(NAMES[seat] + '的小电脑正在想…');
        speakSeq(['resume', 'turn_' + COLORS[seat]]);
        scheduleAI(900);
      } else {
        say('继续上次的游戏，点一架一闪一闪的小飞机吧！');
        speakSeq(['resume']);
        if (state.legal.length === 1) {
          later(900, function () {
            if (state && state.phase === 'move' && state.legal.length === 1) doMove(state.legal[0]);
          });
        }
      }
    } else {
      say('继续上次的游戏，我们接着飞吧！轮到' + NAMES[seat] + '咯。');
      speakSeq(['resume', 'turn_' + COLORS[seat]]);
      if (roleOf(seat) === 'ai') scheduleAI(900);
    }
    return state;
  }

  function nextTurn() {
    if (!state || !state.playing) return;
    state.turnIdx = (state.turnIdx + 1) % state.order.length;
    state.phase = 'roll';
    state.die = 0;
    state.legal = [];
    state.moves = {};
    render();
    saveState();
    var seat = currentSeat();
    speak('turn_' + COLORS[seat]);
    sayTurn();
  }

  function goHome() {
    epoch++;
    rolling = false;
    moving = false;
    stopVoice();
    if (state) setup = state.setup.slice();
    closeAllModals();
    state = null;
    showScreen('home');
    renderHome();
    sfx('tap');
    speak('back_home');
  }

  async function doRoll(forced) {
    if (!state || !state.playing || state.phase !== 'roll' || rolling) return false;
    var e = epoch;
    var seat = currentSeat();
    rolling = true;
    var die;
    if (typeof forced === 'number' && forced >= 1 && forced <= 6) die = forced;
    else if (diceQueue.length) die = diceQueue.shift();
    else die = 1 + Math.floor(Math.random() * 6);
    dice.classList.remove('idle', 'waiting', 'enabled', 'rolling');
    dice.classList.add('rolling');
    dice.dataset.seat = String(seat);
    sfx('roll');
    var tick = setInterval(function () {
      if (e !== epoch) { clearInterval(tick); return; }
      setDiceFace(1 + Math.floor(Math.random() * 6));
    }, 70);
    await wait(560);
    clearInterval(tick);
    if (e !== epoch) return false;
    dice.classList.remove('rolling');
    state.die = die;
    var res = legalFor(state.planes, seat, die);
    state.legal = res.legal;
    state.moves = res.moves;
    rolling = false;
    if (!state.legal.length) {
      state.phase = 'wait';
      render();
      say('这次没有小飞机能动，换下一位小飞行员咯。');
      sfx('bad');
      if (die === 6) speakSeq(['roll6', 'no_move']); else speak('no_move');
      await wait(1200);
      if (e !== epoch) return false;
      nextTurn();
      return true;
    }
    state.phase = 'move';
    render();
    saveState();
    sfx(die === 6 ? 'six' : 'tap');
    var multiple = state.legal.length > 1;
    var canTakeoff = state.legal.some(function (i) { return state.moves[i].from === -1; });
    if (die === 6) {
      if (multiple) {
        say(canTakeoff ? '掷到六啦！点一架一闪一闪的小飞机，让它起飞吧。' : '掷到六啦！点一架一闪一闪的小飞机吧。');
        speakSeq(['roll6', 'choose_prompt']);
      } else {
        say('掷到六啦！');
        speak('roll6');
      }
    } else if (multiple) {
      say('掷出 ' + die + ' 点！点一架一闪一闪的小飞机吧。');
      speak('choose_prompt');
    } else {
      say('掷出 ' + die + ' 点！小飞机出发咯。');
    }
    if (roleOf(seat) === 'ai' || !multiple) {
      var delay = roleOf(seat) === 'ai' ? 700 : 620;
      later(delay, function () {
        if (!state || state.phase !== 'move' || currentSeat() !== seat) return;
        if (!modalRules.classList.contains('hidden')) {
          later(300, function () {
            if (state && state.phase === 'move' && currentSeat() === seat) doMove(pickAIMove());
          });
          return;
        }
        doMove(pickAIMove());
      });
    }
    return true;
  }

  async function doMove(idx) {
    if (!state || !state.playing || state.phase !== 'move' || moving) return false;
    var seat = currentSeat();
    idx = Number(idx);
    if (!Number.isInteger(idx) || state.legal.indexOf(idx) < 0) return false;
    var e = epoch;
    moving = true;
    var res = state.moves[idx];
    var die = state.die;
    state.planes[seat][idx] = res.to;
    for (var c = 0; c < res.capture.length; c++) {
      state.planes[res.capture[c].seat][res.capture[c].plane] = -1;
    }
    state.legal = [];
    state.moves = {};
    var won = state.planes[seat].every(function (p) { return p === GOAL; });
    if (won) {
      state.phase = 'over';
      state.winner = seat;
      state.playing = false;
    } else {
      state.phase = 'anim';
    }
    render();
    popPlane(seat, idx);
    for (var j = 0; j < res.capture.length; j++) shakePlane(res.capture[j].seat, res.capture[j].plane);
    var text;
    var keys = [];
    if (won) {
      text = NAMES[seat] + '的四架小飞机都到家啦！';
      keys.push('win_' + COLORS[seat]);
      sfx('win');
    } else {
      if (res.capture.length) {
        keys.push('capture');
        text = '撞到啦！那架小飞机回停机坪休息。';
        sfx('capture');
      } else if (res.jump) {
        keys.push('jump');
        text = '飞到同颜色的格子，向前跳 4 格！';
        sfx('jump');
      } else if (res.home) {
        keys.push('home_one');
        text = '一架小飞机安全到家啦！';
        sfx('home');
      } else if (res.from === -1) {
        keys.push('takeoff');
        text = '起飞啦！';
        sfx('takeoff');
      } else {
        text = '小飞机往前飞了 ' + die + ' 格！';
        sfx('move');
      }
      if (die === 6) {
        keys.push('extra_roll');
        text += ' 再掷一次吧！';
      }
    }
    say(text);
    if (keys.length) speakSeq(keys);
    if (won) clearSave();
    await wait(640);
    if (e !== epoch) return false;
    moving = false;
    if (won) {
      await wait(450);
      if (e !== epoch) return false;
      showWin(seat);
      return true;
    }
    if (die === 6) {
      if (state && state.playing) {
        state.phase = 'roll';
        state.die = 0;
        state.legal = [];
        state.moves = {};
        render();
        saveState();
        if (roleOf(seat) === 'ai') scheduleAI(850);
      }
      return true;
    }
    nextTurn();
    return true;
  }

  // ===================== 互动 =====================
  function onDiceTap() {
    if (!state || !state.playing) return;
    if (state.phase !== 'roll' || rolling) {
      if (state.phase === 'move') say('先点一架一闪一闪的小飞机哦。');
      return;
    }
    var seat = currentSeat();
    if (roleOf(seat) !== 'human') return;
    doRoll();
  }

  function onPlaneTap(seat, idx) {
    if (!state || !state.playing) return;
    if (state.phase === 'roll') {
      sfx('bad');
      shakeDice();
      say('先点一下大骰子哦。');
      speak('tap_dice_first');
      return;
    }
    if (state.phase !== 'move') return;
    var cur = currentSeat();
    if (seat !== cur || state.legal.indexOf(idx) < 0) {
      sfx('bad');
      shakePlane(seat, idx);
      if (seat === cur && roleOf(cur) === 'human') say('这架小飞机现在动不了，点一闪一闪的那一架吧。');
      else say('现在轮到' + NAMES[cur] + '哦。');
      speak('tap_bad');
      return;
    }
    if (roleOf(cur) !== 'human') return;
    sfx('tap');
    doMove(idx);
  }

  // ===================== 弹窗 =====================
  function showModal(el) { el.classList.remove('hidden'); }
  function hideModal(el) { el.classList.add('hidden'); }

  function closeAllModals() {
    stopVoice();
    [modalRules, modalWin, modalConfirm].forEach(function (m) { if (m) m.classList.add('hidden'); });
    var rows = modalRules ? modalRules.querySelectorAll('.rule-row.speaking') : [];
    for (var i = 0; i < rows.length; i++) rows[i].classList.remove('speaking');
  }

  function openRules() {
    sfx('tap');
    showModal(modalRules);
  }

  function playRule(row) {
    var key = row.dataset.voice;
    stopVoice();
    var rows = modalRules.querySelectorAll('.rule-row.speaking');
    for (var i = 0; i < rows.length; i++) rows[i].classList.remove('speaking');
    row.classList.add('speaking');
    if (muted) {
      setTimeout(function () { row.classList.remove('speaking'); }, 500);
      return;
    }
    var a = getAudio(key);
    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      a.onended = null;
      a.onerror = null;
      if (currentAudio === a) currentAudio = null;
      row.classList.remove('speaking');
    }
    currentAudio = a;
    a.onended = done;
    a.onerror = done;
    logVoice(key);
    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) p.catch(done);
    } catch (e) { done(); }
  }

  function askRestart() {
    sfx('tap');
    confirmText.textContent = '要重新开始这一局吗？';
    showModal(modalConfirm);
    speak('confirm_new');
  }

  function showWin(seat) {
    clearSave();
    winBadge.style.setProperty('--win', SEAT_COLORS[seat]);
    winBadge.innerHTML = '<svg viewBox="-24 -24 48 48" aria-hidden="true"><path d="' + PLANE_PATH + '" fill="' + SEAT_COLORS[seat] + '" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>';
    winTitle.textContent = NAMES[seat] + '赢啦！';
    winSub.textContent = NAMES[seat] + '的四架小飞机都回家啦，太棒了！';
    var html = '';
    for (var i = 0; i < 40; i++) {
      var c = SEAT_COLORS[i % 4];
      if (i % 5 === 0) c = '#ffd23f';
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + c +
        ';animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's;animation-duration:' + (1.6 + Math.random() * 1.0).toFixed(2) + 's"></i>';
    }
    confettiEl.innerHTML = html;
    showModal(modalWin);
    sfx('win');
  }

  // ===================== 全屏 =====================
  function toggleFull() {
    try {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        var p = document.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) { /* ignore */ }
  }

  // ===================== 初始化 =====================
  function init() {
    homeScreen = $('home'); gameScreen = $('game');
    seatRow = $('seat-row'); setupHint = $('setup-hint');
    btnStart = $('btn-start'); btnResume = $('btn-resume');
    btnRulesHome = $('btn-rules-home'); btnSoundHome = $('btn-sound-home');
    btnHome = $('btn-home'); btnRules = $('btn-rules'); btnRestart = $('btn-restart');
    btnSound = $('btn-sound'); btnFull = $('btn-full');
    dice = $('dice'); dicePips = $('dice-pips'); bubble = $('bubble');
    turnChip = $('turn-chip'); turnText = $('turn-text'); playersEl = $('players');
    modalRules = $('modal-rules'); modalWin = $('modal-win'); modalConfirm = $('modal-confirm');
    confettiEl = $('confetti'); winBadge = $('win-badge'); winTitle = $('win-title');
    winSub = $('win-sub'); confirmText = $('confirm-text');
    board = $('board');

    try { muted = localStorage.getItem(SOUND_KEY) === '0'; } catch (e) { muted = false; }
    applySoundUI();

    pipEls = [];
    for (var i = 0; i < 9; i++) {
      var sp = document.createElement('span');
      sp.className = 'pip';
      dicePips.appendChild(sp);
      pipEls.push(sp);
    }

    buildBoard();
    renderHome();

    if (!document.documentElement.requestFullscreen) btnFull.hidden = true;
    document.addEventListener('fullscreenchange', function () {
      btnFull.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
    });

    btnStart.addEventListener('click', function () { sfx('tap'); startGame(setup.slice()); });
    btnResume.addEventListener('click', function () { sfx('tap'); resumeGame(); });
    btnRulesHome.addEventListener('click', openRules);
    btnRules.addEventListener('click', openRules);
    btnSoundHome.addEventListener('click', function () { setSound(muted); });
    btnSound.addEventListener('click', function () { setSound(muted); });
    btnHome.addEventListener('click', goHome);
    btnRestart.addEventListener('click', askRestart);
    btnFull.addEventListener('click', toggleFull);
    $('btn-rules-close').addEventListener('click', function () { sfx('tap'); closeAllModals(); });
    $('btn-cancel').addEventListener('click', function () { sfx('tap'); closeAllModals(); });
    $('btn-ok').addEventListener('click', function () {
      var cfg = state ? state.setup.slice() : setup.slice();
      sfx('tap');
      startGame(cfg);
    });
    $('btn-again').addEventListener('click', function () {
      var cfg = state ? state.setup.slice() : setup.slice();
      sfx('tap');
      startGame(cfg);
    });
    $('btn-win-home').addEventListener('click', function () { sfx('tap'); goHome(); });

    seatRow.addEventListener('click', function (ev) {
      var card = ev.target.closest ? ev.target.closest('.seat-card') : null;
      if (card) cycleSeat(Number(card.dataset.seat));
    });
    dice.addEventListener('click', onDiceTap);
    board.addEventListener('click', function (ev) {
      var g = ev.target.closest ? ev.target.closest('.plane') : null;
      if (!g) return;
      onPlaneTap(Number(g.dataset.seat), Number(g.dataset.idx));
    });
    var ruleRows = modalRules.querySelectorAll('.rule-row');
    for (var r = 0; r < ruleRows.length; r++) {
      (function (row) { row.addEventListener('click', function () { playRule(row); }); })(ruleRows[r]);
    }

    document.addEventListener('pointerdown', function () {
      ac();
      if (welcomed) return;
      welcomed = true;
      setTimeout(function () {
        if (!muted && !state && !homeScreen.classList.contains('hidden')) speak('home_welcome');
      }, 140);
    }, true);
  }

  // ===================== 调试钩子 =====================
  window.__fxq = {
    get state() { return state; },
    get setup() { return setup.slice(); },
    get speed() { return speed; },
    set speed(v) { var n = Number(v); speed = n > 0 ? Math.max(0.02, Math.min(20, n)) : 1; },
    get lastVoice() { return lastVoice; },
    get voiceLog() { return voiceLog.slice(); },
    get muted() { return muted; },
    get busy() { return rolling || moving; },
    get diceQueue() { return diceQueue.slice(); },
    voiceKeys: VOICE_KEYS.slice(),
    TRACK: TRACK, START_IDX: START_IDX, LANES: LANES,
    SEAT_KEYS: COLORS, SEAT_NAMES: NAMES, SEAT_COLORS: SEAT_COLORS,
    HANGAR_SLOTS: HANGAR_SLOTS, GOAL_SLOTS: GOAL_SLOTS,
    absIdx: absIdx,
    absCell: absCell,
    computeMove: function (seat, idx, die) {
      return state ? computeMove(state.planes, seat, idx, die) : null;
    },
    legalMoves: function (seat, die) {
      if (!state) return [];
      var s = typeof seat === 'number' ? seat : currentSeat();
      var d = typeof die === 'number' ? die : state.die;
      return legalFor(state.planes, s, d).legal;
    },
    pickAIMove: pickAIMove,
    startGame: startGame,
    resumeGame: resumeGame,
    goHome: goHome,
    doRoll: doRoll,
    doMove: doMove,
    setDiceQueue: function (arr) { diceQueue = Array.isArray(arr) ? arr.slice() : []; },
    setSound: setSound,
    saveState: saveState,
    loadSave: loadSave,
    clearSave: clearSave,
    render: render,
    layoutPlanes: function () {
      if (!state) return;
      var seat = currentSeat();
      var legalSet = {};
      if (state.phase === 'move') for (var i = 0; i < state.legal.length; i++) legalSet[seat + ':' + state.legal[i]] = true;
      layoutPlanes(state.planes, legalSet);
    },
    openRules: openRules,
    closeModals: closeAllModals,
    setHomeSetup: function (cfg) {
      if (Array.isArray(cfg) && cfg.length === 4 && isValidSetup(cfg)) { setup = cfg.slice(); renderHome(); }
    }
  };

  init();
})();
