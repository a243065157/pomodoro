# v1.5 功能实现记录

- **正向计时 (TimerView.jsx)**：在 `mode` 中新增 `stopwatch`，独立的 `stopwatchTime` 每秒自增，停止时写入 `antigravity-history`（type=stopwatch），进度圈在运行时旋转强调正向计时状态。
- **历史记录 (HistoryView.jsx)**：读取 history 时区分 `pomodoro` 与 `stopwatch`，新增正向计时统计卡片与每日日志计数，支持一键清空正向计时记录，同时保留番茄与待办数据。
- **便签窗口 (NoteView.jsx + TitleBar.jsx)**：TitleBar 新增便签按钮，使用 `WebviewWindow` 打开 `#note` 子窗口，提供全屏 textarea，内容实时存储到 `localStorage`，支持一键清空。
- **国际化 (i18n.js)**：补充正向计时、历史清空、便签文案与单位，保证中英文切换覆盖新增 UI。
