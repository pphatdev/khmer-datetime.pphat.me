'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock, MoonStar, Sparkles } from 'lucide-react';
import { FormatDateTime } from '@pphatdev/format-datetime';
import { Moon3D } from '@/components/home/moon-3d';
import { illuminatedFraction } from '@/lib/moon-render';
import { cambodiaWallClock } from '@/lib/cambodia-time';
import { formatDateKey, KHMER_HOLIDAY_NAMES, type PublicHoliday } from '@/lib/holidays';
import { getHolyDay, getKhmerLunarDay, khmerLunarPhaseValue, khmerPhaseNameFor } from '@/lib/lunar';
import { calendarPath } from '@/lib/site';
import { HOLY_DAY_LABELS } from '@/components/home/labels';

interface TodaySectionProps {
    /** Current instant; null on the server and during hydration */
    now: Date | null;
    holidays: PublicHoliday[];
}

// e.g. Thursday, 3 December 2026
const englishDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function format(date: Date, pattern: string): string {
    try {
        return new FormatDateTime(date, pattern, 'km-KH').formatDate();
    } catch {
        return '—';
    }
}

function Placeholder({ className }: { className: string }) {
    return <span aria-hidden="true" className={`block rounded-lg bg-neutral-200/70 dark:bg-white/10 animate-pulse ${className}`} />;
}

