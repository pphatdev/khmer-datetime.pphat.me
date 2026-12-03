'use client';

import { useState, useMemo, useEffect, useTransition, useCallback, memo, type CSSProperties, type PointerEvent } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { FormatDateTime } from '@pphatdev/format-datetime';
import {
    ChevronLeft,
    ChevronRight,
    MoonStar,
    Globe,
    ArrowUpRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsClient } from '@/lib/hooks';
import { classifyHolyDay, khmerLunarPhaseValue, parseKhmerLunarDay } from '@/lib/lunar';
import { getZodiacInfo } from '@/lib/zodiac';
import { MoonPhaseIcon } from '@/components/calendar/moon-phase-icon';
import { ZodiacPanel } from '@/components/calendar/zodiac-panel';
import { dateFromCalendarPath, parseLegacyCalendarQuery, resolveCalendarDate } from '@/lib/calendar-url';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import {
    fetchCambodiaHolidays,
    formatDateKey,
    PublicHoliday,
    SHORT_KHMER_HOLIDAY_NAMES
} from '@/lib/holidays';

// Module-level cache for lunar computations. Keyed by locale → dateKey → { day, phase }.
// Persists across re-renders/nav; module scope keeps the ref out of render-time mutations.
const lunarCache = new Map<string, Map<string, { lunarDayNum: string; lunarPhase: string }>>();

interface CalendarCell {
    date: Date;
    dateKey: string;
    isCurrentMonth: boolean;
    isTodayCell: boolean;
    isSunday: boolean;
    isSaturday: boolean;
    isHolyDay: boolean;
    holiday?: PublicHoliday;
    lunarDayNum: string;
    lunarPhase: string;
    isFullMoon: boolean;
    isNewMoon: boolean;
    /** Moon phase 0..1 (0 = new, 0.5 = full) from the lunar day, or null if unknown */
    moonPhase: number | null;
}

const DayCell = memo(function DayCell({
    cell,
}: {
    cell: CalendarCell;
}) {
    const {
        date,
        isCurrentMonth,
        isTodayCell,
        isSunday,
        isSaturday,
        isHolyDay,
        holiday,
        lunarDayNum,
        lunarPhase,
        isFullMoon,
        isNewMoon,
        moonPhase,
    } = cell;

    const hasHoliday = Boolean(holiday);
    const khmerHolidayName = holiday ? (SHORT_KHMER_HOLIDAY_NAMES[holiday.name] || holiday.name) : '';
    const cellUrl = `/calendar/${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}`;
    const holyTitle = isFullMoon
        ? "ពេញបូណ៌មី (Full Moon - ថ្ងៃសីល)"
        : isNewMoon
            ? "ដាច់ខែ (New Moon - ថ្ងៃសីល)"
            : isHolyDay
                ? "ថ្ងៃសីល (Buddhist Holy Day)"
                : undefined;
    const highlightMoon = isHolyDay && isCurrentMonth;

    return (
        <Link
            href={cellUrl}
            style={glassStyle(cell)}
            className={cn(
                "liquid-glass liquid-glass-interactive min-h-16 sm:min-h-20 md:min-h-24 lg:min-h-0 p-1 sm:p-2 lg:p-2.5 rounded-xl sm:rounded-2xl flex flex-col justify-between group/cell cursor-pointer select-none no-underline overflow-hidden",
                !isCurrentMonth && "opacity-40 hover:opacity-80"
            )}
        >
            {/* Top row: solar day number and the moon's phase */}
            <div className="flex items-center justify-between gap-0.5">
                <span
                    className={cn(
                        "text-[11px] sm:text-xs md:text-sm font-bold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-colors",
                        isTodayCell
                            ? "bg-teal-300 text-night font-extrabold shadow-[0_0_12px] shadow-teal-300/60"
                            : isSunday
                                ? "text-rose-400 font-extrabold"
                                : isSaturday
                                    ? "text-amber-400 font-extrabold"
                                    : "text-neutral-200"
                    )}
                >
                    {date.getDate()}
                </span>
                {moonPhase !== null && (
                    <span title={holyTitle} className={cn("flex", highlightMoon && "drop-shadow-[0_0_4px_rgba(252,211,77,0.7)]")}>
                        <MoonPhaseIcon
                            phase={moonPhase}
                            glow={highlightMoon}
                            className={cn(
                                "w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 transition-opacity",
                                !highlightMoon && "opacity-60 group-hover/cell:opacity-100"
                            )}
                        />
                    </span>
                )}
            </div>

            {/* Middle: lunar day and waxing/waning */}
            <div className="flex flex-col items-center justify-center text-center my-auto py-0.5">
                <span
                    className={cn(
                        "text-[9px] sm:text-[11px] md:text-xs xl:text-sm font-bold font-kantumruy leading-tight truncate max-w-full tracking-tight",
                        highlightMoon ? "text-amber-300 font-extrabold" : "text-neutral-200"
                    )}
                >
                    {lunarDayNum}
                </span>
                <span
                    className={cn(
                        "text-[7.5px] sm:text-[9px] md:text-[10px] xl:text-xs font-medium font-kantumruy leading-tight truncate max-w-full",
                        highlightMoon ? "text-amber-300/90 font-bold" : "text-neutral-400"
                    )}
                >
                    {lunarPhase}
                </span>
            </div>

            {/* Bottom: public holiday */}
            {isCurrentMonth && hasHoliday ? (
                <div
                    className="w-full mt-0.5 px-1 py-0.5 rounded-md bg-rose-500/25 border border-rose-400/30 text-rose-200 text-[7px] sm:text-[8px] md:text-[9.5px] font-bold font-kantumruy truncate text-center leading-tight z-10"
                    title={`${khmerHolidayName} (${holiday?.name})`}
                >
                    {khmerHolidayName}
                </div>
            ) : (
                <div className="h-1.5 sm:h-2" />
            )}
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgb(var(--glass-tint)/0.22),transparent_70%)] opacity-0 group-hover/cell:opacity-100 transition-opacity pointer-events-none" />
        </Link>
    );
});

