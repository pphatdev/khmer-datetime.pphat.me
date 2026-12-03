import { formatDateKey, type PublicHoliday } from '@/lib/holidays';
import { getHolyDay, type HolyDayKind } from '@/lib/lunar';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Whole calendar days from `from` to `to` (local dates; times of day are ignored).
 */
export function daysUntil(from: Date, to: Date): number {
    const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / MS_PER_DAY);
}

/**
 * The first Buddhist holy day on or after `from`, searching at most `maxDays` days ahead.
 */
export function findNextHolyDay(from: Date, maxDays = 31): { date: Date; kind: HolyDayKind } | null {
    for (let offset = 0; offset <= maxDays; offset++) {
        const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
        const kind = getHolyDay(date);
        if (kind) return { date, kind };
    }
    return null;
}

export interface HolidayPeriod {
    name: string;
    start: string; // YYYY-MM-DD
    end: string;   // YYYY-MM-DD, equal to start for one-day holidays
    days: number;
}

/** Local Date for a YYYY-MM-DD key. */
export function keyToDate(key: string): Date {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
}

/**
 * Upcoming holidays that have not ended before `today`, with consecutive days of the same
 * holiday (e.g. the three days of Khmer New Year) merged into one period.
 */
export function upcomingHolidayPeriods(holidays: PublicHoliday[], today: Date, count: number): HolidayPeriod[] {
    const sorted = [...holidays].sort((a, b) => a.date.localeCompare(b.date));
    const periods: HolidayPeriod[] = [];
    for (const h of sorted) {
        const last = periods[periods.length - 1];
        if (last && last.name === h.name && h.date <= last.end) continue; // duplicate entry
        if (last && last.name === h.name && daysUntil(keyToDate(last.end), keyToDate(h.date)) === 1) {
            last.end = h.date;
            last.days += 1;
        } else {
            periods.push({ name: h.name, start: h.date, end: h.date, days: 1 });
        }
    }
    const todayKey = formatDateKey(today);
    return periods.filter(p => p.end >= todayKey).slice(0, count);
}

