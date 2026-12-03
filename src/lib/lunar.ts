import { FormatDateTime } from '@pphatdev/format-datetime';

export interface KhmerLunarDay {
    /** Day within the waxing or waning half, 1..15 */
    dayNum: number;
    /** true for កើត (waxing), false for រោច (waning) */
    isWaxing: boolean;
}

const KHMER_DIGITS: Record<string, string> = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
};

/**
 * Parses a Khmer lunar day string such as "១៥កើត" or "8រោច" (digits in Khmer or Arabic).
 * Returns null when the string has no day number in 1..15 or no កើត/រោច marker.
 */
export function parseKhmerLunarDay(dayStr: string): KhmerLunarDay | null {
    const arabicized = dayStr.split('').map(c => KHMER_DIGITS[c] ?? c).join('');
    const match = arabicized.match(/\d+/);
    if (!match) return null;
    const dayNum = parseInt(match[0], 10);
    if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 15) return null;
    const isWaxing = dayStr.includes('កើត');
    if (!isWaxing && !dayStr.includes('រោច')) return null;
    return { dayNum, isWaxing };
}

/**
 * Khmer lunar day of a Gregorian date, or null if it cannot be computed.
 */
export function getKhmerLunarDay(date: Date): KhmerLunarDay | null {
    try {
        return parseKhmerLunarDay(new FormatDateTime(date, 'ldlN', 'km-KH').formatDate());
    } catch {
        return null;
    }
}

/** Buddhist holy days (ថ្ងៃសីល), four per lunar month. */
export type HolyDayKind = 'waxing-quarter' | 'full-moon' | 'waning-quarter' | 'new-moon';

/**
 * Classifies a lunar day as a Buddhist holy day.
 * ៨កើត, ១៥កើត and ៨រោច always are. The new moon (ដាច់ខែ) is the last day of the month:
 * ១៥រោច in a 30-day month, or ១៤រោច in a 29-day month (when the next day is ១កើត).
 *
 * @param next the following day's lunar day, needed to decide whether ១៤រោច ends the month
 */
export function classifyHolyDay(day: KhmerLunarDay | null, next: KhmerLunarDay | null): HolyDayKind | null {
    if (!day) return null;
    const { dayNum, isWaxing } = day;
    if (isWaxing) {
        if (dayNum === 8) return 'waxing-quarter';
        if (dayNum === 15) return 'full-moon';
        return null;
    }
    if (dayNum === 8) return 'waning-quarter';
    if (dayNum === 15) return 'new-moon';
    if (dayNum === 14 && next?.isWaxing && next.dayNum === 1) return 'new-moon';
    return null;
}

/**
 * Buddhist holy day for a Gregorian date, or null when it is not one.
 */
export function getHolyDay(date: Date): HolyDayKind | null {
    const day = getKhmerLunarDay(date);
    if (!day || day.isWaxing || day.dayNum !== 14) {
        return classifyHolyDay(day, null);
    }
    const nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    return classifyHolyDay(day, getKhmerLunarDay(nextDate));
}

/**
 * Discrete phase name from a Khmer lunar day (independent of astronomical illumination).
 */
export function khmerPhaseNameFor(dayNum: number, isWaxing: boolean): string {
    if (isWaxing) {
        if (dayNum >= 15) return 'Full Moon';
        if (dayNum === 8) return 'First Quarter';
        if (dayNum < 8) return 'Waxing Crescent';
        return 'Waxing Gibbous';
    }
    if (dayNum >= 14) return 'New Moon';
    if (dayNum === 8) return 'Last Quarter';
    if (dayNum < 8) return 'Waning Gibbous';
    return 'Waning Crescent';
}

/**
 * Maps a Khmer lunar day to a normalized phase 0..1 (0 = new, 0.5 = full, 1 = new).
 * Waxing 1..15 maps to 1/30..15/30, waning 1..15 to 16/30..30/30.
 */
export function khmerLunarPhaseValue(dayNum: number, isWaxing: boolean): number {
    return isWaxing ? dayNum / 30 : 0.5 + dayNum / 30;
}
