export const CAMBODIA_TIME_ZONE = 'Asia/Phnom_Penh';

const partsFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: CAMBODIA_TIME_ZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
});

/**
 * Wall-clock time in Cambodia (UTC+7, no daylight saving) as a Date whose local fields
 * (getFullYear, getHours, ...) read as Phnom Penh time, whatever the visitor's time zone.
 * @pphatdev/format-datetime reads local fields, so pass it this value to format Cambodian time.
 */
export function cambodiaWallClock(instant: Date): Date {
    const parts: Record<string, number> = {};
    for (const part of partsFormatter.formatToParts(instant)) {
        if (part.type !== 'literal') parts[part.type] = Number(part.value);
    }
    return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}
