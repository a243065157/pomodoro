import React from 'react';
import { ClipboardList } from 'lucide-react';

export function EmptyState({ title, description }) {
    return (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-muted/50 p-4 rounded-full mb-4">
                <ClipboardList className="w-12 h-12 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-semibold text-foreground/80 mb-1">{title}</h3>
            <p className="text-sm text-muted-foreground max-w-[250px]">{description}</p>
        </div>
    );
}
