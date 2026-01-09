# Implementation Plan: Antigravity Pomodoro + Todo

## Proposed Changes

### Project Initialization
- [x] Create Vite + React project (`antigravity-pomodoro-todo`)
- [NEW] Initialize Tailwind CSS configuration
- [NEW] Initialize shadcn/ui (using standard CLI)

### 核心组件
#### [MODIFY] [src/components/TodoView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/TodoView.jsx)
- [v1.1] 在待办事项状态中添加 `startDate` (开始日期) 和 `dueDate` (截止日期) 字段。
- [v1.1] 集成日期选择器 (使用 `shadcn` Calendar + Popover 或原生输入框)。
- [v1.1] 实现“按日期分组”切换/视图。
  - 分组逻辑: 已过期 (Overdue)、今天 (Today)、明天 (Tomorrow)、即将到来 (Upcoming)、无日期 (No Date)。
#### [NEW] [src/components/Layout.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/Layout.jsx)
- 应用主容器。
- 负责响应式宽度处理 (PC端最大宽度 `max-w-md`，移动端全宽)。
- 包含 Tab 导航栏。

#### [MODIFY] [src/components/TimerView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/TimerView.jsx)
- [v1.2] Implement **Settings Dialog**:
  - Inputs for: Focus Duration, Short Break, Long Break, Pomodoros per Group (N).
  - Persist settings to `localStorage`.
- [v1.2] Update **Timer Logic**:
  - Track `completedCount` in current session.
  - Cycle: Focus -> Short Break ... -> (after N) -> Long Break.
- [v1.2] Add **Stop Button**:
  - "Pause" retains state.
  - "Stop" resets current timer, optionally prompts to save partial or just reset.

#### [MODIFY] [src/components/HistoryView.jsx](file:///d:/ai-ide-test-demo/antigravity-pomodoro-todo/src/components/HistoryView.jsx)
- [v1.2] Add **Daily Stats**:
  - Group history items by date (YYYY-MM-DD).
  - Show summary count for each day.

### 状态管理 (State Management)
- 更新 `todos` 数据结构: `{ id, text, completed, createdAt, completedAt, startDate?, dueDate? }`.
- 保持对现有待办事项的向后兼容性 (缺失日期视为 null)。

### Styling
- **Tailwind CSS**: Utility classes for layout and spacing.
- **shadcn/ui**: Use pre-built components for:
  - Tabs (`Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`)
  - Buttons (`Button`)
  - Inputs (`Input`)
  - Cards (`Card`)
  - Dialogs (if needed)

## Verification Plan

### Automated Tests
- Run `npm run dev` and verify no console errors.
- (Optional) Add Vitest for unit testing logic if complexity grows.

### Manual Verification
1. **Responsive Check**:
   - Open in desktop browser -> Verify centered "mobile-like" app container.
   - Open in mobile view (DevTools) -> Verify full width.
2. **Todo Flow**:
   - Add task -> Verify appears in list.
   - Complete task -> Verify visual change.
   - Refresh page -> Verify tasks persist.
3. **Timer Flow**:
   - Start timer -> Verify countdown.
   - Pause/Reset -> Verify behavior.
   - Finish timer -> Verify history update.
4. **History Flow**:
   - Complete tasks/timers -> Check History tab for records.
