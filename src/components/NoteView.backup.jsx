import React, { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { Trash2, Pin, PinOff, ChevronsLeftRight } from 'lucide-react';
import { appWindow, currentMonitor, PhysicalPosition } from '@tauri-apps/api/window';

export function NoteView() {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [dockSide, setDockSide] = useState(null); // 'left' | 'right' | null
  const hideTimerRef = useRef(null);
  const dockSideRef = useRef(null); // 保存最新的 dockSide 状态供事件监听器使用
  const peekSize = 40; // pixels to remain visible when auto-hidden (增加到 40px 便于鼠标触发)

  useEffect(() => {
    const saved = localStorage.getItem('antigravity-note');
    if (saved !== null) {
      setContent(saved);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('antigravity-note', content);
  }, [content]);

  useEffect(() => {
    (async () => {
      try {
        await appWindow.setAlwaysOnTop(true);
        setIsPinned(true);
      } catch (e) {
        console.error('setAlwaysOnTop failed', e);
      }
    })();
  }, []);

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

  // 使用 CSS :hover 伪类检测 + 轮询
  useEffect(() => {
    let intervalId;
    let isHovering = false;
    
    const checkHover = () => {
      if (!dockSideRef.current) return;
      
      // 检查鼠标是否悬停在窗口上
      const hovering = document.matches(':hover');
      
      if (hovering && !isHovering) {
        isHovering = true;
        clearHideTimer();
        revealFromEdge();
      } else if (!hovering && isHovering) {
        isHovering = false;
      }
    };

    // 每 100ms 检查一次悬停状态
    intervalId = setInterval(checkHover, 100);
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, []);

  // 同步 dockSide 到 ref
  useEffect(() => {
    dockSideRef.current = dockSide;
  }, [dockSide]);

  const handleClear = () => {
    setContent('');
    localStorage.removeItem('antigravity-note');
  };

  const clearHideTimer = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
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

  const snapToSide = async (side = 'auto', autoHide = true) => {
    try {
      const monitor = await currentMonitor();
      if (!monitor) return;
      const winSize = await appWindow.outerSize();
      const pos = await appWindow.outerPosition();
      const padding = 8;
      const y = Math.max(
        monitor.position.y,
        Math.min(pos.y, monitor.position.y + monitor.size.height - winSize.height - padding)
      );
      const distLeft = pos.x - monitor.position.x;
      const distRight = monitor.position.x + monitor.size.width - (pos.x + winSize.width);
      const targetSide = side === 'auto' ? (distLeft <= distRight ? 'left' : 'right') : side;
      let x = pos.x;
      if (targetSide === 'left') {
        x = monitor.position.x + padding;
      } else if (targetSide === 'right') {
        x = monitor.position.x + monitor.size.width - winSize.width - padding;
      }
      await appWindow.setPosition(new PhysicalPosition(Math.round(x), Math.round(y)));
      setDockSide(targetSide);
      if (autoHide) {
        clearHideTimer();
        hideTimerRef.current = setTimeout(() => hideToEdge(targetSide), 800);
      }
    } catch (err) {
      console.error('snapToSide failed', err);
    }
  };

  const hideToEdge = async (side) => {
    if (!side) return;
    try {
      const monitor = await currentMonitor();
      if (!monitor) return;
      const winSize = await appWindow.outerSize();
      const pos = await appWindow.outerPosition();
      let x = pos.x;
      if (side === 'left') {
        x = monitor.position.x - winSize.width + peekSize;
      } else if (side === 'right') {
        x = monitor.position.x + monitor.size.width - peekSize;
      }
      await appWindow.setPosition(new PhysicalPosition(Math.round(x), Math.round(pos.y)));
    } catch (e) {
      console.error('hideToEdge failed', e);
    }
  };

  const revealFromEdge = async (side = dockSide) => {
    if (!side) return;
    await snapToSide(side, false);
  };

  const cancelDock = () => {
    clearHideTimer();
    setDockSide(null);
  };

  return (
    <div
      className='w-full h-full bg-slate-50 dark:bg-slate-950 text-foreground overflow-hidden'
      onMouseLeave={() => {
        if (dockSide) {
          clearHideTimer();
          hideTimerRef.current = setTimeout(() => hideToEdge(dockSide), 600);
        }
      }}
    >
      <div className='w-full h-full p-2 flex flex-col gap-2 overflow-hidden'>
        <div className='flex items-start justify-between gap-2 shrink-0'>
          <div className='min-w-0'>
            <h1 className='text-lg font-semibold truncate'>{t('notes.title')}</h1>
          </div>
          <div className='flex items-center gap-1 shrink-0'>
            <Button
              variant={isPinned ? 'secondary' : 'outline'}
              size='icon'
              onClick={togglePin}
              className='h-8 w-8'
              title={isPinned ? t('notes.unpin') : t('notes.pin')}
              aria-label={isPinned ? t('notes.unpin') : t('notes.pin')}
            >
              {isPinned ? <Pin className='w-4 h-4' /> : <PinOff className='w-4 h-4' />}
            </Button>
            <Button
              variant='outline'
              size='icon'
              onClick={() => snapToSide('auto')}
              className='h-8 w-8'
              title={t('notes.snap')}
              aria-label={t('notes.snap')}
            >
              <ChevronsLeftRight className='w-4 h-4' />
            </Button>
            <Button
              variant='outline'
              size='icon'
              onClick={handleClear}
              className='h-8 w-8'
              title={t('notes.clear')}
              aria-label={t('notes.clear')}
            >
              <Trash2 className='w-4 h-4' />
            </Button>
          </div>
        </div>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder={t('notes.placeholder')}
          className='w-full flex-1 min-h-[240px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md p-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-sm resize-none overflow-hidden'
        />
        <p className='text-[10px] text-muted-foreground shrink-0'>{t('notes.savedHint')}</p>
      </div>
    </div>
  );
}