export function TodaySection({ now, holidays }: TodaySectionProps) {
    const wall = now ? cambodiaWallClock(now) : null;
    const dateKey = wall ? formatDateKey(wall) : null;

    // Date-level values change once a day, so they are keyed on the date, not the ticking clock.
    const today = useMemo(() => {
        if (!dateKey) return null;
        const [y, m, d] = dateKey.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        const lunarDay = getKhmerLunarDay(date);
        let lunarFull = '—';
        try {
            lunarFull = new FormatDateTime(date, 'x', 'km-KH').formatLunarDate('full');
        } catch { /* keep placeholder */ }
        return {
            date,
            // e.g. ថ្ងៃព្រហស្បតិ៍ ទី៣ ខែធ្នូ ឆ្នាំ២០២៦
            khmerDate: format(date, 'ថ្ងៃDDDD ទីd ខែMMMM ឆ្នាំYYYY'),
            englishDate: englishDate.format(date),
            lunarFull,
            lunarDay: format(date, 'ldlN'),
            lunarMonth: format(date, 'lM'),
            animalYear: format(date, 'lA lE'),
            buddhistEra: format(date, 'BBBB'),
            phase: lunarDay ? khmerLunarPhaseValue(lunarDay.dayNum, lunarDay.isWaxing) : 0.5,
            phaseName: lunarDay ? khmerPhaseNameFor(lunarDay.dayNum, lunarDay.isWaxing) : '',
            holyDay: getHolyDay(date),
            href: calendarPath(y, m, d),
        };
    }, [dateKey]);

    const holiday = dateKey ? holidays.find(h => h.date === dateKey) : undefined;
    const time = wall ? format(wall, 'hh:mm:ss A') : null;
    const holyDayLabel = today?.holyDay ? HOLY_DAY_LABELS[today.holyDay] : null;

    const stats = today
        ? [
            { khmer: 'ថ្ងៃ', english: 'Lunar day', value: today.lunarDay },
            { khmer: 'ខែ', english: 'Month', value: today.lunarMonth },
            { khmer: 'ឆ្នាំ', english: 'Year', value: today.animalYear },
            { khmer: 'ព.ស.', english: 'Buddhist Era', value: today.buddhistEra },
        ]
        : null;

    return (
        <section aria-labelledby="today-heading" className="relative w-full grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] items-center gap-4 lg:gap-10">
            {/* Text column */}
            <div className="flex flex-col gap-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500" />
                        </span>
                        Today in Cambodia • <span className="font-kantumruy normal-case tracking-normal">ថ្ងៃនេះ</span>
                    </span>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-neutral-200 dark:border-white/10 bg-white/60 dark:bg-white/5 backdrop-blur px-3 py-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        {time ? (
                            <span className="font-kantumruy font-semibold tabular-nums text-neutral-900 dark:text-white">{time}</span>
                        ) : (
                            <Placeholder className="h-4 w-24" />
                        )}
                        <span className="hidden sm:inline">Phnom Penh (UTC+7)</span>
                    </span>
                </div>

                <h1 id="today-heading" className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-[1.05]">
                    What day is today in Cambodia?
                </h1>

                <div className="flex flex-col gap-2" aria-live="polite">
                    {today ? (
                        <>
                            <p className="font-kantumruy text-3xl sm:text-4xl xl:text-5xl font-bold leading-[1.5] py-1 text-balance bg-clip-text text-transparent bg-linear-to-r from-teal-600 to-sky-600 dark:from-teal-300 dark:to-sky-400 w-fit">
                                {today.khmerDate}
                            </p>
                            <p className="text-base sm:text-lg text-neutral-500 dark:text-neutral-400">{today.englishDate}</p>
                            <p className="font-kantumruy text-base sm:text-lg text-neutral-700 dark:text-neutral-200 leading-relaxed mt-2">
                                {today.lunarFull}
                            </p>
                        </>
                    ) : (
                        <>
                            <Placeholder className="h-12 sm:h-14 w-4/5" />
                            <Placeholder className="h-6 w-1/2 mt-1" />
                            <Placeholder className="h-6 w-full mt-3" />
                        </>
                    )}
                </div>

                {(holyDayLabel || holiday) && (
                    <div className="flex flex-wrap gap-2 -mt-2">
                        {holyDayLabel && (
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-sm font-semibold">
                                <MoonStar className="w-4 h-4" />
                                <span className="font-kantumruy">{holyDayLabel.khmer}</span>
                                <span className="font-normal opacity-80">{holyDayLabel.english}</span>
                            </span>
                        )}
                        {holiday && (
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-sm font-semibold">
                                <Sparkles className="w-4 h-4" />
                                <span className="font-kantumruy">{KHMER_HOLIDAY_NAMES[holiday.name] ?? holiday.name}</span>
                            </span>
                        )}
                    </div>
                )}

                {/* Lunar stats as one segmented bar */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-200 dark:bg-white/10">
                    {(stats ?? [0, 1, 2, 3].map(i => ({ khmer: '', english: String(i), value: '' }))).map(item => (
                        <div key={item.english} className="bg-white/80 dark:bg-neutral-950/80 backdrop-blur px-4 py-3">
                            {stats ? (
                                <>
                                    <dt className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                                        <span className="font-kantumruy">{item.khmer}</span> · {item.english}
                                    </dt>
                                    <dd className="font-kantumruy text-base font-semibold text-neutral-900 dark:text-white mt-0.5 whitespace-nowrap">{item.value}</dd>
                                </>
                            ) : (
                                <Placeholder className="h-10 w-full" />
                            )}
                        </div>
                    ))}
                </dl>

                <div className="flex flex-wrap gap-3">
                    <Link
                        href={today?.href ?? '/calendar'}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-sm font-semibold shadow-lg shadow-teal-500/20 transition-colors"
                    >
                        <CalendarDays className="w-4 h-4" />
                        Open in calendar
                    </Link>
                    <Link
                        href="/holidays"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-white/50 dark:bg-white/5 hover:border-teal-500/40 hover:bg-teal-500/5 text-neutral-700 dark:text-neutral-200 text-sm font-semibold transition-colors"
                    >
                        Public holidays
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            </div>

            {/* Moon column: floats on the page background, no card */}
            <div className="relative flex flex-col items-center justify-center order-first lg:order-last">
                {today ? (
                    <Moon3D phase={today.phase} size={300} label={`Moon phase today: ${today.phaseName}, ${today.lunarDay}`} />
                ) : (
                    <div className="flex items-center justify-center w-full max-w-105 aspect-square">
                        <Placeholder className="w-[64%] aspect-square rounded-full!" />
                    </div>
                )}
                <p className="-mt-4 flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                    <MoonStar className="w-4 h-4 text-amber-500" />
                    {today ? (
                        <>
                            <span className="font-semibold text-neutral-800 dark:text-neutral-100">{today.phaseName}</span>
                            <span>• {Math.round(illuminatedFraction(today.phase) * 100)}% lit</span>
                        </>
                    ) : (
                        <Placeholder className="h-4 w-36" />
                    )}
                </p>
            </div>
        </section>
    );
}
