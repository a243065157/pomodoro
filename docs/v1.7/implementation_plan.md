# v1.7 实施计划 - 简化独立窗口便签

## 工作项

### 1. 简化 NoteView 组件
- 移除所有吸附相关代码
- 移除所有自动隐藏代码
- 移除所有事件监听器
- 只保留基本功能:内容输入、置顶、清空

### 2. 恢复独立窗口
- 在 TitleBar 中恢复 WebviewWindow 创建逻辑
- 配置简单的窗口参数
- 移除 v1.6 的 FloatingNote 组件

### 3. 清理代码
- 移除 FloatingNote.jsx
- 恢复 App.jsx 到简单状态
- 恢复 Layout.jsx 到简单状态

## 实施步骤

1. ✅ 编写需求文档
2. ✅ 编写实施计划
3. ✅ 创建简化的 NoteView 组件
4. ✅ 恢复 TitleBar 的独立窗口逻辑
5. ✅ 移除 FloatingNote 相关代码
6. ✅ 更新 .version 文件
7. [ ] 测试验证
8. [ ] 编写代码逻辑文档

## 简化后的代码

### NoteView.jsx (简化版)
- 只有 60 行代码
- 只保留:内容输入、置顶、清空
- 移除:吸附、隐藏、展开、所有事件监听器

### 窗口配置
```javascript
new WebviewWindow('notes', {
  url: '#note',
  title: 'Quick Notes',
  width: 280,
  height: 340,
  resizable: false,
  maximizable: false,
  decorations: true,    // 系统标题栏
  alwaysOnTop: true,    // 默认置顶
  center: false,        // 不居中
  x: 100,              // 默认位置
  y: 100
});
```

## 预期效果
- 点击便签图标,打开独立窗口
- 窗口可以移动到桌面任意位置
- 可以拖出主窗口范围
- 默认置顶,可切换
- 简单可靠,无复杂功能

## 风险评估
- **无风险**: 回归最简单的实现
- 移除了所有复杂的功能
- 用户体验清晰明确

