/**
 * Parsing for calendar URLs: /calendar/YYYY[/MM[/DD]] paths and the legacy
 * ?date=YYYY-MM-DD / ?year=YYYY&month=MM query parameters.
 */

export interface CalendarSlug {
    year: number;
    month?: number; // 1-12
    day?: number;   // 1-31, valid for the month
}

interface QueryParams {
    get(name: string): string | null;
}

function toInt(value: string | undefined): number {
    return value !== undefined && /^\d+$/.test(value) ? parseInt(value, 10) : NaN;
}

function daysInMonth(year: number, month: number): number {
    return new Date(year, month, 0).getDate();
}

/**
 * Strictly parses route segments [YYYY, MM?, DD?]. Returns null when any segment is invalid,
 * including days that do not exist in the month (e.g. 2026/02/30).
 */
export function parseCalendarSlug(slug: string[]): CalendarSlug | null {
    if (slug.length < 1 || slug.length > 3) return null;
    const [year, month, day] = slug.map(toInt);
    if (!Number.isInteger(year)) return null;
    if (slug.length === 1) return { year };
    if (!Number.isInteger(month) || month < 1 || month > 12) return null;
    if (slug.length === 2) return { year, month };
    if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return null;
    return { year, month, day };
}

/**
 * Route segments after /calendar in a pathname, or null when it is not a calendar path.
 */
export function calendarSegmentsFromPathname(pathname: string): string[] | null {
    const parts = pathname.replace(/^\/+|\/+$/g, '').split('/');
    if (parts[0] !== 'calendar') return null;
    return parts.slice(1);
}

/**
 * Date shown by a /calendar/YYYY[/MM[/DD]] path: the given day, or the first of the month.
 * A year-only path uses `fallbackMonth` (0-11); without it, year-only paths return null.
 */
export function dateFromCalendarPath(pathname: string, fallbackMonth?: number): Date | null {
    const segments = calendarSegmentsFromPathname(pathname);
    if (!segments || segments.length === 0) return null;
    const slug = parseCalendarSlug(segments);
    if (!slug) return null;
    if (slug.month === undefined) {
        return fallbackMonth === undefined ? null : new Date(slug.year, fallbackMonth, 1);
    }
    return new Date(slug.year, slug.month - 1, slug.day ?? 1);
}

/**
 * Reads legacy ?date= or ?year=&month= parameters (month may be "MM" or "YYYY-MM").
 * Missing year or month come from `base`. `selected` is set only for a full ?date=.
 */
export function parseLegacyCalendarQuery(
    params: QueryParams,
    base: Date,
): { date: Date; selected: Date | null } | null {
    const dateParam = params.get('date');
    if (dateParam) {
        const [y, m, d] = dateParam.split('-').map(Number);
        if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12) {
            return null;
        }
        const date = new Date(y, m - 1, d);
        return { date, selected: date };
    }

    const yearParam = params.get('year');
    const monthParam = params.get('month');
    if (!yearParam && !monthParam) return null;

    const year = yearParam ? toInt(yearParam) : base.getFullYear();
    const month = monthParam
        ? toInt(monthParam.includes('-') ? monthParam.split('-')[1] : monthParam) - 1
        : base.getMonth();
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) return null;
    return { date: new Date(year, month, 1), selected: null };
}

/**
 * Date the calendar should open on: the route path first, then legacy query parameters, then `now`.
 */
export function resolveCalendarDate(pathname: string, params: QueryParams, now: Date): Date {
    return (
        dateFromCalendarPath(pathname, now.getMonth()) ??
        parseLegacyCalendarQuery(params, now)?.date ??
        now
    );
}
