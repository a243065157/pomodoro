import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { Trash2, Pin, PinOff, X } from 'lucide-react';
import { appWindow, currentMonitor, PhysicalSize, PhysicalPosition } from '@tauri-apps/api/window';

export function NoteView() {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false); // 是否折叠到边缘
  const [snappedEdge, setSnappedEdge] = useState(null); // 'left' | 'right' | 'top' | 'bottom' | null
  const [isEditing, setIsEditing] = useState(false); // 是否正在编辑（textarea 获得焦点）
  const [isAnimating, setIsAnimating] = useState(false); // 是否正在播放过渡动画
  const [animationPhase, setAnimationPhase] = useState(null); // 'collapsing' | 'expanding' | null
  const checkTimerRef = useRef(null);
  const originalMinSizeRef = useRef(null); // 保存原始最小尺寸
  const isExpandingRef = useRef(false); // 标记是否正在展开，防止展开后立即重新吸附
  const previousSnappedEdgeRef = useRef(null); // 记录展开前的吸附边缘，用于鼠标离开时恢复
  const mouseLeaveTimerRef = useRef(null); // 鼠标离开延迟计时器
  const isEditingRef = useRef(false); // 使用 ref 跟踪编辑状态，避免闭包问题
  const originalWindowPosRef = useRef(null); // 保存收起前的窗口位置，用于展开时恢复

  // 加载保存的内容
  useEffect(() => {
    const saved = localStorage.getItem('antigravity-note');
    if (saved !== null) {
      setContent(saved);
    }
  }, []);

  // 保存内容
  useEffect(() => {
    localStorage.setItem('antigravity-note', content);
  }, [content]);

  // 初始化窗口设置
  useEffect(() => {
    (async () => {
      try {
        // 设置置顶
        await appWindow.setAlwaysOnTop(true);
        setIsPinned(true);
        
        // 设置最小和最大尺寸(确保生效)
        await appWindow.setMinSize(new PhysicalSize(280, 300));
        await appWindow.setMaxSize(new PhysicalSize(500, 800));
        
        // 确保初始大小合理
        const currentSize = await appWindow.outerSize();
        console.log('Current window size:', currentSize.width, 'x', currentSize.height);
        
        if (currentSize.height < 300 || currentSize.width < 280) {
          console.log('Window too small, resizing to 320x400');
          await appWindow.setSize(new PhysicalSize(320, 400));
          // 清除可能存在的错误尺寸缓存
          localStorage.removeItem('note-window-size');
        }
      } catch (e) {
        console.error('Window init failed', e);
      }
    })();
  }, []);

  // 边缘检测函数：检测窗口是否应该吸附到边缘
  // 使用有符号距离，支持检测窗口超出屏幕边界的情况
  const checkSnapEdges = async () => {
    try {
      const monitor = await currentMonitor();
      const pos = await appWindow.outerPosition();
      const size = await appWindow.outerSize();

      if (!monitor) return null;

      const SNAP_THRESHOLD = 50; // 吸附阈值：距离边缘 50px 以内（包括超出屏幕的负值）

      // 计算显示器边界
      const monitorLeft = monitor.position.x;
      const monitorRight = monitor.position.x + monitor.size.width;
      const monitorTop = monitor.position.y;
      const monitorBottom = monitor.position.y + monitor.size.height;

      // 计算窗口边界
      const windowLeft = pos.x;
      const windowRight = pos.x + size.width;
      const windowTop = pos.y;
      const windowBottom = pos.y + size.height;

      // 使用有符号距离（正值=在屏幕内，负值=超出屏幕）
      // 这样可以检测到窗口已经超出屏幕边界的情况
      const distances = {
        left: windowLeft - monitorLeft,      // 正值=窗口在屏幕内，负值=窗口超出左边
        right: monitorRight - windowRight,   // 正值=窗口在屏幕内，负值=窗口超出右边
        top: windowTop - monitorTop,         // 正值=窗口在屏幕内，负值=窗口超出上边
        bottom: monitorBottom - windowBottom // 正值=窗口在屏幕内，负值=窗口超出下边
      };

      console.log('Edge distances (signed):', distances, 'threshold:', SNAP_THRESHOLD);

      // 检查哪些边缘在阈值范围内（包括负值，即超出屏幕的情况）
      // distance <= SNAP_THRESHOLD 意味着：
      // - 正值且 <= 阈值：窗口接近边缘
      // - 负值：窗口已超出边缘（更应该吸附）
      const nearEdges = Object.entries(distances)
        .filter(([_, dist]) => dist <= SNAP_THRESHOLD)
        .map(([edge, dist]) => ({ edge, dist }));

      if (nearEdges.length === 0) {
        console.log('❌ No edge detected');
        return null;
      }

      // 如果有多个边缘符合条件，选择距离最小的（最接近或最超出的）
      nearEdges.sort((a, b) => a.dist - b.dist);
      const nearest = nearEdges[0];

      console.log('✅ Edge detected!', nearest.edge, 'distance:', nearest.dist);
      return nearest.edge;
    } catch (e) {
      console.error('checkSnapEdges failed', e);
      return null;
    }
  };

  // 计算吸附后的位置
  const calculateSnapPosition = async (edge) => {
    try {
      const monitor = await currentMonitor();
      const pos = await appWindow.outerPosition();
      const size = await appWindow.outerSize();

      if (!monitor) {
        return new PhysicalPosition(pos.x, pos.y);
      }

      const monitorLeft = monitor.position.x;
      const monitorRight = monitor.position.x + monitor.size.width;
      const monitorTop = monitor.position.y;
      const monitorBottom = monitor.position.y + monitor.size.height;

      let x = pos.x;
      let y = pos.y;

      switch (edge) {
        case 'left':
          x = monitorLeft;
          break;
        case 'right':
          x = monitorRight - size.width;
          break;
        case 'top':
          y = monitorTop;
          break;
        case 'bottom':
          y = monitorBottom - size.height;
          break;
      }

      return new PhysicalPosition(x, y);
    } catch (e) {
      console.error('calculateSnapPosition failed', e);
      const pos = await appWindow.outerPosition();
      return new PhysicalPosition(pos.x, pos.y);
    }
  };

  // 检查是否应该取消吸附
  const shouldUnsnap = async (edge) => {
    if (!edge) return false;

    try {
      const monitor = await currentMonitor();
      const pos = await appWindow.outerPosition();
      const size = await appWindow.outerSize();

      if (!monitor) return false;

      const UNSNAP_THRESHOLD = 30; // 取消吸附的阈值

      const monitorLeft = monitor.position.x;
      const monitorRight = monitor.position.x + monitor.size.width;
      const monitorTop = monitor.position.y;
      const monitorBottom = monitor.position.y + monitor.size.height;

      const windowLeft = pos.x;
      const windowRight = pos.x + size.width;
      const windowTop = pos.y;
      const windowBottom = pos.y + size.height;

      let distance;
      switch (edge) {
        case 'left':
          distance = windowLeft - monitorLeft;
          break;
        case 'right':
          distance = monitorRight - windowRight;
          break;
        case 'top':
          distance = windowTop - monitorTop;
          break;
        case 'bottom':
          distance = monitorBottom - windowBottom;
          break;
        default:
          return false;
      }

      return Math.abs(distance) > UNSNAP_THRESHOLD;
    } catch (e) {
      console.error('shouldUnsnap failed', e);
      return false;
    }
  };

  // 执行吸附到边缘（包含折叠逻辑）
  const snapToEdge = async (edge) => {
    try {
      const monitor = await currentMonitor();
      const pos = await appWindow.outerPosition();
      const size = await appWindow.outerSize();

      if (!monitor) return;

      // 保存当前窗口大小（如果还未保存）
      const savedSize = localStorage.getItem('note-window-size');
      if (!savedSize) {
        localStorage.setItem('note-window-size', JSON.stringify({
          width: size.width,
          height: size.height
        }));
      }

      // 保存原始最小尺寸（如果还未保存）
      if (!originalMinSizeRef.current) {
        try {
          originalMinSizeRef.current = await appWindow.minSize();
        } catch (e) {
          originalMinSizeRef.current = new PhysicalSize(280, 300);
        }
      }

      let newPos = await calculateSnapPosition(edge);
      let newSize = size;

      // 保持最小尺寸限制不变
      if (originalMinSizeRef.current) {
        await appWindow.setMinSize(originalMinSizeRef.current);
      }

      // 左右边缘：滑动隐藏，只露出40px把手
      if (edge === 'left' || edge === 'right') {
        // 保存原始最小尺寸（如果还未保存）
        if (!originalMinSizeRef.current) {
          try {
            originalMinSizeRef.current = await appWindow.minSize();
          } catch (e) {
            originalMinSizeRef.current = new PhysicalSize(280, 300);
          }
        }

        // 确保窗口大小已保存
        if (!savedSize) {
          localStorage.setItem('note-window-size', JSON.stringify({
            width: size.width,
            height: size.height
          }));
        }

        // 临时取消最小尺寸限制，允许窗口缩小到把手大小
        const handleWidth = 20; // 把手宽度
        const handleHeight = Math.round(size.height / 2); // 把手高度为原窗口高度的一半
        await appWindow.setMinSize(new PhysicalSize(handleWidth, 60));
        
        // 保存原始窗口位置，用于展开时恢复
        originalWindowPosRef.current = { x: pos.x, y: pos.y };
        
        // 计算吸附后的位置（窗口缩小到把手大小，贴在边缘，垂直居中）
        let targetPos;
        // 计算垂直居中的 Y 坐标（相对于原窗口位置）
        let y = pos.y + Math.round(size.height / 4); // 向下偏移 1/4 高度，使把手在原窗口中心
        const minY = monitor.position.y;
        const maxY = monitor.position.y + monitor.size.height - handleHeight;
        y = Math.max(minY, Math.min(y, maxY));
        
        if (edge === 'right') {
          // 右边缘：窗口贴在屏幕右边
          targetPos = new PhysicalPosition(
            monitor.position.x + monitor.size.width - handleWidth,
            y
          );
        } else if (edge === 'left') {
          // 左边缘：窗口贴在屏幕左边
          targetPos = new PhysicalPosition(
            monitor.position.x,
            y
          );
        }
        
        console.log('Collapsing window to handle:', {
          edge,
          originalPos: pos,
          targetPos,
          originalSize: size,
          handleWidth,
          handleHeight
        });
        
        // 使用 CSS 动画 + 窗口变换的组合方案
        if (targetPos) {
          try {
            // 1. 开始 CSS 淡出动画
            setAnimationPhase('collapsing');
            setIsAnimating(true);
            
            // 2. 等待 CSS 动画完成 (150ms)
            await new Promise(resolve => setTimeout(resolve, 150));
            
            // 3. 瞬间改变窗口大小和位置
            await appWindow.setSize(new PhysicalSize(handleWidth, handleHeight));
            await appWindow.setPosition(targetPos);
            
            // 4. 设置折叠状态，显示把手
            setIsCollapsed(true);
            isCollapsedRef.current = true; // 立即同步 ref
            
            // 5. 结束动画状态
            setIsAnimating(false);
            setAnimationPhase(null);
            
            console.log('Window collapsed to handle');
          } catch (e) {
            console.error('Collapse failed:', e);
            setIsAnimating(false);
            setAnimationPhase(null);
          }
        }
      } else {
        // 上下边缘：只吸附位置，不隐藏
        await appWindow.setPosition(newPos);
        setIsCollapsed(false);
      }

      setSnappedEdge(edge);
      console.log(`Snapped to ${edge} edge`, { position: edge === 'left' || edge === 'right' ? 'slid out' : newPos });
    } catch (e) {
      console.error('snapToEdge failed', e);
    }
  };

  // 取消吸附
  const unsnap = async () => {
    try {
      // 恢复原始最小尺寸
      if (originalMinSizeRef.current) {
        await appWindow.setMinSize(originalMinSizeRef.current);
      }

      setSnappedEdge(null);
      console.log('Unsnapped from edge');
    } catch (e) {
      console.error('unsnap failed', e);
    }
  };

  // 使用 ref 保存最新的状态，避免闭包问题
  const snappedEdgeRef = useRef(null);
  const isCollapsedRef = useRef(false);

  useEffect(() => {
    snappedEdgeRef.current = snappedEdge;
    isCollapsedRef.current = isCollapsed;
  }, [snappedEdge, isCollapsed]);

  // 同步 isEditing 到 ref
  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  // 监听窗口移动,自动吸附到边缘
  useEffect(() => {
    let unlistenPromise;
    (async () => {
      try {
        console.log('Setting up window move listener');
        unlistenPromise = appWindow.listen('tauri://move', async () => {
          console.log('Window moved event triggered');
          // 防抖:清除之前的定时器
          if (checkTimerRef.current) {
            clearTimeout(checkTimerRef.current);
          }

          // 延迟检查，等待拖动结束后再检测吸附
          // 使用较长的延迟（200ms）确保是拖动结束而不是拖动过程中
          checkTimerRef.current = setTimeout(async () => {
            try {
              // 如果当前已吸附，先检查是否应该取消吸附
              if (snappedEdgeRef.current) {
                const shouldUnsnapFlag = await shouldUnsnap(snappedEdgeRef.current);
                
                if (shouldUnsnapFlag) {
                  await unsnap();
                  
                  // 判断是否应该清除 previousSnappedEdgeRef：
                  // - 如果 isExpandingRef 为 true，说明是展开动画触发的，保留
                  // - 否则是用户手动拖动，清除
                  if (!isExpandingRef.current) {
                    // 用户手动拖动取消吸附，清除之前的吸附状态记录
                    previousSnappedEdgeRef.current = null;
                  }
                  
                  // 如果是从滑动隐藏状态取消，需要恢复窗口位置和大小
                  if (isCollapsedRef.current && (snappedEdgeRef.current === 'left' || snappedEdgeRef.current === 'right')) {
                    const savedSize = localStorage.getItem('note-window-size');
                    if (savedSize) {
                      const { width, height } = JSON.parse(savedSize);
                      // 恢复最小尺寸限制
                      if (originalMinSizeRef.current) {
                        await appWindow.setMinSize(originalMinSizeRef.current);
                      }
                      // 恢复窗口大小（如果需要）
                      const currentSize = await appWindow.outerSize();
                      if (currentSize.width !== width) {
                        await appWindow.setSize(new PhysicalSize(width, height));
                      }
                    }
                  }
                  setIsCollapsed(false);
                  return;
                }
                // 如果仍在吸附状态，不进行新的检测
                return;
              }

              // 如果正在展开中，跳过检测（防止展开后立即重新吸附）
              if (isExpandingRef.current) {
                return;
              }
              
              // 如果有之前的吸附记录（说明是从吸附状态展开的），拖动时清除它
              // 这样鼠标离开时就不会自动收回了
              if (previousSnappedEdgeRef.current) {
                previousSnappedEdgeRef.current = null;
              }

              // 如果未吸附，检查是否需要吸附（折叠状态不影响检测，但只对左右边缘进行滑动隐藏）
              const edge = await checkSnapEdges();
              if (edge) {
                await snapToEdge(edge);
              }
            } catch (e) {
              console.error('Edge snap check failed', e);
            }
          }, 200); // 延迟200ms，确保拖动结束后才检测吸附
        });
      } catch (e) {
        console.error('Failed to listen to window move', e);
      }
    })();

    return () => {
      console.log('Cleaning up window move listener');
      // 异步清理
      if (unlistenPromise) {
        unlistenPromise.then(unlisten => {
          if (unlisten) unlisten();
        }).catch(() => {});
      }
      if (checkTimerRef.current) {
        clearTimeout(checkTimerRef.current);
      }
    };
  }, []); // 移除依赖，使用 ref 来访问最新状态

  const handleClear = () => {
    setContent('');
    localStorage.removeItem('antigravity-note');
  };

  const togglePin = async () => {
    const next = !isPinned;
    setIsPinned(next);
    try {
      await appWindow.setAlwaysOnTop(next);
    } catch (e) {
      console.error('setAlwaysOnTop failed', e);
    }
  };

  const toggleCollapse = async (options = {}) => {
    const { fromMouseLeave = false } = options;
    console.log('toggleCollapse called, isCollapsed:', isCollapsed, 'snappedEdge:', snappedEdge, 'fromMouseLeave:', fromMouseLeave);
    try {
      if (isCollapsed) {
        // 标记正在展开，防止展开后立即重新吸附
        isExpandingRef.current = true;
        
        // 记录展开前的吸附边缘，用于鼠标离开时恢复
        previousSnappedEdgeRef.current = snappedEdge;
        
        // 展开: 恢复之前的大小和位置
        const savedSize = localStorage.getItem('note-window-size');
        const monitor = await currentMonitor();
        const currentEdge = snappedEdge; // 保存当前吸附边缘
        
        // 恢复原始最小尺寸限制
        if (originalMinSizeRef.current) {
          await appWindow.setMinSize(originalMinSizeRef.current);
        }
        
        // 获取要恢复的尺寸
        let width = 320, height = 400;
        if (savedSize) {
          const parsed = JSON.parse(savedSize);
          width = parsed.width;
          height = parsed.height;
        }
        
        // 计算新位置（使用保存的原始 Y 坐标，避免位置偏移）
        let newPos = null;
        let startPos = null;
        if (monitor && currentEdge) {
          startPos = await appWindow.outerPosition();
          const EXPAND_OFFSET = 10; // 展开后离边缘的距离
          
          // 使用保存的原始 Y 坐标，如果没有则使用当前位置
          const originalY = originalWindowPosRef.current?.y ?? startPos.y;
          // 确保 Y 坐标在屏幕范围内
          const minY = monitor.position.y;
          const maxY = monitor.position.y + monitor.size.height - height;
          const safeY = Math.max(minY, Math.min(originalY, maxY));
          
          if (currentEdge === 'right') {
            // 右边缘：展开后窗口离开右边缘一定距离
            newPos = new PhysicalPosition(
              monitor.position.x + monitor.size.width - width - EXPAND_OFFSET,
              safeY
            );
          } else if (currentEdge === 'left') {
            // 左边缘：展开后窗口离开左边缘一定距离
            newPos = new PhysicalPosition(
              monitor.position.x + EXPAND_OFFSET,
              safeY
            );
          }
        }
        
        // 使用 CSS 动画 + 窗口变换的组合方案
        try {
          // 1. 开始展开动画
          setAnimationPhase('expanding');
          setIsAnimating(true);
          
          // 2. 先设置折叠状态为 false，显示完整内容（此时内容是透明的）
          setIsCollapsed(false);
          isCollapsedRef.current = false; // 立即同步 ref
          
          // 3. 瞬间改变窗口大小和位置
          await appWindow.setSize(new PhysicalSize(width, height));
          if (newPos) {
            await appWindow.setPosition(newPos);
          }
          
          // 4. 短暂延迟后开始淡入动画
          await new Promise(resolve => setTimeout(resolve, 20));
          
          // 5. 结束动画状态（触发淡入）
          setIsAnimating(false);
          setAnimationPhase(null);
        } catch (e) {
          console.error('Expand failed:', e);
          setIsAnimating(false);
          setAnimationPhase(null);
        }
        
        // 清除保存的原始位置
        originalWindowPosRef.current = null;
        
        // 清除 snappedEdge 状态，这样拖动时不会触发 unsnap 检测
        // previousSnappedEdgeRef 保留，用于鼠标离开时自动收回
        setSnappedEdge(null);
        snappedEdgeRef.current = null;
        
        // 延迟后取消展开标记（需要比 move 事件的防抖延迟更长，防止展开后立即重新吸附）
        setTimeout(() => {
          isExpandingRef.current = false;
        }, 300);
      } else {
        // 保存当前窗口大小
        const size = await appWindow.outerSize();
        localStorage.setItem('note-window-size', JSON.stringify({
          width: size.width,
          height: size.height
        }));

        // 保存原始最小尺寸
        if (!originalMinSizeRef.current) {
          try {
            originalMinSizeRef.current = await appWindow.minSize();
          } catch (e) {
            originalMinSizeRef.current = new PhysicalSize(280, 300);
          }
        }

        // 折叠: 缩小到 20px 宽度
        // 临时取消最小尺寸限制
        await appWindow.setMinSize(new PhysicalSize(20, 300));
        
        const monitor = await currentMonitor();
        if (monitor) {
          const pos = await appWindow.outerPosition();
          // 默认折叠到右边缘
          const newX = monitor.position.x + monitor.size.width - 20;
          await appWindow.setPosition(new PhysicalPosition(newX, pos.y));
          setSnappedEdge('right');
        }
        await appWindow.setSize(new PhysicalSize(20, size.height));
        setIsCollapsed(true);
      }
    } catch (e) {
      console.error('toggleCollapse failed', e);
    }
  };

  // 鼠标悬停展开窗口
  const handleMouseEnter = async () => {
    // 清除鼠标离开的延迟计时器
    if (mouseLeaveTimerRef.current) {
      clearTimeout(mouseLeaveTimerRef.current);
      mouseLeaveTimerRef.current = null;
    }
    
    if (isCollapsed && snappedEdge) {
      console.log('Mouse enter - expanding window');
      await toggleCollapse();
    }
  };

  // 鼠标离开收起窗口：如果之前是吸附状态，则恢复吸附
  const handleMouseLeave = async () => {
    // 如果正在动画中，不处理
    if (isAnimating) {
      return;
    }
    
    // 如果正在编辑（textarea 有焦点），不要自动收回
    if (isEditingRef.current) {
      return;
    }
    
    // 如果之前有吸附状态且当前未折叠，立即自动收回（无延迟）
    if (previousSnappedEdgeRef.current && !isCollapsedRef.current) {
      // 立即收回（无延迟）
      const edgeToSnap = previousSnappedEdgeRef.current;
      // 直接执行吸附（不依赖边缘检测）
      await snapToEdge(edgeToSnap);
    }
  };

  return (
    <div 
      className='w-full h-full flex items-center justify-center' 
      style={{ 
        background: 'transparent',
        overflow: 'hidden',
        minWidth: 0,
        minHeight: 0
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* 根据状态显示不同 UI */}
      {isCollapsed && (snappedEdge === 'left' || snappedEdge === 'right') ? (
        // 隐藏状态：只显示把手（半透明，宽度20px）
        <div 
          data-tauri-drag-region
          className='w-full h-full flex items-center justify-center cursor-pointer transition-all duration-200'
          style={{
            background: 'linear-gradient(to bottom, rgba(16, 185, 129, 0.6), rgba(20, 184, 166, 0.6), rgba(6, 182, 212, 0.6))',
            borderRadius: snappedEdge === 'left' ? '0 4px 4px 0' : '4px 0 0 4px',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
            opacity: 0.7
          }}
          onClick={toggleCollapse}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
        >
          {/* 把手视觉指示 - 简化为小圆点 */}
          <div className='flex flex-col items-center gap-2'>
            <div className='w-1 h-1 bg-white/60 rounded-full'></div>
            <div className='w-1 h-1 bg-white/60 rounded-full'></div>
            <div className='w-1 h-1 bg-white/60 rounded-full'></div>
          </div>
        </div>
      ) : (
        // 正常状态：显示完整便签
        <div 
          className={`w-full h-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-xl border border-slate-200/50 dark:border-slate-700/50 flex flex-col overflow-hidden transition-all duration-150 ease-out ${
            animationPhase === 'collapsing' ? 'opacity-0 scale-95' : 
            animationPhase === 'expanding' ? 'opacity-0 scale-95' : 
            'opacity-100 scale-100'
          }`}
          style={{ 
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)', 
            margin: '8px',
            minWidth: 0,
            minHeight: 0
          }}
        >
          {/* 自定义标题栏 - 可拖动 */}
          <div 
            data-tauri-drag-region
            className='flex items-center justify-between px-2 py-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 cursor-move select-none shrink-0 rounded-t-xl'
          >
            <div className='flex items-center gap-1.5'>
              <div className='w-1.5 h-1.5 rounded-full bg-white/40'></div>
              <h2 className='text-xs font-medium text-white'>{t('notes.title')}</h2>
            </div>
            <div className='flex items-center gap-0.5'>
              <button
                onClick={togglePin}
                className='h-5 w-5 hover:bg-white/20 rounded flex items-center justify-center text-white transition-colors'
                title={isPinned ? t('notes.unpin') : t('notes.pin')}
              >
                {isPinned ? <Pin className='w-3 h-3' /> : <PinOff className='w-3 h-3' />}
              </button>
              <button
                onClick={handleClear}
                className='h-5 w-5 hover:bg-white/20 rounded flex items-center justify-center text-white transition-colors'
                title={t('notes.clear')}
              >
                <Trash2 className='w-3 h-3' />
              </button>
              <button
                onClick={() => appWindow.close()}
                className='h-5 w-5 hover:bg-red-500/80 rounded flex items-center justify-center text-white transition-colors'
                title='关闭'
              >
                <X className='w-3 h-3' />
              </button>
            </div>
          </div>

          {/* 内容区域 */}
          <div className='flex-1 p-2.5 flex flex-col gap-1.5 overflow-hidden min-h-0'>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              onFocus={() => {
                setIsEditing(true);
                isEditingRef.current = true;
                console.log('Textarea focused - editing mode ON');
              }}
              onBlur={async () => {
                setIsEditing(false);
                isEditingRef.current = false;
                console.log('Textarea blurred - editing mode OFF');
                
                // 失去焦点后，延迟检查是否需要收回（鼠标可能已经不在窗口内了）
                if (previousSnappedEdgeRef.current && !isCollapsedRef.current) {
                  console.log('Textarea blur - checking if should collapse');
                  // 延迟 150ms 后收回，给用户一点缓冲时间
                  setTimeout(async () => {
                    // 再次检查条件
                    if (previousSnappedEdgeRef.current && !isCollapsedRef.current && !isEditingRef.current) {
                      console.log('Collapsing after blur:', previousSnappedEdgeRef.current);
                      await snapToEdge(previousSnappedEdgeRef.current);
                    }
                  }, 150);
                }
              }}
              placeholder={t('notes.placeholder')}
              className='w-full flex-1 min-h-0 bg-transparent border-0 p-0 text-sm leading-relaxed focus:outline-none resize-none text-slate-700 dark:text-slate-200 placeholder:text-slate-400'
            />
            <p className='text-[9px] text-slate-400 dark:text-slate-500 shrink-0'>
              {t('notes.savedHint')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

