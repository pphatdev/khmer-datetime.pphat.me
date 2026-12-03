import { describe, expect, it } from 'vitest';
import {
    dateFromCalendarPath,
    parseCalendarSlug,
    parseLegacyCalendarQuery,
    resolveCalendarDate,
} from '@/lib/calendar-url';
import { calendarPath, getCalendarYears } from '@/lib/site';

const params = (query: string) => new URLSearchParams(query);
const ymd = (d: Date | null | undefined) =>
    d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : null;

describe('parseCalendarSlug', () => {
    it('parses year, month and day, padded or not', () => {
        expect(parseCalendarSlug(['2026'])).toEqual({ year: 2026 });
        expect(parseCalendarSlug(['2026', '01'])).toEqual({ year: 2026, month: 1 });
        expect(parseCalendarSlug(['2026', '1', '7'])).toEqual({ year: 2026, month: 1, day: 7 });
    });

    it('rejects invalid months, days and extra segments', () => {
        expect(parseCalendarSlug(['2026', '13'])).toBeNull();
        expect(parseCalendarSlug(['2026', '02', '30'])).toBeNull();
        expect(parseCalendarSlug(['2028', '02', '29'])).toEqual({ year: 2028, month: 2, day: 29 });
        expect(parseCalendarSlug(['2026', 'x'])).toBeNull();
        expect(parseCalendarSlug(['2026', '01', '01', 'extra'])).toBeNull();
        expect(parseCalendarSlug([])).toBeNull();
    });
});

describe('dateFromCalendarPath', () => {
    it('returns the day, or the first of the month', () => {
        expect(ymd(dateFromCalendarPath('/calendar/2026/11/24'))).toEqual([2026, 11, 24]);
        expect(ymd(dateFromCalendarPath('/calendar/2026/11/'))).toEqual([2026, 11, 1]);
    });

    it('uses the fallback month only for year-only paths', () => {
        expect(dateFromCalendarPath('/calendar/2026')).toBeNull();
        expect(ymd(dateFromCalendarPath('/calendar/2026', 4))).toEqual([2026, 5, 1]);
    });

    it('ignores non-calendar and invalid paths', () => {
        expect(dateFromCalendarPath('/')).toBeNull();
        expect(dateFromCalendarPath('/calendar')).toBeNull();
        expect(dateFromCalendarPath('/holidays/2026/01')).toBeNull();
        expect(dateFromCalendarPath('/calendar/2026/02/31')).toBeNull();
    });
});

describe('parseLegacyCalendarQuery', () => {
    const base = new Date(2026, 5, 15);

    it('reads ?date=', () => {
        const result = parseLegacyCalendarQuery(params('date=2026-11-24'), base);
        expect(ymd(result?.date)).toEqual([2026, 11, 24]);
        expect(ymd(result?.selected)).toEqual([2026, 11, 24]);
    });

    it('reads ?year= and ?month= in both month formats', () => {
        expect(ymd(parseLegacyCalendarQuery(params('year=2025&month=3'), base)?.date)).toEqual([2025, 3, 1]);
        expect(ymd(parseLegacyCalendarQuery(params('month=2025-09'), base)?.date)).toEqual([2026, 9, 1]);
        expect(ymd(parseLegacyCalendarQuery(params('year=2027'), base)?.date)).toEqual([2027, 6, 1]);
        expect(parseLegacyCalendarQuery(params('year=2027'), base)?.selected).toBeNull();
    });

    it('returns null without legacy params or with bad values', () => {
        expect(parseLegacyCalendarQuery(params('locale=en-US'), base)).toBeNull();
        expect(parseLegacyCalendarQuery(params('month=13'), base)).toBeNull();
        expect(parseLegacyCalendarQuery(params('date=nope'), base)).toBeNull();
    });
});

describe('resolveCalendarDate', () => {
    const now = new Date(2026, 11, 3);

    it('prefers the path, then legacy params, then now', () => {
        expect(ymd(resolveCalendarDate('/calendar/2025/04', params('date=2026-11-24'), now))).toEqual([2025, 4, 1]);
        expect(ymd(resolveCalendarDate('/calendar', params('date=2026-11-24'), now))).toEqual([2026, 11, 24]);
        expect(resolveCalendarDate('/calendar', params(''), now)).toBe(now);
    });
});

describe('site helpers', () => {
    it('builds zero-padded canonical paths', () => {
        expect(calendarPath(2026, 1, 7)).toBe('/calendar/2026/01/07');
        expect(calendarPath(2026, 11)).toBe('/calendar/2026/11');
        expect(calendarPath(2026)).toBe('/calendar/2026');
    });

    it('covers two years either side of the current year', () => {
        expect(getCalendarYears(new Date(2026, 0, 1))).toEqual([2024, 2025, 2026, 2027, 2028]);
    });
});
