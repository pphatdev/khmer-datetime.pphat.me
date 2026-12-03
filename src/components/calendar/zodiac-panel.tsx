'use client';

import { useMemo, type CSSProperties } from 'react';
import { Orbit } from 'lucide-react';
import { getZodiacInfo, nextKhmerNewYear, ZODIAC_ANIMALS } from '@/lib/zodiac';
import { ZodiacAstrolabe } from '@/components/calendar/zodiac-astrolabe';
import { MoonPhaseIcon } from '@/components/calendar/moon-phase-icon';

const newYearFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
});

/** ISO timestamp for a wall-clock Date (local fields are Cambodian time, UTC+7). */
function cambodiaIso(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}+07:00`;
}

/** Dark indigo glass, so the dial and text stay readable over the stars */
const SIDEBAR_GLASS = { '--glass-tint': '21 11 46', '--glass-alpha': 0.4 } as CSSProperties;

const LEGEND = [
    { label: 'Full moon · ពេញបូណ៌មី', icon: <MoonPhaseIcon phase={0.5} glow className="w-4 h-4" /> },
    { label: 'New moon · ដាច់ខែ', icon: <MoonPhaseIcon phase={0} glow className="w-4 h-4" /> },
    { label: 'Holy day · ថ្ងៃសីល', icon: <span className="w-4 h-4 rounded-md border border-amber-400/40 bg-amber-950/40" /> },
    { label: 'Public holiday', icon: <span className="w-4 h-4 rounded-md border border-rose-400/40 bg-rose-950/50" /> },
    { label: 'Today', icon: <span className="w-4 h-4 rounded-md border border-teal-300/80 bg-teal-900/40 shadow-[0_0_10px] shadow-teal-400/50" /> },
];

/**
 * The zodiac side of the calendar: an astrolabe pointing at the year's animal and lunar month
 * for `focusDate`, the era and Buddhist Era, and when the next animal year begins.
 */
export function ZodiacPanel({ focusDate }: { focusDate: Date }) {
    const info = useMemo(() => getZodiacInfo(focusDate), [focusDate]);
    const newYear = useMemo(() => nextKhmerNewYear(focusDate), [focusDate]);
    const nextAnimal = ZODIAC_ANIMALS[(info.animalIndex + 1) % 12];

    return (
        <aside aria-label="Khmer zodiac year" className="flex flex-col gap-4">
            <div style={SIDEBAR_GLASS} className="liquid-glass rounded-3xl p-4 sm:p-5 overflow-hidden">
                <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" aria-hidden="true" />
                <div className="relative flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.2em] text-teal-300">
                    <Orbit className="w-4 h-4" />
                    Zodiac dial
                </div>
                <div className="relative mx-auto mt-2 w-full max-w-[320px]">
                    <ZodiacAstrolabe animalIndex={info.animalIndex} monthIndex={info.monthIndex} />
                </div>

                <dl className="relative mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-2xl border border-white/8 bg-white/4 p-3">
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-400">Year</dt>
                        <dd className="mt-0.5 font-kantumruy font-bold text-teal-200">ឆ្នាំ{info.animal.khmer}</dd>
                        <dd className="text-xs text-neutral-400">Year of the {info.animal.english}</dd>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-white/4 p-3">
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-400">Lunar month</dt>
                        <dd className="mt-0.5 font-kantumruy font-bold text-amber-300">ខែ{info.monthKhmer}</dd>
                        <dd className="text-xs text-neutral-400">{info.monthLatin}</dd>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-white/4 p-3">
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-400">Era</dt>
                        <dd className="mt-0.5 font-kantumruy font-bold text-white">{info.era}</dd>
                    </div>
                    <div className="rounded-2xl border border-white/8 bg-white/4 p-3">
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-400">Buddhist Era</dt>
                        <dd className="mt-0.5 font-kantumruy font-bold text-white">ព.ស. {info.buddhistEra}</dd>
                    </div>
                </dl>

                <p className="relative mt-3 rounded-2xl border border-teal-400/20 bg-teal-950/40 p-3 text-xs leading-relaxed text-neutral-300">
                    The year turns to <span className="font-kantumruy font-bold text-teal-200">ឆ្នាំ{nextAnimal.khmer}</span> ({nextAnimal.english}) at the Khmer New Year moment,{' '}
                    <time dateTime={cambodiaIso(newYear)} className="font-semibold text-white">{newYearFormat.format(newYear)}</time> (Cambodia time).
                </p>
            </div>

            <ul style={SIDEBAR_GLASS} className="liquid-glass grid grid-cols-2 gap-x-3 gap-y-2 rounded-3xl p-4 text-xs text-neutral-300">
                {LEGEND.map(item => (
                    <li key={item.label} className="flex items-center gap-2 font-kantumruy">
                        {item.icon}
                        {item.label}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
