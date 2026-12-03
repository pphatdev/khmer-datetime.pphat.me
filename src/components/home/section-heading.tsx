import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface SectionHeadingProps {
    icon: LucideIcon;
    eyebrow: string;
    title: ReactNode;
    description?: ReactNode;
    /** Optional content aligned to the right of the heading on wide screens */
    aside?: ReactNode;
}

export function SectionHeading({ icon: Icon, eyebrow, title, description, aside }: SectionHeadingProps) {
    return (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 dark:border-white/10 pb-6">
            <div className="flex flex-col gap-2 max-w-2xl">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-2xl border border-teal-500/20">
                        <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                        {eyebrow}
                    </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
                    {title}
                </h2>
                {description && (
                    <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        {description}
                    </p>
                )}
            </div>
            {aside}
        </div>
    );
}
