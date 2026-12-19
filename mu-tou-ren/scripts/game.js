(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);

  const VOICE_DIR = './voice/';
  const LS_SOUND = 'mtr_sound_v1';
  const LS_DIFF = 'mtr_diff_v1';

  const DIFFS = {
    slow: { greenMin: 3200, greenMax: 4200, redMin: 1400, redMax: 1900, grace: 600, walk: 0.085, knock: 0.10, lives: 3 },
    fast: { greenMin: 2100, greenMax: 3000, redMin: 1000, redMax: 1500, grace: 420, walk: 0.105, knock: 0.12, lives: 3 },
  };

  const st = {
    screen: 'home',
    mode: 1,
    diff: 'slow',
    phase: null,
    phaseEnd: 0,
    watchStart: 0,
    watchEnd: 0,
    round: 0,
    overlay: null,
    catchIdx: 0,
    safeIdx: 0,
    almostSaid: false,
    howOpen: false,
  };
  const players = [];
  let timers = [];
  let bannerTimer = 0;
  let rafLast = performance.now();

  const cfg = () => DIFFS[st.diff];

  /* ---------------- 声音 ---------------- */
  let soundOn = localStorage.getItem(LS_SOUND) !== '0';
  const voice = new Audio();
  voice.preload = 'auto';
  let lastSayKey = '';
  let lastSayAt = 0;

  function say(key, opts = {}) {
    if (!soundOn && !opts.force) return;
    const now = performance.now();
    if (!opts.force && key === lastSayKey && now - lastSayAt < 450) return;
    lastSayKey = key;
    lastSayAt = now;
    try { voice.pause(); } catch (_) {}
    voice.src = VOICE_DIR + key + '.mp3';
    try { voice.currentTime = 0; } catch (_) {}
    const p = voice.play();
    if (p && p.catch) p.catch(() => {});
  }
  function haltVoice() {
    lastSayKey = '';
    try { voice.pause(); } catch (_) {}
  }

  let actx = null;
  function getCtx() {
    if (!soundOn) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (_) { return null; }
    }
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
    const c = getCtx();
    if (!c) return;
    try {
      const t = c.currentTime + when;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.04);
    } catch (_) {}
  }
  const sfx = {
    pop() { tone(520, 0.09, 'triangle', 0.12, 0, 760); },
    tick() { tone(880, 0.07, 'square', 0.045); },
    whoosh() { tone(320, 0.22, 'sawtooth', 0.05, 0, 900); },
    boing() { tone(360, 0.28, 'triangle', 0.16, 0, 120); tone(220, 0.3, 'sine', 0.11, 0.05, 90); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, 'triangle', 0.13, i * 0.12)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.26, 'triangle', 0.11, i * 0.15)); },
    safe() { tone(784, 0.1, 'sine', 0.08); tone(1047, 0.14, 'sine', 0.08, 0.09); },
  };

  function setSound(on) {
    soundOn = !!on;
    localStorage.setItem(LS_SOUND, soundOn ? '1' : '0');
    $$('.sound-use').forEach((u) => u.setAttribute('href', soundOn ? '#i-sound-on' : '#i-sound-off'));
    const btn = $('#btnSound span');
    if (btn) btn.textContent = soundOn ? '声音' : '静音';
    if (soundOn) sfx.pop();
    else haltVoice();
  }

  /* ---------------- 计时器 / 横幅 ---------------- */
  function schedule(delay, fn) {
    const id = setTimeout(() => {
      timers = timers.filter((t) => t !== id);
      fn();
    }, Math.max(0, delay));
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function banner(text, kind) {
    const b = $('#banner');
    b.textContent = text;
    b.className = 'banner ' + kind;
    void b.offsetWidth;
    b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => b.classList.remove('show'), 1250);
  }

  /* ---------------- 首页 ---------------- */
  function setDiff(d, silent) {
    st.diff = DIFFS[d] ? d : 'slow';
    localStorage.setItem(LS_DIFF, st.diff);
    $('#diffSlow').classList.toggle('on', st.diff === 'slow');
    $('#diffFast').classList.toggle('on', st.diff === 'fast');
    if (!silent) sfx.pop();
  }

  let welcomed = false;
  function openHow() {
    st.howOpen = true;
    const m = $('#howModal');
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    selectHowStep('howto_1', true);
  }
  function closeHow(silent) {
    if (!st.howOpen) return;
    st.howOpen = false;
    const m = $('#howModal');
    m.classList.remove('show');
    m.setAttribute('aria-hidden', 'true');
    if (!silent) { haltVoice(); sfx.pop(); }
  }
  function selectHowStep(key, speak) {
    $$('.how-step').forEach((s) => s.classList.toggle('active', s.dataset.key === key));
    if (speak) say(key, { force: true });
  }

  /* ---------------- 游戏页面构建 ---------------- */
  function buildLanes() {
    const lanesEl = $('#lanes');
    lanesEl.innerHTML = '';
    players.length = 0;
    lanesEl.classList.toggle('single', st.mode === 1);
    const n = st.mode === 1 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const lane = document.createElement('div');
      lane.className = 'lane p' + (i + 1);
      const name = n === 1 ? '小熊' : (i === 0 ? '1号 小熊' : '2号 小兔');
      lane.innerHTML =
        '<div class="lane-head">' +
          '<span class="p-badge">' + name + '</span>' +
          '<div class="hearts"></div>' +
        '</div>' +
        '<div class="track">' +
          '<div class="finish"><svg viewBox="0 0 24 24"><use href="#i-star"/></svg><span>终点</span></div>' +
          '<div class="runner"><svg viewBox="0 0 120 140"><use href="#runner-' + (i === 0 ? 'bear' : 'bunny') + '"/></svg></div>' +
          '<div class="caught-stamp">被发现啦！</div>' +
        '</div>' +
        '<div class="hold-hint"><svg viewBox="0 0 24 24"><use href="#i-up"/></svg><span>按住走路</span></div>';
      lanesEl.appendChild(lane);
      players.push({
        idx: i,
        progress: 0,
        lives: 0,
        out: false,
        caughtRound: false,
        pointers: new Set(),
        debugHold: false,
        el: lane,
        runnerEl: lane.querySelector('.runner'),
        heartsEl: lane.querySelector('.hearts'),
        hintEl: lane.querySelector('.hold-hint span'),
      });
    }
  }

  function updateHearts() {
    const max = cfg().lives;
    for (const p of players) {
      let html = '';
      for (let i = 0; i < max; i++) {
        html += '<svg class="heart' + (i < p.lives ? '' : ' lost') + '" viewBox="0 0 24 24"><use href="#i-heart"/></svg>';
      }
      p.heartsEl.innerHTML = html;
    }
  }

  function applyProgress() {
    for (const p of players) {
      p.runnerEl.style.setProperty('--p', p.progress.toFixed(4));
    }
  }

  const isHolding = (p) => p.pointers.size > 0 || p.debugHold;

  function updateHoldsVisual(now) {
    const inWatch = st.phase === 'watch';
    const pastGrace = inWatch && now - st.watchStart > cfg().grace;
    for (const p of players) {
      const h = isHolding(p) && !p.out;
      p.el.classList.toggle('holding', h);
      p.el.classList.toggle('danger', h && inWatch && !pastGrace && !p.caughtRound);
      p.runnerEl.classList.toggle('walking', h && st.phase === 'go');
    }
  }

  function setPhaseUi() {
    const lanesEl = $('#lanes');
    lanesEl.classList.remove('is-go', 'is-watch', 'is-settle');
    let hint = '准备好…';
    if (st.phase === 'go') { lanesEl.classList.add('is-go'); hint = '按住走路'; }
    else if (st.phase === 'watch') { lanesEl.classList.add('is-watch'); hint = '松开！定住！'; }
    else if (st.phase === 'settle') { lanesEl.classList.add('is-settle'); hint = '准备好…'; }
    for (const p of players) p.hintEl.textContent = hint;
  }

  function setCallerTurned(on) {
    $('#caller').classList.toggle('turned', !!on);
  }
  function setLight(kind) {
    const light = $('#light');
    light.classList.toggle('watch', kind === 'watch');
    $('#lightText').textContent = kind === 'watch' ? '不能动！' : '可以走！';
  }
  function setChant(n) {
    const bubble = $('#chantBubble');
    bubble.classList.toggle('watch', n >= 4);
    $$('.chant-num', bubble).forEach((el) => el.classList.toggle('on', Number(el.dataset.n) <= n));
    if (n >= 4) $$('.chant-num', bubble).forEach((el) => el.classList.add('on'));
  }

  /* ---------------- 游戏流程 ---------------- */
  function startGame(mode) {
    st.mode = mode === 2 ? 2 : 1;
    st.screen = 'game';
    st.overlay = null;
    st.round = 0;
    st.catchIdx = 0;
    st.safeIdx = 0;
    st.almostSaid = false;
    clearTimers();
    haltVoice();
    hideOverlay();
    $('#homeScreen').classList.remove('show');
    $('#gameScreen').classList.add('show');
    buildLanes();
    const c = cfg();
    for (const p of players) {
      p.progress = 0;
      p.lives = c.lives;
      p.out = false;
      p.caughtRound = false;
      p.pointers.clear();
      p.debugHold = false;
    }
    updateHearts();
    applyProgress();
    setCallerTurned(false);
    setLight('go');
    setChant(0);
    st.phase = 'settle';
    st.phaseEnd = performance.now() + 1200;
    setPhaseUi();
    banner(st.mode === 1 ? '准备好啦！' : '一人一边，准备好啦！', 'go');
    say(st.mode === 1 ? 'start_1p' : 'start_2p');
  }

  function startGo(now) {
    const c = cfg();
    st.round++;
    const first = st.round === 1;
    let G = rand(c.greenMin, c.greenMax);
    if (first) G = Math.max(G, 3600);
    st.phase = 'go';
    st.phaseEnd = now + G;
    for (const p of players) {
      p.caughtRound = false;
      p.el.classList.remove('caught');
    }
    setCallerTurned(false);
    setLight('go');
    setChant(0);
    setPhaseUi();
    banner('可以走啦！', 'go');
    if (first && st.mode === 2) say('go_tip');
    else if (!first && G >= 2400) say('ready');

    const c1 = Math.max(0, G - 1650);
    const c2 = Math.max(c1 + 200, G - 1080);
    const c3 = Math.max(c2 + 200, G - 520);
    schedule(c1, () => { say('count_1', { force: true }); setChant(1); sfx.tick(); });
    schedule(c2, () => { say('count_2', { force: true }); setChant(2); sfx.tick(); });
    schedule(c3, () => { say('count_3', { force: true }); setChant(3); sfx.tick(); });
    // safety: if timers drift, still turn at G
    schedule(G, () => { if (st.phase === 'go') enterWatch(performance.now()); });
  }

  function enterWatch(now) {
    if (st.overlay) return;
    clearTimers();
    const c = cfg();
    st.phase = 'watch';
    st.watchStart = now;
    const R = rand(c.redMin, c.redMax);
    st.watchEnd = now + c.grace + R;
    setCallerTurned(true);
    setLight('watch');
    setChant(4);
    setPhaseUi();
    banner('木头人！', 'watch');
    say('statue', { force: true });
    sfx.whoosh();
    updateHoldsVisual(now);
  }

  function endWatch(now) {
    if (st.overlay || st.phase !== 'watch') return;
    clearTimers();
    const anyCaught = players.some((p) => p.caughtRound);
    setCallerTurned(false);
    setLight('go');
    setChant(0);
    st.phase = 'settle';
    if (anyCaught) {
      setPhaseUi();
      st.phaseEnd = now + 500;
    } else {
      sfx.safe();
      const key = (st.safeIdx++ % 2) ? 'safe_2' : 'safe_1';
      say(key, { force: true });
      banner('好棒，定住啦！', 'safe');
      setPhaseUi();
      st.phaseEnd = now + 1250;
    }
    for (const p of players) {
      p.el.classList.remove('holding', 'danger');
      p.runnerEl.classList.remove('walking');
    }
  }

  function catchPlayer(p, now) {
    if (!p || p.out || p.caughtRound || st.overlay) return;
    const c = cfg();
    p.caughtRound = true;
    p.lives = Math.max(0, p.lives - 1);
    p.progress = Math.max(0, p.progress - c.knock);
    p.el.classList.remove('caught');
    void p.el.offsetWidth;
    p.el.classList.add('caught', 'holding');
    p.runnerEl.classList.remove('walking');
    sfx.boing();
    if (st.mode === 1) {
      const keys = ['caught_1', 'caught_2', 'caught_3'];
      say(keys[st.catchIdx++ % keys.length], { force: true });
    } else {
      say(p.idx === 0 ? 'p1_caught' : 'p2_caught', { force: true });
    }
    updateHearts();
    applyProgress();
    updateHoldsVisual(now);
    if (p.lives <= 0) {
      p.out = true;
      p.el.classList.add('out');
      p.el.classList.remove('holding', 'danger');
      p.runnerEl.classList.remove('walking');
      if (st.mode === 1) endGame('lose', null);
      else endGame('win', 1 - p.idx);
    }
  }

  function endGame(result, winnerIdx) {
    if (st.overlay) return;
    clearTimers();
    st.phase = null;
    setPhaseUi();
    for (const p of players) {
      p.pointers.clear();
      p.debugHold = false;
      p.el.classList.remove('holding', 'danger', 'caught');
      p.runnerEl.classList.remove('walking');
    }
    let kind = result === 'win' ? 'win' : 'lose';
    let title = '';
    let sub = '';
    let voiceKey = '';
    let puppet = '#puppet-front';

    if (st.mode === 1) {
      if (result === 'win') {
        voiceKey = 'win_1p';
        title = '你赢啦！';
        sub = '走到星星终点啦，真厉害！';
      } else {
        voiceKey = 'lose_1p';
        title = '被发现了三次';
        sub = '没关系，再来一次吧！';
        puppet = '#puppet-back';
      }
    } else {
      const w = winnerIdx;
      const l = 1 - w;
      const wName = w === 0 ? '小熊' : '小兔';
      const lName = l === 0 ? '小熊' : '小兔';
      kind = 'win';
      title = (w + 1) + '号赢啦！';
      if (players[w] && players[w].progress >= 1) {
        voiceKey = w === 0 ? 'p1_win' : 'p2_win';
        sub = wName + '先走到星星终点！';
      } else {
        voiceKey = l === 0 ? 'p1_out' : 'p2_out';
        sub = lName + '被发现了三次，' + wName + '赢啦！';
      }
    }

    st.overlay = { kind, winner: winnerIdx == null ? null : winnerIdx };
    sfx[kind === 'win' ? 'win' : 'lose']();
    say(voiceKey, { force: true });
    showOverlay({ kind, title, sub, puppet, stars: kind === 'win' ? 3 : 0 });
  }

  function showOverlay({ kind, title, sub, puppet, stars }) {
    const card = $('#overlayCard');
    card.classList.toggle('lose', kind === 'lose');
    $('#ovTitle').textContent = title;
    $('#ovSub').textContent = sub;
    $('#ovPuppetUse').setAttribute('href', puppet);
    const starsEl = $('#ovStars');
    starsEl.innerHTML = '';
    for (let i = 0; i < stars; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 24 24');
      s.style.animationDelay = (0.18 + i * 0.15) + 's';
      s.innerHTML = '<use href="#i-star"/>';
      starsEl.appendChild(s);
    }
    const conf = $('#confetti');
    conf.innerHTML = '';
    if (kind === 'win') {
      const colors = ['#ff8a3d', '#ffd45c', '#4aa8ff', '#ff7aa8', '#3fc46a', '#b06bff'];
      for (let i = 0; i < 26; i++) {
        const c = document.createElement('i');
        c.style.setProperty('--x', (Math.random() * 94) + '%');
        c.style.setProperty('--c', colors[i % colors.length]);
        c.style.setProperty('--d', (Math.random() * 0.6) + 's');
        c.style.setProperty('--r', (Math.random() * 360) + 'deg');
        conf.appendChild(c);
      }
    }
    const ov = $('#overlay');
    ov.classList.add('show');
    ov.setAttribute('aria-hidden', 'false');
  }

  function hideOverlay() {
    const ov = $('#overlay');
    ov.classList.remove('show');
    ov.setAttribute('aria-hidden', 'true');
  }

  function goHome() {
    clearTimers();
    haltVoice();
    hideOverlay();
    closeHow(true);
    st.overlay = null;
    st.phase = null;
    st.screen = 'home';
    $('#gameScreen').classList.remove('show');
    $('#homeScreen').classList.add('show');
    updateHoldsVisual(performance.now());
  }

  /* ---------------- 主循环 ---------------- */
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - rafLast) / 1000));
    rafLast = now;
    if (st.screen !== 'game' || !st.phase || st.overlay) return;
    updateHoldsVisual(now);
    const c = cfg();
    if (st.phase === 'go') {
      for (const p of players) {
        if (p.out || !isHolding(p)) continue;
        p.progress = Math.min(1, p.progress + c.walk * dt);
        if (p.progress >= 1) {
          applyProgress();
          endGame('win', p.idx);
          return;
        }
      }
      applyProgress();
      if (!st.almostSaid && now < st.phaseEnd - 1800 && players.some((p) => !p.out && p.progress >= 0.72)) {
        st.almostSaid = true;
        say('almost', { force: true });
      }
      if (now >= st.phaseEnd) enterWatch(now);
    } else if (st.phase === 'watch') {
      if (now - st.watchStart > c.grace) {
        for (const p of players) {
          if (!p.out && isHolding(p)) {
            catchPlayer(p, now);
            if (st.overlay) return;
          }
        }
      }
      if (now >= st.watchEnd) endWatch(now);
    } else if (st.phase === 'settle') {
      if (now >= st.phaseEnd) startGo(now);
    }
  }

  /* ---------------- 输入 ---------------- */
  function playerForX(x) {
    if (st.mode === 1) return 0;
    return x < window.innerWidth / 2 ? 0 : 1;
  }
  function onPointerDown(e) {
    if (st.screen !== 'game' || st.overlay) return;
    if (e.target.closest && e.target.closest('.game-top, .overlay, button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const idx = playerForX(e.clientX);
    const p = players[idx];
    if (!p || p.out) return;
    e.preventDefault();
    p.pointers.add(e.pointerId);
    const now = performance.now();
    updateHoldsVisual(now);
    if (st.phase === 'watch' && now - st.watchStart > cfg().grace && !p.caughtRound) {
      catchPlayer(p, now);
    }
  }
  function releasePointer(e) {
    for (const p of players) p.pointers.delete(e.pointerId);
  }
  function releaseAll() {
    for (const p of players) p.pointers.clear();
  }

  /* ---------------- 调试钩子 ---------------- */
  window.__mtr = {
    state() {
      return {
        screen: st.screen,
        mode: st.mode,
        diff: st.diff,
        phase: st.phase,
        round: st.round,
        overlay: st.overlay,
        howOpen: st.howOpen,
        sound: soundOn,
        now: performance.now(),
        watchStart: st.watchStart,
        phaseEnd: st.phaseEnd,
        players: players.map((p) => ({
          progress: +p.progress.toFixed(4),
          lives: p.lives,
          out: p.out,
          caught: p.caughtRound,
          holding: isHolding(p),
          points: p.pointers.size,
        })),
      };
    },
    start(mode, diff) {
      if (diff) setDiff(diff, true);
      startGame(mode || st.mode);
    },
    goHome,
    hold(pi, on) {
      const p = players[pi];
      if (p) p.debugHold = !!on;
    },
    forceTurn() {
      if (st.screen === 'game' && st.phase === 'go' && !st.overlay) enterWatch(performance.now());
    },
    endWatch() {
      if (st.screen === 'game' && st.phase === 'watch') endWatch(performance.now());
    },
    skipSettle() {
      if (st.screen === 'game' && st.phase === 'settle') startGo(performance.now());
    },
    setProgress(pi, v) {
      const p = players[pi];
      if (!p) return;
      p.progress = Math.max(0, Math.min(1, Number(v) || 0));
      applyProgress();
      if (p.progress >= 1 && st.phase === 'go' && !st.overlay) endGame('win', p.idx);
    },
    catchNow(pi) {
      const p = players[pi];
      if (p) catchPlayer(p, performance.now());
    },
    setSound,
    setDiff,
    resetAll() {
      try { localStorage.removeItem(LS_SOUND); localStorage.removeItem(LS_DIFF); } catch (_) {}
      setSound(true);
      setDiff('slow', true);
    },
  };

  /* ---------------- 初始化 ---------------- */
  function init() {
    setSound(soundOn);
    setDiff(localStorage.getItem(LS_DIFF) || 'slow', true);

    $('#btn1p').addEventListener('click', () => startGame(1));
    $('#btn2p').addEventListener('click', () => startGame(2));
    $('#diffSlow').addEventListener('click', () => setDiff('slow'));
    $('#diffFast').addEventListener('click', () => setDiff('fast'));
    $('#btnHow').addEventListener('click', openHow);
    $('#btnHowClose').addEventListener('click', () => closeHow(false));
    $('#btnSound').addEventListener('click', () => setSound(!soundOn));
    $('#gameSound').addEventListener('click', () => setSound(!soundOn));
    $('#btnFull').addEventListener('click', toggleFull);
    $('#gameFull').addEventListener('click', toggleFull);
    $('#btnListen').addEventListener('click', () => { welcomed = true; sfx.pop(); say('home_welcome', { force: true }); });
    $('#gameHome').addEventListener('click', () => { sfx.pop(); goHome(); });
    $('#btnHome2').addEventListener('click', () => { sfx.pop(); goHome(); });
    $('#btnAgain').addEventListener('click', () => {
      sfx.pop();
      const mode = st.mode;
      startGame(mode);
    });
    $$('.how-step').forEach((s) => {
      s.addEventListener('click', () => selectHowStep(s.dataset.key, true));
    });
    $('#howModal').addEventListener('click', (e) => {
      if (e.target === $('#howModal')) closeHow(false);
    });

    document.addEventListener('pointerdown', (e) => {
      if (st.screen !== 'home' || st.howOpen || welcomed) return;
      if (e.target.closest && e.target.closest('button')) return;
      welcomed = true;
      say('home_welcome');
    }, true);

    const gameEl = $('#gameScreen');
    gameEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', releasePointer);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

    requestAnimationFrame(loop);
  }

  async function toggleFull() {
    sfx.pop();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (_) {}
  }

  init();
})();
