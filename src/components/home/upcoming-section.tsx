'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, MoonStar, PartyPopper, Sparkles } from 'lucide-react';
import { FormatDateTime, KhmerDate } from '@pphatdev/format-datetime';
import { SectionHeading } from '@/components/home/section-heading';
import { HOLY_DAY_LABELS, relativeDays } from '@/components/home/labels';
import { cambodiaWallClock } from '@/lib/cambodia-time';
import { formatDateKey, KHMER_HOLIDAY_NAMES, SHORT_KHMER_HOLIDAY_NAMES, type PublicHoliday } from '@/lib/holidays';
import { daysUntil, findNextHolyDay, keyToDate, upcomingHolidayPeriods } from '@/lib/upcoming';
import { calendarPath } from '@/lib/site';

interface UpcomingSectionProps {
    now: Date | null;
    holidays: PublicHoliday[];
    /** True once the holiday list has been fetched */
    holidaysLoaded: boolean;
}

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

function khmerFormat(date: Date, pattern: string): string {
    try {
        return new FormatDateTime(date, pattern, 'km-KH').formatDate();
    } catch {
        return '—';
    }
}

function dayHref(date: Date): string {
    return calendarPath(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

const cardClass = 'bg-neutral-50/80 dark:bg-neutral-900/40 backdrop-blur-xl border border-neutral-200 dark:border-white/10 rounded-3xl p-6 flex flex-col gap-5';
const pillClass = 'shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold';

function CardTitle({ icon: Icon, children, tone }: { icon: typeof MoonStar; children: ReactNode; tone: string }) {
    return (
        <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-700 dark:text-neutral-200">
            <span className={`p-1.5 rounded-lg ${tone}`}>
                <Icon className="w-4 h-4" />
            </span>
            {children}
        </h3>
    );
}

function Skeleton() {
    return <div aria-hidden="true" className="h-24 rounded-2xl bg-neutral-200/60 dark:bg-white/5 animate-pulse" />;
}

export function UpcomingSection({ now, holidays, holidaysLoaded }: UpcomingSectionProps) {
    const [newYearInput, setNewYearInput] = useState('');
    // Plain keys derived from the clock: the date (for daily values) and the minute (for the countdown)
    const wall = now ? cambodiaWallClock(now) : null;
    const dateKey = wall ? formatDateKey(wall) : null;
    const minute = wall ? Math.floor(wall.getTime() / 60_000) : null;

    const upcoming = useMemo(() => {
        if (!dateKey) return null;
        const today = keyToDate(dateKey);
        return {
            today,
            holyDay: findNextHolyDay(today),
            periods: upcomingHolidayPeriods(holidays, today, 4),
        };
    }, [dateKey, holidays]);

    // Khmer New Year: the next one by default, or the year the visitor typed in.
    // The countdown only needs minute precision, so it is keyed on the minute, not the ticking clock.
    const newYear = useMemo(() => {
        if (minute === null) return null;
        const wall = new Date(minute * 60_000);
        const typed = parseInt(newYearInput, 10);
        const customYear = Number.isInteger(typed) && typed >= 1900 && typed <= 2200 ? typed : null;
        let year = customYear ?? wall.getFullYear();
        let moment = KhmerDate.getKhNewYearMoment(year);
        if (customYear === null && moment.getTime() < wall.getTime()) {
            year += 1;
            moment = KhmerDate.getKhNewYearMoment(year);
        }
        const msLeft = moment.getTime() - wall.getTime();
        return {
            year,
            moment,
            when: khmerFormat(moment, 'DDDD d MMMM YYYY • hh:mm A'),
            daysLeft: msLeft > 0 ? Math.floor(msLeft / 86_400_000) : null,
            hoursLeft: msLeft > 0 ? Math.floor((msLeft % 86_400_000) / 3_600_000) : null,
        };
    }, [newYearInput, minute]);

    return (
        <section aria-labelledby="upcoming-heading" className="w-full flex flex-col gap-8">
            <SectionHeading
                icon={CalendarClock}
                eyebrow="Coming up • ថ្ងៃខាងមុខ"
                title={<span id="upcoming-heading">Holy days, holidays and Khmer New Year</span>}
                aside={
                    <Link href="/calendar" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">
                        Full calendar <ArrowRight className="w-4 h-4" />
                    </Link>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Next holy day */}
                <div className={cardClass}>
                    <CardTitle icon={MoonStar} tone="bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        Next holy day • <span className="font-kantumruy font-normal">ថ្ងៃសីល</span>
                    </CardTitle>
                    {upcoming?.holyDay ? (
                        <Link href={dayHref(upcoming.holyDay.date)} className="group flex flex-col gap-3">
                            <span className={`${pillClass} w-fit bg-amber-500/10 text-amber-700 dark:text-amber-300`}>
                                {relativeDays(daysUntil(upcoming.today, upcoming.holyDay.date))}
                            </span>
                            <span className="font-kantumruy text-2xl font-bold text-neutral-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                                {HOLY_DAY_LABELS[upcoming.holyDay.kind].khmer}
                            </span>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">
                                {HOLY_DAY_LABELS[upcoming.holyDay.kind].english} •{' '}
                                <span className="font-kantumruy">{khmerFormat(upcoming.holyDay.date, 'DDDD d MMMM')}</span>
                            </span>
                        </Link>
                    ) : (
                        <Skeleton />
                    )}
                </div>

                {/* Khmer New Year */}
                <div className={`${cardClass} relative overflow-hidden lg:order-last`}>
                    <div className="absolute -bottom-20 -right-20 w-56 h-56 bg-teal-500/10 blur-[80px] rounded-full pointer-events-none" aria-hidden="true" />
                    <CardTitle icon={PartyPopper} tone="bg-teal-500/10 text-teal-600 dark:text-teal-400">
                        Khmer New Year {newYear?.year ?? ''} • <span className="font-kantumruy font-normal">ចូលឆ្នាំខ្មែរ</span>
                    </CardTitle>
                    {newYear ? (
                        <div className="relative flex flex-col gap-3">
                            {newYear.daysLeft !== null ? (
                                <p className="flex items-baseline gap-2 text-neutral-900 dark:text-white">
                                    <span className="text-5xl font-extrabold tabular-nums tracking-tight">{newYear.daysLeft}</span>
                                    <span className="text-sm text-neutral-500 dark:text-neutral-400">{newYear.daysLeft === 1 ? 'day' : 'days'}</span>
                                    <span className="text-2xl font-bold tabular-nums">{newYear.hoursLeft}</span>
                                    <span className="text-sm text-neutral-500 dark:text-neutral-400">{newYear.hoursLeft === 1 ? 'hour' : 'hours'}</span>
                                </p>
                            ) : (
                                <p className="text-sm font-semibold text-neutral-500 dark:text-neutral-400">Already passed</p>
                            )}
                            <p className="font-kantumruy text-sm text-neutral-700 dark:text-neutral-200">{newYear.when}</p>
                        </div>
                    ) : (
                        <Skeleton />
                    )}
                    <label className="relative mt-auto flex items-center justify-between gap-3 rounded-xl bg-white/60 dark:bg-black/30 border border-neutral-200 dark:border-white/10 px-3 py-2 text-sm text-neutral-500 dark:text-neutral-400">
                        Another year
                        <input
                            type="number"
                            inputMode="numeric"
                            value={newYearInput}
                            onChange={e => setNewYearInput(e.target.value)}
                            placeholder={newYear ? String(newYear.year) : ''}
                            className="w-24 bg-transparent text-right font-mono text-neutral-900 dark:text-white outline-none focus:text-teal-700 dark:focus:text-teal-300"
                        />
                    </label>
                </div>

                {/* Next public holidays */}
                <div className={`${cardClass} md:col-span-2 lg:col-span-1`}>
                    <CardTitle icon={Sparkles} tone="bg-rose-500/10 text-rose-600 dark:text-rose-400">
                        Public holidays • <span className="font-kantumruy font-normal">ថ្ងៃឈប់សម្រាក</span>
                    </CardTitle>
                    {upcoming && holidaysLoaded ? (
                        upcoming.periods.length > 0 ? (
                            <ul className="flex flex-col divide-y divide-neutral-200 dark:divide-white/5 -my-2">
                                {upcoming.periods.map(period => {
                                    const start = keyToDate(period.start);
                                    const end = keyToDate(period.end);
                                    const days = daysUntil(upcoming.today, start);
                                    return (
                                        <li key={period.start}>
                                            <Link href={dayHref(start)} className="group flex items-center justify-between gap-3 py-2.5">
                                                <span className="flex flex-col min-w-0">
                                                    <span className="font-kantumruy text-sm font-semibold text-neutral-900 dark:text-white truncate group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                                                        {SHORT_KHMER_HOLIDAY_NAMES[period.name] ?? KHMER_HOLIDAY_NAMES[period.name] ?? period.name}
                                                    </span>
                                                    <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                                                        {period.name} • {shortDate.format(start)}
                                                        {period.days > 1 ? ` – ${shortDate.format(end)}` : ''}
                                                    </span>
                                                </span>
                                                <span className={`${pillClass} bg-rose-500/10 text-rose-700 dark:text-rose-300`}>
                                                    {days < 0 ? 'Now' : relativeDays(days)}
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="text-sm text-neutral-500 dark:text-neutral-400">No upcoming holidays found.</p>
                        )
                    ) : (
                        <Skeleton />
                    )}
                    <Link href="/holidays" className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">
                        All holidays <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
