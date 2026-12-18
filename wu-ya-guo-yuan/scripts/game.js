(() => {
  'use strict';

  const FRUITS = {
    apple: { name: '苹果', icon: 'f-apple' },
    pear: { name: '梨', icon: 'f-pear' },
    plum: { name: '李子', icon: 'f-plum' },
    cherry: { name: '樱桃', icon: 'f-cherry' },
  };
  const FRUIT_KEYS = Object.keys(FRUITS);
  const newBasket = () => FRUIT_KEYS.reduce((o, k) => { o[k] = 0; return o; }, {});
  const DICE_FACES = [...FRUIT_KEYS, 'basket', 'crow'];
  const FACE_ICON = { apple: 'f-apple', pear: 'f-pear', plum: 'f-plum', cherry: 'f-cherry', basket: 'i-basket', crow: 'i-crow' };
  const VIEWBOX = {
    'f-apple': '0 0 40 40', 'f-pear': '0 0 40 40', 'f-plum': '0 0 40 40', 'f-cherry': '0 0 40 40',
    'i-basket': '0 0 64 56', 'i-crow': '0 0 80 80', 'i-gate': '0 0 64 52',
    'i-home': '0 0 24 24', 'i-sound': '0 0 24 24', 'i-mute': '0 0 24 24',
    'i-full': '0 0 24 24', 'i-full-exit': '0 0 24 24',
  };
  const PER_TREE = 10;
  const TOTAL = PER_TREE * FRUIT_KEYS.length;
  const CROW_STEPS = 12;
  const ROLL_MS = 900;
  const SOUND_KEY = 'crow-orchard-sound';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const iconSvg = (id, cls = '') => `<svg class="${cls}" viewBox="${VIEWBOX[id] || '0 0 40 40'}" aria-hidden="true"><use href="#${id}"/></svg>`;

  const el = {
    turnPill: $('#turnPill'), turnText: $('#turnText'),
    soundBtn: $('#soundBtn'), homeBtn: $('#homeBtn'), fullBtn: $('#fullBtn'),
    road: $('#road'), crow: $('#crow'), stones: $$('.slot.stone'),
    die: $('#die'), dieFace: $('#dieFace'), dieLabel: $('#dieLabel'),
    hint: $('#hint'),
    baskets: $('#baskets'), basketEls: $$('.basket'),
    homeScreen: $('#homeScreen'), endScreen: $('#endScreen'),
    start1: $('#start1'), start2: $('#start2'),
    endCard: $('#endCard'), endIcon: $('#endIcon'), endTitle: $('#endTitle'), endDesc: $('#endDesc'), endStats: $('#endStats'),
    againBtn: $('#againBtn'), endHomeBtn: $('#endHomeBtn'), listenBtn: $('#listenBtn'),
  };

  const state = {
    screen: 'home',      // home | playing | over
    players: 1,
    current: 0,
    phase: 'idle',       // idle | rolling | picking | resolving | over
    trees: {},
    baskets: [newBasket(), newBasket()],
    crowPos: 0,
    dieFace: null,
    pending: null,       // { type: 'fruit', fruit, picksLeft } | { type: 'basket', picksLeft }
    wasted: null,
    won: false,
    soundOn: true,
  };

  let timers = [];
  let rollingTimer = null;
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
    if (rollingTimer) { clearInterval(rollingTimer); rollingTimer = null; }
  }

  /* ---------------- sound ---------------- */
  const sfx = (() => {
    let ctx = null;
    function ac() {
      if (!state.soundOn) return null;
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch { return null; }
    }
    function tone({ freq = 440, to = freq, dur = 0.15, type = 'sine', gain = 0.15, delay = 0 }) {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    function noise({ dur = 0.05, gain = 0.1, delay = 0, freq = 1500 }) {
      const c = ac(); if (!c) return;
      const t0 = c.currentTime + delay;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
      const g = c.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(c.destination);
      src.start(t0);
    }
    return {
      harvest() { tone({ freq: 660, dur: 0.1, type: 'triangle', gain: 0.18 }); tone({ freq: 990, dur: 0.14, type: 'triangle', gain: 0.16, delay: 0.07 }); },
      wrong() { tone({ freq: 190, to: 120, dur: 0.18, type: 'square', gain: 0.05 }); },
      prompt() { tone({ freq: 520, to: 700, dur: 0.12, type: 'sine', gain: 0.1 }); },
      roll() { for (let i = 0; i < 5; i++) noise({ dur: 0.04, gain: 0.12, delay: i * 0.13, freq: 1800 }); },
      hop() { tone({ freq: 150, to: 70, dur: 0.16, type: 'sine', gain: 0.25 }); },
      crow() {
        tone({ freq: 560, to: 300, dur: 0.2, type: 'sawtooth', gain: 0.11 });
        tone({ freq: 520, to: 280, dur: 0.22, type: 'sawtooth', gain: 0.11, delay: 0.24 });
      },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.18, delay: i * 0.13 })); },
      lose() { [440, 370, 294, 220].forEach((f, i) => tone({ freq: f, dur: 0.26, type: 'sawtooth', gain: 0.07, delay: i * 0.16 })); },
      tap() { tone({ freq: 800, dur: 0.05, type: 'sine', gain: 0.08 }); },
      start() { [392, 523, 659].forEach((f, i) => tone({ freq: f, dur: 0.15, type: 'triangle', gain: 0.14, delay: i * 0.09 })); },
    };
  })();

  /* ---------------- voice ---------------- */
  const voice = (() => {
    const cache = new Map();
    const queue = [];
    let current = null;
    let playTimer = null;
    let activeEl = null;
    function getAudio(key) {
      let a = cache.get(key);
      if (!a) {
        a = new Audio(`audio/${key}.mp3`);
        a.preload = 'auto';
        a.volume = 0.95;
        cache.set(key, a);
      }
      return a;
    }
    function preload(keys) { keys.forEach((k) => getAudio(k)); }
    function setActiveEl(node) {
      if (activeEl) activeEl.classList.remove('speaking');
      activeEl = node || null;
      if (activeEl) activeEl.classList.add('speaking');
    }
    function stop() {
      queue.length = 0;
      clearTimeout(playTimer); playTimer = null;
      if (current) {
        const a = current.audio;
        current = null;
        a.onended = a.onerror = null;
        try { a.pause(); a.currentTime = 0; } catch { /* ignore */ }
      }
      setActiveEl(null);
    }
    function next() {
      clearTimeout(playTimer); playTimer = null;
      if (current) return;
      if (!state.soundOn || !queue.length) { setActiveEl(null); return; }
      const item = queue[0];
      const wait = item.at - performance.now();
      if (wait > 0) { playTimer = setTimeout(next, wait); return; }
      queue.shift();
      const audio = getAudio(item.key);
      current = { audio };
      setActiveEl(item.el || null);
      const done = () => {
        if (!current || current.audio !== audio) return;
        current = null;
        next();
      };
      audio.onended = done;
      audio.onerror = done;
      try { audio.currentTime = 0; } catch { /* ignore */ }
      const pr = audio.play();
      if (pr && pr.catch) pr.catch(done);
    }
    function say(key, opts = {}) {
      if (!state.soundOn || !key) return;
      const { interrupt = true, delay = 0, el = null } = opts;
      if (interrupt) stop();
      queue.push({ key, el, at: performance.now() + delay });
      if (!current && !playTimer) next();
    }
    return { say, stop, preload };
  })();

  /* ---------------- build trees ---------------- */
  const treeEls = {};
  const fruitEls = {};
  FRUIT_KEYS.forEach((key) => {
    const tree = $(`.tree[data-fruit="${key}"]`);
    const box = $('.fruits', tree);
    treeEls[key] = tree;
    fruitEls[key] = [];
    for (let i = 0; i < PER_TREE; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'fruit');
      s.setAttribute('viewBox', '0 0 40 40');
      s.setAttribute('aria-hidden', 'true');
      const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      u.setAttribute('href', `#${FRUITS[key].icon}`);
      s.appendChild(u);
      box.appendChild(s);
      fruitEls[key].push(s);
    }
    tree.addEventListener('click', () => tryPick(key));
  });

  function resetFruitEls() {
    FRUIT_KEYS.forEach((key) => fruitEls[key].forEach((f) => f.classList.remove('picked', 'gone')));
  }

  /* ---------------- helpers ---------------- */
  const totalRemaining = () => FRUIT_KEYS.reduce((n, k) => n + state.trees[k], 0);
  const totalPicked = () => TOTAL - totalRemaining();

  function shake(node) {
    node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake');
    setTimeout(() => node.classList.remove('shake'), 420);
  }
  function bump(node) {
    node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump');
    setTimeout(() => node.classList.remove('bump'), 380);
  }
  function popFruit(fruit) {
    const list = fruitEls[fruit];
    let target = null;
    for (let i = list.length - 1; i >= 0; i--) { if (!list[i].classList.contains('picked')) { target = list[i]; break; } }
    if (!target) return;
    target.classList.add('picked');
    setTimeout(() => target.classList.add('gone'), 340);
    const plus = document.createElement('span');
    plus.className = 'plus';
    plus.textContent = '+1';
    treeEls[fruit].appendChild(plus);
    setTimeout(() => plus.remove(), 760);
  }

  /* ---------------- render ---------------- */
  function renderDie() {
    const f = state.dieFace;
    el.die.dataset.face = f || 'none';
    el.dieFace.innerHTML = f ? iconSvg(FACE_ICON[f]) : '<span class="die-pips"></span>';
    el.die.disabled = !(state.screen === 'playing' && state.phase === 'idle');
    el.die.classList.toggle('rolling', state.phase === 'rolling');
    el.dieLabel.textContent =
      state.screen !== 'playing' ? '点我掷骰子'
      : state.phase === 'idle' ? '点我掷骰子'
      : state.phase === 'rolling' ? '掷骰子…'
      : state.phase === 'picking' ? '先摘水果哦'
      : '…';
  }

  function renderHint() {
    let html = '';
    let tone = '';
    if (state.screen === 'playing') {
      const two = state.players === 2;
      const who = two ? `玩家 ${state.current + 1}` : '你';
      if (state.phase === 'idle') {
        html = `<span class="p-dot p${state.current}"></span>轮到 <b>${who}</b> 掷骰子`;
      } else if (state.phase === 'rolling') {
        html = '骰子转起来啦…';
      } else if (state.phase === 'picking' && state.pending) {
        const p = state.pending;
        tone = 'pick';
        if (p.type === 'fruit') {
          const fr = FRUITS[p.fruit];
          html = `摘一个${iconSvg(fr.icon, 'hint-ic')}<b>${fr.name}</b>！点一下那棵树`;
        } else {
          html = p.picksLeft >= 2
            ? '幸运篮子！任选一棵树摘 <b>2</b> 个水果'
            : '幸运篮子！再任选一棵树摘 <b>1</b> 个水果';
        }
      } else if (state.phase === 'resolving') {
        if (state.wasted) {
          html = `${FRUITS[state.wasted].name}已经摘完啦，这次没摘到`;
          tone = 'warn';
        } else if (state.dieFace === 'crow') {
          tone = 'warn';
          html = state.crowPos >= CROW_STEPS
            ? '乌鸦走到果园大门了！'
            : `乌鸦向前走了一步！还差 <b>${CROW_STEPS - state.crowPos}</b> 步到大门`;
        } else {
          html = '摘到啦！';
          tone = 'good';
        }
      }
    }
    el.hint.innerHTML = html;
    el.hint.dataset.tone = tone;
    el.hint.style.visibility = state.screen === 'playing' ? 'visible' : 'hidden';
  }

  function renderBaskets() {
    const two = state.players === 2;
    el.basketEls.forEach((b, i) => {
      const show = i === 0 || two;
      b.hidden = !show;
      if (!show) return;
      const counts = state.baskets[i];
      const total = FRUIT_KEYS.reduce((n, k) => n + counts[k], 0);
      b.dataset.player = two ? String(i) : 'solo';
      b.classList.toggle('active', state.screen === 'playing' && i === state.current);
      $('.basket-label', b).textContent = two ? `玩家 ${i + 1}` : '我的果篮';
      $('.basket-badge', b).textContent = total;
      $$('.bf', b).forEach((node) => {
        const n = counts[node.dataset.fruit];
        node.classList.toggle('zero', n === 0);
        $('b', node).textContent = n;
      });
    });
  }

  function render() {
    if (state.players === 1) {
      el.turnPill.dataset.player = 'solo';
      el.turnText.textContent = '你的回合';
    } else {
      el.turnPill.dataset.player = String(state.current);
      el.turnText.textContent = `玩家 ${state.current + 1} 的回合`;
    }
    el.turnPill.style.visibility = state.screen === 'home' ? 'hidden' : 'visible';

    const p = state.pending;
    FRUIT_KEYS.forEach((key) => {
      const tree = treeEls[key];
      const n = state.trees[key];
      $('.count', tree).textContent = n;
      tree.classList.toggle('empty', n === 0);
      const active = state.screen === 'playing' && state.phase === 'picking' && !!p && n > 0 && (p.type === 'basket' || p.fruit === key);
      tree.classList.toggle('active', active);
      tree.classList.toggle('basket-pick', active && p.type === 'basket');
    });

    el.road.style.setProperty('--pos', state.crowPos);
    el.road.style.setProperty('--slots', CROW_STEPS + 1);
    el.road.dataset.pos = state.crowPos;
    el.stones.forEach((s, i) => s.classList.toggle('passed', i + 1 <= state.crowPos));
    el.road.classList.toggle('danger', state.crowPos >= CROW_STEPS);

    renderBaskets();
    renderDie();
    renderHint();
  }

  /* ---------------- game flow ---------------- */
  const turnVoiceKey = () => (state.players === 2 ? `turn_p${state.current + 1}` : 'turn_solo');

  function startGame(players) {
    clearTimers();
    state.screen = 'playing';
    state.players = players;
    state.current = 0;
    state.phase = 'idle';
    state.crowPos = 0;
    state.dieFace = null;
    state.pending = null;
    state.wasted = null;
    state.won = false;
    FRUIT_KEYS.forEach((k) => { state.trees[k] = PER_TREE; });
    state.baskets = [newBasket(), newBasket()];
    resetFruitEls();
    el.homeScreen.classList.remove('show');
    el.endScreen.classList.remove('show');
    voice.stop();
    sfx.start();
    render();
    voice.say('start');
    voice.say(turnVoiceKey(), { interrupt: false });
  }

  function rollDie() {
    if (state.screen !== 'playing' || state.phase !== 'idle') return;
    clearTimers();
    state.phase = 'rolling';
    state.wasted = null;
    const face = DICE_FACES[Math.floor(Math.random() * DICE_FACES.length)];
    sfx.roll();
    voice.say('rolling');
    rollingTimer = setInterval(() => {
      state.dieFace = DICE_FACES[Math.floor(Math.random() * DICE_FACES.length)];
      renderDie();
    }, 80);
    render();
    later(() => {
      clearInterval(rollingTimer); rollingTimer = null;
      state.dieFace = face;
      resolveRoll(face);
    }, ROLL_MS);
  }

  function resolveRoll(face) {
    if (face === 'crow') {
      state.phase = 'resolving';
      state.crowPos = Math.min(CROW_STEPS, state.crowPos + 1);
      render();
      sfx.crow();
      voice.say(state.crowPos >= CROW_STEPS ? 'crow_gate' : `crow_${CROW_STEPS - state.crowPos}`, { delay: 240 });
      later(() => sfx.hop(), 380);
      el.crow.classList.remove('hop'); void el.crow.offsetWidth; el.crow.classList.add('hop');
      later(() => el.crow.classList.remove('hop'), 620);
      later(() => {
        if (state.crowPos >= CROW_STEPS) endGame(false);
        else nextTurn({ queueVoice: true });
      }, 900);
      return;
    }
    if (face === 'basket') {
      const left = Math.min(2, totalRemaining());
      if (left <= 0) { nextTurn(); return; }
      state.phase = 'picking';
      state.pending = { type: 'basket', picksLeft: left };
      render();
      sfx.prompt();
      voice.say(left >= 2 ? 'basket2' : 'basket1', { interrupt: false });
      return;
    }
    if (state.trees[face] > 0) {
      state.phase = 'picking';
      state.pending = { type: 'fruit', fruit: face, picksLeft: 1 };
      render();
      sfx.prompt();
      voice.say(`pick_${face}`, { interrupt: false });
    } else {
      state.phase = 'resolving';
      state.wasted = face;
      render();
      sfx.wrong();
      voice.say(`wasted_${face}`, { interrupt: false });
      later(() => { state.wasted = null; nextTurn({ queueVoice: true }); }, 1300);
    }
  }

  function tryPick(fruit) {
    if (state.screen !== 'playing') return;
    const tree = treeEls[fruit];
    if (state.phase !== 'picking' || !state.pending) { shake(tree); return; }
    const p = state.pending;
    const ok = state.trees[fruit] > 0 && (p.type === 'basket' || p.fruit === fruit);
    if (!ok) {
      shake(tree); sfx.wrong();
      voice.say('wrong_pick');
      if (p.type === 'fruit') voice.say(`pick_${p.fruit}`, { interrupt: false });
      else voice.say(p.picksLeft >= 2 ? 'basket2' : 'basket1', { interrupt: false });
      return;
    }

    state.trees[fruit] -= 1;
    state.baskets[state.current][fruit] += 1;
    popFruit(fruit);
    sfx.harvest();
    bump(el.basketEls[state.current]);
    p.picksLeft -= 1;

    voice.say(`got_${fruit}`);
    if (p.picksLeft > 0) {
      render();
      voice.say('basket1', { interrupt: false });
      return;
    }

    state.pending = null;
    state.phase = 'resolving';
    render();
    if (totalRemaining() === 0) {
      later(() => endGame(true), 700);
    } else {
      later(() => nextTurn({ queueVoice: true }), 500);
    }
  }

  function nextTurn(opts = {}) {
    if (state.screen !== 'playing') return;
    state.current = (state.current + 1) % state.players;
    state.phase = 'idle';
    state.pending = null;
    state.wasted = null;
    render();
    voice.say(turnVoiceKey(), { interrupt: !opts.queueVoice });
  }

  function endGame(won) {
    clearTimers();
    state.won = won;
    state.screen = 'over';
    state.phase = 'over';
    state.pending = null;
    state.wasted = null;
    render();
    const picked = totalPicked();
    el.endCard.classList.toggle('lose', !won);
    if (won) {
      el.endIcon.innerHTML = iconSvg('i-basket');
      el.endTitle.textContent = '大丰收！';
      el.endDesc.textContent = state.players === 2
        ? `你们俩合作抢在乌鸦前面，摘完了全部 ${TOTAL} 个水果！`
        : `你抢在乌鸦前面摘完了全部 ${TOTAL} 个水果！`;
      el.endStats.innerHTML = `<span class="stat">已摘水果<b>${picked}/${TOTAL}</b></span><span class="stat">乌鸦只走了<b>${state.crowPos} 步</b></span>`;
      sfx.win();
      voice.say('win', { interrupt: false });
    } else {
      el.endIcon.innerHTML = iconSvg('i-crow');
      el.endTitle.textContent = '乌鸦先到啦！';
      el.endDesc.textContent = `还差 ${totalRemaining()} 个水果就摘完了，下次一定行！`;
      el.endStats.innerHTML = `<span class="stat">已摘水果<b>${picked}/${TOTAL}</b></span><span class="stat">乌鸦走了<b>${state.crowPos} 步</b></span>`;
      sfx.lose();
      voice.say('lose', { interrupt: false });
    }
    later(() => el.endScreen.classList.add('show'), 350);
  }

  function goHome() {
    clearTimers();
    voice.stop();
    state.screen = 'home';
    state.phase = 'idle';
    state.players = 1;
    state.current = 0;
    state.crowPos = 0;
    state.dieFace = null;
    state.pending = null;
    state.wasted = null;
    FRUIT_KEYS.forEach((k) => { state.trees[k] = PER_TREE; });
    state.baskets = [newBasket(), newBasket()];
    resetFruitEls();
    el.endScreen.classList.remove('show');
    el.homeScreen.classList.add('show');
    el.homeBtn.classList.remove('confirm');
    render();
  }

  /* ---------------- controls ---------------- */
  function updateSoundBtn() {
    el.soundBtn.innerHTML = iconSvg(state.soundOn ? 'i-sound' : 'i-mute');
  }

  try { state.soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch { state.soundOn = true; }
  updateSoundBtn();

  el.soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    try { localStorage.setItem(SOUND_KEY, state.soundOn ? 'on' : 'off'); } catch { /* ignore */ }
    updateSoundBtn();
    if (!state.soundOn) voice.stop();
    else sfx.tap();
  });

  let homeArmed = null;
  el.homeBtn.addEventListener('click', () => {
    if (state.screen !== 'playing') { goHome(); return; }
    if (el.homeBtn.classList.contains('confirm')) {
      clearTimeout(homeArmed);
      el.homeBtn.classList.remove('confirm');
      goHome();
    } else {
      el.homeBtn.classList.add('confirm');
      homeArmed = setTimeout(() => el.homeBtn.classList.remove('confirm'), 2200);
    }
  });

  const fsRoot = document.documentElement;
  const canFullscreen = !!(fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen);
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  function updateFullBtn() {
    const on = !!fsElement();
    el.fullBtn.innerHTML = iconSvg(on ? 'i-full-exit' : 'i-full');
    el.fullBtn.setAttribute('aria-label', on ? '退出全屏' : '全屏');
  }
  if (!canFullscreen) {
    el.fullBtn.hidden = true;
  } else {
    updateFullBtn();
    el.fullBtn.addEventListener('click', () => {
      if (fsElement()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else {
        const p = (fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen).call(fsRoot);
        if (p && p.catch) p.catch(() => {});
      }
      sfx.tap();
    });
    document.addEventListener('fullscreenchange', updateFullBtn);
    document.addEventListener('webkitfullscreenchange', updateFullBtn);
  }

  el.start1.addEventListener('click', () => startGame(1));
  el.start2.addEventListener('click', () => startGame(2));
  el.againBtn.addEventListener('click', () => startGame(state.players));
  el.endHomeBtn.addEventListener('click', goHome);
  el.die.addEventListener('click', rollDie);

  /* ---------------- home voice ---------------- */
  let homeIntroDone = false;
  el.listenBtn.addEventListener('click', () => {
    homeIntroDone = true;
    voice.say('home_welcome', { el: el.listenBtn });
  });
  $$('.rules li[data-voice]').forEach((li) => {
    const speak = () => { homeIntroDone = true; voice.say(li.dataset.voice, { el: li }); };
    li.addEventListener('click', speak);
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); speak(); }
    });
  });
  el.homeScreen.addEventListener('pointerdown', (e) => {
    if (homeIntroDone) return;
    if (e.target.closest('#listenBtn, .rules li[data-voice], #start1, #start2')) return;
    homeIntroDone = true;
    voice.say('home_welcome', { el: el.listenBtn });
  });

  voice.preload([
    'home_welcome', 'rule_1', 'rule_2', 'rule_3', 'rule_4', 'start', 'turn_solo', 'turn_p1', 'turn_p2',
    'rolling', 'pick_apple', 'pick_pear', 'pick_plum', 'pick_cherry', 'basket1', 'basket2',
    'got_apple', 'got_pear', 'got_plum', 'got_cherry', 'wasted_apple', 'wasted_pear', 'wasted_plum', 'wasted_cherry',
    'wrong_pick', 'crow_gate', 'win', 'lose',
    ...Array.from({ length: 11 }, (_, i) => `crow_${i + 1}`),
  ]);

  FRUIT_KEYS.forEach((k) => { state.trees[k] = PER_TREE; });
  render();
})();
