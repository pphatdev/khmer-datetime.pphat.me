import { describe, expect, it } from 'vitest';
import {
    classifyHolyDay,
    getHolyDay,
    getKhmerLunarDay,
    khmerLunarPhaseValue,
    khmerPhaseNameFor,
    parseKhmerLunarDay,
} from '@/lib/lunar';

describe('parseKhmerLunarDay', () => {
    it('parses Khmer and Arabic digits', () => {
        expect(parseKhmerLunarDay('១៥កើត')).toEqual({ dayNum: 15, isWaxing: true });
        expect(parseKhmerLunarDay('8រោច')).toEqual({ dayNum: 8, isWaxing: false });
    });

    it('rejects strings without a valid day or phase marker', () => {
        expect(parseKhmerLunarDay('—')).toBeNull();
        expect(parseKhmerLunarDay('១៦កើត')).toBeNull();
        expect(parseKhmerLunarDay('៥')).toBeNull();
    });
});

describe('classifyHolyDay', () => {
    const waxing = (dayNum: number) => ({ dayNum, isWaxing: true });
    const waning = (dayNum: number) => ({ dayNum, isWaxing: false });

    it('marks the quarter and full moon days', () => {
        expect(classifyHolyDay(waxing(8), null)).toBe('waxing-quarter');
        expect(classifyHolyDay(waxing(15), null)).toBe('full-moon');
        expect(classifyHolyDay(waning(8), null)).toBe('waning-quarter');
        expect(classifyHolyDay(waning(15), null)).toBe('new-moon');
    });

    it('treats ១៤រោច as the new moon only when the month has 29 days', () => {
        expect(classifyHolyDay(waning(14), waxing(1))).toBe('new-moon');
        expect(classifyHolyDay(waning(14), waning(15))).toBeNull();
        expect(classifyHolyDay(waning(14), null)).toBeNull();
    });

    it('does not mark ordinary days, including ១កើត', () => {
        expect(classifyHolyDay(waxing(1), null)).toBeNull();
        expect(classifyHolyDay(waxing(14), null)).toBeNull();
        expect(classifyHolyDay(null, null)).toBeNull();
    });
});

describe('getHolyDay with real dates', () => {
    it('reads the lunar day from the formatter', () => {
        expect(getKhmerLunarDay(new Date(2026, 11, 24))).toEqual({ dayNum: 15, isWaxing: true });
    });

    it('detects holy days in 2026', () => {
        expect(getHolyDay(new Date(2026, 11, 24))).toBe('full-moon'); // ១៥កើត
        expect(getHolyDay(new Date(2026, 11, 2))).toBe('waning-quarter'); // ៨រោច
        expect(getHolyDay(new Date(2026, 11, 9))).toBe('new-moon'); // ១៥រោច
        expect(getHolyDay(new Date(2026, 11, 10))).toBeNull(); // ១កើត
    });

    it('handles ១៤រោច in 29- and 30-day months', () => {
        expect(getHolyDay(new Date(2026, 1, 16))).toBe('new-moon'); // next day is ១កើត
        expect(getHolyDay(new Date(2026, 0, 17))).toBeNull(); // next day is ១៥រោច
    });
});

describe('moon phase helpers', () => {
    it('names phases', () => {
        expect(khmerPhaseNameFor(15, true)).toBe('Full Moon');
        expect(khmerPhaseNameFor(8, true)).toBe('First Quarter');
        expect(khmerPhaseNameFor(8, false)).toBe('Last Quarter');
        expect(khmerPhaseNameFor(14, false)).toBe('New Moon');
    });

    it('maps lunar days onto 0..1', () => {
        expect(khmerLunarPhaseValue(15, true)).toBe(0.5);
        expect(khmerLunarPhaseValue(15, false)).toBe(1);
    });
});
