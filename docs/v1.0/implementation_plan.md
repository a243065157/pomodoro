# 实施计划: Antigravity 番茄钟 + 待办事项

## 变更建议

### 项目初始化
- [x] 创建 Vite + React 项目 (`antigravity-pomodoro-todo`)
- [NEW] 初始化 Tailwind CSS 配置
- [NEW] 初始化 shadcn/ui (使用标准 CLI)

### 核心组件
#### [NEW] [src/components/Layout.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/Layout.jsx)
- 应用主容器。
-这也是 负责响应式宽度处理 (PC端最大宽度 `max-w-md`，移动端全宽)。
- 包含 Tab 导航栏。

#### [NEW] [src/components/TodoView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/TodoView.jsx)
- 待办事项列表视图。
- 新增任务输入框。
- 完成任务复选框。

#### [NEW] [src/components/TimerView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/TimerView.jsx)
- 环形进度条或数字显示的计时器。
- 开始/暂停/重置按钮。
- 专注/休息时长配置 (可选简单切换)。

#### [NEW] [src/components/HistoryView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/HistoryView.jsx)
- 展示已完成的任务和专注次数。
- 读取 LocalStorage 数据。

### 状态管理 (State Management)
- 使用 `App.jsx` 或 Context 管理全局状态，或在独立视图中使用简单的本地状态。
- **持久化**: 使用 `useEffect` 钩子将 `todos` 和 `history` 同步到 `localStorage`。

### 样式 (Styling)
- **Tailwind CSS**: 用于布局和间距的工具类。
- **shadcn/ui**: 使用预构建组件:
  - Tabs (标签页)
  - Button (按钮)
  - Input (输入框)
  - Card (卡片)
  - Dialog (对话框, 如需)

## 验证计划 (Verification Plan)

### 自动化测试
- 运行 `npm run dev` 并验证无控制台错误。
- (可选) 如果逻辑变复杂，添加 Vitest 进行单元测试。

### 人工验证
1. **响应式检查**:
   - 桌面浏览器打开 -> 验证居中的“类手机”应用容器。
   - 移动端视图 (DevTools) 打开 -> 验证全宽显示。
2. **待办流程**:
   - 添加任务 -> 验证列表显示。
   - 完成任务 -> 验证视觉变化。
   - 刷新页面 -> 验证任务持久化。
3. **计时器流程**:
   - 开始计时 -> 验证倒计时。
   - 暂停/重置 -> 验证行为。
   - 结束计时 -> 验证历史记录更新。
4. **历史流程**:
   - 完成任务/计时 -> 检查历史标签页记录。
