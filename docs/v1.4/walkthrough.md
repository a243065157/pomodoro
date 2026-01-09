# Walkthrough v1.4：Tauri 接入说明

## 开发与构建
- 开发：`npm run tauri dev`（自动启动前端 dev 服务器并打开桌面窗口，dev 端口为 `5233`）。
- 构建：`npm run tauri build`，输出包位于 `src-tauri/target/release` 下。

## 验证要点
- 窗口正常拉起，加载 React 应用（包含 Todo/Focus/History 三个 Tab）。
- 语言切换、番茄计时、待办增删改、历史查看均可在桌面窗口使用。
- 若未实机验证，需注明待测项。

## 当前验证状态
- 本次未实际运行 `tauri dev`（环境/时间限制），需在具备 Rust toolchain 的环境执行以上命令完成验证。
- 已启用 Tauri window API allowlist（拖拽/最小化/最大化/关闭）。若仍无效，请确认运行于 Tauri 窗口而非浏览器。

## 备注
- Tauri 依赖 Rust 开发环境（工具链 >= 1.70）与 Node.js。若缺少，请按官方指引安装。
