# 小蜘蛛接龙 · 儿童版

给小朋友（4-8 岁）在平板上玩的蜘蛛纸牌接龙：大牌面、大按钮、中文语音、点牌再点列的两步操作，没有计时、不会输，可安装为 PWA 离线玩。

## 玩法

- 牌只能放到比它**大 1** 的牌上面（不限花色）或空列里。
- 只有**同花色**且连续递减的明牌串才能一起搬。
- 某列凑齐同花色从最大点数到 1 的整列，小蜘蛛会自动收走，收满 8 组获胜。
- 点「发牌」每列各发一张；每列都必须有牌才能发牌。

### 三档难度

| 难度 | 花色 | 点数 | 牌数 | 发牌次数 |
| --- | --- | --- | --- | --- |
| 小蜘蛛（推荐） | 黑桃 1 种 | 1~10 | 80 | 3 |
| 中蜘蛛 | 黑桃 1 种 | A~K | 104 | 5 |
| 大蜘蛛 | 黑桃 + 红桃 | A~K | 104 | 5 |

## 本地运行

```bash
python -m http.server 6177 --bind 0.0.0.0
# 打开 http://localhost:6177/
```

## 目录

- `index.html` / `styles/style.css` / `scripts/game.js`：页面、样式与全部逻辑（纯静态，无构建步骤）
- `manifest.webmanifest` / `sw.js` / `icons/` / `scripts/sw-register.js`：PWA
- `voice/*.mp3`：23 条 edge-tts 中文语音（`python tools/gen_voice.py` 可重新生成）
- `icons/`：`python tools/gen_icons.py` 生成 192 / 512 / 180 图标
- `ga.json` / `requirements.json` / `design/knowledge.json` / `design/levels.json`：Game-Anything 对齐清单
- `.playwright-mcp/e2e.py`：E2E 脚本（需本地 debug Chrome 的 CDP 8222 与上面的 6177 服务）

## E2E

```bash
python .playwright-mcp/e2e.py
```

## 发布（目前暂未发布）

```bash
./deploy.sh
```

会把游戏镜像到 `/d/files/items/entertain-site/zhi-zhu-ka-pai` 并提交推送，线上地址：
https://xiao-xuyu.github.io/entertain-site/zhi-zhu-ka-pai/

## 快捷键（键盘方便调试）

`Z` 撤销 · `H` 提示 · `D` / 空格 发牌 · `R` 规则 · `M` 静音 · `Esc` 取消选择/关闭弹窗
