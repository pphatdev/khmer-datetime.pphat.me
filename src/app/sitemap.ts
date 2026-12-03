import type { MetadataRoute } from 'next';
import { fetchCambodiaHolidays } from '@/lib/holidays';
import { SITE_URL, calendarPath, getCalendarYears } from '@/lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = SITE_URL;
    const now = new Date();
    const currentYear = now.getFullYear();

    const entries: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/calendar`,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/holidays`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/llms.txt`,
            lastModified: now,
            changeFrequency: 'monthly',
            priority: 0.5,
        },
    ];

    // Calendar month pages for the pre-rendered years. /holidays?year=… filters are not listed:
    // the static export serves the same HTML for every query string.
    for (const year of getCalendarYears(now)) {
        for (let month = 1; month <= 12; month++) {
            entries.push({
                url: `${baseUrl}${calendarPath(year, month)}`,
                lastModified: now,
                changeFrequency: 'weekly',
                priority: year === currentYear ? 0.8 : 0.6,
            });
        }

        // Specific Public Holiday date entries (/calendar/YYYY/MM/DD)
        try {
            const holidays = await fetchCambodiaHolidays(year);
            for (const h of holidays) {
                if (h.date) {
                    entries.push({
                        url: `${baseUrl}/calendar/${h.date.replace(/-/g, '/')}`, // h.date is zero-padded YYYY-MM-DD
                        lastModified: now,
                        changeFrequency: 'monthly',
                        priority: year === currentYear ? 0.85 : 0.65,
                    });
                }
            }
        } catch {
            // Ignore fetch errors gracefully during sitemap generation
        }
    }

    // Deduplicate URLs
    const seen = new Set<string>();
    return entries.filter(item => {
        if (seen.has(item.url)) return false;
        seen.add(item.url);
        return true;
    });
}
