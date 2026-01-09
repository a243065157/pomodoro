# v1.7 BugFix 记录

本文档记录 v1.7 版本的所有 bug 修复。

---

## 改进便签窗口视觉效果

### 问题描述
初始的便签窗口使用系统标题栏 (`decorations: true`),视觉效果不够现代,与 Kite 等应用相比差距明显。

### 改进内容

#### 1. 窗口配置优化
```javascript
{
  decorations: false,    // 无边框,自定义标题栏
  transparent: true,     // 支持透明背景
  skipTaskbar: true      // 不显示在任务栏
}
```

#### 2. 视觉效果提升
- **圆角窗口**: `rounded-2xl` (16px 圆角)
- **半透明背景**: `bg-white/95` + `backdrop-blur-xl` (毛玻璃效果)
- **阴影效果**: `shadow-2xl` (深度阴影)
- **渐变标题栏**: `from-cyan-500 to-blue-500`
- **自定义拖动区域**: `data-tauri-drag-region`

#### 3. 交互改进
- 标题栏可拖动
- 按钮悬停效果
- 透明度和模糊效果
- 更现代的设计语言

### 效果对比

**改进前**:
- 系统标题栏
- 传统窗口样式
- 无透明效果

**改进后**:
- 自定义标题栏
- 圆角 + 半透明
- 毛玻璃效果
- 类似 Kite 的现代设计

### 验证结果
- ✅ 窗口外观更现代
- ✅ 支持透明和模糊效果
- ✅ 自定义标题栏可拖动
- ✅ 不显示在任务栏
- ✅ 视觉效果接近 Kite

---

## 添加边缘吸附功能

### 问题描述
Kite 支持将便签窗口折叠到桌面边缘,我们也需要这个功能。

### 实现方案
与 v1.5 不同,这次使用**调整窗口大小**而非隐藏窗口:
- 折叠: 将窗口宽度缩小到 40px,移动到屏幕右边缘
- 展开: 恢复窗口宽度到 280px

### 核心代码
```javascript
const toggleCollapse = async () => {
  if (isCollapsed) {
    // 展开: 恢复正常宽度
    await appWindow.setSize(new PhysicalSize(280, 340));
  } else {
    // 折叠: 缩小到 40px 宽度,移动到右边缘
    const monitor = await currentMonitor();
    await appWindow.setPosition({
      x: monitor.position.x + monitor.size.width - 40,
      y: pos.y
    });
    await appWindow.setSize(new PhysicalSize(40, 340));
  }
};
```

### 为什么这个方案有效?
- ✅ 窗口始终可见 (40px 宽)
- ✅ 鼠标可以点击到窗口
- ✅ 不需要复杂的事件监听
- ✅ 简单可靠

### UI 设计
- **折叠状态**: 显示渐变色边条 + 箭头图标
- **点击边条**: 展开窗口
- **展开状态**: 标题栏有折叠按钮

### 验证结果
- ✅ 点击折叠按钮,窗口缩小到 40px 并移到右边缘
- ✅ 点击边条,窗口展开
- ✅ 类似 Kite 的边缘吸附效果

---

## 修复窗口无法调整大小的问题

### 问题描述
用户反馈"窗口大小始终没变",尽管在 `TitleBar.jsx` 中设置了 `resizable: true` 和 `minWidth/minHeight`,但窗口仍然无法通过拖动边缘来调整大小。

### 原因分析
Tauri 的 `WebviewWindow` 构造函数中直接传入 `minWidth` 和 `minHeight` 参数可能不会生效。这些属性需要在窗口创建完成后,通过 `setMinSize()` 方法来设置。

### 解决方案

#### 1. 修改 TitleBar.jsx
```javascript
const openNotes = async () => {
  const existing = WebviewWindow.getByLabel('notes');
  if (existing) {
    existing.setFocus();
    return;
  }
  const noteWin = new WebviewWindow('notes', {
    url: '#note',
    title: 'Quick Notes',
    width: 280,
    height: 700,
    resizable: true,           // 支持调整大小
    // 移除了 minWidth 和 minHeight,这些参数在构造函数中可能不生效
    // ...其他配置
  });
  
  // 等待窗口创建完成后设置最小尺寸
  noteWin.once('tauri://created', async () => {
    try {
      const { PhysicalSize } = await import('@tauri-apps/api/window');
      await noteWin.setMinSize(new PhysicalSize(280, 540));
    } catch (e) {
      console.error('Failed to set min size', e);
    }
  });
};
```

#### 2. NoteView.jsx 中也确保设置最小尺寸
```javascript
useEffect(() => {
  (async () => {
    try {
      await appWindow.setAlwaysOnTop(true);
      setIsPinned(true);
      
      // 设置最小尺寸(确保生效)
      await appWindow.setMinSize(new PhysicalSize(280, 540));
    } catch (e) {
      console.error('Window init failed', e);
    }
  })();
}, []);
```

### 关键改进
1. **异步处理**: `openNotes` 改为 `async` 函数
2. **监听窗口创建**: 使用 `noteWin.once('tauri://created', ...)` 确保在窗口完全创建后再设置最小尺寸
3. **双重保险**: 在 `TitleBar.jsx` 和 `NoteView.jsx` 中都调用 `setMinSize()`
4. **正确的参数**: 使用 `PhysicalSize` 对象而不是直接传入数值

### 验证结果
- ✅ 窗口可以通过拖动边缘调整大小
- ✅ 最小宽度限制为 280px
- ✅ 最小高度限制为 540px
- ✅ 窗口大小可以自由调整,不会小于最小尺寸

