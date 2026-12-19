(() => {
  'use strict';

  /* ================= 常量 ================= */
  const SUITS = {
    s: { sym: '♠', name: '黑桃' },
    h: { sym: '♥', name: '红桃' },
    c: { sym: '♣', name: '梅花' },
    d: { sym: '♦', name: '方块' },
  };
  const RANKS_13 = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RANKS_10 = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const MODES = {
    mini:   { key: 'mini',   name: '小蜘蛛', maxRank: 10, suits: ['s'],      cols: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5], sets: 8, deals: 3, rankLabels: RANKS_10 },
    single: { key: 'single', name: '中蜘蛛', maxRank: 13, suits: ['s'],      cols: [6, 6, 6, 6, 5, 5, 5, 5, 5, 5], sets: 8, deals: 5, rankLabels: RANKS_13 },
    double: { key: 'double', name: '大蜘蛛', maxRank: 13, suits: ['s', 'h'], cols: [6, 6, 6, 6, 5, 5, 5, 5, 5, 5], sets: 8, deals: 5, rankLabels: RANKS_13 },
  };
  const TOTAL_COLS = 10;
  const SAVE_KEY = 'zzkp_save_v1';
  const SOUND_KEY = 'zzkp_sound_v1';
  const WINS_KEY = 'zzkp_wins_v1';
  const HISTORY_MAX = 300;

  /* ================= 状态 ================= */
  let state = null;
  let history = [];
  let prevDone = 0;
  const ui = {
    selected: null,
    hint: null,
    hintCycle: 0,
    busy: false,
    screen: 'home',
    soundOn: true,
    confirmTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  let board, boardWrap;

  /* ================= 随机 & 规则（纯函数） ================= */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function newGame(modeKey, seed) {
    const mode = MODES[modeKey];
    const rng = mulberry32((seed == null ? (Date.now() ^ (Math.random() * 0xffffffff)) : seed) >>> 0);
    const deck = [];
    let id = 0;
    for (let set = 0; set < mode.sets; set++) {
      const suit = mode.suits[set % mode.suits.length];
      for (let r = 1; r <= mode.maxRank; r++) deck.push({ id: ++id, rank: r, suit });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    const columns = mode.cols.map((n) => {
      const col = [];
      for (let k = 0; k < n; k++) {
        const c = deck.pop();
        col.push({ ...c, faceUp: false });
      }
      col[col.length - 1].faceUp = true;
      return col;
    });
    const stock = deck.map((c) => ({ ...c }));
    return {
      mode: modeKey,
      columns,
      stock,
      completed: [],
      deals: 0,
      moves: 0,
      seed: seed == null ? null : seed,
      status: 'playing',
    };
  }

  // 从 idx 到列尾是否是一串连续递减 1 的同花色明牌
  function canPick(st, colIdx, idx) {
    const col = st.columns[colIdx];
    if (!col || idx < 0 || idx >= col.length) return false;
    if (!col[idx].faceUp) return false;
    for (let i = idx; i < col.length - 1; i++) {
      if (!col[i + 1].faceUp) return false;
      if (col[i].suit !== col[i + 1].suit) return false;
      if (col[i].rank !== col[i + 1].rank + 1) return false;
    }
    return true;
  }

  function canDrop(st, srcCol, srcIdx, dstCol) {
    if (srcCol === dstCol) return false;
    const src = st.columns[srcCol];
    const dst = st.columns[dstCol];
    if (!src || !dst || !canPick(st, srcCol, srcIdx)) return false;
    if (dst.length === 0) return true;
    const top = dst[dst.length - 1];
    return top.faceUp && top.rank === src[srcIdx].rank + 1;
  }

  // 列尾是否凑齐了从 maxRank 到 1 的同花色顺子；返回起始下标或 -1
  function completeStart(col, modeKey) {
    const maxRank = MODES[modeKey].maxRank;
    if (col.length < maxRank) return -1;
    const start = col.length - maxRank;
    const suit = col[start].suit;
    for (let k = 0; k < maxRank; k++) {
      const card = col[start + k];
      if (!card.faceUp || card.rank !== maxRank - k || card.suit !== suit) return -1;
    }
    return start;
  }

  function wouldComplete(st, srcCol, srcIdx, dstCol) {
    const moved = st.columns[srcCol].slice(srcIdx);
    const dst = st.columns[dstCol].concat(moved);
    return completeStart(dst, st.mode) >= 0;
  }

  function canDeal(st) {
    return st.stock.length >= TOTAL_COLS && st.columns.every((c) => c.length > 0);
  }

  function allMoves(st) {
    const res = [];
    for (let sc = 0; sc < TOTAL_COLS; sc++) {
      const col = st.columns[sc];
      for (let si = 0; si < col.length; si++) {
        if (!canPick(st, sc, si)) continue;
        for (let dc = 0; dc < TOTAL_COLS; dc++) {
          if (!canDrop(st, sc, si, dc)) continue;
          // 整列搬到空列没有意义
          if (si === 0 && st.columns[dc].length === 0) continue;
          let score = 0;
          if (si > 0 && !col[si - 1].faceUp) score += 100;
          if (wouldComplete(st, sc, si, dc)) score += 90;
          if (st.columns[dc].length === 0) {
            score -= 60;
          } else {
            const top = st.columns[dc][st.columns[dc].length - 1];
            if (top.suit === col[si].suit) score += 55;
          }
          if (col.length - si > 1) score += 25;
          res.push({ src: { col: sc, idx: si }, dst: dc, score });
        }
      }
    }
    res.sort((a, b) => b.score - a.score || a.dst - b.dst || a.src.col - b.src.col || a.src.idx - b.src.idx);
    return res;
  }

  function isStuck(st) {
    if (!st) return false;
    if (st.completed.length >= MODES[st.mode].sets) return false;
    if (allMoves(st).length > 0) return false;
    if (canDeal(st)) return false;
    return true;
  }

  /* ================= 声音 ================= */
  const audio = new Audio();
  audio.preload = 'auto';
  let voiceResolve = null;
  audio._halt = function () {
    const old = voiceResolve;
    voiceResolve = null;
    try { audio.pause(); audio.currentTime = 0; } catch (e) {}
    if (old) old(false);
  };
  function clip(key) {
    if (!ui.soundOn) return Promise.resolve(false);
    return new Promise((resolve) => {
      audio._halt();
      voiceResolve = resolve;
      const done = (ok) => {
        if (voiceResolve === resolve) { voiceResolve = null; resolve(ok); }
      };
      audio.onended = () => done(true);
      audio.onerror = () => done(false);
      audio.src = 'voice/' + key + '.mp3';
      try {
        const p = audio.play();
        if (p && p.catch) p.catch(() => done(false));
      } catch (e) { done(false); }
    });
  }
  function say(key) { return clip(key); }
  async function speakSeq(keys, rowsSel) {
    for (const key of keys) {
      const rows = [...document.querySelectorAll(rowsSel + ' .speakable')];
      const row = rows.find((r) => r.dataset.voice === key);
      if (row) row.classList.add('speaking');
      const ok = await clip(key);
      if (row) row.classList.remove('speaking');
      if (!ok) break;
    }
  }

  let actx = null;
  const SFX = {
    select: [[660, 0, .07, 'sine', .18], [880, .05, .08, 'sine', .15]],
    move: [[520, 0, .08, 'triangle', .22], [700, .06, .1, 'triangle', .2]],
    invalid: [[220, 0, .12, 'square', .1], [170, .1, .16, 'square', .1]],
    deal: [[420, 0, .05, 'triangle', .18], [520, .05, .05, 'triangle', .18], [660, .1, .06, 'triangle', .2]],
    flip: [[760, 0, .06, 'sine', .16]],
    complete: [[523, 0, .1, 'sine', .22], [659, .09, .1, 'sine', .22], [784, .18, .12, 'sine', .22], [1047, .28, .22, 'sine', .24]],
    win: [[523, 0, .14, 'triangle', .25], [659, .14, .14, 'triangle', .25], [784, .28, .14, 'triangle', .25], [1047, .42, .3, 'triangle', .28], [784, .78, .14, 'triangle', .25], [1047, .92, .45, 'triangle', .3]],
    undo: [[440, 0, .08, 'sine', .18], [330, .07, .12, 'sine', .18]],
    hint: [[880, 0, .08, 'sine', .18], [1175, .09, .12, 'sine', .18]],
    pop: [[900, 0, .06, 'sine', .18]],
  };
  function sfx(name) {
    if (!ui.soundOn) return;
    const seq = SFX[name];
    if (!seq) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const now = actx.currentTime;
      for (const [f, t, d, type, g] of seq) {
        const o = actx.createOscillator();
        const gn = actx.createGain();
        o.type = type;
        o.frequency.value = f;
        gn.gain.setValueAtTime(0.0001, now + t);
        gn.gain.exponentialRampToValueAtTime(g, now + t + 0.012);
        gn.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
        o.connect(gn).connect(actx.destination);
        o.start(now + t);
        o.stop(now + t + d + 0.02);
      }
    } catch (e) {}
  }
  function setSound(on) {
    ui.soundOn = !!on;
    try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) {}
    for (const b of [$('soundBtn'), $('homeSound')]) {
      if (!b) continue;
      b.classList.toggle('off', !on);
      const ico = b.querySelector('.ico');
      if (ico) ico.textContent = on ? '🔊' : '🔇';
      b.setAttribute('aria-label', on ? '关闭声音' : '打开声音');
      b.title = on ? '关闭声音' : '打开声音';
    }
    if (!on) audio._halt();
  }

  /* ================= 持久化 ================= */
  function save() {
    if (!state || state.status === 'won') return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        mode: state.mode,
        columns: state.columns,
        stock: state.stock,
        completed: state.completed,
        deals: state.deals,
        moves: state.moves,
        seed: state.seed,
        status: state.status,
      }));
    } catch (e) {}
  }
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !MODES[s.mode] || !Array.isArray(s.columns) || s.columns.length !== TOTAL_COLS) return null;
      if (s.status === 'won') return null;
      return s;
    } catch (e) { return null; }
  }
  function getWins() {
    try { return JSON.parse(localStorage.getItem(WINS_KEY)) || {}; } catch (e) { return {}; }
  }
  function setWins(w) {
    try { localStorage.setItem(WINS_KEY, JSON.stringify(w)); } catch (e) {}
  }
  function refreshContinue() {
    const s = loadSave();
    const btn = $('continueBtn');
    if (!btn) return;
    btn.classList.toggle('hidden', !s);
    if (s) btn.textContent = `▶️ 继续上次的${MODES[s.mode].name}（已织好 ${s.completed.length} 张网）`;
  }

  /* ================= 渲染 ================= */
  function setBubble(text) {
    const b = $('bubble');
    if (b) b.textContent = text;
  }
  function shakeEl(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 420);
  }
  function colElFor(c) { return board ? board.querySelector(`.col[data-col="${c}"]`) : null; }

  function render(opts = {}) {
    if (!state) return;
    const mode = MODES[state.mode];
    const sel = ui.selected;
    const hint = ui.hint;
    const dropCols = new Set();
    if (sel && !ui.busy) {
      for (let d = 0; d < TOTAL_COLS; d++) {
        if (canDrop(state, sel.col, sel.idx, d)) dropCols.add(d);
      }
    }
    board.innerHTML = '';
    for (let c = 0; c < TOTAL_COLS; c++) {
      const colEl = document.createElement('div');
      colEl.className = 'col';
      colEl.dataset.col = c;
      const col = state.columns[c];
      if (col.length === 0) {
        const slot = document.createElement('div');
        slot.className = 'slot';
        colEl.appendChild(slot);
      }
      if (dropCols.has(c)) colEl.classList.add('can-drop');
      if (hint && hint.dst === c) colEl.classList.add('hint-dst');
      col.forEach((card, i) => {
        const el = document.createElement('div');
        el.className = 'card ' + (card.faceUp ? 'up' : 'down') + ' suit-' + card.suit;
        el.dataset.col = c;
        el.dataset.idx = i;
        el.dataset.id = card.id;
        el.dataset.rank = card.rank;
        el.dataset.suit = card.suit;
        el.style.zIndex = String(10 + i);
        if (card.faceUp) {
          const rk = mode.rankLabels[card.rank];
          const sym = SUITS[card.suit].sym;
          el.innerHTML =
            `<div class="corner tl"><b>${rk}</b><i>${sym}</i></div>` +
            `<div class="center">${sym}</div>` +
            `<div class="corner br"><b>${rk}</b><i>${sym}</i></div>`;
        }
        if (sel && sel.col === c && i >= sel.idx) el.classList.add('sel');
        if (hint && hint.src.col === c && i >= hint.src.idx) el.classList.add('hint-card');
        if (opts.anim) {
          if (opts.anim.dealt && opts.anim.dealt.has(card.id)) el.classList.add('deal-in');
          if (opts.anim.moved && opts.anim.moved.has(card.id)) el.classList.add('move-in');
          if (opts.anim.flipped && opts.anim.flipped.has(card.id)) el.classList.add('flip-in');
        }
        colEl.appendChild(el);
      });
      board.appendChild(colEl);
    }
    renderDone();
    renderDeal();
    layout();
  }

  function renderDone() {
    const mode = MODES[state.mode];
    const done = state.completed.length;
    const justIdx = done > prevDone ? done - 1 : -1;
    let html = '';
    for (let i = 0; i < mode.sets; i++) {
      const filled = i < done;
      html += `<div class="done-slot${filled ? ' filled' : ''}${i === justIdx ? ' just' : ''}">` +
        `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#web"/></svg></div>`;
    }
    $('doneList').innerHTML = html;
    prevDone = done;
  }

  function renderDeal() {
    const left = Math.floor(state.stock.length / TOTAL_COLS);
    $('dealCount').textContent = left > 0 ? `还剩 ${left} 次` : '发完啦';
    const btn = $('dealBtn');
    btn.classList.toggle('empty', left === 0);
    btn.setAttribute('aria-label', left > 0 ? `发牌，还剩${left}次` : '牌已经发完');
  }

  function layout() {
    if (!board) return;
    const cols = board.querySelectorAll('.col');
    if (!cols.length) return;
    const colW = cols[0].clientWidth || 60;
    const ch = colW * 10 / 7;
    const colH = board.clientHeight || 400;
    board.style.setProperty('--cw', colW + 'px');
    board.style.setProperty('--ch', ch + 'px');
    const defOff = ch * 0.36;
    for (const colEl of cols) {
      const cards = colEl.querySelectorAll('.card');
      const n = cards.length;
      if (!n) continue;
      const off = n > 1 ? Math.min(defOff, (colH - ch) / (n - 1)) : 0;
      cards.forEach((el, i) => {
        el.style.top = Math.round(i * off) + 'px';
        el.style.zIndex = String(10 + i);
      });
    }
  }

  /* ================= 弹窗 ================= */
  function showModal(id) { $(id).classList.add('show'); }
  function hideModals() {
    document.querySelectorAll('.modal.show').forEach((m) => m.classList.remove('show'));
  }
  function anyModalOpen() { return !!document.querySelector('.modal.show'); }

  function confettiBurst() {
    const box = $('confetti');
    const colors = ['#7c5cff', '#ff6fae', '#ffc93c', '#37c97e', '#4bb8ff', '#ff8a5c'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.5) + 's';
      p.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
      p.style.width = (7 + Math.random() * 8) + 'px';
      p.style.height = (10 + Math.random() * 10) + 'px';
      p.style.borderRadius = Math.random() < 0.3 ? '50%' : '3px';
      p.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--spin', (Math.random() * 720 - 360) + 'deg');
      box.appendChild(p);
      setTimeout(() => p.remove(), 4200);
    }
  }

  /* ================= 游戏动作 ================= */
  function snapshot() {
    return JSON.stringify({
      columns: state.columns,
      stock: state.stock,
      completed: state.completed,
      deals: state.deals,
      moves: state.moves,
    });
  }
  function pushHistory() {
    history.push(snapshot());
    if (history.length > HISTORY_MAX) history.shift();
  }

  function doMove(srcCol, srcIdx, dstCol) {
    if (ui.busy || !state || state.status === 'won') return false;
    if (!canDrop(state, srcCol, srcIdx, dstCol)) return false;
    pushHistory();
    const col = state.columns[srcCol];
    const dst = state.columns[dstCol];
    const moving = col.splice(srcIdx);
    const movedIds = new Set(moving.map((c) => c.id));
    for (const c of moving) dst.push(c);
    const flippedIds = new Set();
    if (col.length && !col[col.length - 1].faceUp) {
      col[col.length - 1].faceUp = true;
      flippedIds.add(col[col.length - 1].id);
    }
    state.moves++;
    state.status = 'playing';
    ui.selected = null;
    ui.hint = null;
    ui.hintCycle = 0;
    sfx('move');
    if (flippedIds.size) setTimeout(() => sfx('flip'), 140);
    setBubble(flippedIds.size ? '放好啦，还翻开了一张新牌！' : '放好啦，继续加油！');
    render({ anim: { moved: movedIds, flipped: flippedIds } });
    save();
    finishTurn();
    return true;
  }

  function doDeal() {
    if (ui.busy || !state || state.status === 'won') return false;
    const btn = $('dealBtn');
    if (state.stock.length < TOTAL_COLS) {
      sfx('invalid'); say('deal_none');
      setBubble('牌已经全部发完啦，加油整理吧！');
      shakeEl(btn);
      return false;
    }
    if (state.columns.some((c) => c.length === 0)) {
      sfx('invalid'); say('deal_empty_col');
      setBubble('还有空空的牌列，先把它填上再发牌吧！');
      shakeEl(btn);
      shakeEl(colElFor(state.columns.findIndex((c) => c.length === 0)));
      return false;
    }
    pushHistory();
    state.status = 'playing';
    const dealt = new Set();
    for (let c = 0; c < TOTAL_COLS; c++) {
      const card = state.stock.pop();
      card.faceUp = true;
      state.columns[c].push(card);
      dealt.add(card.id);
    }
    state.deals++;
    ui.selected = null;
    ui.hint = null;
    ui.hintCycle = 0;
    sfx('deal');
    say('deal_ok');
    setBubble(`发新牌啦！还可以发 ${Math.floor(state.stock.length / TOTAL_COLS)} 次`);
    render({ anim: { dealt } });
    save();
    finishTurn();
    return true;
  }

  async function finishTurn() {
    let anyCollected = false;
    while (true) {
      let target = -1;
      let st = -1;
      for (let c = 0; c < TOTAL_COLS; c++) {
        const s = completeStart(state.columns[c], state.mode);
        if (s >= 0) { target = c; st = s; break; }
      }
      if (target < 0) break;
      ui.busy = true;
      ui.hint = null;
      const els = board.querySelectorAll(`.col[data-col="${target}"] .card`);
      for (let i = st; i < els.length; i++) els[i].classList.add('vanish');
      sfx('complete');
      await sleep(470);
      const run = state.columns[target].splice(st);
      state.completed.push({ suit: run[0].suit });
      anyCollected = true;
      render();
      save();
      setBubble(`排好一列啦！已经织好 ${state.completed.length} 张网`);
      ui.busy = false;
      if (state.completed.length >= MODES[state.mode].sets) break;
      await sleep(80);
    }
    if (anyCollected) say('complete');
    if (state.completed.length >= MODES[state.mode].sets) {
      state.status = 'won';
      await sleep(220);
      onWin();
      return;
    }
    if (isStuck(state)) {
      onStuck();
    }
  }

  function doUndo() {
    if (ui.busy || !state) return false;
    if (!history.length) {
      sfx('invalid'); say('undo_none');
      setBubble('已经退到最开始的地方啦');
      shakeEl($('undoBtn'));
      return false;
    }
    const data = JSON.parse(history.pop());
    state.columns = data.columns;
    state.stock = data.stock;
    state.completed = data.completed;
    state.deals = data.deals;
    state.moves = data.moves;
    state.status = 'playing';
    ui.selected = null;
    ui.hint = null;
    ui.hintCycle = 0;
    prevDone = state.completed.length;
    hideModals();
    sfx('undo');
    say('undo_ok');
    setBubble('退回去啦，再想想怎么走');
    render();
    save();
    return true;
  }

  function doHint() {
    if (ui.busy || !state || state.status === 'won') return null;
    ui.selected = null;
    const moves = allMoves(state);
    if (moves.length) {
      const top = moves.slice(0, Math.min(3, moves.length));
      const pick = top[ui.hintCycle % top.length];
      ui.hintCycle++;
      ui.hint = { src: pick.src, dst: pick.dst };
      render();
      sfx('hint'); say('hint_move');
      setBubble('试试把闪闪的这张牌，搬到亮亮的地方吧！');
      return ui.hint;
    }
    ui.hint = null;
    if (canDeal(state)) {
      render();
      const btn = $('dealBtn');
      btn.classList.add('hint-pulse');
      setTimeout(() => btn.classList.remove('hint-pulse'), 2600);
      sfx('hint'); say('hint_deal');
      setBubble('没有牌可以搬啦，点点“发牌”按钮吧！');
      return { deal: true };
    }
    render();
    sfx('invalid'); say('hint_none');
    setBubble('没有能搬的牌啦，试试撤销几步吧！');
    return null;
  }

  function onWin() {
    state.status = 'won';
    const mode = MODES[state.mode];
    const wins = getWins();
    wins[state.mode] = (wins[state.mode] || 0) + 1;
    setWins(wins);
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    $('winSub').textContent = `${mode.name} · 已经赢过 ${wins[state.mode]} 次啦！`;
    setBubble('太棒啦！全部排好啦！');
    ui.selected = null;
    ui.hint = null;
    render();
    sfx('win'); say('win');
    showModal('winOverlay');
    confettiBurst();
    refreshContinue();
  }

  function onStuck() {
    if (!state || state.status === 'won') return;
    state.status = 'stuck';
    setBubble('哎呀，走不动啦。我们撤销几步吧！');
    render();
    svfxInvalid();
    say('stuck');
    showModal('stuckOverlay');
    save();
  }
  function svfxInvalid() { sfx('invalid'); }

  /* ================= 交互 ================= */
  function handleTap(col, idx) {
    if (!state || ui.busy || ui.screen !== 'game') return;
    if (col < 0 || col >= TOTAL_COLS) return;
    const sel = ui.selected;
    if (sel) {
      if (col === sel.col) {
        if (idx === sel.idx || idx < 0) {
          ui.selected = null; ui.hint = null;
          render(); sfx('pop');
          setBubble('点一张牌，再点要放的地方');
          return;
        }
        if (idx >= 0 && canPick(state, col, idx)) {
          ui.selected = { col, idx }; ui.hint = null;
          render(); sfx('select'); say('select_ok');
          setBubble('选好啦，再点一下要放的位置吧');
          return;
        }
        ui.selected = null; ui.hint = null;
        render();
        setBubble('点一张牌，再点要放的地方');
        return;
      }
      if (canDrop(state, sel.col, sel.idx, col)) {
        doMove(sel.col, sel.idx, col);
        return;
      }
      if (idx >= 0 && canPick(state, col, idx)) {
        ui.selected = { col, idx }; ui.hint = null;
        render(); sfx('select'); say('select_ok');
        setBubble('选好啦，再点一下要放的位置吧');
        return;
      }
      shakeEl(colElFor(col));
      sfx('invalid'); say('move_bad');
      setBubble('这里放不下哦，换一个亮亮的地方试试吧');
      return;
    }
    if (idx < 0) {
      if (state.columns[col].length === 0) {
        say('need_pick');
        setBubble('先点一张牌，再点这里哦');
      }
      return;
    }
    if (canPick(state, col, idx)) {
      ui.selected = { col, idx }; ui.hint = null;
      render(); sfx('select'); say('select_ok');
      setBubble('选好啦，再点一下要放的位置吧');
    } else {
      shakeEl(board.querySelector(`.card[data-col="${col}"][data-idx="${idx}"]`));
      sfx('invalid'); say('select_bad');
      setBubble('这张牌搬不动哦，要从连在一起的同色牌开始拿');
    }
  }

  function onBoardClick(e) {
    if (ui.busy || !state || ui.screen !== 'game' || anyModalOpen()) return;
    const colEl = e.target.closest('.col');
    if (!colEl || !board.contains(colEl)) return;
    const col = +colEl.dataset.col;
    const cardEl = e.target.closest('.card');
    const idx = cardEl ? +cardEl.dataset.idx : -1;
    handleTap(col, idx);
  }

  /* ================= 流程 ================= */
  function showGameScreen() {
    ui.screen = 'game';
    hideModals();
    $('homeScreen').classList.remove('show');
    $('gameScreen').classList.add('show');
  }

  function startGame(modeKey, seed) {
    if (!MODES[modeKey]) modeKey = 'mini';
    state = newGame(modeKey, seed);
    history = [];
    prevDone = 0;
    ui.selected = null; ui.hint = null; ui.hintCycle = 0; ui.busy = false;
    showGameScreen();
    $('modePill').textContent = MODES[modeKey].name;
    setBubble('点一张牌，再点要放的地方');
    render();
    save();
    sfx('pop');
    say('new_game');
    refreshContinue();
  }

  function goHome() {
    if (state && state.status !== 'won') save();
    ui.screen = 'home';
    ui.selected = null; ui.hint = null; ui.busy = false;
    if (ui.confirmTimer) { clearTimeout(ui.confirmTimer); $('newBtn').classList.remove('confirm'); }
    hideModals();
    $('gameScreen').classList.remove('show');
    $('homeScreen').classList.add('show');
    refreshContinue();
    audio._halt();
  }

  function resumeGame() {
    const s = loadSave();
    if (!s) { refreshContinue(); return false; }
    state = s;
    state.status = 'playing';
    history = [];
    prevDone = state.completed.length;
    ui.selected = null; ui.hint = null; ui.hintCycle = 0; ui.busy = false;
    showGameScreen();
    $('modePill').textContent = MODES[state.mode].name;
    setBubble('继续上次的游戏，接着玩吧！');
    render();
    sfx('pop');
    say('resume');
    if (state.completed.length >= MODES[state.mode].sets) onWin();
    else if (isStuck(state)) onStuck();
    return true;
  }

  function onNewBtn() {
    if (ui.busy || !state) return;
    const btn = $('newBtn');
    if (btn.classList.contains('confirm')) {
      clearTimeout(ui.confirmTimer);
      btn.classList.remove('confirm');
      startGame(state.mode);
      return;
    }
    btn.classList.add('confirm');
    say('new_confirm');
    setBubble('再点一次“新牌”，就重新开始哦');
    ui.confirmTimer = setTimeout(() => btn.classList.remove('confirm'), 2600);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (e) {}
  }

  /* ================= 初始化 & 绑定 ================= */
  function bind() {
    board.addEventListener('click', onBoardClick);
    $('startMini').addEventListener('click', () => startGame('mini'));
    $('startSingle').addEventListener('click', () => startGame('single'));
    $('startDouble').addEventListener('click', () => startGame('double'));
    $('continueBtn').addEventListener('click', resumeGame);
    $('homeBtn').addEventListener('click', goHome);
    $('undoBtn').addEventListener('click', doUndo);
    $('hintBtn').addEventListener('click', doHint);
    $('dealBtn').addEventListener('click', doDeal);
    $('newBtn').addEventListener('click', onNewBtn);
    $('soundBtn').addEventListener('click', () => { setSound(!ui.soundOn); if (ui.soundOn) sfx('pop'); });
    $('homeSound').addEventListener('click', () => { setSound(!ui.soundOn); if (ui.soundOn) sfx('pop'); });
    $('fullBtn').addEventListener('click', toggleFullscreen);

    $('rulesBtn').addEventListener('click', () => showModal('rulesOverlay'));
    $('rulesClose').addEventListener('click', () => { hideModals(); audio._halt(); });
    $('rulesOverlay').addEventListener('click', (e) => { if (e.target === $('rulesOverlay')) { hideModals(); audio._halt(); } });

    $('homeListen').addEventListener('click', () => speakSeq(['home_welcome', 'rule_1', 'rule_2', 'rule_3', 'rule_4'], '#homeRules'));
    $('rulesListen').addEventListener('click', () => speakSeq(['rule_1', 'rule_2', 'rule_3', 'rule_4'], '#modalRules'));

    document.querySelectorAll('.speakable').forEach((row) => {
      row.addEventListener('click', () => {
        audio._halt();
        row.classList.add('speaking');
        say(row.dataset.voice).then(() => row.classList.remove('speaking'));
      });
    });

    $('winAgain').addEventListener('click', () => startGame(state ? state.mode : 'mini'));
    $('winHome').addEventListener('click', goHome);
    $('stuckUndo').addEventListener('click', () => { hideModals(); doUndo(); });
    $('stuckNew').addEventListener('click', () => startGame(state ? state.mode : 'mini'));
    $('stuckHome').addEventListener('click', goHome);

    let rt = null;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 60); });
    window.addEventListener('orientationchange', () => { setTimeout(layout, 120); });

    document.addEventListener('keydown', (e) => {
      if (ui.screen !== 'game') return;
      if (e.key === 'Escape') {
        if (anyModalOpen()) { hideModals(); audio._halt(); return; }
        if (ui.selected) { ui.selected = null; render(); }
        return;
      }
      if (anyModalOpen()) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.ctrlKey) doUndo();
      else if (k === 'h') doHint();
      else if (k === 'd' || e.key === ' ') { e.preventDefault(); doDeal(); }
      else if (k === 'r') showModal('rulesOverlay');
      else if (k === 'm') setSound(!ui.soundOn);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) audio._halt(); });
  }

  function setupTest(spec) {
    const modeKey = spec.mode || 'mini';
    const mode = MODES[modeKey];
    let id = 0;
    const parseCard = (c) => {
      let rank, suit, faceUp;
      if (Array.isArray(c)) {
        rank = c[0]; suit = c[1] || 's'; faceUp = c.length > 2 ? !!c[2] : true;
      } else {
        rank = c.rank; suit = c.suit || 's'; faceUp = c.faceUp !== false;
      }
      return { id: ++id, rank, suit, faceUp };
    };
    const columns = [];
    for (let c = 0; c < TOTAL_COLS; c++) {
      const src = (spec.columns && spec.columns[c]) || [];
      columns.push(src.map(parseCard));
    }
    const stock = ((spec.stock) || []).map((c) => { const k = parseCard(c); k.faceUp = false; return k; });
    const completed = Array.from({ length: spec.completed || 0 }, () => ({ suit: 's' }));
    state = { mode: modeKey, columns, stock, completed, deals: 0, moves: 0, seed: null, status: spec.status || 'playing' };
    history = [];
    prevDone = completed.length;
    ui.selected = null; ui.hint = null; ui.hintCycle = 0; ui.busy = false;
    showGameScreen();
    $('modePill').textContent = mode.name;
    setBubble('点一张牌，再点要放的地方');
    render();
    return true;
  }

  function init() {
    board = $('board');
    boardWrap = $('boardWrap');
    let sound = true;
    try { if (localStorage.getItem(SOUND_KEY) === '0') sound = false; } catch (e) {}
    setSound(sound);
    bind();
    refreshContinue();
    const params = new URLSearchParams(location.search);
    if (params.get('autostart') === '1') {
      const seedParam = params.get('seed');
      startGame(params.get('mode') || 'mini', seedParam != null ? Number(seedParam) : undefined);
    } else if (params.get('mode')) {
      // ?mode=mini 直接进牌桌，方便调试
      startGame(params.get('mode'), params.get('seed') != null ? Number(params.get('seed')) : undefined);
    }
  }

  /* ================= 调试钩子 ================= */
  window.__spider = {
    MODES,
    get state() { return state; },
    get selected() { return ui.selected; },
    get hint() { return ui.hint; },
    get history() { return history; },
    get soundOn() { return ui.soundOn; },
    get screen() { return ui.screen; },
    get busy() { return ui.busy; },
    start: (mode, seed) => startGame(mode, seed),
    home: goHome,
    resume: resumeGame,
    handleTap,
    doMove, doDeal, doUndo, doHint,
    canPick: (col, idx) => canPick(state, col, idx),
    canDrop: (srcCol, srcIdx, dstCol) => canDrop(state, srcCol, srcIdx, dstCol),
    allMoves: () => allMoves(state),
    isStuck: () => isStuck(state),
    canDeal: () => canDeal(state),
    completeStart: (col) => completeStart(state.columns[col], state.mode),
    setSound,
    layout,
    save,
    loadSave,
    setupTest,
    sleep,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
