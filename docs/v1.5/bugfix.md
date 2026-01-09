# v1.5 BugFix 记录

本文档记录 v1.5 版本的所有 bug 修复。

---

## 增强贴边把手响应 - 添加原生鼠标事件监听

### 问题描述

虽然已经添加了 `tauri://focus` 焦点事件来展开窗口,但在实际使用中发现:

- 14px 把手区域太小,难以精确点击
- 焦点事件需要点击才能触发,用户体验不够友好
- 希望鼠标移到把手区域就能自动展开,无需点击

### 问题原因

- 焦点事件需要用户主动点击窗口
- 之前移除的 React `onMouseEnter` 在窗口隐藏时无法触发
- 需要一个能在窗口隐藏状态下也能响应的鼠标事件

### 解决方案

使用原生 DOM 事件监听器,监听整个 document 的 `mouseenter` 事件:

- 事件捕获阶段触发,能捕获到把手区域的鼠标移入
- 不依赖 React 的事件系统
- 即使窗口大部分隐藏,鼠标移到可见区域也能触发

### 代码修改

**文件**: `src/components/NoteView.jsx`

添加原生鼠标事件监听:

```javascript
// 使用原生鼠标事件监听,确保能捕获到把手区域的鼠标移入
useEffect(() => {
  const handleMouseEnter = () => {
    if (dockSideRef.current) {
      clearHideTimer();
      revealFromEdge();
    }
  };

  // 监听整个 document 的鼠标移入事件,使用捕获阶段
  document.addEventListener('mouseenter', handleMouseEnter, true);

  return () => {
    document.removeEventListener('mouseenter', handleMouseEnter, true);
  };
}, []);
```

### 验证结果

- ✅ 鼠标移到 14px 把手区域,窗口自动展开
- ✅ 无需点击,体验更流畅
- ✅ 保留焦点事件作为备用触发方式
- ✅ 鼠标移出后,600ms 自动隐藏

---

## 修复贴边隐藏后无法展开 (初次尝试)

### 问题描述

v1.5.2 修复了拖动取消吸附的问题,但引入了新问题:

- 窗口贴边隐藏后,鼠标移入无法触发展开
- 只露出 14px 把手,`onMouseEnter` 事件无法正常触发

### 问题原因

- 当前使用 React 的 `onMouseEnter` 事件监听鼠标移入
- 窗口隐藏到边缘后,大部分内容在屏幕外
- 鼠标移到 14px 把手区域时,事件可能无法触发到 React 组件

### 解决方案

使用 Tauri 的 `tauri://focus` 窗口焦点事件替代 `onMouseEnter`:

- 用户点击 14px 把手时,窗口获得焦点
- 焦点事件可靠触发,不受窗口位置影响
- 自动调用 `revealFromEdge()` 展开窗口

### 代码修改

**文件**: `src/components/NoteView.jsx`

1. 添加窗口焦点事件监听:

```javascript
// 监听窗口焦点事件,自动展开吸附的窗口
useEffect(() => {
  let unlisten;
  (async () => {
    try {
      unlisten = await appWindow.listen('tauri://focus', () => {
        // 如果当前处于吸附状态,则展开窗口
        if (dockSideRef.current) {
          clearHideTimer();
          revealFromEdge();
        }
      });
    } catch (e) {
      console.error('Failed to listen to window focus event', e);
    }
  })();

  return () => {
    if (unlisten) {
      unlisten();
    }
  };
}, []);
```

2. 移除 `onMouseEnter` 事件:

```javascript
// 移除 onMouseEnter,只保留 onMouseLeave
<div
  onMouseLeave={() => {
    if (dockSide) {
      clearHideTimer();
      hideTimerRef.current = setTimeout(() => hideToEdge(dockSide), 600);
    }
  }}
>
```

### 验证结果

- ✅ 窗口贴边隐藏后,点击 14px 把手能展开
- ✅ 展开后鼠标移出,自动隐藏
- ✅ 拖动窗口能取消吸附
- ✅ 再次吸附功能正常

---

## 修复拖动无法取消吸附

### 问题描述

v1.5.1 中实现的窗口吸附功能存在 bug:

- 窗口吸附隐藏后,拖动系统标题栏无法取消吸附
- 松开鼠标后窗口又回到吸附位置

### 问题原因

