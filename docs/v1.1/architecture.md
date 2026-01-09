# Antigravity Pomodoro + Todo 架构与逻辑文档

本文档详细描述了 Antigravity Pomodoro + Todo 应用的系统架构、数据流和关键业务逻辑。

## 1. 系统架构 (Architecture)

### 1.1 目录结构
```bash
src/
├── components/
│   ├── ui/                 # shadcn/ui 通用组件 (Button, Card, Input 等)
│   ├── HistoryView.jsx     # 历史记录业务组件
│   ├── Layout.jsx          # 应用主布局容器
│   ├── TimerView.jsx       # 番茄钟业务组件
│   └── TodoView.jsx        # 待办事项业务组件
├── lib/
│   └── utils.js            # 工具函数 (cn, clsx, tailwind-merge)
├── App.jsx                 # 根组件，包含 Tab 路由逻辑
├── index.css               # 全局样式 (Tailwind Directives)
└── main.jsx                # 入口文件
```

### 1.2 组件层级
- **App**
  - **Layout**: 负责居中显示和响应式容器 (`max-w-md`)。
    - **Tabs**: 负责顶层视图切换。
      - `TabsList` (Header): 导航栏。
      - `TabsContent` (Body):
        - **TodoView**: 待办事项视图。
        - **TimerView**: 番茄钟视图。
        - **HistoryView**: 历史记录视图。

## 2. 核心逻辑与数据流

### 2.1 待办事项 (TodoView)
- **状态 (State)**: `todos` (Array)
  - 结构: `{ id, text, completed, createdAt, completedAt, startDate?, dueDate? }`
- **逻辑**:
  - **添加**: 校验非空 -> 创建对象 -> `unshift` 到数组 -> 更新 State。
  - **切换**: 遍历数组 -> 匹配 ID -> 切换 `completed` -> 若完成则设置 `completedAt` 为当前时间。
  - **删除**: 过滤数组 -> 移除匹配 ID 的项。
  - **持久化**: `useEffect` 监听 `todos` 变化 -> 写入 `localStorage['antigravity-todos']`。

### 2.2 番茄钟 (TimerView)
- **状态 (State)**:
  - `timeLeft` (Number): 剩余秒数。
  - `isActive` (Boolean): 计时器是否运行中。
  - `mode` (String): `'focus'` (25m) | `'break'` (5m)。
- **逻辑**:
  - **倒计时**: `useEffect` 监听 `isActive` -> `setInterval` 每秒减 1。
  - **完成**: 当 `timeLeft === 0` -> 停止计时。
    - 若为 `focus` 模式 -> 创建历史记录对象 -> 写入 `localStorage['antigravity-history']` -> 自动切换到 `break` 模式。
    - 若为 `break` 模式 -> 自动切换回 `focus` 模式。
  - **可视化**: 计算 SVG `strokeDashoffset` 实现环形进度条缩减效果。

### 2.3 历史记录 (HistoryView)
- **逻辑**:
  - **加载**: 组件挂载时 (`useEffect []`) 读取 `antigravity-todos` 和 `antigravity-history`。
  - **聚合**:
    1. 筛选 `todos` 中 `completed === true` 的项，映射为统一格式。
    2. 读取 `history` 中的专注记录，映射为统一格式。
    3. 合并数组并按 `timestamp` 倒序排序。
  - **展示**: 渲染聚合后的列表，区分图标颜色 (蓝/橙)。

## 3. 持久化存储 (LocalStorage)

| Key | 类型 | 描述 |
| --- | --- | --- |
| `antigravity-todos` | Array | 待办事项列表，包含未完成和已完成的任务。 |
| `antigravity-history` | Array | 仅包含已完成的**番茄钟专注记录**。待办历史直接从 `todos` 中读取。 |

## 4. 技术细节
- **Tailwind CSS**: 采用 v3 配置，使用 `postcss` 插件进行处理。
- **shadcn/ui**: 组件位于 `src/components/ui`，通过 `cn` 工具类合并自定义样式和 Tailwind 类名。
