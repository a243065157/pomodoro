# 实施方案 v1.4：Tauri 接入

## 工作项
1) 环境与依赖
   - 安装 `@tauri-apps/cli`（dev）与 `@tauri-apps/api`（runtime）。
2) 初始化 Tauri
   - 运行 `tauri init`，配置 app 名称/identifier、窗口标题。
   - 设置 dev/build 命令：`npm run dev` / `npm run build`；devPath 指向 `http://localhost:5173`，distDir 指向 `../dist`。
3) 脚本与文档
   - 增加 npm scripts（`tauri dev`/`tauri build`）。
   - 更新 README：桌面开发/打包指引、先决条件。
4) 验证
   - 本地跑 `npm run tauri dev` 确认窗口拉起、页面加载。
   - （如时间/资源不足）列出待验证项。

## 里程碑与交付
- 依赖与 `src-tauri` 目录落地。
- 可运行的 Tauri dev & build 命令。
- 文档同步（README + docs/v1.4）。
