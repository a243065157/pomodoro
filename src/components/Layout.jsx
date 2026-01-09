import React from 'react';
import { TitleBar } from './TitleBar';

export function Layout({ children }) {
    return (
        <div className="w-full h-full min-h-screen bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <TitleBar />
            {children}
        </div>
    );
}
