import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Trash2, Plus, Calendar as CalendarIcon, Clock, Layers, List as ListIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday, isTomorrow, isBefore, startOfDay } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslation } from 'react-i18next';
import { EmptyState } from './EmptyState';

export function TodoView() {
    const { t, i18n } = useTranslation();
    const [todos, setTodos] = useState(() => {
        const saved = localStorage.getItem('antigravity-todos');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                return [];
            }
        }
        return [];
    });
    const [inputValue, setInputValue] = useState('');
    const [startDate, setStartDate] = useState();
    const [dueDate, setDueDate] = useState();
    const [viewMode, setViewMode] = useState('list'); // 'list' | 'grouped'

    useEffect(() => {
        localStorage.setItem('antigravity-todos', JSON.stringify(todos));
    }, [todos]);

    const addTodo = (e) => {
        e.preventDefault();
        if (!inputValue.trim()) return;
        const newTodo = {
            id: Date.now(),
            text: inputValue.trim(),
            completed: false,
            createdAt: new Date().toISOString(),
            startDate: startDate ? startDate.toISOString() : null,
            dueDate: dueDate ? dueDate.toISOString() : null,
        };
        setTodos([newTodo, ...todos]);
        setInputValue('');
        setStartDate(undefined);
        setDueDate(undefined);
    };

    const toggleTodo = (id) => {
        setTodos(todos.map(todo =>
            todo.id === id ? {
                ...todo,
                completed: !todo.completed,
                completedAt: !todo.completed ? new Date().toISOString() : undefined
            } : todo
        ));
    };

    const deleteTodo = (id) => {
        setTodos(todos.filter(todo => todo.id !== id));
    };

    // Sorting/Grouping Logic
    const activeTodos = todos.filter(t => !t.completed);
    const completedTodos = todos.filter(t => t.completed);

    const getGroup = (todo) => {
        if (!todo.dueDate) return 'noDate';
        const due = new Date(todo.dueDate);
        const today = startOfDay(new Date());

        if (isBefore(due, today)) return 'overdue';
        if (isToday(due)) return 'today';
        if (isTomorrow(due)) return 'tomorrow';
        return 'upcoming';
    };

    const groupedTodos = {
        'overdue': [],
        'today': [],
        'tomorrow': [],
        'upcoming': [],
        'noDate': []
    };

    activeTodos.forEach(todo => {
        const group = getGroup(todo);
        groupedTodos[group].push(todo);
    });

    const formatShortDate = (value) => {
        try {
            return new Intl.DateTimeFormat(i18n.language === 'zh' ? 'zh-CN' : 'en-US', {
                month: 'short',
                day: 'numeric'
            }).format(new Date(value));
        } catch {
            return format(new Date(value), 'MMM d');
        }
    };

    const renderList = () => (
        <>
            {activeTodos.map(todo => (
                <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} />
            ))}
            {completedTodos.length > 0 && (
                <>
                    <div className="relative py-2">
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">{t('todo.completed')}</span>
                        </div>
                    </div>
                    {completedTodos.map(todo => (
                        <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} />
                    ))}
                </>
            )}
        </>
    );

    const renderGrouped = () => {
        const groups = ['overdue', 'today', 'tomorrow', 'upcoming', 'noDate'];
        return (
            <div className="space-y-6">
                {groups.map(group => {
                    const groupTodos = groupedTodos[group];
                    if (groupTodos.length === 0) return null;
                    return (
                        <div key={group} className="space-y-2">
                            <h3 className={cn(
                                "text-sm font-semibold uppercase tracking-wider",
                                group === 'overdue' ? "text-destructive" : "text-muted-foreground"
                            )}>
                                {t(`todo.groups.${group}`)}
                            </h3>
                            {groupTodos.map(todo => (
                                <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} />
                            ))}
                        </div>
                    );
                })}
                {completedTodos.length > 0 && (
                    <div className="space-y-2 pt-4">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t('todo.completed')}</h3>
                        {completedTodos.map(todo => (
                            <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} onDelete={deleteTodo} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="p-4 space-y-4 h-full flex flex-col">
            <Card className="shrink-0 font-sans">
                <CardContent className="pt-6 space-y-3">
                    <form onSubmit={addTodo} className="flex gap-2">
                        <Input
                            placeholder={t('todo.inputPlaceholder')}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            className="flex-1"
                        />
                        <Button type="submit" size="icon">
                            <Plus className="w-4 h-4" />
                        </Button>
                    </form>
                    <div className="flex gap-2">
                        <DatePicker date={startDate} setDate={setStartDate} placeholder={t('todo.startDate')} icon={<Clock className="w-4 h-4 mr-2" />} />
                        <DatePicker date={dueDate} setDate={setDueDate} placeholder={t('todo.dueDate')} icon={<CalendarIcon className="w-4 h-4 mr-2" />} />
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-between items-center pb-2">
                <h2 className="text-lg font-bold">{t('todo.tasksTitle')}</h2>
                <div className="flex bg-muted p-1 rounded-lg">
                    <Button
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('list')}
                        className="h-7 px-2"
                    >
                        <ListIcon className="w-4 h-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'grouped' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('grouped')}
                        className="h-7 px-2"
                    >
                        <Layers className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-auto space-y-2 pb-4 scrollbar-hide">
                {todos.length === 0 && (
                    <EmptyState title={t('todo.empty.title')} description={t('todo.empty.description')} />
                )}
                {todos.length > 0 && (viewMode === 'list' ? renderList() : renderGrouped())}
            </div>
        </div>
    );
}

function DatePicker({ date, setDate, placeholder, icon }) {
    const [open, setOpen] = React.useState(false);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant={"outline"}
                    className={cn(
                        "flex-1 justify-start text-left font-normal h-8 text-xs",
                        !date && "text-muted-foreground"
                    )}
                >
                    {icon}
                    {date ? format(date, "PPP") : <span>{placeholder}</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-popover" align="start">
                <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => {
                        setDate(d);
                        setOpen(false);
                    }}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    )
}