/** Glass tint for a day tile (see .liquid-glass in globals.css). */
function glassStyle(cell: CalendarCell): CSSProperties {
    const vars = (tint: string, alpha: number, glow?: string) =>
        ({ '--glass-tint': tint, '--glass-alpha': alpha, ...(glow ? { '--glass-glow': glow } : {}) }) as CSSProperties;
    if (cell.isTodayCell) return vars('173 152 254', 0.14, '0 0 32px -6px rgb(173 152 254 / 0.65), 0 0 0 1px rgb(199 185 250 / 0.6)');
    if (!cell.isCurrentMonth) return vars('218 208 253', 0.01);
    if (cell.holiday) return vars('251 113 133', 0.11);
    if (cell.isHolyDay) return vars('252 211 77', 0.08);
    return vars('218 208 253', 0.035);
}

/**
 * Moves the glass highlight to the pointer: writes --mx/--my on the hovered tile directly,
 * so following the pointer never re-renders React.
 */
function trackGlassPointer(event: PointerEvent<HTMLElement>) {
    const tile = (event.target as HTMLElement).closest<HTMLElement>('.liquid-glass-interactive');
    if (!tile) return;
    const rect = tile.getBoundingClientRect();
    tile.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    tile.style.setProperty('--my', `${event.clientY - rect.top}px`);
}

// ─── Loading Skeleton ───────────────────────────────────────────────────────

function CalendarGridSkeleton() {
    return (
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 md:gap-2 lg:grid-rows-6 lg:h-full animate-pulse">
            {Array.from({ length: 42 }).map((_, i) => (
                <div
                    key={i}
                    className="liquid-glass min-h-16 sm:min-h-20 lg:min-h-0 p-1 sm:p-2 rounded-xl sm:rounded-2xl flex flex-col justify-between"
                >
                    <div className="flex items-center justify-between">
                        <div className="w-5 h-5 rounded-full bg-white/10" />
                        <div className="w-3.5 h-3.5 rounded-full bg-white/5" />
                    </div>
                    <div className="flex flex-col items-center gap-1.5 my-auto">
                        <div className="w-10 sm:w-14 h-3 rounded-md bg-white/10" />
                        <div className="w-6 sm:w-8 h-2 rounded bg-white/5" />
                    </div>
                    <div className="h-1.5 sm:h-2" />
                </div>
            ))}
        </div>
    );
}

