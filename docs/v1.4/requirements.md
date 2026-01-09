# 需求文档 v1.4：接入 Tauri 桌面壳

## 目标
- 为现有 React + Vite 前端接入 **Tauri**，产出桌面应用（Windows 优先）并保持 Web 端能力。
- 支持 `tauri dev` 本地预览、`tauri build` 桌面包输出。
- 保留现有业务功能（番茄钟、待办、历史、i18n），不修改核心业务逻辑。

## 范围
- 引入 `@tauri-apps/cli` / `@tauri-apps/api` 依赖。
- 初始化 `src-tauri` 配置：app 名称/identifier、窗口标题、开发/构建命令、打包输出目录。
- 更新 npm scripts 与 README，说明开发、构建方式。

## 非目标
- 不改动 UI/交互、状态管理或业务功能。
- 不新增桌面特有功能（托盘、系统通知等），如需扩展将留待后续版本。
