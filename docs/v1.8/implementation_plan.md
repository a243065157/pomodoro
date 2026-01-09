# v1.8 实现计划 - 便签窗口边缘吸附与隐藏功能

## 功能概述

实现便签窗口的四边吸附功能：

- 拖动窗口到屏幕边缘时自动吸附
- 左右边缘吸附后折叠为 20px 宽的把手
- 鼠标悬停把手时自动展开
- 鼠标离开后自动收回
- 支持编辑保护（输入时不自动收回）
- 支持手动拖动取消吸附

---

## 问题修复清单

### 修复 1: 边缘检测问题

**问题现象**：

1. 右侧吸附只有在窗口刚好贴在屏幕边缘时才触发
2. 快速拖动时经常检测不到边缘
3. 窗口超出屏幕边缘时无法检测

**问题根因**：

1. 使用 `Math.abs()` 导致超出屏幕的情况无法检测
2. 防抖延迟 150ms 太长，快速拖动时检测不到

**解决方案**：

- 移除 `Math.abs()`，使用有符号距离检测
- 检测条件改为 `distance <= SNAP_THRESHOLD`（包括负值，即超出屏幕）
- 防抖延迟调整为 200ms（确保拖动结束后才检测，避免拖动过程中闪烁）

---

### 修复 2: 把手样式与交互

**问题现象**：

1. 把手太明显，缺少透明度
2. 把手宽度不合适
3. 把手高度太长，露出太多内容

**解决方案**：

- 把手宽度设为 20px
- 把手高度设为原窗口高度的一半，垂直居中显示
- 增加透明度（`opacity: 0.7`），悬停时变为不透明
- 简化视觉指示为三个小圆点

---

### 修复 3: 自动展开/收回逻辑

**问题现象**：

1. 鼠标移入把手后窗口展开又马上收回
2. 展开后鼠标离开不会自动收回
3. 在文本域输入时窗口会跳动/自动收回
4. 文本域失焦后窗口不会收回

**问题根因**：

1. 展开保护时间（100ms）比防抖延迟（50ms）长，导致展开后被重新检测吸附
2. `previousSnappedEdgeRef` 在展开时被错误清除
3. 缺少编辑状态检测
4. 失焦后没有触发收回检测

**解决方案**：

- 展开保护时间设为 300ms，防抖延迟设为 200ms
- 展开后清除 `snappedEdge` 但保留 `previousSnappedEdgeRef`
- 添加 `isEditing` 状态，编辑时不自动收回
- 文本域失焦时检查是否需要收回
- 鼠标离开立即触发收回（无延迟）

---

### 修复 4: 拖动相关问题

**问题现象**：

1. 拖动过程中窗口闪烁出现把手样式
2. 展开后拖动到非边缘区域，松开鼠标后又自动吸附回去
3. 需要拖动很远才能取消吸附

**问题根因**：

1. 防抖延迟太短（50ms），拖动过程中会触发吸附检测
2. `previousSnappedEdgeRef` 在拖动时没有被清除
3. 展开后 `snappedEdge` 没有清除，导致 `shouldUnsnap` 检测干扰

**解决方案**：

- 防抖延迟增加到 200ms，确保只在拖动结束后检测
- 展开后立即清除 `snappedEdge`（但保留 `previousSnappedEdgeRef`）
- 拖动时（非展开动画期间）清除 `previousSnappedEdgeRef`
- 展开后窗口离边缘距离设为 10px

---

### 修复 5: 窗口位置偏移

**问题现象**：

- 折叠后再展开，窗口 Y 坐标会向下偏移
- 多次折叠/展开后窗口会移出屏幕

**问题根因**：

- 折叠时把手垂直居中，但展开时使用把手的 Y 坐标而非原始 Y 坐标

**解决方案**：

- 添加 `originalWindowPosRef` 保存折叠前的窗口位置
- 展开时使用保存的原始 Y 坐标恢复位置

---

## 关键参数配置

