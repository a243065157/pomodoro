# v1.6 代码逻辑文档 - 主窗口内悬浮便签

## 概述
v1.6 将独立窗口的便签功能改为主窗口内的悬浮组件,解决了 v1.5 中复杂的窗口吸附和展开问题,提供更好的用户体验。

## 架构设计

### 组件层级
```
App.jsx
├── Layout
│   └── TitleBar (便签按钮)
└── FloatingNote (悬浮便签组件)
    ├── 展开状态: 完整便签界面
    └── 折叠状态: 右下角小图标
```

### 状态管理
```javascript
// App.jsx
const [isNoteOpen, setIsNoteOpen] = useState(false);

// FloatingNote.jsx
const [content, setContent] = useState('');           // 便签内容
const [isMinimized, setIsMinimized] = useState(false); // 是否最小化
const [position, setPosition] = useState({ x: 100, y: 100 }); // 位置
const [isDragging, setIsDragging] = useState(false);  // 拖动状态
```

## 核心功能实现

### 1. 悬浮定位

使用 CSS `position: fixed` 实现悬浮效果:

```javascript
<div
  className="fixed ... z-[1000]"
  style={{
    left: `${position.x}px`,
    top: `${position.y}px`,
    width: '280px',
    height: '340px',
  }}
>
```

**关键点**:
- `z-index: 1000` 确保在所有内容之上
- 使用 inline style 动态设置位置
- 固定宽高,保持一致性

### 2. 拖动功能

#### 拖动流程
1. 用户按下鼠标 (`onMouseDown`)
2. 记录起始位置
3. 鼠标移动时更新位置 (`mousemove`)
4. 松开鼠标停止拖动 (`mouseup`)

#### 代码实现

```javascript
// 开始拖动
const handleMouseDown = (e) => {
  if (e.target.closest('.no-drag')) return; // 排除按钮等元素
  setIsDragging(true);
  dragStartRef.current = {
    x: e.clientX - position.x,
    y: e.clientY - position.y
  };
};

// 拖动中
useEffect(() => {
  if (!isDragging) return;

  const handleMouseMove = (e) => {
    // 计算新位置,限制在窗口内
    const newX = Math.max(0, Math.min(
      e.clientX - dragStartRef.current.x,
      window.innerWidth - 280
    ));
    const newY = Math.max(0, Math.min(
      e.clientY - dragStartRef.current.y,
      window.innerHeight - 340
    ));
    setPosition({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);

  return () => {
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  };
}, [isDragging]);
```

**关键点**:
- 使用 `useRef` 保存拖动起始偏移量
- 监听 `document` 而非组件,避免鼠标移出时失去跟踪
- 限制拖动范围,防止拖出窗口
- 使用 `useEffect` 清理事件监听器

### 3. 折叠/展开功能

#### 状态切换
```javascript
const handleMinimize = () => {
  setIsMinimized(true);
};

const handleRestore = () => {
  setIsMinimized(false);
};
```

#### 条件渲染

```javascript
if (!isOpen) return null; // 未打开

// 最小化状态 - 右下角小图标
if (isMinimized) {
  return (
    <div
      className="fixed bottom-5 right-5 w-14 h-14 ... rounded-full"
      onClick={handleRestore}
    >
      <StickyNote className="w-6 h-6" />
    </div>
  );
}

// 展开状态 - 完整便签
return (
  <div className="fixed ... rounded-xl">
    {/* 完整便签界面 */}
  </div>
);
```

**关键点**:
- 三种状态: 关闭、最小化、展开
- 最小化时显示在右下角固定位置
- 点击图标恢复到之前的位置

### 4. 内容持久化

#### 保存内容
```javascript
useEffect(() => {
  localStorage.setItem('antigravity-note', content);
}, [content]);
```

#### 保存位置
```javascript
useEffect(() => {
  if (!isDragging) {
    localStorage.setItem('note-position', JSON.stringify(position));
  }
}, [position, isDragging]);
```

