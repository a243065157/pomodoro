import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Pause, Square, RotateCcw, Settings, X, Coffee, Brain, TimerReset, RefreshCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from 'react-i18next';

const DEFAULT_CONFIG = {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 10,
    pomodorosPerSet: 4,
};

export function TimerView() {
    const { t } = useTranslation();
    const [config, setConfig] = useState(() => {
        const saved = localStorage.getItem('antigravity-timer-config');
        return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
    });

    const [tempConfig, setTempConfig] = useState(config);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // Timer State
    const [timeLeft, setTimeLeft] = useState(config.focusDuration * 60);
    const [isActive, setIsActive] = useState(false);
    const [mode, setMode] = useState('focus'); // 'focus' | 'shortBreak' | 'longBreak' | 'stopwatch'
    const [stopwatchTime, setStopwatchTime] = useState(0); // seconds elapsed for stopwatch mode
    const [completedPomodoros, setCompletedPomodoros] = useState(0); // Track set progress

    // Save config when it changes
    useEffect(() => {
        localStorage.setItem('antigravity-timer-config', JSON.stringify(config));
    }, [config]);

    // Update timer if config changes and timer is not running
    useEffect(() => {
        if (!isActive && mode !== 'stopwatch') {
            if (mode === 'focus') setTimeLeft(config.focusDuration * 60);
            else if (mode === 'shortBreak') setTimeLeft(config.shortBreakDuration * 60);
            else if (mode === 'longBreak') setTimeLeft(config.longBreakDuration * 60);
        }
    }, [config, mode, isActive]);

    useEffect(() => {
        let interval = null;
        if (isActive) {
            if (mode === 'stopwatch') {
                interval = setInterval(() => {
                    setStopwatchTime((prev) => prev + 1);
                }, 1000);
            } else if (timeLeft > 0) {
                interval = setInterval(() => {
                    setTimeLeft((prev) => prev - 1);
                }, 1000);
            }
        }
        return () => clearInterval(interval);
    }, [isActive, mode, timeLeft]);

    useEffect(() => {
        if (mode !== 'stopwatch' && timeLeft === 0) {
            setIsActive(false);
            handleTimerComplete();
        }
    }, [timeLeft, mode]);

    const handleTimerComplete = () => {
        let nextMode = mode;

        if (mode === 'focus') {
            // Record History
            const historyItem = {
                id: Date.now(),
                type: 'pomodoro',
                completedAt: new Date().toISOString(),
                duration: config.focusDuration * 60,
                label: 'Pomodoro'
            };
            const existingHistory = JSON.parse(localStorage.getItem('antigravity-history') || '[]');
            localStorage.setItem('antigravity-history', JSON.stringify([historyItem, ...existingHistory]));

            // Logic: Increment count
            const newCount = completedPomodoros + 1;
            setCompletedPomodoros(newCount);

            // Logic: Decide next mode
            if (newCount % config.pomodorosPerSet === 0) {
                nextMode = 'longBreak';
                setTimeLeft(config.longBreakDuration * 60);
            } else {
                nextMode = 'shortBreak';
                setTimeLeft(config.shortBreakDuration * 60);
            }
        } else {
            // Break is over, back to focus
            nextMode = 'focus';
            setTimeLeft(config.focusDuration * 60);
        }

        setMode(nextMode);
        // Notification sound could play here in the future
    };

    const saveStopwatchHistory = () => {
        if (stopwatchTime <= 0) return;
        const historyItem = {
            id: Date.now(),
            type: 'stopwatch',
            completedAt: new Date().toISOString(),
            duration: stopwatchTime,
            label: 'Stopwatch'
        };
        const existingHistory = JSON.parse(localStorage.getItem('antigravity-history') || '[]');
        localStorage.setItem('antigravity-history', JSON.stringify([historyItem, ...existingHistory]));
    };

    const toggleTimer = () => setIsActive(!isActive);

    const stopTimer = () => {
        setIsActive(false);
        if (mode === 'stopwatch') {
            saveStopwatchHistory();
            setStopwatchTime(0);
            return;
        }
        // Reset to initial state of current mode
        if (mode === 'focus') setTimeLeft(config.focusDuration * 60);
        else if (mode === 'shortBreak') setTimeLeft(config.shortBreakDuration * 60);
        else if (mode === 'longBreak') setTimeLeft(config.longBreakDuration * 60);
    };

    const handleSaveSettings = () => {
        setConfig(tempConfig);
        setIsSettingsOpen(false);
    };

    const switchMode = (newMode) => {
        setMode(newMode);
        setIsActive(false);
        if (newMode === 'stopwatch') {
            setStopwatchTime(0);
            return;
        }
        if (newMode === 'focus') setTimeLeft(config.focusDuration * 60);
        else if (newMode === 'shortBreak') setTimeLeft(config.shortBreakDuration * 60);
        else if (newMode === 'longBreak') setTimeLeft(config.longBreakDuration * 60);
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const getTotalTime = () => {
        if (mode === 'stopwatch') return stopwatchTime || 1;
        if (mode === 'focus') return config.focusDuration * 60;
        if (mode === 'shortBreak') return config.shortBreakDuration * 60;
        return config.longBreakDuration * 60;
    };

    const displaySeconds = mode === 'stopwatch' ? stopwatchTime : timeLeft;
    const progress = mode === 'stopwatch'
        ? 100
        : ((getTotalTime() - timeLeft) / getTotalTime()) * 100;

    return (
        <div className="p-4 h-full flex flex-col items-center space-y-6 relative overflow-hidden">

            {/* Settings Toggle */}
            <div className="absolute top-0 right-0 z-10">
                <Button variant="ghost" size="icon" onClick={() => {
                    setTempConfig(config);
                    setIsSettingsOpen(true);
                }}>
                    <Settings className="w-5 h-5 text-muted-foreground" />
                </Button>
            </div>

            {/* In-place Settings Overlay */}
            {isSettingsOpen && (
                <div className="absolute inset-0 bg-background/95 backdrop-blur-sm z-20 flex flex-col p-4 animate-in fade-in duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg font-semibold">{t('timer.settings.title')}</h2>
                        <Button variant="ghost" size="icon" onClick={() => setIsSettingsOpen(false)}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>

                    <div className="space-y-4 flex-1 overflow-y-auto">
                        <div className="grid gap-2">
                            <Label htmlFor="focus">{t('timer.settings.focus')}</Label>
                            <Input
                                id="focus"
                                type="number"
                                value={tempConfig.focusDuration}
                                onChange={(e) => setTempConfig({ ...tempConfig, focusDuration: Number(e.target.value) })}
                                min={1}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="shortBreak">{t('timer.settings.shortBreak')}</Label>
                            <Input
                                id="shortBreak"
                                type="number"
                                value={tempConfig.shortBreakDuration}
                                onChange={(e) => setTempConfig({ ...tempConfig, shortBreakDuration: Number(e.target.value) })}
                                min={1}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="longBreak">{t('timer.settings.longBreak')}</Label>
                            <Input
                                id="longBreak"
                                type="number"
                                value={tempConfig.longBreakDuration}
                                onChange={(e) => setTempConfig({ ...tempConfig, longBreakDuration: Number(e.target.value) })}
                                min={1}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="rounds">{t('timer.settings.rounds')}</Label>
                            <Input
                                id="rounds"
                                type="number"
                                value={tempConfig.pomodorosPerSet}
                                onChange={(e) => setTempConfig({ ...tempConfig, pomodorosPerSet: Number(e.target.value) })}
                                min={1}
                            />
                        </div>
                    </div>

                    <div className="mt-4 pt-4 border-t">
                        <Button className="w-full" onClick={handleSaveSettings}>{t('timer.settings.save')}</Button>
                    </div>
                </div>
            )}

            {/* Mode Switcher */}
            <div className="flex gap-1 bg-secondary/50 p-1 rounded-lg">
                <Button
                    variant={mode === 'focus' ? 'default' : 'ghost'}
                    onClick={() => switchMode('focus')}
                    size="sm"
                    className="h-8 text-xs px-3"
                >
                    <Brain className="w-3 h-3 mr-1" />
                    {t('timer.controls.focus')}
                </Button>
                <Button
                    variant={mode === 'shortBreak' ? 'default' : 'ghost'}
                    onClick={() => switchMode('shortBreak')}
                    size="sm"
                    className="h-8 text-xs px-3"
                >
                    <Coffee className="w-3 h-3 mr-1" />
                    {t('timer.controls.short')}
                </Button>
                <Button
                    variant={mode === 'longBreak' ? 'default' : 'ghost'}
                    onClick={() => switchMode('longBreak')}
                    size="sm"
                    className="h-8 text-xs px-3"
                >
                    <Coffee className="w-3 h-3 mr-1" />
                    {t('timer.controls.long')}
                </Button>
                <Button
                    variant={mode === 'stopwatch' ? 'default' : 'ghost'}
                    onClick={() => switchMode('stopwatch')}
                    size="sm"
                    className="h-8 text-xs px-3"
                >
                    <TimerReset className="w-3 h-3 mr-1" />
                    {t('timer.controls.stopwatch')}
                </Button>
            </div>

            {/* Timer Vis */}
            <div className="relative w-64 h-64 flex items-center justify-center">
                {/* Simple SVG Circle Progress */}
                <svg
                    className={cn(
                        "absolute inset-0 w-full h-full -rotate-90",
                        mode === 'stopwatch' && isActive && "animate-[spin_6s_linear_infinite]"
                    )}
                    viewBox="0 0 100 100"
                >
                    <circle
                        cx="50" cy="50" r="45"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        className="text-secondary"
                    />
                    <circle
                        cx="50" cy="50" r="45"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeDasharray="283"
                        strokeDashoffset={mode === 'stopwatch' ? 70 : 283 - (283 * progress) / 100}
                        className={cn(
                            "transition-all duration-1000 ease-linear",
                            mode === 'focus' ? "text-primary" : mode === 'stopwatch' ? "text-cyan-500" : "text-green-500"
                        )}
                        strokeLinecap="round"
                    />
                </svg>

                <div className="z-10 text-center">
                    <div className="text-6xl font-bold font-mono tracking-tighter">
                        {formatTime(displaySeconds)}
                    </div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest mt-2 font-medium">
                        {isActive ? t('timer.controls.running') : t('timer.controls.paused')}
                    </p>
                    {mode === 'focus' && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                            {t('timer.round', {
                                current: completedPomodoros % config.pomodorosPerSet + 1,
                                total: config.pomodorosPerSet
                            })}
                        </p>
                    )}
                    {mode === 'stopwatch' && (
                        <p className="text-[10px] text-muted-foreground mt-1 flex items-center justify-center gap-1">
                            <RefreshCcw className="w-3 h-3" /> {t('timer.controls.forwardMode')}
                        </p>
                    )}
                </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4 w-full px-8">
                <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-full shrink-0"
                    onClick={stopTimer}
                    disabled={mode === 'stopwatch' ? stopwatchTime === 0 : timeLeft === getTotalTime()}
                    title="Stop & Reset Timer"
                >
                    <Square className="h-4 w-4 fill-current" />
                </Button>

                <Button size="lg" className="flex-1 h-14 text-lg rounded-full shadow-lg" onClick={toggleTimer}>
                    {isActive ? (
                        <><Pause className="mr-2 h-6 w-6" /> {t('timer.controls.pause')}</>
                    ) : (
                        <><Play className="mr-2 h-6 w-6" /> {t('timer.controls.start')}</>
                    )}
                </Button>

                <Button
                    variant="ghost"
                    size="icon"
                    className="h-12 w-12 rounded-full shrink-0 text-muted-foreground"
                    onClick={() => {
                        setCompletedPomodoros(0);
                        stopTimer();
                    }}
                    title="Reset Interval Count"
                >
                    <RotateCcw className="h-5 w-5" />
                </Button>
            </div>
        </div>
    );
}
