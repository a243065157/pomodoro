# v1.6 实施计划 - 主窗口内悬浮便签

## 工作项

### 1. 创建 FloatingNote 组件
- 新建 `src/components/FloatingNote.jsx`
- 实现基础 UI 结构
- 添加文本输入区域
- 添加顶部工具栏(拖动区域、按钮)

### 2. 实现拖动功能
- 监听鼠标事件 (mousedown/mousemove/mouseup)
- 计算拖动偏移量
- 更新组件位置
- 限制拖动范围在窗口内
- 保存位置到 localStorage

### 3. 实现折叠/展开功能
- 添加最小化按钮
- 折叠状态: 显示小图标(右下角)
- 展开状态: 显示完整便签
- 状态切换动画

### 4. 内容管理
- 实时保存到 localStorage
- 一键清空功能
- 从 v1.5 迁移现有逻辑

### 5. 集成到主应用
- 在 App.jsx 中引入 FloatingNote
- 修改 TitleBar 的便签按钮逻辑
- 移除独立窗口创建代码

### 6. 清理旧代码
- 移除 NoteView.jsx 中的窗口管理代码
- 移除独立窗口路由
- 更新 i18n 文案

## 技术细节

### 组件状态
```javascript
const [isOpen, setIsOpen] = useState(false);        // 是否显示
const [isMinimized, setIsMinimized] = useState(false); // 是否最小化
const [position, setPosition] = useState({ x: 100, y: 100 }); // 位置
const [content, setContent] = useState('');         // 内容
const [isDragging, setIsDragging] = useState(false); // 拖动状态
```

### 拖动实现
```javascript
const handleMouseDown = (e) => {
  setIsDragging(true);
  dragStartRef.current = {
    x: e.clientX - position.x,
    y: e.clientY - position.y
  };
};

const handleMouseMove = (e) => {
  if (!isDragging) return;
  const newX = e.clientX - dragStartRef.current.x;
  const newY = e.clientY - dragStartRef.current.y;
  setPosition({ x: newX, y: newY });
};

const handleMouseUp = () => {
  setIsDragging(false);
  // 保存位置
  localStorage.setItem('note-position', JSON.stringify(position));
};
```

### 样式设计
```css
.floating-note {
  position: fixed;
  width: 280px;
  height: 340px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
  z-index: 1000;
}

.floating-note-minimized {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  cursor: pointer;
}
```

## 实施步骤

1. ✅ 编写需求文档
2. ✅ 编写实施计划
3. ✅ 创建 FloatingNote 组件基础结构
4. ✅ 实现拖动功能
5. ✅ 实现折叠/展开功能
6. ✅ 迁移内容保存逻辑
7. ✅ 集成到 App.jsx
8. ✅ 修改 TitleBar 按钮逻辑
9. ✅ 移除独立窗口相关代码
10. ✅ 更新 .version 文件
11. ✅ 测试验证 (等待用户测试)
12. ✅ 编写代码逻辑文档

## 预期效果
- 点击标题栏便签图标,在主窗口内弹出悬浮便签
- 可以拖动到任意位置
- 可以最小化为小图标
- 内容实时保存
- 用户体验流畅自然

## 风险评估
- **低风险**: 纯前端实现,不涉及窗口管理
- 拖动性能需要优化,避免卡顿
- 需要处理窗口大小变化时的位置适配

