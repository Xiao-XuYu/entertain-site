// 汉字读音：优先用在线 TTS 的音频文件播放，不依赖系统语音引擎
// （部分系统 speechSynthesis 无声是机器 bug；audio 文件走浏览器媒体管道，与系统 TTS 无关）
window.speakZh = (function () {
  // 按顺序尝试：请求失败 / 超时 / 解码失败则切下一个
  const SOURCES = [
    (t) => `https://dict.youdao.com/dictvoice?le=zh&audio=${encodeURIComponent(t)}`, // 有道词典中文语音（公开可用）
    (t) => `http://127.0.0.1:6260/api/tts?text=${encodeURIComponent(t)}&engine=piper&voice=zh_CN-huayan-medium&lang=zh`, // 本机 piper 中文音色
    (t) => `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=zh-CN&q=${encodeURIComponent(t)}`,
  ];
  let cur = null;

  return function speakZh(text) {
    const t = String(text || '').trim();
    if (!t) return;
    if (cur) { cur.pause(); cur.src = ''; cur = null; }

    const trySource = (i) => {
      if (i >= SOURCES.length) { // 在线源都不可用，退回系统 TTS
        try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; u.rate = .8; speechSynthesis.speak(u); } catch (e) {}
        return;
      }
      const a = new Audio();
      a.preload = 'auto';
      a.style.display = 'none'; document.body.appendChild(a); // 挂 DOM：iOS 可播 + 便于排查
      cur = a;
      const guard = setTimeout(() => { cur = null; a.src = ''; trySource(i + 1); }, 4000);
      a.addEventListener('canplay', () => { clearTimeout(guard); a.play().catch(() => {}); }, { once: true });
      a.addEventListener('error', () => { clearTimeout(guard); cur = null; a.src = ''; trySource(i + 1); }, { once: true });
      a.src = SOURCES[i](t);
    };
    trySource(0);
  };
})();