function TodoItem({ todo, onToggle, onDelete }) {
    const isOverdue = todo.dueDate && isBefore(new Date(todo.dueDate), startOfDay(new Date())) && !todo.completed;
    const hasDates = todo.startDate || todo.dueDate;
    const { t, i18n } = useTranslation();

    const formatShortDate = (value) => {
        try {
            return new Intl.DateTimeFormat(i18n.language === 'zh' ? 'zh-CN' : 'en-US', {
                month: 'short',
                day: 'numeric'
            }).format(new Date(value));
        } catch {
            return format(new Date(value), 'MMM d');
        }
    };

    return (
        <div className={cn(
            "flex gap-3 p-3 bg-card border rounded-lg shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300",
            isOverdue && "border-destructive/50 bg-destructive/5",
            hasDates ? "items-start" : "items-center"
        )}>
            <Checkbox
                checked={todo.completed}
                onCheckedChange={() => onToggle(todo.id)}
                id={`todo-${todo.id}`}
                className={cn(
                    "rounded-full data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-primary-foreground",
                    hasDates && "mt-1"
                )}
            />
            <div className="flex-1 min-w-0">
                <label
                    htmlFor={`todo-${todo.id}`}
                    className={cn(
                        "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 break-words cursor-pointer select-none block",
                        todo.completed && "line-through text-muted-foreground"
                    )}
                >
                    {todo.text}
                </label>
                {hasDates && (
                    <div className="flex flex-wrap gap-2 mt-1.5">
                        {todo.startDate && (
                            <div className="flex items-center text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                                <Clock className="w-3 h-3 mr-1" />
                                {t('todo.startDateShort')}: {formatShortDate(todo.startDate)}
                            </div>
                        )}
                        {todo.dueDate && (
                            <div className={cn(
                                "flex items-center text-[10px] px-1.5 py-0.5 rounded",
                                isOverdue ? "text-destructive bg-destructive/10" : "text-muted-foreground bg-secondary"
                            )}>
                                <CalendarIcon className="w-3 h-3 mr-1" />
                                {t('todo.dueDateShort')}: {formatShortDate(todo.dueDate)}
                            </div>
                        )}
                    </div>
                )}
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10 self-center" onClick={() => onDelete(todo.id)}>
                <Trash2 className="w-3 h-3" />
            </Button>
        </div>
    )
}
