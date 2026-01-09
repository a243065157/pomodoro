import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  en: {
    translation: {
      "tabs": {
        "todo": "Todo",
        "focus": "Focus",
        "history": "History"
      },
      "todo": {
        "inputPlaceholder": "Add a new task...",
        "startDate": "Start Date",
        "dueDate": "Due Date",
        "completed": "Completed",
        "tasksTitle": "Tasks",
        "startDateShort": "Start",
        "dueDateShort": "Due",
        "groups": {
          "overdue": "Overdue",
          "today": "Today",
          "tomorrow": "Tomorrow",
          "upcoming": "Upcoming",
          "noDate": "No Date"
        },
        "empty": {
          "title": "No tasks yet",
          "description": "Add a task above to get started on your day!"
        }
      },
      "timer": {
        "settings": {
            "title": "Timer Settings",
            "description": "Configure your Pomodoro timer preferences.",
            "focus": "Focus (min)",
            "shortBreak": "Short Break (min)",
            "longBreak": "Long Break (min)",
            "rounds": "Long Break Interval (rounds)",
            "save": "Save Changes"
        },
        "controls": {
            "start": "Start",
            "pause": "Pause",
            "focus": "Focus",
            "short": "Short",
            "long": "Long",
            "stopwatch": "Stopwatch",
            "forwardMode": "Forward timing",
            "running": "Running",
            "paused": "Paused"
        },
        "round": "Round {{current}}/{{total}}"
      },
      "history": {
        "tasksDone": "Tasks Done",
        "tomatoes": "Tomatoes",
        "dailyHistory": "Daily History",
        "timeline": "Timeline",
        "noHistory": "No history recorded yet.",
        "unknownDate": "Unknown Date",
        "today": "Today",
        "yesterday": "Yesterday",
        "stopwatchSessions": "Stopwatch",
        "clearStopwatch": "Clear Stopwatch",
        "clearStopwatchConfirm": "Clear all stopwatch records?",
        "minuteShort": "min",
        "typeTodo": "Task",
        "typePomodoro": "Pomodoro",
        "typeStopwatch": "Stopwatch",
        "stopwatchSession": "Stopwatch Session",
        "pomodoroSession": "Focus Session"
      },
      "common": {
        "language": "Language",
        "settings": "Settings",
        "notes": "Notes"
      },
      "notes": {
        "title": "Quick Notes",
        "placeholder": "Type anything here... it's saved automatically.",
        "clear": "Clear",
        "savedHint": "Auto-saved locally",
        "pin": "Pin on top",
        "unpin": "Unpin",
        "snap": "Snap to edge",
        "minimize": "Minimize"
      }
    }
  },
  zh: {
    translation: {
      "tabs": {
        "todo": "待办",
        "focus": "专注",
        "history": "历史"
      },
      "todo": {
        "inputPlaceholder": "添加新任务...",
        "startDate": "开始日期",
        "dueDate": "截止日期",
        "completed": "已完成",
        "tasksTitle": "任务",
        "startDateShort": "开始",
        "dueDateShort": "截止",
        "groups": {
          "overdue": "已过期",
          "today": "今天",
          "tomorrow": "明天",
          "upcoming": "即将到来",
          "noDate": "无日期"
        },
        "empty": {
          "title": "暂无任务",
          "description": "在上方添加一个任务，开启高效的一天！"
        }
      },
      "timer": {
        "settings": {
            "title": "番茄钟设置",
            "description": "配置您的番茄钟偏好。",
            "focus": "专注时长 (分钟)",
            "shortBreak": "短休息 (分钟)",
            "longBreak": "长休息 (分钟)",
            "rounds": "长休息间隔 (组数)",
            "save": "保存更改"
        },
        "controls": {
            "start": "开始",
            "pause": "暂停",
            "focus": "专注",
            "short": "短休",
            "long": "长休",
            "stopwatch": "正向计时",
            "forwardMode": "正向计时中",
            "running": "运行中",
            "paused": "已暂停"
        },
        "round": "第 {{current}}/{{total}} 轮"
      },
      "history": {
        "tasksDone": "完成任务",
        "tomatoes": "番茄数",
        "dailyHistory": "每日统计",
        "timeline": "时间轴",
        "noHistory": "暂无历史记录。",
        "unknownDate": "未知日期",
        "today": "今天",
        "yesterday": "昨天",
        "stopwatchSessions": "正向计时",
        "clearStopwatch": "清空正向计时",
        "clearStopwatchConfirm": "确定清空所有正向计时记录吗？",
        "minuteShort": "分钟",
        "typeTodo": "任务",
        "typePomodoro": "番茄",
        "typeStopwatch": "正向计时",
        "stopwatchSession": "正向计时记录",
        "pomodoroSession": "专注记录"
      },
      "common": {
        "language": "语言",
        "settings": "设置",
        "notes": "便签"
      },
      "notes": {
        "title": "轻便便签",
        "placeholder": "随手记录想法，自动保存。",
        "clear": "一键清空",
        "savedHint": "本地自动保存",
        "pin": "置顶窗口",
        "unpin": "取消置顶",
        "snap": "吸附屏幕边缘",
        "minimize": "最小化"
      }
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;
