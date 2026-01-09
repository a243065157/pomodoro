import React from 'react';
import { appWindow, WebviewWindow } from '@tauri-apps/api/window';
import { Minimize2, X, Timer, Cog, StickyNote } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslation } from 'react-i18next';

export function TitleBar() {
  const { i18n, t } = useTranslation();

  const handleMinimize = () => appWindow.minimize();
  const handleClose = () => appWindow.close();

  const openNotes = async () => {
    const existing = WebviewWindow.getByLabel('notes');
    if (existing) {
      existing.setFocus();
      return;
    }
    const noteWin = new WebviewWindow('notes', {
      url: '#note',
      title: 'Quick Notes',
      width: 320,
      height: 400,
      resizable: true, // 支持调整大小
      maximizable: false,
      decorations: false, // 无边框,自定义标题栏
      alwaysOnTop: true,
      center: false,
      x: 100,
      y: 100,
      transparent: true, // 支持透明背景
      skipTaskbar: true // 不显示在任务栏
    });

    // 等待窗口创建完成后设置最小和最大尺寸
    noteWin.once('tauri://created', async () => {
      try {
        const { PhysicalSize } = await import('@tauri-apps/api/window');
        await noteWin.setMinSize(new PhysicalSize(280, 300));
        await noteWin.setMaxSize(new PhysicalSize(500, 800));
      } catch (e) {
        console.error('Failed to set size constraints', e);
      }
    });
  };

  const iconBtn = 'no-drag w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/15 active:bg-white/20 transition';

  return (
    <header
      className='drag-region h-[34px] px-3 flex items-center justify-between bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-md select-none shrink-0'
      data-tauri-drag-region
    >
      <div className='flex items-center gap-1.5 font-semibold tracking-tight text-sm'>
        <div className='w-6 h-6 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm'>
          <Timer
            className='w-4 h-4'
            strokeWidth={2.25}
          />
        </div>
        <span>Pomodoro</span>
      </div>

      <div
        className='flex items-center gap-1 no-drag'
        data-tauri-drag-region='false'
      >
        <button
          type='button'
          className={iconBtn}
          onClick={openNotes}
          title={t('common.notes') || 'Notes'}
        >
          <StickyNote className='w-4 h-4' />
        </button>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type='button'
              className={iconBtn}
              title={t('common.settings') || 'Settings'}
            >
              <Cog className='w-4 h-4' />
            </button>
          </PopoverTrigger>
          <PopoverContent className='w-36 p-0'>
            <div className='px-3 py-2 text-xs font-semibold text-muted-foreground'>{t('common.language')}</div>
            <button
              type='button'
              className='w-full text-left px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800'
              onClick={() => i18n.changeLanguage('en')}
            >
              English
            </button>
            <button
              type='button'
              className='w-full text-left px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800'
              onClick={() => i18n.changeLanguage('zh')}
            >
              简体中文
            </button>
          </PopoverContent>
        </Popover>
      </div>

      <div
        className='flex items-center gap-1 no-drag'
        data-tauri-drag-region='false'
      >
        <button
          type='button'
          className={iconBtn}
          onClick={handleMinimize}
          title='最小化'
        >
          <Minimize2 className='w-4 h-4' />
        </button>
        <button
          type='button'
          className={`${iconBtn} hover:bg-red-500/80 active:bg-red-500/90`}
          onClick={handleClose}
          title='关闭'
        >
          <X className='w-4 h-4' />
        </button>
      </div>
    </header>
  );
}
