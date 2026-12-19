// 汉字读音：优先播本地预生成的"读音+含义"音频（edge-tts，小朋友喜欢的卡通音色）
// 缺失时用在线 TTS 朗读同一段文本，全失败再退回系统 speechSynthesis
window.speakZh = (function () {
  const VOICE_DIR = 'voice/';
  // 按顺序尝试：请求失败 / 超时 / 解码失败则切下一个
  const online = (t) => [
    (x) => `https://dict.youdao.com/dictvoice?le=zh&audio=${encodeURIComponent(x)}`, // 有道词典中文语音（公开可用）
    (x) => `http://127.0.0.1:6260/api/tts?text=${encodeURIComponent(x)}&engine=piper&voice=zh_CN-huayan-medium&lang=zh`, // 本机 piper 中文音色
    (x) => `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=zh-CN&q=${encodeURIComponent(x)}`,
  ];
  let cur = null;

  return function speakZh(text) {
    const t = String(text || '').trim();
    if (!t) return;
    if (cur) { cur.pause(); cur.src = ''; cur = null; }

    const phrase = (window.CHAR_VOICE && window.CHAR_VOICE[t]) || null;
    const sources = [];
    if (phrase) sources.push(() => `${VOICE_DIR}${encodeURIComponent(t)}.mp3`);
    sources.push(...online(phrase || t).map(fn => () => fn(phrase || t)));
    const spoken = phrase || t;

    const trySource = (i) => {
      if (i >= sources.length) { // 都不可用，退回系统 TTS
        try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(spoken); u.lang = 'zh-CN'; u.rate = .8; speechSynthesis.speak(u); } catch (e) {}
        return;
      }
      const a = new Audio();
      a.preload = 'auto';
      a.style.display = 'none'; document.body.appendChild(a); // 挂 DOM：iOS 可播 + 便于排查
      cur = a;
      const guard = setTimeout(() => { cur = null; a.src = ''; trySource(i + 1); }, 4000);
      a.addEventListener('canplay', () => { clearTimeout(guard); a.play().catch(() => {}); }, { once: true });
      a.addEventListener('error', () => { clearTimeout(guard); cur = null; a.src = ''; trySource(i + 1); }, { once: true });
      a.src = sources[i]();
    };
    trySource(0);
  };
})();
