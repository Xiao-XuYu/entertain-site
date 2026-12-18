(() => {
  'use strict';

  /* ==================== Art (inline SVG) ==================== */

  function eagleSVG(variant) {
    const v = {
      dad:  { body: '#7a4a21', face: '#f6e3c5', brows: '<path d="M31 45 L54 51" stroke="#3d2310" stroke-width="5" stroke-linecap="round"/><path d="M89 45 L66 51" stroke="#3d2310" stroke-width="5" stroke-linecap="round"/>', acc: '<g fill="none" stroke="#3b5bdb" stroke-width="3.5"><circle cx="44" cy="61" r="14"/><circle cx="76" cy="61" r="14"/><path d="M58 61 H62"/></g>' },
      mom:  { body: '#96633a', face: '#fbe9cf', brows: '<path d="M32 47 Q43 42 54 46" stroke="#4a2c14" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M88 47 Q77 42 66 46" stroke="#4a2c14" stroke-width="3.5" fill="none" stroke-linecap="round"/>', acc: '<g><circle cx="30" cy="24" r="7" fill="#ff8fab"/><circle cx="42" cy="17" r="7" fill="#ff8fab"/><circle cx="36" cy="30" r="7" fill="#ff8fab"/><circle cx="22" cy="34" r="7" fill="#ff8fab"/><circle cx="46" cy="30" r="7" fill="#ff8fab"/><circle cx="34" cy="26" r="5.5" fill="#ffd43b"/></g>' },
      bro:  { body: '#8b5a2b', face: '#f8e6c8', brows: '<path d="M32 47 Q43 43 54 47" stroke="#4a2c14" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M88 47 Q77 43 66 47" stroke="#4a2c14" stroke-width="3.5" fill="none" stroke-linecap="round"/>', acc: '<path d="M17 42 Q60 22 103 42" stroke="#e5484d" stroke-width="8" fill="none" stroke-linecap="round"/>' },
      baby: { body: '#b07a42', face: '#fdeed8', brows: '<path d="M34 48 Q43 44 52 48" stroke="#5a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M86 48 Q77 44 68 48" stroke="#5a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/>', acc: '<path d="M54 22 Q60 6 69 18" stroke="#b07a42" stroke-width="7" fill="none" stroke-linecap="round"/>' }
    }[variant] || {};
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <path d="M28 42 L18 14 L48 30 Z" fill="${v.body}"/>
      <path d="M92 42 L102 14 L72 30 Z" fill="${v.body}"/>
      <circle cx="60" cy="62" r="44" fill="${v.body}"/>
      <ellipse cx="60" cy="74" rx="32" ry="28" fill="${v.face}"/>
      <circle cx="29" cy="80" r="7" fill="#ff9e9e" opacity=".55"/>
      <circle cx="91" cy="80" r="7" fill="#ff9e9e" opacity=".55"/>
      <circle cx="44" cy="61" r="11" fill="#fff"/>
      <circle cx="76" cy="61" r="11" fill="#fff"/>
      <circle cx="46" cy="63" r="6" fill="#2b1d12"/>
      <circle cx="78" cy="63" r="6" fill="#2b1d12"/>
      <circle cx="48" cy="61" r="2" fill="#fff"/>
      <circle cx="80" cy="61" r="2" fill="#fff"/>
      ${v.brows || ''}
      ${v.acc || ''}
      <path d="M46 78 L74 78 L60 100 Z" fill="#ffb703" stroke="#e08e00" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>`;
  }

  const NEST_SVG = `<svg viewBox="0 0 160 84" aria-hidden="true">
    <ellipse cx="80" cy="30" rx="70" ry="22" fill="#c79555"/>
    <ellipse cx="80" cy="32" rx="58" ry="15" fill="#8f5f31"/>
    <path d="M10 32 Q80 66 150 32 Q146 70 118 78 Q80 86 42 78 Q14 70 10 32 Z" fill="#9a6a3a"/>
    <g stroke="#6f4a22" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8">
      <path d="M24 48 Q50 66 92 68"/>
      <path d="M42 64 Q80 76 126 60"/>
      <path d="M70 44 Q100 58 138 46"/>
    </g>
    <g stroke="#d8ab6a" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7">
      <path d="M30 40 Q58 58 100 58"/>
      <path d="M56 68 Q94 74 130 56"/>
    </g>
  </svg>`;

  const CARD_BACK_SVG = `<svg viewBox="0 0 64 80" aria-hidden="true">
    <circle cx="32" cy="40" r="25" fill="rgba(255,255,255,.18)"/>
    <ellipse cx="32" cy="38" rx="12" ry="15" fill="#fffaf0"/>
    <path d="M28 26 L30 29 M36 31 L38 34 M35 44 L37 47 M27 42 L29 45" stroke="#d9b98a" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M12 50 Q32 64 52 50 L48 60 Q32 70 16 60 Z" fill="#8a5524"/>
    <path d="M18 57 Q32 66 46 57" stroke="#6f4a22" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M14 22 L16 27 L21 29 L16 31 L14 36 L12 31 L7 29 L12 27 Z" fill="#ffe066"/>
    <path d="M50 16 L51.5 20 L55.5 21.5 L51.5 23 L50 27 L48.5 23 L44.5 21.5 L48.5 20 Z" fill="#ffe066"/>
  </svg>`;

  const EGG_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <ellipse cx="32" cy="36" rx="20" ry="25" fill="#fffaf0" stroke="#e2cfa3" stroke-width="2.5"/>
    <g fill="#d9b98a" opacity=".85">
      <circle cx="25" cy="28" r="2.2"/><circle cx="38" cy="24" r="1.8"/><circle cx="40" cy="40" r="2.4"/>
      <circle cx="26" cy="44" r="2"/><circle cx="33" cy="33" r="1.5"/><circle cx="30" cy="52" r="1.7"/><circle cx="43" cy="31" r="1.4"/>
    </g>
    <ellipse cx="24" cy="24" rx="4.5" ry="7.5" fill="#fff" opacity=".9" transform="rotate(-20 24 24)"/>
  </svg>`;

  const FRUITS = [
    { id: 'apple', name: '苹果', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 19c-6-6-20-5-24 7-4 12 4 29 14 31 4 1 6-1 10-1s6 2 10 1c10-2 18-19 14-31-4-12-18-13-24-7z" fill="#e5484d"/><path d="M32 19c0-7 4-11 9-12" stroke="#7a4a21" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M36 14c6-8 15-8 18-6-2 8-10 12-18 6z" fill="#3fa34d"/><ellipse cx="21" cy="31" rx="5" ry="9" fill="#fff" opacity=".38" transform="rotate(-22 21 31)"/></svg>` },
    { id: 'pear', name: '梨', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 15c-5 0-8 6-8 12 0 7-12 12-12 23 0 8 9 12 20 12s20-4 20-12c0-11-12-16-12-23 0-6-3-12-8-12z" fill="#a3cc3e"/><path d="M32 16c0-5 2-8 6-10" stroke="#7a4a21" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M35 10c5-5 12-5 14-4-1 6-8 9-14 4z" fill="#3fa34d"/><ellipse cx="27" cy="42" rx="6" ry="10" fill="#fff" opacity=".28" transform="rotate(15 27 42)"/></svg>` },
    { id: 'peach', name: '桃子', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 17c-8-7-24-4-25 11-1 14 11 29 25 32 14-3 26-18 25-32-1-15-17-18-25-11z" fill="#ff9a76"/><path d="M32 18c-4 10-4 28 0 42" stroke="#f07a58" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/><path d="M32 17c2-7 8-10 13-9-1 7-7 11-13 9z" fill="#4caf50"/><ellipse cx="20" cy="30" rx="5" ry="8" fill="#fff" opacity=".35" transform="rotate(-20 20 30)"/></svg>` },
    { id: 'orange', name: '橘子', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="37" r="22" fill="#ff922b"/><path d="M33 15c4-6 12-7 15-5-2 6-9 8-15 5z" fill="#3fa34d"/><path d="M32 16v-5" stroke="#7a4a21" stroke-width="4" stroke-linecap="round"/><ellipse cx="23" cy="29" rx="5" ry="8" fill="#fff" opacity=".35" transform="rotate(-25 23 29)"/><g fill="#e07a1a"><circle cx="40" cy="45" r="1.6"/><circle cx="45" cy="36" r="1.6"/><circle cx="26" cy="47" r="1.6"/><circle cx="36" cy="52" r="1.4"/></g></svg>` },
    { id: 'strawberry', name: '草莓', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 59C18 52 8 42 10 29c1-6 10-7 22-3 12-4 21-3 22 3 2 13-8 23-22 30z" fill="#f43f5e"/><g fill="#ffe066"><circle cx="24" cy="34" r="1.8"/><circle cx="33" cy="38" r="1.8"/><circle cx="42" cy="33" r="1.8"/><circle cx="28" cy="45" r="1.8"/><circle cx="38" cy="47" r="1.8"/><circle cx="33" cy="53" r="1.6"/></g><path d="M19 24l7-10 6 6 6-6 7 10c-8 4-18 4-26 0z" fill="#3fa34d"/><path d="M32 13v-5" stroke="#3fa34d" stroke-width="4" stroke-linecap="round"/></svg>` },
    { id: 'grape', name: '葡萄', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 13c2-5 6-7 10-7" stroke="#7a4a21" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34 12c4-6 11-7 15-5-2 6-9 8-15 5z" fill="#3fa34d"/><g fill="#8e5cd9"><circle cx="22" cy="26" r="8"/><circle cx="42" cy="26" r="8"/><circle cx="32" cy="22" r="7"/><circle cx="32" cy="38" r="8"/><circle cx="22" cy="39" r="7"/><circle cx="42" cy="39" r="7"/><circle cx="32" cy="50" r="7"/></g><g fill="#fff" opacity=".3"><circle cx="20" cy="23" r="2.4"/><circle cx="30" cy="19" r="2"/><circle cx="30" cy="35" r="2.4"/></g></svg>` },
    { id: 'watermelon', name: '西瓜', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 46a27 27 0 0 1 53 0z" fill="#2f9e44"/><path d="M11 46a22 22 0 0 1 43 0z" fill="#fff8e7"/><path d="M15 46a18 18 0 0 1 35 0z" fill="#ff5a5f"/><g fill="#2b1d12"><circle cx="24" cy="39" r="2"/><circle cx="33" cy="34" r="2"/><circle cx="41" cy="40" r="2"/><circle cx="32" cy="42" r="1.8"/></g></svg>` },
    { id: 'banana', name: '香蕉', svg: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 12c-2 25 16 43 43 38-14-4-26-16-33-38z" fill="#ffd43b"/><circle cx="12" cy="12" r="4" fill="#8a6a2a"/><path d="M16 22c4 16 15 26 32 28" stroke="#f2b705" stroke-width="3" fill="none" stroke-linecap="round"/></svg>` }
  ];

  const FRUIT_BY_ID = Object.fromEntries(FRUITS.map(f => [f.id, f]));

  /* ==================== Audio ==================== */

  const Sound = {
    enabled: true,
    ctx: null,
    ensure() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* audio unavailable */ }
      return this.ctx;
    },
    tone(freq, start, dur, type = 'sine', vol = 0.16) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = freq;
      const t0 = ctx.currentTime + start;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    },
    play(name) {
      if (!this.enabled) return;
      switch (name) {
        case 'click': this.tone(660, 0, 0.08, 'triangle', 0.12); break;
        case 'flip': this.tone(520, 0, 0.09, 'triangle', 0.12); this.tone(780, 0.05, 0.09, 'triangle', 0.1); break;
        case 'match': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.09, 0.24, 'triangle', 0.16)); break;
        case 'munch': this.tone(320, 0, 0.07, 'square', 0.06); this.tone(240, 0.09, 0.07, 'square', 0.06); this.tone(300, 0.18, 0.07, 'square', 0.05); break;
        case 'wrong': this.tone(247, 0, 0.18, 'sine', 0.14); this.tone(196, 0.16, 0.28, 'sine', 0.13); break;
        case 'win': [523.25, 523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, [0, 0.12, 0.24, 0.36, 0.48, 0.68, 0.8][i], 0.3, 'triangle', 0.17)); break;
        case 'lose': [392, 329.63, 261.63, 196].forEach((f, i) => this.tone(f, i * 0.22, 0.4, 'sine', 0.14)); break;
      }
    }
  };

  const Speech = {
    enabled: true,
    audio: null,
    stop() {
      if (this.audio) {
        this.audio.pause();
        this.audio = null;
      }
    },
    say(key) {
      this.stop();
      if (!this.enabled) return;
      try {
        const a = new Audio(`voice/${key}.mp3`);
        this.audio = a;
        a.play().catch(() => {});
      } catch (e) { /* audio unavailable */ }
    }
  };

  /* ==================== Constants ==================== */

  const MAX_HEARTS = 5;
  const NESTS = [
    { id: 'baby', name: '鹰宝宝', variant: 'baby' },
    { id: 'bro',  name: '鹰哥哥', variant: 'bro' },
    { id: 'mom',  name: '鹰妈妈', variant: 'mom' },
    { id: 'dad',  name: '鹰爸爸', variant: 'dad' }
  ];
  const PER_NEST = 2;
  const TOTAL_PAIRS = FRUITS.length; // 8

  const params = new URLSearchParams(location.search);
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seedParam = params.get('seed');
  const rand = seedParam !== null ? mulberry32(Number(seedParam) || 1) : Math.random;

  /* ==================== DOM refs ==================== */

  const $ = (sel) => document.querySelector(sel);
  const boardEl = $('#board');
  const nestsEl = $('#nests');
  const heartsEl = $('#hearts');
  const hintEl = $('#hint');
  const fxLayer = $('#fx-layer');
  const startOverlay = $('#start-overlay');
  const winOverlay = $('#win-overlay');
  const loseOverlay = $('#lose-overlay');
  const soundBtn = $('#btn-sound');
  const fullBtn = $('#btn-fullscreen');

  /* ==================== State ==================== */

  const state = {
    deck: [],
    firstPick: -1,
    lock: true,
    hearts: MAX_HEARTS,
    delivered: 0,
    nestFilled: [0, 0, 0, 0],
    over: false,
    started: false
  };
  let cardEls = [];
  let slotEls = [];   // slotEls[nestIdx][slotIdx]
  let nestEls = [];
  let timers = [];

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  /* ==================== Rendering ==================== */

  function buildLogoAndPanels() {
    $('#logo-eagle').innerHTML = eagleSVG('dad');
    const row = NESTS.map(n => `<div class="pe">${eagleSVG(n.variant)}</div>`).join('');
    $('#panel-eagles').innerHTML = row;
    $('#win-eagles').innerHTML = row;
    $('#lose-eagles').innerHTML = row;
  }

  function buildHearts() {
    heartsEl.innerHTML = '';
    for (let i = 0; i < MAX_HEARTS; i++) {
      const s = document.createElement('span');
      s.className = 'heart';
      s.textContent = '❤️';
      heartsEl.appendChild(s);
    }
  }

  function updateHearts(justLost) {
    const hearts = heartsEl.querySelectorAll('.heart');
    hearts.forEach((h, i) => {
      const lost = i >= state.hearts;
      h.classList.toggle('lost', lost);
      h.classList.remove('pulse');
      if (justLost && i === state.hearts) {
        void h.offsetWidth;
        h.classList.add('pulse');
      }
    });
  }

  function buildNests() {
    nestsEl.innerHTML = '';
    nestEls = [];
    slotEls = [];
    NESTS.forEach((n) => {
      const el = document.createElement('div');
      el.className = 'nest';
      el.dataset.nest = n.id;
      el.innerHTML = `
        <div class="nest-eagle">${eagleSVG(n.variant)}</div>
        <div class="nest-bowl">
          ${NEST_SVG}
          <div class="slots"><div class="slot"></div><div class="slot"></div></div>
        </div>
        <div class="nest-name">${n.name}</div>`;
      nestsEl.appendChild(el);
      nestEls.push(el);
      const slots = Array.from(el.querySelectorAll('.slot'));
      slotEls.push(slots);
    });
  }

  function resetNests() {
    nestEls.forEach((el, i) => {
      el.classList.remove('done', 'munch');
      el.querySelector('.nest-name').textContent = NESTS[i].name;
      slotEls[i].forEach(sl => { sl.innerHTML = ''; sl.classList.remove('filled'); });
    });
  }

  function makeDeck() {
    const deck = [];
    FRUITS.forEach((f) => deck.push({ type: 'fruit', fruit: f, flipped: false, matched: false }));
    for (let i = 0; i < TOTAL_PAIRS; i++) deck.push({ type: 'egg', fruit: null, flipped: false, matched: false });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function buildBoard() {
    boardEl.innerHTML = '';
    cardEls = [];
    state.deck.forEach((card, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', `卡片 ${i + 1}`);
      const face = card.type === 'fruit' ? card.fruit.svg : EGG_SVG;
      btn.innerHTML = `
        <div class="card-inner">
          <div class="card-face card-back">${CARD_BACK_SVG}</div>
          <div class="card-face card-front">${face}</div>
        </div>`;
      btn.addEventListener('click', () => onCardClick(i));
      boardEl.appendChild(btn);
      cardEls.push(btn);
    });
  }

  function setHint(text, warn = false) {
    hintEl.textContent = text;
    hintEl.classList.toggle('warn', warn);
    hintEl.classList.remove('pop');
    void hintEl.offsetWidth;
    hintEl.classList.add('pop');
  }

  function hideOverlays() {
    startOverlay.classList.remove('show');
    winOverlay.classList.remove('show');
    loseOverlay.classList.remove('show');
  }

  /* ==================== Game flow ==================== */

  function startRound(announce) {
    clearTimers();
    if (fxLayer) fxLayer.innerHTML = '';
    state.deck = makeDeck();
    state.firstPick = -1;
    state.lock = false;
    state.hearts = MAX_HEARTS;
    state.delivered = 0;
    state.nestFilled = [0, 0, 0, 0];
    state.over = false;
    state.started = true;

    hideOverlays();
    buildHearts();
    resetNests();
    buildBoard();
    setHint('点一张卡片，看看是什么？');
    if (announce) Speech.say('start');
  }

  function onCardClick(i) {
    if (state.lock || state.over || !state.started) return;
    const card = state.deck[i];
    if (!card || card.flipped || card.matched) return;

    Sound.play('flip');
    card.flipped = true;
    cardEls[i].classList.add('flipped');
    cardEls[i].setAttribute('aria-label', card.type === 'fruit' ? `水果 ${card.fruit.name}` : '老鹰的蛋');
    Speech.say(card.type === 'fruit' ? `fruit-${card.fruit.id}` : 'egg');

    if (state.firstPick < 0) {
      state.firstPick = i;
      if (card.type === 'fruit') {
        setHint(`是${card.fruit.name}！再翻一张，找老鹰下的蛋 🥚`);
      } else {
        setHint('是老鹰下的蛋！再翻一张，找水果 🍎');
      }
      return;
    }

    const firstIdx = state.firstPick;
    const a = state.deck[firstIdx];
    const b = card;

    if (a.type === b.type) {
      handleMismatch(firstIdx, i, a.type);
    } else {
      const fruitCard = a.type === 'fruit' ? a : b;
      const fruitIdx = a.type === 'fruit' ? firstIdx : i;
      handleMatch(firstIdx, i, fruitCard, fruitIdx);
    }
  }

  function handleMismatch(idxA, idxB, type) {
    state.lock = true;
    state.firstPick = -1;
    const msg = type === 'fruit' ? '两边都是水果，换一组！' : '两边都是蛋，换一组！';
    setHint(msg, true);
    Speech.say(type === 'fruit' ? 'same-fruit' : 'same-egg');
    Sound.play('wrong');
    cardEls[idxA].classList.add('shake');
    cardEls[idxB].classList.add('shake');

    state.hearts = Math.max(0, state.hearts - 1);
    updateHearts(true);

    const lostAll = state.hearts <= 0;
    later(() => {
      [idxA, idxB].forEach((idx) => {
        state.deck[idx].flipped = false;
        cardEls[idx].classList.remove('flipped', 'shake');
        cardEls[idx].setAttribute('aria-label', `卡片 ${idx + 1}`);
      });
      if (lostAll) {
        later(() => finishLose(), 500);
      } else {
        state.lock = false;
        setHint('没关系，再试一次：一张水果 + 一张蛋！');
      }
    }, 1200);
  }

  function handleMatch(idxA, idxB, fruitCard, fruitIdx) {
    state.lock = true;
    state.firstPick = -1;
    state.deck[idxA].matched = true;
    state.deck[idxB].matched = true;
    cardEls[idxA].classList.add('matched');
    cardEls[idxB].classList.add('matched');

    const nestIdx = Math.min(NESTS.length - 1, Math.floor(state.delivered / PER_NEST));
    const slotIdx = state.delivered % PER_NEST;
    const nest = NESTS[nestIdx];
    const targetSlot = slotEls[nestIdx][slotIdx];

    setHint(`配对成功！${fruitCard.fruit.name}送给${nest.name}吃！`);
    Speech.say(`match-${fruitCard.fruit.id}-${nest.id}`);
    Sound.play('match');

    const sourceEl = cardEls[fruitIdx];
    flyFruit(fruitCard.fruit, sourceEl, targetSlot, () => {
      targetSlot.innerHTML = fruitCard.fruit.svg;
      targetSlot.classList.add('filled');
      Sound.play('munch');
      Speech.say('munch');
      const nEl = nestEls[nestIdx];
      nEl.classList.add('munch');
      later(() => nEl.classList.remove('munch'), 1100);

      state.nestFilled[nestIdx] += 1;
      state.delivered += 1;

      if (state.nestFilled[nestIdx] >= PER_NEST) {
        nEl.classList.add('done');
        const nameEl = nEl.querySelector('.nest-name');
        nameEl.textContent = `${nest.name} 饱啦`;
      }

      if (state.delivered >= TOTAL_PAIRS) {
        later(() => finishWin(), 450);
      } else {
        later(() => {
          state.lock = false;
          setHint('真棒！继续找一张水果和一张蛋吧！');
        }, 550);
      }
    });
  }

  function flyFruit(fruit, fromEl, toEl, done) {
    let finished = false;
    const finish = () => { if (finished) return; finished = true; el.remove(); done && done(); };
    const f = fromEl.getBoundingClientRect();
    const t = toEl.getBoundingClientRect();
    const sx = f.left + f.width / 2;
    const sy = f.top + f.height / 2;
    const ex = t.left + t.width / 2;
    const ey = t.top + t.height / 2;
    const dx = ex - sx;
    const dy = ey - sy;

    const el = document.createElement('div');
    el.className = 'fly-fruit';
    el.innerHTML = fruit.svg;
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    fxLayer.appendChild(el);

    try {
      const anim = el.animate([
        { transform: 'translate(0,0) scale(.7) rotate(0deg)', opacity: 0.5 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(1.2) rotate(-14deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(.85) rotate(10deg)`, opacity: 1 }
      ], { duration: 620, easing: 'cubic-bezier(.3,.1,.4,1)', fill: 'forwards' });
      if (anim && anim.finished) anim.finished.then(finish).catch(finish);
      else later(finish, 640);
    } catch (e) {
      finish();
    }
  }

  function confettiBurst(count) {
    const emojis = ['🎉', '⭐', '🍎', '🍐', '💛', '✨', '🥚', '🌟'];
    for (let i = 0; i < count; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.textContent = emojis[Math.floor(rand() * emojis.length)];
      c.style.left = (rand() * 100) + 'vw';
      c.style.setProperty('--s', (0.7 + rand() * 0.8).toFixed(2));
      c.style.setProperty('--r', Math.round((rand() * 2 - 1) * 720) + 'deg');
      c.style.animationDuration = (2.2 + rand() * 1.8).toFixed(2) + 's';
      c.style.animationDelay = (rand() * 0.8).toFixed(2) + 's';
      fxLayer.appendChild(c);
      later(() => c.remove(), 5200);
    }
  }

  function finishWin() {
    state.over = true;
    state.lock = true;
    setHint('全部喂饱啦！老鹰一家真开心！');
    Sound.play('win');
    Speech.say('win');
    confettiBurst(46);
    later(() => winOverlay.classList.add('show'), 500);
  }

  function finishLose() {
    state.over = true;
    state.lock = true;
    setHint('天黑啦，下一局再来！', true);
    Sound.play('lose');
    Speech.say('lose');
    later(() => loseOverlay.classList.add('show'), 350);
  }

  /* ==================== Controls ==================== */

  function toggleSound() {
    const on = !(Sound.enabled && Speech.enabled);
    Sound.enabled = on;
    Speech.enabled = on;
    soundBtn.textContent = on ? '🔊' : '🔇';
    soundBtn.classList.toggle('off', !on);
    soundBtn.setAttribute('aria-label', on ? '关闭声音' : '打开声音');
    if (!on) Speech.stop();
    else Sound.play('click');
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenBtn() {
    const on = isFullscreen();
    fullBtn.classList.toggle('active', on);
    fullBtn.setAttribute('aria-label', on ? '退出全屏' : '全屏');
    fullBtn.title = on ? '退出全屏' : '全屏';
  }

  function toggleFullscreen() {
    if (isFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        const p = exit.call(document);
        if (p && p.catch) p.catch(() => {});
      }
    } else {
      const root = document.documentElement;
      const req = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!req) return;
      const p = req.call(root);
      if (p && p.catch) p.catch(() => {});
    }
  }

  function bindControls() {
    $('#btn-start').addEventListener('click', () => {
      Sound.ensure();
      Sound.play('click');
      startRound(true);
    });
    $('#btn-again').addEventListener('click', () => {
      Sound.play('click');
      startRound(true);
    });
    $('#btn-retry').addEventListener('click', () => {
      Sound.play('click');
      startRound(true);
    });
    $('#btn-restart').addEventListener('click', () => {
      if (!state.started) return;
      Sound.play('click');
      startRound(true);
    });
    soundBtn.addEventListener('click', toggleSound);
    fullBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFullscreenBtn);
    document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);
    syncFullscreenBtn();
  }

  /* ==================== Init ==================== */

  buildLogoAndPanels();
  buildNests();
  buildHearts();
  // Build an opening board behind the start overlay so the scene is already alive.
  state.deck = makeDeck();
  buildBoard();
  bindControls();

  // Small debug/test surface (used by automated checks).
  window.__eagle = {
    snapshot() {
      return {
        started: state.started,
        lock: state.lock,
        over: state.over,
        hearts: state.hearts,
        delivered: state.delivered,
        total: TOTAL_PAIRS,
        firstPick: state.firstPick,
        nestFilled: [...state.nestFilled],
        deck: state.deck.map(c => ({ type: c.type, fruit: c.fruit ? c.fruit.id : null, flipped: c.flipped, matched: c.matched }))
      };
    },
    startRound: () => startRound(false),
    flip: (i) => onCardClick(i)
  };
})();
