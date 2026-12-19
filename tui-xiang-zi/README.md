# 小熊推箱子

给幼儿园小朋友玩的推箱子游戏，专为平板触控设计，支持 PWA 安装与离线游玩。

## 玩法
- 帮小熊把礼物箱推到闪闪的星星垫上，所有箱子都到位就过关。
- 操作方式：下方方向键、直接点格子（小熊自动寻路/推箱）、在棋盘上滑动，也支持键盘方向键 / WASD。
- 撤销、重来（二次确认）、提示（自动求解并高亮下一步）、卡死提醒。
- 30 关分三章：小试身手（1-10）、动动脑筋（11-20）、小小达人（21-30）；按步数评 1-3 星，自动保存进度。
- 中文语音全部为预生成 mp3（edge-tts），不使用浏览器 TTS。

## 本地运行
```bash
python -m http.server 6179 --bind 0.0.0.0
# 平板访问 http://<电脑IP>:6179/
```

## 发布（暂未执行）
```bash
./deploy.sh
```
同步到兄弟仓库 `entertain-site/tui-xiang-zi` 并 push；上线地址形如 `https://xiao-xuyu.github.io/entertain-site/tui-xiang-zi/`。请自行决定何时执行。

## 目录结构
```
index.html              页面与 SVG 图标符号
styles/style.css        全部样式（横竖屏适配）
scripts/levels.js       关卡数据（由 design/levels_data.json 生成）
scripts/game.js         游戏逻辑、求解器、音效、UI
scripts/sw-register.js  Service Worker 注册
sw.js / manifest.webmanifest / icons/   PWA
voice/                  24 条中文语音 mp3
tools/                  gen_voice.py / gen_icons.py / verify_levels.py
design/                 knowledge.json / levels.json / levels_data.json
ga.json / requirements.json / AGENTS.md / README.md
.playwright-mcp/        E2E 脚本与截图（不进发布）
deploy.sh               发布脚本
```

## 重新生成资产
```bash
python tools/gen_voice.py     # 语音
python tools/gen_icons.py     # 图标 + manifest
python tools/verify_levels.py # 校验 30 关并输出 levels_data.json
```
