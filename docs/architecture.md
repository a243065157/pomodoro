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
  - `mode` (String): `'focus'` | `'shortBreak'` | `'longBreak'`。
  - `config` (Object): 计时器配置 (时长, 循环次数)。
- **逻辑**:
  - **配置**: 通过 Overlay 设置面板修改，持久化至 `antigravity-timer-config`。
  - **倒计时**: `useEffect` 监听 `isActive` -> `setInterval` 每秒减 1。
  - **完成**: `timeLeft === 0` -> 触发完成逻辑:
    - `focus`: 记录历史 -> 增加完成计数 -> 判断进入 `shortBreak` 或 `longBreak`。
    - `break`: 自动切回 `focus`。
  - **控制**: 支持 暂停 (保留时间) 和 停止 (重置时间)。

### 2.3 历史记录 (HistoryView)
- **逻辑**:
  - **加载**: 读取 `antigravity-todos` 和 `antigravity-history`。
  - **聚合**:
    1. 提取已完成 Todo 和番茄记录。
    2. **按日期分组**: 根据 `timestamp` (YYYY-MM-DD) 归类。
    3. **排序**: 日期倒序展示。
  - **展示**: 显示每日概览 (任务数/番茄数) 和详细时间轴。

## 3. 持久化存储 (LocalStorage)

| Key | 类型 | 描述 |
| --- | --- | --- |
| `antigravity-todos` | Array | 待办事项列表，包含未完成和已完成的任务。 |
| `antigravity-history` | Array | 仅包含已完成的**番茄钟专注记录**。待办历史直接从 `todos` 中读取。 |
| `antigravity-timer-config` | Object | 番茄钟设置 (专注/休息时长, 组数)。 |

## 4. 技术细节
- **Tailwind CSS**: 采用 v3 配置，使用 `postcss` 插件进行处理。
- **shadcn/ui**: 组件位于 `src/components/ui`，通过 `cn` 工具类合并自定义样式和 Tailwind 类名。
- **Tauri 桌面壳 (v1.4+)**:
  - `src-tauri/tauri.conf.json` 配置 dev/build 命令与 bundle 信息，identifier 为 `com.antigravity.pomodoro`。
  - NPM 脚本：`npm run tauri:dev`（桌面开发）、`npm run tauri:build`（打包）。
  - 自定义无边框标题栏 `TitleBar`（`decorations: false`），窗口控制通过 `@tauri-apps/api/window`。
