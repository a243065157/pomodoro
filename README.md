# Antigravity Pomodoro + Todo (Web & Tauri Desktop)

番茄钟 + 待办 + 历史记录，基于 React/Vite + Tailwind/shadcn/ui，并通过 **Tauri** 提供桌面壳。

## 运行前置
- Node.js 18+，npm
- Rust toolchain（用于 Tauri 构建）
- Windows/macOS/Linux 均可（默认以 Windows 为主测试）

## 安装
```bash
npm install
```

## 开发
- Web 开发：`npm run dev`（默认端口 `http://localhost:5233`）
- 桌面调试（Tauri）：`npm run tauri:dev`
  - 会先启动 Vite dev server（同样端口 5233），再拉起桌面窗口。

## 构建
- Web 构建：`npm run build`
- 桌面构建：`npm run tauri:build`
  - 输出位于 `src-tauri/target/release/`（具体平台路径以 Tauri 输出为准）。

## 主要特性
- Todo：任务增删改、完成状态、开始/截止日期、分组视图。
- Focus：番茄钟，支持专注/短休/长休配置与轮次控制。
- History：按日汇总完成任务与番茄记录。
- i18n：中英双语切换。

## 目录速览
- `src/`：React 前端代码。
- `src-tauri/`：Tauri 桌面壳配置与 Rust 主进程。
- `docs/`：需求、计划、复盘（按版本分目录）。
