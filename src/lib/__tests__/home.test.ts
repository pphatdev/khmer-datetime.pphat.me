import { describe, expect, it } from 'vitest';
import { cambodiaWallClock } from '@/lib/cambodia-time';
import { daysUntil, findNextHolyDay, upcomingHolidayPeriods } from '@/lib/upcoming';
import type { PublicHoliday } from '@/lib/holidays';

const holiday = (date: string, name: string): PublicHoliday => ({
    date,
    name,
    countryCode: 'KH',
    nationalHoliday: true,
    subdivisionCodes: null,
    holidayTypes: ['Public'],
});

describe('cambodiaWallClock', () => {
    it('converts an instant to Phnom Penh time (UTC+7)', () => {
        const wall = cambodiaWallClock(new Date(Date.UTC(2026, 11, 2, 20, 30, 15)));
        expect([wall.getFullYear(), wall.getMonth() + 1, wall.getDate()]).toEqual([2026, 12, 3]);
        expect([wall.getHours(), wall.getMinutes(), wall.getSeconds()]).toEqual([3, 30, 15]);
    });
});

describe('daysUntil', () => {
    it('counts calendar days and ignores the time of day', () => {
        expect(daysUntil(new Date(2026, 11, 3, 23, 0), new Date(2026, 11, 4, 1, 0))).toBe(1);
        expect(daysUntil(new Date(2026, 11, 31), new Date(2027, 0, 1))).toBe(1);
        expect(daysUntil(new Date(2026, 11, 3), new Date(2026, 11, 3, 12))).toBe(0);
    });
});

describe('findNextHolyDay', () => {
    it('returns today when today is a holy day', () => {
        const result = findNextHolyDay(new Date(2026, 11, 24));
        expect(result?.kind).toBe('full-moon');
        expect(result?.date.getDate()).toBe(24);
    });

    it('finds the next one ahead', () => {
        // 2026-12-03 is ៩រោច; the next holy day is the new moon on 2026-12-09 (១៥រោច)
        const result = findNextHolyDay(new Date(2026, 11, 3));
        expect(result?.kind).toBe('new-moon');
        expect(result?.date.getDate()).toBe(9);
    });
});

describe('upcomingHolidayPeriods', () => {
    const holidays = [
        holiday('2026-04-16', 'Khmer New Year'),
        holiday('2026-04-14', 'Khmer New Year'),
        holiday('2026-04-15', 'Khmer New Year'),
        holiday('2026-05-01', 'Labour Day'),
        holiday('2026-01-07', 'Victory over Genocide Day'),
    ];

    it('merges consecutive days and skips past holidays', () => {
        expect(upcomingHolidayPeriods(holidays, new Date(2026, 1, 1), 5)).toEqual([
            { name: 'Khmer New Year', start: '2026-04-14', end: '2026-04-16', days: 3 },
            { name: 'Labour Day', start: '2026-05-01', end: '2026-05-01', days: 1 },
        ]);
    });

    it('keeps a period that is in progress', () => {
        const result = upcomingHolidayPeriods(holidays, new Date(2026, 3, 15), 1);
        expect(result[0]).toMatchObject({ name: 'Khmer New Year', end: '2026-04-16' });
    });
});
