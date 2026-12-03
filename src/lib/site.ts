export const SITE_URL = 'https://khmer-datetime.pphat.me';

/**
 * Years that are pre-rendered at build time (calendar pages and holiday JSON).
 * The static export only contains these years, so the site must be rebuilt to move the range.
 */
export function getCalendarYears(now: Date = new Date()): number[] {
    const year = now.getFullYear();
    return [year - 2, year - 1, year, year + 1, year + 2];
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Canonical calendar path with zero-padded month and day: /calendar/YYYY[/MM[/DD]]
 */
export function calendarPath(year: number, month?: number, day?: number): string {
    let path = `/calendar/${year}`;
    if (month !== undefined) path += `/${pad2(month)}`;
    if (month !== undefined && day !== undefined) path += `/${pad2(day)}`;
    return path;
}
