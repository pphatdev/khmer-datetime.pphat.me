'use client';

import { useState } from 'react';
import { Check, Code2, Copy, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SectionHeading } from '@/components/home/section-heading';
import { QuickStartSection } from '@/components/sections/quick-start-section';

type PkgManager = 'npm' | 'bun' | 'deno';

const installCommands: Record<PkgManager, string> = {
    npm: 'npm i @pphatdev/format-datetime',
    bun: 'bun add @pphatdev/format-datetime',
    deno: 'deno add npm:@pphatdev/format-datetime',
};

function InstallCommand() {
    const [pkgManager, setPkgManager] = useState<PkgManager>('npm');
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(installCommands[pkgManager]);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* clipboard unavailable */ }
    };

    return (
        <div className="w-full md:w-auto flex flex-col gap-2">
            <div role="tablist" aria-label="Package manager" className="flex items-center gap-1 bg-neutral-100/80 dark:bg-neutral-900/40 p-1 rounded-lg border border-neutral-200 dark:border-white/5 w-fit">
                {(Object.keys(installCommands) as PkgManager[]).map(pm => (
                    <button
                        key={pm}
                        role="tab"
                        aria-selected={pkgManager === pm}
                        onClick={() => setPkgManager(pm)}
                        className={cn(
                            'px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                            pkgManager === pm
                                ? 'bg-white shadow-sm text-neutral-900 dark:bg-white/10 dark:text-white'
                                : 'text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/5'
                        )}
                    >
                        {pm}
                    </button>
                ))}
            </div>
            <div className="flex items-center gap-3 bg-white/60 dark:bg-neutral-900/60 backdrop-blur-xl border border-neutral-200 dark:border-white/10 p-1.5 pl-4 rounded-xl hover:border-teal-500/50 transition-colors">
                <span className="text-neutral-400 dark:text-neutral-500 font-mono select-none">$</span>
                <code className="text-teal-700 dark:text-teal-300 text-sm font-mono flex-1 whitespace-nowrap overflow-x-auto">
                    {installCommands[pkgManager]}
                </code>
                <button
                    onClick={handleCopy}
                    aria-label="Copy install command"
                    className="p-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-white/5 dark:hover:bg-white/10 rounded-lg transition-colors text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white shrink-0"
                >
                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
            </div>
        </div>
    );
}

export function DeveloperSection() {
    return (
        <section id="developers" aria-labelledby="developers-heading" className="w-full flex flex-col gap-8 scroll-mt-24">
            <SectionHeading
                icon={Code2}
                eyebrow="For developers • @pphatdev/format-datetime"
                title={<span id="developers-heading">Use the same date engine in your app</span>}
                description={
                    <>
                        Everything on this site is computed by an open-source TypeScript library with zero dependencies:
                        Khmer date formatting, the lunar calendar, Buddhist Era years, holy days and the Khmer New Year moment.
                    </>
                }
                aside={<InstallCommand />}
            />
            <div className="flex items-center gap-2 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                <Package className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Quick start
            </div>
            <QuickStartSection />
        </section>
    );
}
