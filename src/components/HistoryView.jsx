import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckSquare, Timer, Calendar, ChevronDown, ChevronRight, Trophy, TimerReset } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday, isYesterday, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';

export function HistoryView() {
    const [historyItems, setHistoryItems] = useState([]);
    const [groupedHistory, setGroupedHistory] = useState({});
    const { t } = useTranslation();

    const loadHistory = useCallback(() => {
        // 1. Load completed todos
        const todos = JSON.parse(localStorage.getItem('antigravity-todos') || '[]');
        const completedTodos = todos
            .filter(t => t.completed)
            .map(t => ({
                type: 'todo',
                id: `todo-${t.id}`,
                title: t.text,
                timestamp: t.completedAt || t.createdAt,
            }));

        // 2. Load timer sessions (pomodoro + stopwatch)
        const timerHistory = JSON.parse(localStorage.getItem('antigravity-history') || '[]');
        const sessions = timerHistory.map(s => ({
            type: s.type || 'pomodoro',
            id: `timer-${s.id}`,
            title: s.label || (s.type === 'stopwatch' ? t('history.stopwatchSession') : t('history.pomodoroSession')),
            duration: s.duration,
            timestamp: s.completedAt,
        }));

        // 3. Merge and sort
        const merged = [...completedTodos, ...sessions].sort(
            (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );

        setHistoryItems(merged);

        // 4. Group by Date
        const groups = merged.reduce((acc, item) => {
            const dateStr = item.timestamp ? item.timestamp.split('T')[0] : 'Unknown';
            if (!acc[dateStr]) {
                acc[dateStr] = {
                    date: dateStr,
                    items: [],
                    todoCount: 0,
                    pomoCount: 0,
                    stopwatchCount: 0,
                    totalFocusMinutes: 0,
                    totalStopwatchMinutes: 0
                };
            }
            acc[dateStr].items.push(item);

            if (item.type === 'todo') {
                acc[dateStr].todoCount += 1;
            } else if (item.type === 'pomodoro') {
                acc[dateStr].pomoCount += 1;
                acc[dateStr].totalFocusMinutes += Math.round((item.duration || 0) / 60);
            } else if (item.type === 'stopwatch') {
                acc[dateStr].stopwatchCount += 1;
                acc[dateStr].totalStopwatchMinutes += Math.round((item.duration || 0) / 60);
            }

            return acc;
        }, {});

        setGroupedHistory(groups);
    }, [t]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const formatDateHeader = (dateStr) => {
        if (dateStr === 'Unknown') return t('history.unknownDate');
        try {
            const date = parseISO(dateStr);
            if (isToday(date)) return t('history.today');
            if (isYesterday(date)) return t('history.yesterday');
            return format(date, 'MMMM d, yyyy'); // e.g., October 15, 2023
        } catch (e) {
            return dateStr;
        }
    };

    const handleClearStopwatch = () => {
        const confirmed = window.confirm(t('history.clearStopwatchConfirm'));
        if (!confirmed) return;
        const timerHistory = JSON.parse(localStorage.getItem('antigravity-history') || '[]');
        const filtered = timerHistory.filter(item => item.type !== 'stopwatch');
        localStorage.setItem('antigravity-history', JSON.stringify(filtered));
        loadHistory();
    };

    const totalStopwatchSessions = historyItems.filter(i => i.type === 'stopwatch').length;
    const totalPomodoroSessions = historyItems.filter(i => i.type === 'pomodoro').length;
    const totalTodos = historyItems.filter(i => i.type === 'todo').length;

    const sortedDates = Object.keys(groupedHistory).sort((a, b) => b.localeCompare(a));

    const getTypeMeta = (type) => {
        switch (type) {
            case 'todo':
                return {
                    dot: "bg-blue-400",
                    pill: "bg-blue-50 text-blue-600 dark:bg-blue-900/10 dark:text-blue-400",
                    Icon: CheckSquare,
                    label: t('history.typeTodo')
                };
            case 'stopwatch':
                return {
                    dot: "bg-cyan-400",
                    pill: "bg-cyan-50 text-cyan-600 dark:bg-cyan-900/10 dark:text-cyan-300",
                    Icon: TimerReset,
                    label: t('history.typeStopwatch')
                };
            default:
                return {
                    dot: "bg-orange-400",
                    pill: "bg-orange-50 text-orange-600 dark:bg-orange-900/10 dark:text-orange-400",
                    Icon: Timer,
                    label: t('history.typePomodoro')
                };
        }
    };

    return (
        <div className="w-full h-full flex flex-col p-[3%]">
            {/* 宫格统计卡片 - 一行三列 */}
            <div className="w-full grid grid-cols-3 gap-[2%] mb-[3%]">
                <Card className="flex-1">
                    <CardContent className="p-[8%] flex flex-col items-center justify-center">
                        <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-500 leading-none mb-2">
                            {totalTodos}
                        </div>
                        <div className="text-[10px] text-muted-foreground text-center font-medium">{t('history.tasksDone')}</div>
                    </CardContent>
                </Card>
                <Card className="flex-1">
                    <CardContent className="p-[8%] flex flex-col items-center justify-center">
                        <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-500 to-red-500 leading-none mb-2">
                            {totalPomodoroSessions}
                        </div>
                        <div className="text-[10px] text-muted-foreground text-center font-medium">{t('history.tomatoes')}</div>
                    </CardContent>
                </Card>
                <Card className="flex-1">
                    <CardContent className="p-[8%] flex flex-col items-center justify-center">
                        <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-500 to-sky-500 leading-none mb-2">
                            {totalStopwatchSessions}
                        </div>
                        <div className="text-[10px] text-muted-foreground text-center font-medium">{t('history.stopwatchSessions')}</div>
                    </CardContent>
                </Card>
            </div>

            <Card className="flex-1 overflow-hidden flex flex-col border-none shadow-sm bg-transparent min-h-0">
                <CardHeader className="pb-2 px-0 flex items-center justify-between shrink-0">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-yellow-500" /> {t('history.dailyHistory')}
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-[10px] h-7 px-2"
                        onClick={handleClearStopwatch}
                        disabled={totalStopwatchSessions === 0}
                    >
                        {t('history.clearStopwatch')}
                    </Button>
                </CardHeader>
                <CardContent className="flex-1 p-0 overflow-hidden min-h-0">
                    <div className="h-full overflow-y-auto pr-1 space-y-4">
                        {sortedDates.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-48 opacity-50 space-y-2">
                                <Calendar className="w-12 h-12 text-slate-300" />
                                <p className="text-sm text-muted-foreground">{t('history.noHistory')}</p>
                            </div>
                        )}

                        {sortedDates.map((dateStr) => {
                            const group = groupedHistory[dateStr];
                            return (
                                <div key={dateStr} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                                    {/* Daily Header */}
                                    <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2 mb-2 border-b flex justify-between items-end">
                                        <div>
                                            <h3 className="font-semibold text-foreground/90">{formatDateHeader(dateStr)}</h3>
                                            {dateStr !== 'Unknown' && (
                                                <p className="text-[10px] text-muted-foreground">
                                                    {format(parseISO(dateStr), 'eeee')}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex gap-3 text-xs font-medium text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <CheckSquare className="w-3 h-3" /> {group.todoCount}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Timer className="w-3 h-3" /> {group.pomoCount}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <TimerReset className="w-3 h-3" /> {group.stopwatchCount}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Items List */}
                                    <div className="space-y-3 pl-2 border-l-2 border-slate-100 dark:border-slate-800 ml-1">
                                        {group.items.map((item) => (
                                            <div key={item.id} className="flex gap-3 items-start relative">
                                                {(() => {
                                                    const meta = getTypeMeta(item.type);
                                                    return (
                                                        <>
                                                            <div className={cn(
                                                                "absolute -left-[1.35rem] top-1 w-2.5 h-2.5 rounded-full border-2 border-background",
                                                                meta.dot
                                                            )} />

                                                            <div className={cn("p-2 rounded-lg shrink-0", meta.pill)}>
                                                                <meta.Icon className="w-4 h-4" />
                                                            </div>
                                                        </>
                                                    );
                                                })()}
                                                <div className="space-y-0.5 min-w-0">
                                                    <p className="text-sm font-medium leading-tight truncate">{item.title}</p>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <span>
                                                            {item.timestamp ? format(new Date(item.timestamp), 'h:mm a') : ''}
                                                        </span>
                                                        {(item.type === 'pomodoro' || item.type === 'stopwatch') && (
                                                            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px]">
                                                                {Math.round((item.duration || 0) / 60)} {t('history.minuteShort')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