- 当前使用 React 的 `onMouseDown` 事件监听拖动
- 但便签窗口使用系统原生标题栏(`decorations: true`)
- 拖动系统标题栏时,React 事件不会触发
- 导致 `cancelDock()` 未被调用,吸附状态未取消

### 解决方案

使用 Tauri 的 `tauri://move` 事件监听窗口移动:

- 窗口位置变化时自动触发
- 无论是拖动标题栏还是程序调用 `setPosition`,都会触发
- 检查吸附状态后自动取消

### 代码修改

**文件**: `src/components/NoteView.jsx`

1. 添加 `dockSideRef` 保存最新状态:

```javascript
const dockSideRef = useRef(null); // 保存最新的 dockSide 状态供事件监听器使用

// 同步 dockSide 到 ref
useEffect(() => {
  dockSideRef.current = dockSide;
}, [dockSide]);
```

2. 添加窗口移动事件监听:

```javascript
// 监听窗口移动事件,自动取消吸附
useEffect(() => {
  let unlisten;
  (async () => {
    try {
      unlisten = await appWindow.listen('tauri://move', () => {
        // 如果当前处于吸附状态,则取消吸附
        if (dockSideRef.current) {
          clearHideTimer();
          setDockSide(null);
          dockSideRef.current = null;
        }
      });
    } catch (e) {
      console.error('Failed to listen to window move event', e);
    }
  })();

  return () => {
    if (unlisten) {
      unlisten();
    }
  };
}, []);
```

3. 简化 `cancelDock` 函数:

```javascript
const cancelDock = () => {
  clearHideTimer();
  setDockSide(null);
};
```

### 验证结果

- ✅ 吸附后拖动标题栏,窗口能跟随鼠标移动
- ✅ 松开鼠标后,窗口停留在新位置
- ✅ 不再自动隐藏到边缘
- ✅ 可以再次点击吸附按钮重新吸附

---

## 便签置顶与吸附功能实现

### 功能说明

为独立便签窗口增加桌面友好能力,便于悬浮记录与快速访问。

**注**: 这是 v1.5 的功能补充,不是 bugfix。

### 功能需求

1. **窗口置顶**

   - 提供显式开关(图钉按钮)
   - 默认置顶,关闭后恢复普通窗口行为

2. **窗口吸附**
   - 一键吸附到当前显示器的左/右边缘(自动判断最近边)
   - 支持吸附后自动收起,仅露出窄边把手
   - 鼠标移入恢复,移开再次收起
   - 吸附状态下允许拖动窗口立即取消吸附

### 代码实现

**文件**: `src/components/NoteView.jsx`

主要功能函数:

- `togglePin()` - 切换置顶状态
- `snapToSide()` - 吸附到边缘
- `hideToEdge()` - 隐藏到边缘
- `revealFromEdge()` - 从边缘展开
- `cancelDock()` - 取消吸附

### 实施结果

- ✅ 置顶开关与默认置顶
- ✅ 左/右自动吸附
- ✅ 贴边自动隐藏/恢复
- ⚠️ 拖动取消吸附 (存在 bug,后续修复)

---

## 总结

### 事件监听器演进

**初始实现 (吸附功能)**:

```javascript
<div onMouseDown={cancelDock} onMouseEnter={...} onMouseLeave={...}>
```

**修复拖动取消吸附**:

```javascript
// 添加窗口移动事件
appWindow.listen('tauri://move', () => {
  if (dockSideRef.current) cancelDock();
});
```

**修复贴边展开**:

```javascript
// 添加窗口焦点事件
appWindow.listen('tauri://focus', () => {
  if (dockSideRef.current) revealFromEdge();
});

// 移除 onMouseEnter,只保留 onMouseLeave
```

### 最终方案

**两个 Tauri 事件监听器**:

1. `tauri://move` - 窗口移动时取消吸附
2. `tauri://focus` - 窗口获得焦点时展开

**一个 React 事件监听器**:

1. `onMouseLeave` - 鼠标移出时自动隐藏

### 功能验证

完整的吸附功能现在正常工作:

- ✅ 点击吸附按钮 → 窗口贴边并隐藏
- ✅ 点击 14px 把手 → 窗口展开
- ✅ 鼠标移出 → 600ms 后自动隐藏
- ✅ 拖动标题栏 → 取消吸附
- ✅ 窗口停留在新位置 → 不再自动隐藏
- ✅ 可以重复吸附和取消
