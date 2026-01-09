import React from 'react';
import { Layout } from './components/Layout';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { CheckSquare, Timer, History, Languages } from 'lucide-react';
import { TodoView } from './components/TodoView';
import { TimerView } from './components/TimerView';
import { HistoryView } from './components/HistoryView';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

export default function App() {
  const { t } = useTranslation();

  return (
    <Layout>
      <Tabs defaultValue="todo" className="flex-1 flex flex-col h-full font-sans">
        <div className="flex items-center justify-between px-4 pt-4 shrink-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="todo" className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4" /> {t('tabs.todo')}
            </TabsTrigger>
            <TabsTrigger value="focus" className="flex items-center gap-2">
              <Timer className="w-4 h-4" /> {t('tabs.focus')}
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="w-4 h-4" /> {t('tabs.history')}
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <TabsContent value="todo" className="h-full m-0 data-[state=inactive]:hidden">
            <TodoView />
          </TabsContent>
          <TabsContent value="focus" className="h-full m-0 data-[state=inactive]:hidden">
            <TimerView />
          </TabsContent>
          <TabsContent value="history" className="h-full m-0 data-[state=inactive]:hidden">
            <HistoryView />
          </TabsContent>
        </div>
      </Tabs>
    </Layout>
  );
}
