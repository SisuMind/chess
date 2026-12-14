# 星星棋局 · 国际象棋

一个面向孩子的中文国际象棋网页游戏。采用 React、TypeScript、Vite 和 `chess.js`，在浏览器本地运行，无需后端或账号。

## 功能

- 四档电脑棋手：小芽、探险家、小骑士、棋王。
- 默认人机对战，也可切换成双人本地对战，双方轮流操作同一设备。
- 棋子选择、合法走法提示、将军提示、吃子提示、棋谱回看。
- 支持王车易位、吃过路兵、兵升变、和棋与将死规则。
- 悔棋、新游戏、升变选择和通关礼花。
- 手机、平板和桌面自适应布局。

## 本地运行

```sh
npm install
npm run dev
```

## 发布

将本项目推送到 `SisuMind/chess`，再在仓库 Settings → Pages → Build and deployment 将 Source 设为 **GitHub Actions**。发布后地址为 `https://sisumind.github.io/chess/`。
