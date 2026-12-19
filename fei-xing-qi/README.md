# 小飞机飞行棋 · fei-xing-qi

面向幼儿园小朋友的飞行棋 PWA 小游戏：平板触控优先、1~4 人同屏（真人 / 小电脑自由搭配）、预生成中文语音 + WebAudio 音效（不使用浏览器 TTS）、离线可玩。

## 快速开始

```bash
python -m http.server 6178 --bind 0.0.0.0
# 浏览器打开 http://localhost:6178/
```

无构建步骤、无依赖，纯静态文件。

## 玩法

- 首页四个席位卡片点击切换：我来玩 / 小电脑 / 不参加（至少保留一位真人）。
- 掷出 6 才能让停机坪的小飞机起飞；掷出 6 可以再掷一次。
- 小飞机落在同颜色的格子上，向前跳 4 格。
- 落在对手小飞机所在格，对手小飞机回停机坪。
- 沿自己颜色的回家通道走到终点“到家”，四架都到家即获胜。
- 掷出点数后若只有一架可动会自动驾驶；有多架可动时点一闪一闪的小飞机选择。
- 右上角“怎么玩”可查看四条规则并逐条播放语音。

## 目录

| 路径 | 说明 |
| --- | --- |
| `index.html` | 单页入口（首页 + 游戏 + 规则/胜利/确认弹窗） |
| `styles/style.css` | 全部样式（横竖屏自适应） |
| `scripts/game.js` | 棋盘绘制、规则引擎、AI、存档、语音/音效、渲染 |
| `scripts/sw-register.js` | Service Worker 注册 |
| `sw.js` | PWA 缓存（`CACHE` 版本号 + 语音清单 `VOICE_KEYS`） |
| `manifest.webmanifest` | PWA 清单 |
| `voice/*.mp3` | 27 条预生成中文语音（edge-tts） |
| `icons/` | PWA 图标（192 / 512 / apple-180） |
| `tools/gen_voice.py` | 重新生成语音（需 edge-tts） |
| `tools/gen_icons.py` | 重新生成图标（需 Pillow） |
| `ga.json` / `requirements.json` / `design/*.json` | Game-Anything 规范文件 |
| `.playwright-mcp/e2e.py` | 端到端自测脚本 |
| `deploy.sh` | 发布脚本（未执行） |

## 重新生成资源

```bash
python tools/gen_voice.py   # 生成 voice/*.mp3
python tools/gen_icons.py   # 生成 icons/*.png
```

新增语音 key 时同步更新 `sw.js` 的 `VOICE_KEYS` 与 `scripts/game.js` 里的 `VOICE_KEYS`，并把 `sw.js` 的 `CACHE` 版本号 +1。

## 自测

先启动静态服务并确保本地 debug Chrome（CDP 8222）在线：

```bash
python -u .playwright-mcp/e2e.py
# 可用 FXQ_CDP / FXQ_BASE 覆盖 CDP 与应用地址
```

调试钩子 `window.__fxq` 提供 `state / startGame / resumeGame / doRoll / doMove / computeMove / legalMoves / setDiceQueue / speed ...`。

## 发布

`deploy.sh` 会把本目录镜像到 `entertain-site/fei-xing-qi` 并提交推送。**默认不执行**，仅在明确要求发布时运行：

```bash
./deploy.sh
```

线上地址：`https://xiao-xuyu.github.io/entertain-site/fei-xing-qi/`

## 许可

MIT