// ─── Main widget ─────────────────────────────────────────────────────────────

export function LunarCalendarWidget({
    initialSlug,
}: {
    initialSlug?: string[];
} = {}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Initial date: the route (server-provided slug or current path), then legacy query params, then today
    const [currentDate, setCurrentDate] = useState<Date>(() => {
        const routePath = initialSlug?.length ? `/calendar/${initialSlug.join('/')}` : pathname;
        return resolveCalendarDate(routePath, searchParams, new Date());
    });

    const mounted = useIsClient();
    const [locale, setLocale] = useState(() => searchParams.get('locale') || 'km-KH');
    const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
    const [isPending, startTransition] = useTransition();

    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    // Clean Path URL helper: formats as /calendar/YYYY/MM/DD or /calendar/YYYY/MM
    const updateUrlParams = useCallback((targetDate: Date, selDate?: Date | null, loc?: string) => {
        const y = targetDate.getFullYear();
        const m = String(targetDate.getMonth() + 1).padStart(2, '0');

        let targetPath: string;
        if (selDate) {
            const sy = selDate.getFullYear();
            const sm = String(selDate.getMonth() + 1).padStart(2, '0');
            const sd = String(selDate.getDate()).padStart(2, '0');
            targetPath = `/calendar/${sy}/${sm}/${sd}`;
        } else {
            targetPath = `/calendar/${y}/${m}`;
        }

        const currentSearch = typeof window !== 'undefined' ? window.location.search : searchParams.toString();
        const params = new URLSearchParams(currentSearch);
        // Clear legacy query parameters
        params.delete('year');
        params.delete('month');
        params.delete('date');

        if (loc && loc !== 'km-KH') {
            params.set('locale', loc);
        } else {
            params.delete('locale');
        }

        const queryString = params.toString();
        const targetUrl = `${targetPath}${queryString ? `?${queryString}` : ''}`;
        try {
            window.history.replaceState(null, '', targetUrl);
        } catch {
            router.replace(targetUrl, { scroll: false });
        }
    }, [router, searchParams]);

    // Keep state in sync with the URL (back/forward, links, replaceState). Done during render
    // rather than in an effect so it does not trigger an extra cascading render.
    const urlKey = `${pathname}?${searchParams.toString()}`;
    const [syncedUrlKey, setSyncedUrlKey] = useState(urlKey);
    if (syncedUrlKey !== urlKey) {
        setSyncedUrlKey(urlKey);
        const localeParam = searchParams.get('locale');
        if (localeParam && localeParam !== locale) {
            setLocale(localeParam);
        }
        const fromPath = dateFromCalendarPath(pathname);
        if (fromPath) {
            setCurrentDate(fromPath);
        }
    }

    // Migrate legacy query parameters (?date=, ?year=&month=) to the clean path. This only
    // rewrites the URL; the initial state already reads them, and the sync above follows the new path.
    useEffect(() => {
        const legacy = parseLegacyCalendarQuery(searchParams, currentDate);
        if (legacy) {
            updateUrlParams(legacy.date, legacy.selected, searchParams.get('locale') || locale);
        }
    }, [searchParams, updateUrlParams, currentDate, locale]);

    // Fetch public holidays dynamically for the current year
    useEffect(() => {
        let isMounted = true;
        fetchCambodiaHolidays(currentYear)
            .then(data => {
                if (isMounted) {
                    setHolidays(data);
                }
            })
            .catch(() => {});

        return () => {
            isMounted = false;
        };
    }, [currentYear]);

    // Map holidays by YYYY-MM-DD for fast lookup
    const holidaysMap = useMemo(() => {
        const map = new Map<string, PublicHoliday>();
        for (const h of holidays) {
            map.set(h.date, h);
        }
        return map;
    }, [holidays]);

    // Holidays in current month
    const currentMonthHolidays = useMemo(() => {
        return holidays.filter(h => {
            const [y, m] = h.date.split('-').map(Number);
            return y === currentYear && m === currentMonth + 1;
        });
    }, [holidays, currentYear, currentMonth]);

    const todayKey = useMemo(() => formatDateKey(new Date()), []);

    const getLunarInfo = useCallback((date: Date, dateKey: string) => {
        let localeCache = lunarCache.get(locale);
        if (!localeCache) {
            localeCache = new Map();
            lunarCache.set(locale, localeCache);
        }
        const cached = localeCache.get(dateKey);
        if (cached) return cached;
        try {
            const fdt = new FormatDateTime(date, "ld|lN", locale);
            const [lunarDayNum, lunarPhase] = fdt.formatDate().split('|');
            const result = { lunarDayNum, lunarPhase };
            localeCache.set(dateKey, result);
            return result;
        } catch {
            const result = { lunarDayNum: "?", lunarPhase: "" };
            localeCache.set(dateKey, result);
            return result;
        }
    }, [locale]);

    const calendarData = useMemo<CalendarCell[]>(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();
        const previousMonthLastDay = new Date(year, month, 0).getDate();

        const days: CalendarCell[] = [];

        const buildCell = (date: Date, isCurrentMonth: boolean): CalendarCell => {
            const dateKey = formatDateKey(date);
            const { lunarDayNum, lunarPhase } = getLunarInfo(date, dateKey);
            const lunarDay = parseKhmerLunarDay(`${lunarDayNum}${lunarPhase}`);
            // The next day is only needed to tell whether ១៤រោច ends a 29-day month
            let nextLunarDay = null;
            if (lunarDay && !lunarDay.isWaxing && lunarDay.dayNum === 14) {
                const nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
                const next = getLunarInfo(nextDate, formatDateKey(nextDate));
                nextLunarDay = parseKhmerLunarDay(`${next.lunarDayNum}${next.lunarPhase}`);
            }
            const holyDay = classifyHolyDay(lunarDay, nextLunarDay);
            const isFullMoon = holyDay === 'full-moon';
            const isNewMoon = holyDay === 'new-moon';
            const isHolyDay = holyDay !== null;
            const moonPhase = lunarDay ? khmerLunarPhaseValue(lunarDay.dayNum, lunarDay.isWaxing) : null;

            return {
                date,
                dateKey,
                isCurrentMonth,
                isTodayCell: dateKey === todayKey,
                isSunday: date.getDay() === 0,
                isSaturday: date.getDay() === 6,
                isHolyDay,
                holiday: holidaysMap.get(dateKey),
                lunarDayNum,
                lunarPhase,
                isFullMoon,
                isNewMoon,
                moonPhase,
            };
        };

        for (let i = startingDayOfWeek - 1; i >= 0; i--) {
            days.push(buildCell(new Date(year, month - 1, previousMonthLastDay - i), false));
        }
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(buildCell(new Date(year, month, i), true));
        }
        const remainingCells = 42 - days.length;
        for (let i = 1; i <= remainingCells; i++) {
            days.push(buildCell(new Date(year, month + 1, i), false));
        }

        return days;
    }, [currentDate, holidaysMap, getLunarInfo, todayKey]);

    const nextMonth = useCallback(() => {
        startTransition(() => {
            const next = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
            setCurrentDate(next);
            updateUrlParams(next, null, locale);
        });
    }, [currentDate, locale, updateUrlParams]);

    const prevMonth = useCallback(() => {
        startTransition(() => {
            const prev = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
            setCurrentDate(prev);
            updateUrlParams(prev, null, locale);
        });
    }, [currentDate, locale, updateUrlParams]);

    const jumpToToday = useCallback(() => {
        startTransition(() => {
            const now = new Date();
            setCurrentDate(now);
            updateUrlParams(now, null, locale);
        });
    }, [locale, updateUrlParams]);

    const handleLocaleChange = (newLocale: string | null) => {
        const value = newLocale || 'km-KH';
        startTransition(() => {
            setLocale(value);
            updateUrlParams(currentDate, null, value);
        });
    };

    // Allocate Intl formatters once per locale change (not per cell / per card).
    const intlFormatters = useMemo(() => ({
        monthLong: new Intl.DateTimeFormat(locale, { month: 'long' }),
        weekdayShort: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
        weekdayLong: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
        fullDate: new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    }), [locale]);

    const monthNames = useMemo(() => {
        return Array.from({ length: 12 }).map((_, i) => intlFormatters.monthLong.format(new Date(2000, i, 1)));
    }, [intlFormatters]);

    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => intlFormatters.weekdayShort.format(new Date(2000, 0, 2 + i)));
    }, [intlFormatters]);

    // The zodiac follows today while viewing the current month, otherwise the middle of the month
    const focusDate = useMemo(() => {
        const today = new Date();
        if (today.getFullYear() === currentYear && today.getMonth() === currentMonth) return today;
        return new Date(currentYear, currentMonth, 15, 12);
    }, [currentYear, currentMonth]);

    const currentMonthLunarLabel = useMemo(() => {
        try {
            const zodiac = getZodiacInfo(focusDate);
            return `ខែ${zodiac.monthKhmer} · ឆ្នាំ${zodiac.animal.khmer} ${zodiac.era} · ព.ស. ${zodiac.buddhistEra}`;
        } catch {
            return "Lunar Calendar";
        }
    }, [focusDate]);

    if (!mounted) return null;

    return (
        <div className="w-full flex flex-col lg:flex-row gap-3 sm:gap-4 lg:h-full lg:min-h-0">
            {/* Calendar: fills the space left of the zodiac sidebar; on large screens the six week rows stretch to the viewport */}
            {/* No backdrop-filter here: it would stop the glass tiles from seeing the stars behind */}
            <div className="relative flex-1 min-w-0 flex flex-col lg:min-h-0 rounded-2xl sm:rounded-3xl border border-white/10 bg-linear-to-b from-neutral-950/50 via-neutral-950/20 to-neutral-950/35 p-2.5 sm:p-4 lg:p-5 shadow-xl overflow-hidden">
                {/* Faint orbit lines and a rim glow, like the edge of a planet */}
                <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full border border-teal-300/10 pointer-events-none" aria-hidden="true" />
                <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full border border-dashed border-teal-300/10 pointer-events-none" aria-hidden="true" />
                {/* Nebula behind the grid, for the glass tiles to bend: violet and royal blue around a rose and gold core */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
                    <div className="nebula-blob left-[2%] top-[22%] h-[50%] w-[42%] bg-teal-600/30" />
                    <div className="nebula-blob right-[0%] top-[12%] h-[45%] w-[38%] bg-sky-600/25" />
                    <div className="nebula-blob left-[32%] top-[42%] h-[38%] w-[32%] bg-rose-600/20" />
                    <div className="nebula-blob left-[44%] top-[52%] h-[20%] w-[16%] bg-amber-400/14" />
                    <div className="nebula-blob right-[14%] bottom-[-6%] h-[34%] w-[38%] bg-teal-700/40" />
                    <div className="nebula-blob left-[-6%] bottom-[-8%] h-[30%] w-[30%] bg-sky-800/30" />
                </div>

                {/* Toolbar: month title, holidays, language and navigation in one row */}
                <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-3 pb-3 sm:pb-4 mb-2 sm:mb-3 border-b border-white/10">
                    <div className="flex items-center gap-3 min-w-0 mr-auto">
                        <div className="p-2 sm:p-2.5 bg-teal-500/15 rounded-xl sm:rounded-2xl border border-teal-400/20 shrink-0">
                            <MoonStar className="w-5 h-5 sm:w-6 sm:h-6 text-teal-300" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight truncate">
                                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                            </h2>
                            <p className="text-xs sm:text-sm font-medium text-teal-300 font-kantumruy truncate">
                                {currentMonthLunarLabel}
                            </p>
                        </div>
                    </div>

                    {currentMonthHolidays.length > 0 ? (
                        <Link
                            href={`/holidays?year=${currentYear}&month=${currentMonth + 1}`}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-400/25 hover:bg-rose-500/20 transition-colors"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                            {currentMonthHolidays.length} public holiday{currentMonthHolidays.length > 1 ? 's' : ''}
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    ) : (
                        <Link
                            href="/holidays"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-neutral-400 border border-white/10 hover:text-teal-300 hover:border-teal-400/30 transition-colors"
                        >
                            No public holidays
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    )}

                    <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="w-1/2 sm:w-36">
                            <Select value={locale} onValueChange={handleLocaleChange}>
                                <SelectTrigger className="w-full bg-white/5 border border-white/10 text-white rounded-xl backdrop-blur-md focus:ring-teal-500 focus:border-teal-500 font-medium text-xs sm:text-sm h-9 sm:h-10">
                                    <div className="flex items-center gap-1.5 truncate">
                                        <Globe className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                                        <SelectValue placeholder="Language" />
                                    </div>
                                </SelectTrigger>
                                <SelectContent className="z-150">
                                    <SelectItem value="km-KH">Khmer (km-KH)</SelectItem>
                                    <SelectItem value="en-US">English (en-US)</SelectItem>
                                    <SelectItem value="fr-FR">French (fr-FR)</SelectItem>
                                    <SelectItem value="zh-CN">Chinese (zh-CN)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-center gap-0.5 sm:gap-1 bg-white/5 p-1 rounded-xl sm:rounded-2xl border border-white/5 backdrop-blur-md shrink-0">
                            <button
                                type="button"
                                onClick={prevMonth}
                                aria-label="Previous Month"
                                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-white/10 text-neutral-300 transition-all cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                            <button
                                type="button"
                                onClick={jumpToToday}
                                className="px-2.5 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-bold rounded-lg sm:rounded-xl hover:bg-white/10 text-neutral-200 transition-all cursor-pointer"
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                onClick={nextMonth}
                                aria-label="Next Month"
                                className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-white/10 text-neutral-300 transition-all cursor-pointer"
                            >
                                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Weekdays */}
                <div className="liquid-glass liquid-glass-quiet relative z-10 grid grid-cols-7 mb-1.5 sm:mb-2 rounded-xl sm:rounded-2xl py-0.5">
                    {weekDays.map((day, idx) => (
                        <div
                            key={day}
                            className={cn(
                                "text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider py-1 truncate",
                                idx === 0
                                    ? "text-rose-400 font-extrabold"
                                    : idx === 6
                                        ? "text-amber-400 font-extrabold"
                                        : "text-neutral-500"
                            )}
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* Six week rows; on large screens they share the remaining height */}
                <div className="relative z-10 lg:flex-1 lg:min-h-0" onPointerMove={trackGlassPointer}>
                    {isPending ? (
                        <CalendarGridSkeleton />
                    ) : (
                        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 md:gap-2 lg:grid-rows-6 lg:h-full animate-in fade-in duration-150">
                            {calendarData.map(cell => (
                                <DayCell key={cell.dateKey} cell={cell} />
                            ))}
                        </div>
                    )}
                </div>

                <a
                    href={`https://nagerholidays.com/api/v4/Holidays/KH/${currentYear}`}
                    target="_blank"
                    rel="noreferrer"
                    className="relative z-10 mt-2 self-end text-[11px] text-neutral-500 hover:text-teal-300 transition-colors flex items-center gap-0.5"
                    title="Official Nager.Date Public Holiday API"
                >
                    Holidays: Nager.Date API
                    <ArrowUpRight className="w-3 h-3 opacity-60" />
                </a>
            </div>

            {/* Zodiac sidebar; scrolls on its own when taller than the viewport */}
            <div className="w-full lg:w-85 xl:w-90 shrink-0 lg:h-full lg:overflow-y-auto lg:pr-1 [scrollbar-width:thin]">
                <ZodiacPanel focusDate={focusDate} />
            </div>
        </div>
    );
}

export default LunarCalendarWidget;
