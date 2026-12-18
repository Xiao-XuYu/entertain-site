# 森林斗兽棋 · dou-shou-qi

给幼儿园小朋友玩的斗兽棋小游戏（4–6 岁）：可爱的动物棋子、语音陪玩、规则口诀可朗读、点一点就能下。

## 玩法

- 棋盘 7 列 × 9 行，红方在上面、蓝方在下面，蓝方先走。
- 每人 8 只小动物：鼠 < 猫 < 狗 < 狼 < 豹 < 虎 < 狮 < 象，大的可以吃小的（同级互吃）。
- 小老鼠可以吃掉大象；小老鼠会游泳，只有它能进小河；狮子、老虎能跳过小河（河里有老鼠挡路就跳不过去）。
- 对方的小动物踩进你的陷阱会变弱，你的任何一只小动物都能吃掉它。
- 谁先走到对方兽穴（或吃光对方小动物）就赢。不能动或中途结束算平局。

## 模式

- **一个人玩**：小朋友执蓝方，和小电脑（红方）对战。
- **两个人玩**：同一块屏幕轮流下，蓝方、红方轮流点自己的小动物。

## 平板适配

- 主要面向平板触屏：禁止双击缩放与页面回弹（`touch-action: manipulation`、`overscroll-behavior: none`），适配刘海安全区（`viewport-fit=cover` + `env(safe-area-inset-*)`）。
- 横屏（如 1024×768）棋盘与规则/吃子栏并排，竖屏与手机自动隐藏侧栏、棋盘自适应铺满；顶栏按钮触控目标 ≥ 44px。
- 同一时间只播放一段语音，新语音会先停掉正在播的旧语音，避免声音重叠；支持添加到主屏幕（PWA，离线可玩）。

## 本地运行

```bash
# 端口和监听地址在 .env 里（默认 6174 / 0.0.0.0）
python -m http.server 6174 --bind 0.0.0.0
```

浏览器打开 <http://localhost:6174/>，平板上也可以直接用局域网地址访问。

## 部署到线上

`AGENTS.md` 约定：完成任务后运行部署脚本。

```bash
./deploy.sh
```

脚本会把静态文件镜像到 `D:\files\items\entertain-site\dou-shou-qi`，提交并推送到 GitHub Pages：

<https://xiao-xuyu.github.io/entertain-site/dou-shou-qi/>

## 文件说明

| 路径 | 作用 |
| --- | --- |
| `index.html` | 页面结构 + 内联 SVG 动物图标雪碧图 |
| `styles/style.css` | 儿童向配色、棋盘、棋子动画与响应式布局 |
| `scripts/game.js` | 规则引擎、小电脑 AI、语音/音效、渲染与交互 |
| `scripts/sw-register.js` | 注册 Service Worker（离线可玩） |
| `manifest.webmanifest` / `sw.js` | PWA 清单与缓存策略 |
| `icons/` | 应用图标（180 / 192 / 512） |
| `voice/` | 29 段 edge-tts 普通话语音 |
| `tools/gen_voice.py` / `tools/gen_icons.py` | 语音与图标生成脚本 |
| `design/knowledge.json` / `design/levels.json` | 规则要点与关卡节奏 |
| `ga.json` / `requirements.json` | Game-Anything 风格清单 |
| `.env` / `AGENTS.md` / `deploy.sh` | 端口配置、协作说明与部署脚本 |

## 与 Game-Anything 的关系

按 `Game-Anything` 技能包的目录与清单格式手写对齐（本机未安装 `ga` CLI，参考同目录 `eagle-city` 的做法），并通过 `.playwright-mcp/e2e.py` 做端到端自测。

## 调试钩子

- `?seed=123`：固定小电脑随机种子，便于复现。
- `window.__forest`：`start / restart / clickCell / movesFor / setupTest / setAIDelay / setSound` 等测试接口。