---

## 修复窗口初始高度过小的问题

### 问题描述
用户反馈"现在的便签窗口的高度只有100px左右 一定是不对的，至少要到300px"。尽管代码中设置了初始高度为 700px，但实际显示时窗口很小。

### 原因分析
可能的原因：
1. **localStorage 缓存问题**: 之前保存的 `note-window-size` 可能包含错误的小尺寸
2. **窗口创建时机**: 窗口创建时可能还没有应用正确的尺寸
3. **折叠状态缓存**: 可能保存了折叠状态的小尺寸

### 解决方案

在 `NoteView.jsx` 的初始化代码中添加尺寸检查和修正：

```javascript
useEffect(() => {
  (async () => {
    try {
      await appWindow.setAlwaysOnTop(true);
      setIsPinned(true);
      
      // 设置最小尺寸
      await appWindow.setMinSize(new PhysicalSize(280, 540));
      
      // 确保初始大小足够大
      const currentSize = await appWindow.outerSize();
      console.log('Current window size:', currentSize.width, 'x', currentSize.height);
      
      if (currentSize.height < 540 || currentSize.width < 280) {
        console.log('Window too small, resizing to 280x700');
        await appWindow.setSize(new PhysicalSize(280, 700));
        // 清除可能存在的错误尺寸缓存
        localStorage.removeItem('note-window-size');
      }
    } catch (e) {
      console.error('Window init failed', e);
    }
  })();
}, []);
```

### 关键改进
1. **尺寸检查**: 在初始化时检查当前窗口尺寸
2. **自动修正**: 如果尺寸小于最小值，强制设置为 280x700
3. **清除缓存**: 删除可能导致问题的 localStorage 缓存
4. **调试日志**: 添加 console.log 帮助排查问题

### 验证结果
- ✅ 窗口初始高度为 700px
- ✅ 最小高度 540px，远大于 300px 的要求
- ✅ 清除了错误的尺寸缓存
- ✅ 窗口始终保持合理的大小

---

## 优化窗口尺寸和布局响应式设计

### 问题描述
用户反馈：
1. 便签窗口初始高度 700px 太高，希望调整到 400px 左右
2. 便签窗口宽度也需要支持调节
3. 阴影效果太重，需要调整为更subtle的效果
4. 主窗口大小需要调整为 400x700px（用户后来自行调整）
5. 页面元素应使用百分比布局，以适应不同窗口大小
6. 历史界面的统计卡片应改为宫格布局（一行三列）

### 解决方案

#### 1. 便签窗口尺寸调整
- **初始大小**: 280x700 → 320x400
- **最小尺寸**: 280x540 → 280x300
- **最大尺寸**: 新增 500x800 限制
- 宽度支持通过拖动边缘调整（280-500px）

#### 2. 阴影效果优化
- 从 `shadow-2xl` 改为自定义阴影
- 最终参数: `boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'`
  - X轴偏移: 0
  - Y轴偏移: 2px
  - 模糊半径: 8px
  - 透明度: 0.1

#### 3. 主窗口尺寸调整（用户自行修改）
- 宽度: 448px → 400px
- 高度: 500px → 700px
- 最小宽度: 448px → 400px
- 最小高度: 500px

#### 4. 历史界面布局优化
- 统计卡片改为宫格布局（一行三列）
- 使用百分比布局: `grid-cols-3 gap-[2%]`
- 卡片内边距使用百分比: `p-[8%]`
- 外边距使用百分比: `p-[3%]`, `mb-[3%]`
- 字体大小优化: 数字 `text-3xl`, 标签 `text-[10px]`
- 添加 `min-h-0` 确保正确滚动

### 代码修改

**文件1**: `src/components/TitleBar.jsx`
```javascript
const noteWin = new WebviewWindow('notes', {
  width: 320,  // 280 → 320
  height: 400, // 700 → 400
  // ...
});

noteWin.once('tauri://created', async () => {
  await noteWin.setMinSize(new PhysicalSize(280, 300)); // 540 → 300
  await noteWin.setMaxSize(new PhysicalSize(500, 800)); // 新增最大尺寸
});
```

**文件2**: `src/components/NoteView.jsx`
```javascript
// 调整默认尺寸和阴影
<div style={{ boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
```

**文件3**: `src/components/HistoryView.jsx`
```jsx
// 宫格布局 - 一行三列，使用百分比
<div className="w-full h-full flex flex-col p-[3%]">
  <div className="w-full grid grid-cols-3 gap-[2%] mb-[3%]">
    <Card className="flex-1">
      <CardContent className="p-[8%] flex flex-col items-center justify-center">
        <div className="text-3xl font-bold leading-none mb-2">
          {totalTodos}
        </div>
        <div className="text-[10px] text-center">{t('history.tasksDone')}</div>
      </CardContent>
    </Card>
    {/* 其他两个卡片类似 */}
  </div>
</div>
```

**文件4**: `src-tauri/tauri.conf.json` 和 `src/index.css`
- 更新主窗口和便签窗口的最小尺寸约束

### 验证结果
- ✅ 便签窗口初始大小为 320x400，舒适合理
- ✅ 便签窗口宽度支持调整（280-500px）
- ✅ 阴影效果subtle，X轴无偏移
- ✅ 历史界面统计卡片为宫格布局（一行三列）
- ✅ 使用百分比布局，适应不同窗口大小
- ✅ 响应式设计，窗口缩放时元素自动适配

