(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[randInt(0, arr.length - 1)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const MODES = {
    count: { name: '数一数', icon: '🔢', color: '#ff9f43', intro: 'mode_count', tag: '数清楚，选数字' },
    pattern: { name: '找规律', icon: '🧩', color: '#9b6bff', intro: 'mode_pattern', tag: '接下来是什么' },
    compare: { name: '比多少', icon: '⚖️', color: '#18b7a4', intro: 'mode_compare', tag: '哪边更多呢' },
    calc: { name: '算一算', icon: '➕', color: '#ff6b8b', intro: 'mode_calc', tag: '加一加，减一减' },
    odd: { name: '找不同', icon: '🔍', color: '#3d9be9', intro: 'mode_odd', tag: '谁和大家不一样' },
    match: { name: '找一样', icon: '👀', color: '#f5b324', intro: 'mode_match', tag: '火眼金睛找相同' },
    shape: { name: '认形状', icon: '🔷', color: '#00b894', intro: 'mode_shape', tag: '认一认各种形状' },
    size: { name: '比大小', icon: '📏', color: '#e17055', intro: 'mode_size', tag: '谁大谁小呀' },
    make: { name: '凑一凑', icon: '🧮', color: '#27ae60', intro: 'mode_make', tag: '还差几个呢' },
    pos: { name: '找位置', icon: '🧭', color: '#6c5ce7', intro: 'mode_pos', tag: '上上下下左右' },
    seq: { name: '数字排队', icon: '🚂', color: '#e84393', intro: 'mode_seq', tag: '找找缺了哪个数' },
    rank: { name: '第几个', icon: '🥇', color: '#0984e3', intro: 'mode_rank', tag: '从左边数一数' },
    color: { name: '认颜色', icon: '🎨', color: '#f06595', intro: 'mode_color', tag: '红橙黄绿蓝紫' },
    shadow: { name: '找影子', icon: '🌑', color: '#546de5', intro: 'mode_shadow', tag: '猜猜是谁的影子' },
    common: { name: '小常识', icon: '💡', color: '#fa8231', intro: 'mode_common', tag: '生活中的小知识' },
    riddle: { name: '猜一猜', icon: '🧠', color: '#8854d0', intro: 'mode_riddle', tag: '听谜语猜猜是谁' },
  };
  const MODE_ORDER = Object.keys(MODES);
  const TOTAL_Q = 5;
  const PROGRESS_KEY = 'gongben-progress-v1';
  const SOUND_KEY = 'gongben-sound-v1';
  const VOICE_KEYS = [
    'home_welcome', 'rule_1', 'rule_2', 'rule_3', 'rule_4',
    'mode_count', 'mode_pattern', 'mode_compare', 'mode_calc', 'mode_odd', 'mode_match',
    'mode_shape', 'mode_size', 'mode_make', 'mode_pos', 'mode_seq', 'mode_rank',
    'q_count', 'q_pattern', 'q_compare', 'q_add', 'q_sub', 'q_odd', 'q_match',
    'q_shape_circle', 'q_shape_triangle', 'q_shape_square', 'q_shape_star', 'q_shape_heart', 'q_shape_diamond',
    'q_big', 'q_small', 'q_make', 'q_pos_up', 'q_pos_down', 'q_pos_left', 'q_pos_right',
    'q_seq', 'q_rank_fruit_1', 'q_rank_fruit_2', 'q_rank_fruit_3', 'q_rank_fruit_4',
    'q_rank_animal_1', 'q_rank_animal_2', 'q_rank_animal_3', 'q_rank_animal_4',
    'q_rank_vehicle_1', 'q_rank_vehicle_2', 'q_rank_vehicle_3', 'q_rank_vehicle_4',
    'mode_color', 'mode_shadow', 'mode_common', 'mode_riddle',
    'q_color_red', 'q_color_orange', 'q_color_yellow', 'q_color_green', 'q_color_blue', 'q_color_purple',
    'q_shadow',
    'q_common_1', 'q_common_2', 'q_common_3', 'q_common_4', 'q_common_5',
    'q_common_6', 'q_common_7', 'q_common_8', 'q_common_9', 'q_common_10',
    'q_riddle_1', 'q_riddle_2', 'q_riddle_3', 'q_riddle_4', 'q_riddle_5',
    'q_riddle_6', 'q_riddle_7', 'q_riddle_8', 'q_riddle_9', 'q_riddle_10',
    'q_shape_rectangle', 'q_shape_oval',
    'praise_1', 'praise_2', 'praise_3', 'wrong_1', 'wrong_2', 'round_done',
  ];

  const COUNT_ITEMS = [
    { e: '🍎', n: '苹果' }, { e: '🍌', n: '香蕉' }, { e: '🍓', n: '草莓' }, { e: '🍇', n: '葡萄' },
    { e: '🐤', n: '小鸡' }, { e: '🐟', n: '小鱼' }, { e: '⭐', n: '星星' }, { e: '🌸', n: '小花' },
    { e: '🍬', n: '糖果' }, { e: '🐞', n: '瓢虫' }, { e: '🍪', n: '饼干' }, { e: '🎈', n: '气球' },
    { e: '🐰', n: '小兔' }, { e: '🐸', n: '小青蛙' }, { e: '🦋', n: '蝴蝶' }, { e: '⚽', n: '足球' },
    { e: '🍭', n: '棒棒糖' }, { e: '🍉', n: '西瓜' }, { e: '🍦', n: '冰淇淋' }, { e: '🌈', n: '彩虹' },
    { e: '🌻', n: '向日葵' }, { e: '🐢', n: '小乌龟' },
  ];
  const RANK_CATS = [
    { key: 'fruit', label: '水果', items: [
      { e: '🍎', n: '苹果' }, { e: '🍌', n: '香蕉' }, { e: '🍓', n: '草莓' }, { e: '🍇', n: '葡萄' },
    ] },
    { key: 'animal', label: '小动物', items: [
      { e: '🐶', n: '小狗' }, { e: '🐱', n: '小猫' }, { e: '🐰', n: '小兔' }, { e: '🐼', n: '熊猫' },
    ] },
    { key: 'vehicle', label: '交通工具', items: [
      { e: '🚗', n: '小汽车' }, { e: '🚌', n: '公交车' }, { e: '🚲', n: '自行车' }, { e: '🚂', n: '小火车' },
    ] },
  ];
  const PATTERN_POOL = ['🍎', '🍌', '⭐', '🔵', '🔺', '🐤', '🌸', '🍇', '🐟', '🍓', '💛', '🟢', '🚗', '🐶', '🍭', '🌈'];
  const ODD_SETS = [
    { name: '水果', items: ['🍎', '🍌', '🍇', '🍓', '🍉', '🍑', '🍍', '🍒'], odds: ['🚗', '🐶', '⚽', '✏️'] },
    { name: '小动物', items: ['🐶', '🐱', '🐰', '🐼', '🐷', '🐸', '🐵', '🦊'], odds: ['🍎', '🚌', '🌼', '📕'] },
    { name: '交通工具', items: ['🚗', '🚌', '🚲', '🚂', '✈️', '🚢', '🚕', '🚜'], odds: ['🍌', '🐱', '⭐', '🍰'] },
    { name: '好吃的', items: ['🍰', '🍪', '🍭', '🍦', '🍩', '🍫', '🍬', '🥧'], odds: ['🚗', '🐶', '📚', '✏️'] },
    { name: '学习用品', items: ['✏️', '📕', '📏', '🎒', '🖍️', '📒', '📎', '✂️'], odds: ['🍎', '🐱', '🚗', '🌸'] },
    { name: '蔬菜', items: ['🥕', '🥦', '🌽', '🍅', '🥒', '🍆', '🥔', '🧄'], odds: ['🚗', '🐶', '⭐', '✏️'] },
    { name: '花草', items: ['🌸', '🌻', '🌷', '🌹', '🌼', '💐', '🌺', '🍀'], odds: ['🚗', '🐱', '📕', '🍎'] },
    { name: '大自然', items: ['☀️', '🌙', '⭐', '☁️', '🌈', '❄️', '🌊', '⛰️'], odds: ['🚗', '🐶', '🍎', '✏️'] },
  ];
  const MATCH_SETS = [
    ['🍎', '🍌', '🍇', '🍓', '🍉', '🍑', '🍍', '🍒', '🥝', '🍊'],
    ['🐶', '🐱', '🐰', '🐼', '🐷', '🐸', '🐵', '🦊', '🐯', '🐮'],
    ['🚗', '🚌', '🚲', '🚂', '✈️', '🚢', '🚕', '🚑', '🚒', '🚜'],
    ['⭐', '⚽', '🔵', '🔺', '🟢', '❤️', '🟡', '🟣', '🟠', '🟤'],
    ['🍰', '🍪', '🍭', '🍦', '🍩', '🍫', '🍬', '🍿', '🥧', '🧁'],
    ['☀️', '🌙', '⭐', '☁️', '🌈', '❄️', '⚡', '🔥', '🌊', '⛰️'],
    ['✏️', '📕', '📏', '🎒', '🖍️', '📒', '📎', '✂️', '📐', '🖊️'],
  ];

  const SHAPES = [
    { k: 'circle', name: '圆形', c: '#ff6b8b', svg: '<circle cx="50" cy="50" r="40"/>' },
    { k: 'triangle', name: '三角形', c: '#ff9f43', svg: '<polygon points="50,8 92,88 8,88"/>' },
    { k: 'square', name: '正方形', c: '#18b7a4', svg: '<rect x="12" y="12" width="76" height="76" rx="10"/>' },
    { k: 'star', name: '星形', c: '#f5b324', svg: '<polygon points="50,6 61,37 94,37 67,57 78,90 50,70 22,90 33,57 6,37 39,37"/>' },
    { k: 'heart', name: '爱心', c: '#ff4d6d', svg: '<path d="M50 88C20 66 8 46 8 31 8 17 19 8 31 8c8 0 15 4 19 11 4-7 11-11 19-11 12 0 23 9 23 23 0 15-12 35-42 57z"/>' },
    { k: 'diamond', name: '菱形', c: '#3d9be9', svg: '<polygon points="50,6 94,50 50,94 6,50"/>' },
    { k: 'rectangle', name: '长方形', c: '#6c5ce7', svg: '<rect x="8" y="24" width="84" height="52" rx="8"/>' },
    { k: 'oval', name: '椭圆形', c: '#e17055', svg: '<ellipse cx="50" cy="50" rx="42" ry="28"/>' },
  ];
  const COLORS = [
    { k: 'red', name: '红色', c: '#ff4d4d' },
    { k: 'orange', name: '橙色', c: '#ff9f1a' },
    { k: 'yellow', name: '黄色', c: '#ffd43b' },
    { k: 'green', name: '绿色', c: '#2fbf71' },
    { k: 'blue', name: '蓝色', c: '#3d9be9' },
    { k: 'purple', name: '紫色', c: '#9b6bff' },
  ];
  const SHADOW_POOL = [
    '🐶', '🐱', '🐰', '🐼', '🐘', '🦁', '🐯', '🐸', '🐻', '🦊', '🐷', '🐵', '🐔', '🦆',
    '🚗', '🚌', '🚲', '✈️', '🚢', '🚂', '🚀', '🚁',
    '🍎', '🍌', '🍓', '🍇', '🍉', '🍍', '🍦', '🎈',
  ];
  const COMMON_QA = [
    { v: 'q_common_1', q: '小兔子最爱吃什么？', a: '🥕', w: ['🦴', '🐟'] },
    { v: 'q_common_2', q: '小狗最爱啃什么？', a: '🦴', w: ['🥕', '🍌'] },
    { v: 'q_common_3', q: '小猫最爱吃什么？', a: '🐟', w: ['🥕', '🌽'] },
    { v: 'q_common_4', q: '小猴子最爱吃什么？', a: '🍌', w: ['🦴', '🥕'] },
    { v: 'q_common_5', q: '下雨了，出门要带什么？', a: '☂️', w: ['🕶️', '🧤'] },
    { v: 'q_common_6', q: '上学的时候，我们要背什么？', a: '🎒', w: ['🧳', '🛏️'] },
    { v: 'q_common_7', q: '天气很冷的时候，要穿什么？', a: '🧥', w: ['🩳', '👕'] },
    { v: 'q_common_8', q: '晚上睡觉要躺在哪里？', a: '🛏️', w: ['🛁', '🪑'] },
    { v: 'q_common_9', q: '我们用什么来听声音？', a: '👂', w: ['👃', '👀'] },
    { v: 'q_common_10', q: '我们用什么来闻气味？', a: '👃', w: ['👂', '👅'] },
  ];
  const RIDDLES = [
    { v: 'q_riddle_1', q: '身穿黑白衣，爱吃嫩竹子，圆圆胖乎乎，人人都爱它。猜猜是谁？', a: '🐼', w: ['🐻', '🐷'] },
    { v: 'q_riddle_2', q: '红眼睛，白皮袄，长耳朵，三瓣嘴，走起路来蹦蹦跳。猜猜是谁？', a: '🐰', w: ['🐱', '🐭'] },
    { v: 'q_riddle_3', q: '头戴红帽子，身穿花衣裳，每天清早喔喔叫，叫醒大家起床。猜猜是谁？', a: '🐓', w: ['🦆', '🐦'] },
    { v: 'q_riddle_4', q: '耳朵像蒲扇，身子像小山，鼻子长又长，帮人把活干。猜猜是谁？', a: '🐘', w: ['🐮', '🐻'] },
    { v: 'q_riddle_5', q: '个子高高，脖子长长，身上穿着花格子衣，爱吃树顶的嫩树叶。猜猜是谁？', a: '🦒', w: ['🐴', '🦓'] },
    { v: 'q_riddle_6', q: '额头有个王字纹，身穿黄袍黑条纹，大吼一声震山岗。猜猜是谁？', a: '🐯', w: ['🦁', '🐻'] },
    { v: 'q_riddle_7', q: '背上背着小房子，走起路来慢吞吞，遇到危险缩回头。猜猜是谁？', a: '🐢', w: ['🐸', '🐌'] },
    { v: 'q_riddle_8', q: '尾巴像把大扫帚，秋天忙着采松果，大树上面跳呀跳。猜猜是谁？', a: '🐿️', w: ['🐭', '🦊'] },
    { v: 'q_riddle_9', q: '白白卷卷的毛，咩咩咩地叫，身上的毛能织毛衣。猜猜是谁？', a: '🐑', w: ['🐮', '🐷'] },
    { v: 'q_riddle_10', q: '走路摇摇摆摆，嘴巴扁扁，喜欢在水里游，嘎嘎嘎地叫。猜猜是谁？', a: '🦆', w: ['🐔', '🐧'] },
  ];
  const POS_DIRS = [
    { k: 'up', text: '上面', cell: 1 },
    { k: 'right', text: '右边', cell: 5 },
    { k: 'down', text: '下面', cell: 7 },
    { k: 'left', text: '左边', cell: 3 },
  ];

  /* ---------------- storage ---------------- */
  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
      const out = {};
      MODE_ORDER.forEach((k) => { out[k] = Math.min(3, Math.max(0, Number(raw && raw[k]) || 0)); });
      return out;
    } catch {
      return {};
    }
  }
  function saveProgress() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* ignore */ }
  }
  function loadSound() {
    try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; }
  }

  let progress = loadProgress();

  const state = {
    screen: 'home',
    mode: null,
    qi: 0,
    q: null,
    firstTry: [],
    locked: false,
    soundOn: loadSound(),
    nextTimer: null,
    usedKeys: new Set(),
  };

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
      const c = ac();
      if (!c) return;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    }
    return {
      tap() { tone({ freq: 620, dur: 0.07, gain: 0.08 }); },
      correct() { [523.25, 659.25, 783.99].forEach((f, i) => tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.16, delay: i * 0.11 })); },
      wrong() { tone({ freq: 330, to: 240, dur: 0.22, gain: 0.12 }); },
      win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, dur: 0.26, type: 'triangle', gain: 0.15, delay: i * 0.13 })); },
    };
  })();

  /* ---------------- voice ---------------- */
  // 单通道播放：同一时刻只播放一条语音；新语音默认打断旧语音
  const voice = (() => {
    const preloaded = new Set();
    const queue = [];
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.95;
    let currentToken = 0;
    let playing = false;
    let playTimer = null;
    let activeEl = null;

    function setActiveEl(node) {
      if (activeEl) activeEl.classList.remove('speaking');
      activeEl = node || null;
      if (activeEl) activeEl.classList.add('speaking');
    }
    function silence() {
      currentToken += 1;
      playing = false;
      audio.onended = audio.onerror = null;
      try { audio.pause(); audio.currentTime = 0; } catch { /* ignore */ }
    }
    function stop() {
      queue.length = 0;
      clearTimeout(playTimer);
      playTimer = null;
      silence();
      setActiveEl(null);
    }
    function next() {
      clearTimeout(playTimer);
      playTimer = null;
      if (playing) return;
      if (!state.soundOn || !queue.length) { setActiveEl(null); return; }
      const item = queue[0];
      const wait = item.at - performance.now();
      if (wait > 0) { playTimer = setTimeout(next, wait); return; }
      queue.shift();
      silence();
      const token = currentToken;
      playing = true;
      setActiveEl(item.el || null);
      audio.src = `voice/${item.key}.mp3`;
      const done = () => {
        if (token !== currentToken) return;
        playing = false;
        audio.onended = audio.onerror = null;
        next();
      };
      audio.onended = done;
      audio.onerror = done;
      const pr = audio.play();
      if (pr && pr.catch) pr.catch(done);
    }
    function say(key, opts = {}) {
      if (!state.soundOn || !key) return;
      const { interrupt = true, delay = 0, el = null } = opts;
      if (interrupt) stop();
      queue.push({ key, el, at: performance.now() + delay });
      if (!playing && !playTimer) next();
    }
    function preload(keys) {
      keys.forEach((k) => {
        if (preloaded.has(k)) return;
        preloaded.add(k);
        const a = new Audio();
        a.preload = 'auto';
        a.src = `voice/${k}.mp3`;
      });
    }
    return { say, stop, preload };
  })();

  /* ---------------- elements ---------------- */
  const el = {
    app: $('#app'), pill: $('#progressPill'),
    soundBtn: $('#soundBtn'), soundIcon: $('#soundIcon'),
    retryBtn: $('#retryBtn'), homeBtn: $('#homeBtn'),
    fullBtn: $('#fullBtn'), fullIcon: $('#fullIcon'),
    prompt: $('#prompt'), qcard: $('#qcard'), dots: $('#dots'), visual: $('#visual'),
    answers: $('#answers'), hint: $('#hint'),
    homeScreen: $('#homeScreen'), modeGrid: $('#modeGrid'), listenBtn: $('#listenBtn'),
    rulesScreen: $('#rulesScreen'), rulesClose: $('#rulesClose'), rulesOk: $('#rulesOk'),
    doneScreen: $('#doneScreen'), doneStars: $('#doneStars'), doneDesc: $('#doneDesc'),
    againBtn: $('#againBtn'), moreBtn: $('#moreBtn'),
  };

  /* ---------------- question generators ---------------- */
  function numberOptions(correct) {
    const pool = [correct - 2, correct - 1, correct + 1, correct + 2].filter((v) => v >= 0 && v <= 10);
    const distract = shuffle(pool).slice(0, 2);
    while (distract.length < 2) {
      const v = randInt(1, 10);
      if (v !== correct && !distract.includes(v)) distract.push(v);
    }
    return shuffle([correct, ...distract]).map((v) => ({
      html: `<span>${v}</span>`,
      correct: v === correct,
      aria: String(v),
    }));
  }

  function emojiOptions(correctEmoji, others) {
    return shuffle([correctEmoji, ...others]).map((e) => ({
      html: `<span>${e}</span>`,
      correct: e === correctEmoji,
      aria: e,
    }));
  }

  function qCount(idx) {
    const item = pick(COUNT_ITEMS);
    const hi = idx < 2 ? 5 : idx < 4 ? 8 : 10;
    const n = randInt(idx < 2 ? 1 : 2, hi);
    const cells = Array.from({ length: n }, () => `<span>${item.e}</span>`).join('');
    const visual = `<div class="count-grid" style="--cols:${Math.min(n, 5)}">${cells}</div>`;
    return {
      prompt: `数一数，有几个${item.n}？`,
      voice: 'q_count',
      visual,
      answersClass: 'numeric',
      options: numberOptions(n),
    };
  }

  function qPattern() {
    const symbols = shuffle(PATTERN_POOL).slice(0, 3);
    const form = pick([[0, 1], [0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 1, 2], [0, 0, 1, 1]]);
    const cells = [0, 1, 2, 3, 4].map((i) => symbols[form[i % form.length]]);
    const answer = cells[4];
    const others = symbols.filter((s) => s !== answer).slice(0, 2);
    const shown = cells.slice(0, 4)
      .map((s) => `<div class="seq-cell"><span>${s}</span></div>`).join('');
    const visual = `<div class="seq">${shown}<div class="seq-cell blank"><span>?</span></div></div>`;
    return {
      prompt: '接下来应该放什么呢？',
      voice: 'q_pattern',
      visual,
      answersClass: 'emoji',
      options: emojiOptions(answer, others),
    };
  }

  function qCompare() {
    const item = pick(COUNT_ITEMS);
    const big = randInt(5, 10);
    const small = randInt(1, big - 2);
    const moreLeft = Math.random() < 0.5;
    const leftN = moreLeft ? big : small;
    const rightN = moreLeft ? small : big;
    const sides = [{ n: leftN, label: '左边' }, { n: rightN, label: '右边' }];
    return {
      prompt: '哪一边更多？点一点多的那边！',
      voice: 'q_compare',
      visual: '',
      answersClass: 'panels',
      options: sides.map((o) => ({
        html: `<div class="panel-items">${Array.from({ length: o.n }, () => `<span>${item.e}</span>`).join('')}</div>`,
        correct: o.n === big,
        aria: o.label,
      })),
    };
  }

  function qCalc(idx) {
    const item = pick(COUNT_ITEMS);
    if (idx < 3) {
      const a = randInt(1, idx === 0 ? 3 : 5);
      const b = randInt(1, Math.min(5, 10 - a));
      const groupA = Array.from({ length: a }, () => `<span>${item.e}</span>`).join('');
      const groupB = Array.from({ length: b }, () => `<span>${item.e}</span>`).join('');
      const visual = `<div class="calc-row">
        <div class="group">${groupA}</div>
        <span class="op">＋</span>
        <div class="group">${groupB}</div>
        <span class="op">＝</span><span class="qmark">?</span>
      </div>`;
      return {
        prompt: `算一算，一共有几个${item.n}？`,
        voice: 'q_add',
        visual,
        answersClass: 'numeric',
        options: numberOptions(a + b),
      };
    }
    const total = randInt(4, 10);
    const gone = randInt(1, total - 1);
    const remain = total - gone;
    const items = Array.from({ length: total }, (_, i) => `<span class="${i >= remain ? 'gone' : ''}">${item.e}</span>`).join('');
    const visual = `<div class="calc-row">
      <div class="group sub">${items}</div>
      <span class="op">＝</span><span class="qmark">?</span>
    </div>`;
    return {
      prompt: `算一算，还剩几个${item.n}？`,
      voice: 'q_sub',
      visual,
      answersClass: 'numeric',
      options: numberOptions(remain),
    };
  }

  function qOdd() {
    const set = pick(ODD_SETS);
    const same = shuffle(set.items).slice(0, 3);
    const odd = pick(set.odds);
    const options = shuffle([...same, odd]).map((e) => ({
      html: `<span>${e}</span>`,
      correct: e === odd,
      aria: e,
    }));
    return {
      prompt: '哪一个和大家不是一类？',
      voice: 'q_odd',
      visual: '',
      answersClass: 'grid4 emoji',
      options,
    };
  }

  function qMatch() {
    const pool = pick(MATCH_SETS);
    const picked = shuffle(pool).slice(0, 4);
    const target = picked[0];
    const options = shuffle(picked).map((e) => ({
      html: `<span>${e}</span>`,
      correct: e === target,
      aria: e,
    }));
    const visual = `<div class="target-card"><span class="target-label">找一样</span><span class="target-emoji">${target}</span></div>`;
    return {
      prompt: '找出和上面一模一样的！',
      voice: 'q_match',
      visual,
      answersClass: 'grid4 emoji',
      options,
    };
  }

  let lastShape = '';

  function qColor() {
    const target = pick(COLORS);
    const others = shuffle(COLORS.filter((c) => c.k !== target.k)).slice(0, 3);
    return {
      key: `color_${target.k}`,
      prompt: `哪个是${target.name}？`,
      voice: `q_color_${target.k}`,
      visual: '',
      answersClass: 'grid4 shapes',
      options: shuffle([target, ...others]).map((c) => ({
        html: `<svg class="shape-svg color-svg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="${c.c}"/></svg>`,
        correct: c.k === target.k,
        aria: c.name,
      })),
    };
  }

  function qShadow() {
    const target = pick(SHADOW_POOL);
    const others = shuffle(SHADOW_POOL.filter((e) => e !== target)).slice(0, 3);
    return {
      key: `shadow_${target}`,
      prompt: '猜一猜，这是谁的影子？',
      voice: 'q_shadow',
      visual: `<div class="shadow-card"><span class="shadow-label">影子</span><span class="shadow-emoji">${target}</span></div>`,
      answersClass: 'grid4 emoji',
      options: shuffle([target, ...others]).map((e) => ({
        html: `<span>${e}</span>`,
        correct: e === target,
        aria: e,
      })),
    };
  }

  function qCommon() {
    const item = pick(COMMON_QA);
    return {
      key: `common_${item.v}`,
      prompt: item.q,
      voice: item.v,
      visual: '',
      answersClass: 'grid4 emoji',
      options: shuffle([item.a, ...item.w]).map((e) => ({
        html: `<span>${e}</span>`,
        correct: e === item.a,
        aria: e,
      })),
    };
  }

  function qRiddle() {
    const item = pick(RIDDLES);
    return {
      key: `riddle_${item.v}`,
      prompt: item.q,
      voice: item.v,
      visual: '',
      answersClass: 'grid4 emoji',
      options: shuffle([item.a, ...item.w]).map((e) => ({
        html: `<span>${e}</span>`,
        correct: e === item.a,
        aria: e,
      })),
    };
  }
  function qShape() {
    let target = pick(SHAPES);
    while (target.k === lastShape) target = pick(SHAPES);
    lastShape = target.k;
    const others = shuffle(SHAPES.filter((s) => s.k !== target.k)).slice(0, 3);
    const options = shuffle([target, ...others]).map((s) => ({
      html: `<svg class="shape-svg" viewBox="0 0 100 100" aria-hidden="true" fill="${s.c}">${s.svg}</svg>`,
      correct: s.k === target.k,
      aria: s.name,
    }));
    return {
      prompt: `哪个是${target.name}？`,
      voice: `q_shape_${target.k}`,
      visual: '',
      answersClass: 'grid4 shapes',
      options,
    };
  }

  function qSize() {
    let nums;
    do {
      nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 3);
    } while (Math.max(...nums) - Math.min(...nums) < 3);
    const askBig = Math.random() < 0.5;
    const correct = askBig ? Math.max(...nums) : Math.min(...nums);
    return {
      prompt: askBig ? '哪个数字最大？' : '哪个数字最小？',
      voice: askBig ? 'q_big' : 'q_small',
      visual: '',
      answersClass: 'numeric',
      options: shuffle(nums).map((v) => ({
        html: `<span>${v}</span>`,
        correct: v === correct,
        aria: String(v),
      })),
    };
  }

  function qMake() {
    const item = pick(COUNT_ITEMS);
    const total = randInt(4, 10);
    const have = randInt(1, total - 1);
    const group = (n) => Array.from({ length: n }, () => `<span>${item.e}</span>`).join('');
    const visual = `<div class="calc-row">
      <div class="group">${group(have)}</div>
      <span class="op">＋</span><span class="qmark">?</span>
      <span class="op">＝</span>
      <div class="group">${group(total)}</div>
    </div>`;
    return {
      prompt: '再加几个，就和右边一样多？',
      voice: 'q_make',
      visual,
      answersClass: 'numeric',
      options: numberOptions(total - have),
    };
  }

  function qPos() {
    const pool = shuffle(COUNT_ITEMS.filter((i) => i.e !== '⭐')).slice(0, 4);
    const ask = POS_DIRS[randInt(0, POS_DIRS.length - 1)];
    const at = (dir) => pool[POS_DIRS.findIndex((d) => d.k === dir)];
    const answer = at(ask.k);
    const cells = [];
    for (let i = 0; i < 9; i++) {
      if (i === 4) cells.push('<div class="pos-cell center"><span>⭐</span></div>');
      else {
        const dir = POS_DIRS.find((d) => d.cell === i);
        cells.push(dir
          ? `<div class="pos-cell"><span>${at(dir.k).e}</span></div>`
          : '<div class="pos-cell empty"></div>');
      }
    }
    return {
      prompt: `谁在⭐的${ask.text}？`,
      voice: `q_pos_${ask.k}`,
      visual: `<div class="pos-grid">${cells.join('')}</div>`,
      answersClass: 'grid4 emoji',
      options: shuffle(pool).map((it) => ({
        html: `<span>${it.e}</span>`,
        correct: it === answer,
        aria: it.n,
      })),
    };
  }

  function qSeq(idx) {
    const len = 4;
    const start = randInt(1, idx < 2 ? 4 : 5);
    const nums = Array.from({ length: len }, (_, i) => start + i);
    const miss = randInt(0, len - 1);
    const answer = nums[miss];
    const cells = nums.map((n, i) => i === miss
      ? '<div class="seq-cell blank"><span>?</span></div>'
      : `<div class="seq-cell"><span>${n}</span></div>`).join('');
    let near = [];
    for (let d = 1; d <= 3; d++) {
      [answer - d, answer + d].forEach((v) => { if (v >= 1 && v <= 10 && !nums.includes(v)) near.push(v); });
    }
    const others = shuffle(near).slice(0, 2);
    while (others.length < 2) {
      const v = randInt(1, 10);
      if (v !== answer && !nums.includes(v) && !others.includes(v)) others.push(v);
    }
    return {
      prompt: '数字排排队，哪个数字不见了？',
      voice: 'q_seq',
      visual: `<div class="seq">${cells}</div>`,
      answersClass: 'numeric',
      options: shuffle([answer, ...others]).map((v) => ({
        html: `<span>${v}</span>`,
        correct: v === answer,
        aria: String(v),
      })),
    };
  }

  function qRank() {
    const cat = pick(RANK_CATS);
    const targets = shuffle(cat.items).slice();
    const others = COUNT_ITEMS.filter((i) => i.e !== '⭐' && !targets.some((t) => t.e === i.e));
    const row = shuffle([...targets, pick(others)]);
    const k = randInt(1, 4);
    const answer = row.filter((it) => it.e !== '⭐' && targets.some((t) => t.e === it.e))[k - 1];
    const cells = row.map((it) => `<div class="seq-cell"><span>${it.e}</span></div>`).join('');
    return {
      prompt: `从左边数，第 ${k} 个${cat.label}是谁？`,
      voice: `q_rank_${cat.key}_${k}`,
      visual: `<div class="rank-row"><span class="rank-flag" aria-hidden="true">🚩</span>${cells}</div>`,
      answersClass: 'grid4 emoji',
      options: shuffle(targets).map((it) => ({
        html: `<span>${it.e}</span>`,
        correct: it === answer,
        aria: it.n,
      })),
    };
  }

  function makeQuestion(mode, idx) {
    switch (mode) {
      case 'count': return qCount(idx);
      case 'pattern': return qPattern();
      case 'compare': return qCompare();
      case 'calc': return qCalc(idx);
      case 'odd': return qOdd();
      case 'match': return qMatch();
      case 'shape': return qShape();
      case 'size': return qSize();
      case 'make': return qMake();
      case 'pos': return qPos();
      case 'seq': return qSeq(idx);
      case 'rank': return qRank();
      case 'color': return qColor();
      case 'shadow': return qShadow();
      case 'common': return qCommon();
      case 'riddle': return qRiddle();
      default: return qCount(idx);
    }
  }

  /* ---------------- overlays ---------------- */
  function showOverlay(node) { node.classList.add('show'); }
  function hideOverlay(node) { node.classList.remove('show'); }

  /* ---------------- rendering ---------------- */
  function renderQuestion(isStart) {
    const sig = (x) => x.key || [x.prompt, x.visual, x.answersClass, x.options.map((o) => o.aria).sort().join(',')].join('|');
    let q = makeQuestion(state.mode, state.qi);
    for (let i = 0; i < 20 && state.usedKeys.has(sig(q)); i++) q = makeQuestion(state.mode, state.qi);
    state.usedKeys.add(sig(q));
    state.q = q;
    state.locked = false;
    const m = MODES[state.mode];

    el.prompt.textContent = q.prompt;
    el.visual.innerHTML = q.visual;
    el.qcard.classList.toggle('no-visual', !q.visual);
    el.answers.className = 'answers ' + (q.answersClass || 'numeric');
    el.dots.innerHTML = Array.from({ length: TOTAL_Q }, (_, i) =>
      `<span class="dot${i < state.qi ? ' done' : i === state.qi ? ' now' : ''}"></span>`).join('');
    el.answers.innerHTML = q.options.map((o, i) =>
      `<button class="opt" type="button" data-i="${i}" data-correct="${o.correct ? 'true' : 'false'}" aria-label="${o.aria || ''}">${o.html}</button>`).join('');
    el.hint.textContent = '点一点你的答案吧！';
    el.hint.dataset.tone = '';

    el.pill.textContent = `${m.name} · 第 ${state.qi + 1} / ${TOTAL_Q} 题`;
    el.pill.style.setProperty('--c', m.color);
    el.app.dataset.mode = state.mode;

    if (isStart) {
      voice.say(m.intro);
      voice.say(q.voice, { interrupt: false });
    } else {
      voice.say(q.voice);
    }
  }

  function startMode(mode) {
    if (!MODES[mode]) return;
    clearTimeout(state.nextTimer);
    voice.stop();
    state.screen = 'playing';
    state.mode = mode;
    state.qi = 0;
    state.firstTry = Array(TOTAL_Q).fill(true);
    state.locked = false;
    state.usedKeys = new Set();
    el.app.dataset.screen = 'playing';
    el.retryBtn.hidden = false;
    hideOverlay(el.homeScreen);
    hideOverlay(el.rulesScreen);
    hideOverlay(el.doneScreen);
    renderQuestion(true);
  }

  function finishRound() {
    state.screen = 'done';
    state.locked = true;
    const first = state.firstTry.filter(Boolean).length;
    const stars = first === TOTAL_Q ? 3 : first >= 3 ? 2 : 1;
    progress[state.mode] = Math.max(progress[state.mode] || 0, stars);
    saveProgress();
    const m = MODES[state.mode];
    el.app.dataset.screen = 'done';
    el.doneStars.innerHTML = [0, 1, 2].map((i) =>
      `<svg class="star ${i < stars ? 'on' : 'off'}" style="--d:${(i * 0.16).toFixed(2)}s" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>`).join('');
    el.doneDesc.textContent = stars === 3
      ? '五道题第一次就全答对啦！获得三颗小星星！'
      : `你第一次就答对了 ${first} 道题，得到 ${stars} 颗小星星！再玩一次拿更多星星吧！`;
    el.pill.textContent = `${m.name} · 完成`;
    el.doneScreen.dataset.stars = String(stars);
    updateHomeStars();
    showOverlay(el.doneScreen);
    sfx.win();
    voice.say('round_done');
  }

  function goHome() {
    clearTimeout(state.nextTimer);
    state.screen = 'home';
    state.mode = null;
    state.q = null;
    state.locked = false;
    voice.stop();
    el.app.dataset.screen = 'home';
    el.app.dataset.mode = '';
    el.pill.textContent = '变聪明益智谜题大全';
    el.pill.style.removeProperty('--c');
    el.retryBtn.hidden = true;
    hideOverlay(el.doneScreen);
    hideOverlay(el.rulesScreen);
    updateHomeStars();
    showOverlay(el.homeScreen);
  }

  function buildHome() {
    el.modeGrid.innerHTML = MODE_ORDER.map((key) => {
      const m = MODES[key];
      return `<button class="mode-card" type="button" data-mode="${key}" style="--c:${m.color}">
        <span class="mc-icon" aria-hidden="true">${m.icon}</span>
        <span class="mc-name">${m.name}</span>
        <span class="mc-tag">${m.tag}</span>
        <span class="mc-stars" data-stars="${key}" aria-label="小星星"></span>
      </button>`;
    }).join('');
    updateHomeStars();
  }

  function updateHomeStars() {
    MODE_ORDER.forEach((key) => {
      const wrap = el.modeGrid.querySelector(`[data-stars="${key}"]`);
      if (!wrap) return;
      const n = progress[key] || 0;
      wrap.innerHTML = [0, 1, 2].map((i) => `<span class="ms${i < n ? ' on' : ''}">★</span>`).join('');
    });
  }

  function syncSound() {
    el.soundIcon.setAttribute('href', state.soundOn ? '#i-sound' : '#i-mute');
    el.soundBtn.classList.toggle('muted', !state.soundOn);
    el.soundBtn.setAttribute('aria-pressed', String(!state.soundOn));
  }

  /* ---------------- events ---------------- */
  el.answers.addEventListener('click', (e) => {
    const btn = e.target.closest('.opt');
    if (!btn || state.locked || state.screen !== 'playing') return;

    if (btn.dataset.correct === 'true') {
      state.locked = true;
      btn.classList.add('correct');
      $$('.opt', el.answers).forEach((b) => { if (b !== btn) b.classList.add('dim'); });
      el.hint.textContent = '答对啦！真棒！';
      el.hint.dataset.tone = 'good';
      const dot = el.dots.children[state.qi];
      if (dot) { dot.classList.remove('now'); dot.classList.add('done'); }
      sfx.correct();
      voice.say(pick(['praise_1', 'praise_2', 'praise_3']));
      clearTimeout(state.nextTimer);
      state.nextTimer = setTimeout(() => {
        if (state.screen !== 'playing') return;
        state.qi += 1;
        if (state.qi >= TOTAL_Q) finishRound();
        else renderQuestion(false);
      }, 1350);
    } else {
      if (btn.classList.contains('wrong')) return;
      state.firstTry[state.qi] = false;
      btn.classList.add('wrong');
      setTimeout(() => btn.classList.remove('wrong'), 500);
      el.hint.textContent = '再想一想哦～';
      el.hint.dataset.tone = 'bad';
      sfx.wrong();
      voice.say(pick(['wrong_1', 'wrong_2']));
    }
  });

  el.modeGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.mode-card');
    if (!card) return;
    sfx.tap();
    startMode(card.dataset.mode);
  });

  el.listenBtn.addEventListener('click', () => {
    sfx.tap();
    openRules();
    voice.say('home_welcome');
  });

  function openRules() {
    voice.stop();
    showOverlay(el.rulesScreen);
  }
  function closeRules() {
    voice.stop();
    hideOverlay(el.rulesScreen);
  }
  el.homeBtn.addEventListener('click', goHome);
  el.retryBtn.addEventListener('click', () => {
    if (state.mode) { sfx.tap(); startMode(state.mode); }
  });
  el.againBtn.addEventListener('click', () => {
    if (state.mode) { sfx.tap(); startMode(state.mode); }
  });
  el.moreBtn.addEventListener('click', () => { sfx.tap(); goHome(); });
  el.rulesClose.addEventListener('click', closeRules);
  el.rulesOk.addEventListener('click', closeRules);
  el.rulesScreen.addEventListener('click', (e) => {
    if (e.target === el.rulesScreen) closeRules();
  });

  $$('.speakable').forEach((li) => {
    const fire = () => {
      sfx.tap();
      voice.say(li.dataset.voice, { el: li });
    };
    li.addEventListener('click', fire);
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); }
    });
  });

  el.soundBtn.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    try { localStorage.setItem(SOUND_KEY, state.soundOn ? '1' : '0'); } catch { /* ignore */ }
    if (!state.soundOn) voice.stop();
    syncSound();
    if (state.soundOn) sfx.tap();
  });

  async function toggleFull() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { /* ignore */ }
  }
  el.fullBtn.addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', () => {
    el.fullIcon.setAttribute('href', document.fullscreenElement ? '#i-full-exit' : '#i-full');
  });

  if (!document.documentElement.requestFullscreen) el.fullBtn.hidden = true;

  /* ---------------- init ---------------- */
  buildHome();
  syncSound();
  goHome();
  window.addEventListener('load', () => {
    setTimeout(() => voice.preload(VOICE_KEYS), 300);
  }, { once: true });
})();
