import type { HolyDayKind } from '@/lib/lunar';

export const HOLY_DAY_LABELS: Record<HolyDayKind, { khmer: string; english: string }> = {
    'waxing-quarter': { khmer: 'ថ្ងៃសីល ៨កើត', english: 'Waxing quarter' },
    'full-moon': { khmer: 'ថ្ងៃសីល ពេញបូណ៌មី', english: 'Full moon' },
    'waning-quarter': { khmer: 'ថ្ងៃសីល ៨រោច', english: 'Waning quarter' },
    'new-moon': { khmer: 'ថ្ងៃសីល ដាច់ខែ', english: 'New moon' },
};

/** "Today", "Tomorrow" or "In N days" */
export function relativeDays(days: number): string {
    if (days <= 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `In ${days} days`;
}
