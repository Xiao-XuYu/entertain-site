# 老鹰城喂宝宝 · Eagle City: Feed the Babies

基于小朋友玩「乌鸦果园」桌游后的口述想法做成的幼儿园记忆配对游戏（按 HKUDS/Game-Anything 的浏览器游戏规格组织：`ga.json` / `requirements.json` / `design/`）。

## 玩法

- 老鹰城里有老鹰一家四口：鹰宝宝、鹰哥哥、鹰妈妈、鹰爸爸，各有一个窝（每个窝 2 格）。
- 4×4 共 16 张卡：8 种水果 + 8 张鹰蛋，随机打乱扣在木板上。
- 点两张卡：
  - 一边水果 + 一边鹰蛋 → 配对成功，水果飞进下一个窝喂老鹰，每个窝喂满 2 颗变「饱啦」。
  - 两边都是水果 → 「两边都是水果，换一组！」少一颗爱心，卡片翻回去。
  - 两边都是蛋 → 「两边都是蛋，换一组！」少一颗爱心，卡片翻回去。
- 爱心 5 颗，用完出现「天黑啦，下次再来」，点「再来一局」立刻重开；喂满四个窝（8 颗水果）就赢。

## 运行

纯静态页面，无需构建：

```bash
cd d:/files/items/kid-games/eagle-city
python -m http.server 6172 --bind 0.0.0.0
# 本机打开 http://127.0.0.1:6172/ ，局域网设备用 http://<本机IP>:6172/
```

也可在任意静态服务器下打开 `index.html`；URL 加 `?seed=1` 可固定牌序用于复现。

## 部署

线上由娱乐站静态仓库托管：[entertain-site](https://github.com/Xiao-XuYu/entertain-site) 下的 `eagle-city/`。

```bash
./deploy.sh
```

脚本用 `robocopy //MIR` 把本项目镜像到 `/d/files/items/entertain-site/eagle-city`（排除 `.playwright-mcp`、`tools`、`AGENTS.md`、`deploy.sh`），再 `git add/commit/push`。

## 文件

- `index.html`、`styles/style.css`、`scripts/main.js` — 游戏本体（插画 SVG、WebAudio 音效、预生成中文语音（edge-tts，`voice/*.mp3`，不用浏览器 TTS）、翻牌/配对/喂食逻辑，调试接口 `window.__eagle`）
- `voice/*.mp3` — 47 段预生成语音；`tools/gen_voice.py` 用 edge-tts 重新生成（已存在的跳过）
- `ga.json` — 游戏元数据（入口 `index.html`，视口 1280×720）
- `requirements.json` — 来自小朋友原话的需求清单（R1–R5）与幼教领域需求（R6）
- `design/knowledge.json` — 学习目标与规则边界（水果 vs 鹰蛋分类、一边一个配对、记忆位置、每窝 2 颗）
- `design/levels.json` — 三个环节：第一次配对 → 同类换一组 → 喂饱一家四口
- `deploy.sh` — 部署脚本；`.playwright-mcp/` — E2E 自测脚本（本地用，不部署）

## 与 Game-Anything 的关系

`ga` CLI 需要在其仓库内 `npm install`（sharp 等原生依赖，Windows 上未安装）；本游戏按 `modes/guided/starters/browser` 的目录与元数据格式手工对齐，可直接静态运行，也可拷贝到已安装好的 Game-Anything 工作区用 `ga serve` 打开（入口改为 `index.html`）。