#### 加载数据
```javascript
useEffect(() => {
  // 加载内容
  const savedContent = localStorage.getItem('antigravity-note');
  if (savedContent !== null) {
    setContent(savedContent);
  }

  // 加载位置
  const savedPosition = localStorage.getItem('note-position');
  if (savedPosition) {
    try {
      const pos = JSON.parse(savedPosition);
      setPosition(pos);
    } catch (e) {
      // 使用默认位置
    }
  }
}, []);
```

**关键点**:
- 内容和位置分别保存
- 拖动时不保存位置,避免频繁写入
- 加载时处理异常,使用默认值

### 5. 交互细节

#### 拖动区域控制
```javascript
<div
  className="... cursor-move"
  onMouseDown={handleMouseDown}
>
  <div className="... no-drag">
    {/* 按钮区域,不触发拖动 */}
  </div>
</div>
```

#### 防止拖动冲突
```javascript
const handleMouseDown = (e) => {
  if (e.target.closest('.no-drag')) return; // 点击按钮时不拖动
  // ...
};
```

#### 文本区域
```javascript
<textarea
  className="... no-drag" // 文本区域不触发拖动
  value={content}
  onChange={(e) => setContent(e.target.value)}
/>
```

## 数据流

### 打开便签
```
用户点击标题栏便签图标
  ↓
TitleBar.onOpenNote()
  ↓
App.setIsNoteOpen(true)
  ↓
FloatingNote 渲染
```

### 关闭便签
```
用户点击关闭按钮
  ↓
FloatingNote.onClose()
  ↓
App.setIsNoteOpen(false)
  ↓
FloatingNote 卸载
```

### 拖动便签
```
用户按下鼠标
  ↓
handleMouseDown() → setIsDragging(true)
  ↓
鼠标移动 → handleMouseMove() → setPosition()
  ↓
松开鼠标 → handleMouseUp() → setIsDragging(false)
  ↓
保存位置到 localStorage
```

## 与 v1.5 的对比

### v1.5 (独立窗口)
```
优点:
- 可以独立于主窗口存在
- 可以置顶在其他应用之上

缺点:
- 窗口管理复杂
- 吸附和展开机制难以实现
- 需要处理多窗口通信
- 用户体验不流畅
```

### v1.6 (悬浮组件)
```
优点:
- 实现简单,纯前端组件
- 拖动流畅,响应迅速
- 折叠/展开自然
- 不需要窗口管理
- 用户体验好

缺点:
- 只能在主窗口内显示
- 不能独立于主窗口
```

## 性能优化

### 1. 拖动防抖
- 拖动时不保存位置
- 松开鼠标后才保存
- 避免频繁写入 localStorage

### 2. 事件清理
- 使用 `useEffect` 返回清理函数
- 组件卸载时移除事件监听器
- 避免内存泄漏

### 3. 条件渲染
- 未打开时返回 `null`
- 不渲染 DOM,节省资源

## 样式设计

### 悬浮效果
```css
background: rgba(255, 255, 255, 0.98);
backdrop-filter: blur(10px);
box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
border-radius: 12px;
```

### 拖动视觉反馈
```css
cursor: move;  /* 拖动区域 */
select-none;   /* 禁止选中文本 */
```

### 最小化图标
```css
width: 56px;
height: 56px;
border-radius: 50%;
background: gradient(cyan → blue);
hover: scale(1.1);
```

## 总结

v1.6 通过将便签改为主窗口内的悬浮组件,成功解决了 v1.5 中的所有窗口管理问题:

1. ✅ **简化实现**: 纯前端组件,无需 Tauri 窗口 API
2. ✅ **流畅交互**: 拖动、折叠、展开都很自然
3. ✅ **可靠性高**: 不依赖复杂的事件监听机制
4. ✅ **用户体验好**: 响应迅速,符合直觉

这是一个更好的设计方案,也是用户真正需要的功能。