| 参数               | 值       | 说明                   |
| ------------------ | -------- | ---------------------- |
| `SNAP_THRESHOLD`   | 50px     | 吸附触发阈值           |
| `UNSNAP_THRESHOLD` | 30px     | 取消吸附阈值           |
| `EXPAND_OFFSET`    | 10px     | 展开后离边缘的距离     |
| 防抖延迟           | 200ms    | 拖动结束检测延迟       |
| 展开保护时间       | 300ms    | 防止展开后立即重新吸附 |
| 把手宽度           | 20px     | 折叠后的窗口宽度       |
| 把手高度           | 原高度/2 | 折叠后的窗口高度       |

---

## 状态管理

### React State

- `isCollapsed`: 是否处于折叠状态
- `snappedEdge`: 当前吸附的边缘 (`'left'` | `'right'` | `'top'` | `'bottom'` | `null`)
- `isAnimating`: 是否正在动画中
- `animationPhase`: 动画阶段 (`'expanding'` | `'collapsing'` | `null`)
- `isEditing`: 文本域是否获得焦点

### Refs（用于异步回调中访问最新状态）

- `snappedEdgeRef`: 同步 `snappedEdge`
- `isCollapsedRef`: 同步 `isCollapsed`
- `isEditingRef`: 同步 `isEditing`
- `isExpandingRef`: 展开保护标记
- `previousSnappedEdgeRef`: 展开前的吸附边缘（用于鼠标离开时恢复）
- `originalWindowPosRef`: 折叠前的窗口位置（用于展开时恢复 Y 坐标）
- `originalMinSizeRef`: 原始最小尺寸限制
- `mouseLeaveTimerRef`: 鼠标离开计时器
- `checkTimerRef`: 边缘检测防抖计时器

---

## 交互流程

### 吸附流程

```
用户拖动窗口 → tauri://move 事件 → 防抖 200ms → checkSnapEdges()
  → 检测到边缘 → snapToEdge()
    → 左/右边缘: 保存位置和尺寸 → 缩小为把手 → setIsCollapsed(true)
    → 上/下边缘: 只调整位置，不折叠
```

### 展开流程

```
鼠标移入把手 → handleMouseEnter() → toggleCollapse()
  → isExpandingRef = true
  → 保存 previousSnappedEdgeRef
  → 恢复窗口尺寸和位置（使用 originalWindowPosRef.y）
  → 清除 snappedEdge（保留 previousSnappedEdgeRef）
  → 300ms 后 isExpandingRef = false
```

### 收回流程

```
鼠标离开窗口 → handleMouseLeave()
  → 检查 isEditing（编辑中不收回）
  → 检查 previousSnappedEdgeRef
  → 立即调用 snapToEdge(previousSnappedEdgeRef)
```

### 手动取消吸附流程

```
用户拖动展开的窗口 → tauri://move 事件 → 防抖 200ms
  → isExpandingRef = false 时清除 previousSnappedEdgeRef
  → 鼠标离开不会自动收回
```

---

## 测试用例

### 吸附测试

- [x] 慢速拖动到右边缘：窗口应在距离边缘 50px 内时吸附
- [x] 快速拖动到右边缘：窗口应可靠地吸附
- [x] 拖动超出屏幕边缘：窗口仍应触发吸附
- [x] 左边缘吸附：与右边缘行为一致
- [x] 拖动过程中不闪烁：拖动时不会出现把手样式

### 展开/收回测试

- [x] 鼠标移入把手：窗口展开
- [x] 鼠标离开窗口：窗口立即收回
- [x] 展开后不会立即收回：展开保护生效
- [x] 编辑时不收回：在文本域输入时鼠标离开不会收回
- [x] 失焦后收回：文本域失焦且鼠标在外时收回

### 拖动取消测试

- [x] 展开后拖动窗口：可以自由拖动
- [x] 拖到非边缘区域松开：不会自动收回
- [x] 窗口位置不偏移：多次折叠/展开后 Y 坐标保持稳定
