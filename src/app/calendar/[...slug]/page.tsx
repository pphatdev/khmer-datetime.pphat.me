import type { Metadata } from 'next';
import { CalendarView } from '@/components/calendar-view';
import { DateDetailView } from '@/components/date-detail-view';
import { fetchCambodiaHolidays, KHMER_HOLIDAY_NAMES } from '@/lib/holidays';
import { calendarPath, getCalendarYears } from '@/lib/site';

/**
 * Parses /calendar/YYYY[/MM[/DD]] slugs. Returns null for anything that is not a valid date.
 */
function parseSlug(slug: string[]): { year: number; month?: number; day?: number } | null {
    const [y, m, d] = slug.map(part => Number(part));
    if (!Number.isInteger(y)) return null;
    if (slug.length === 1) return { year: y };
    if (!Number.isInteger(m) || m < 1 || m > 12) return null;
    if (slug.length === 2) return { year: y, month: m };
    const daysInMonth = new Date(y, m, 0).getDate();
    if (slug.length === 3 && Number.isInteger(d) && d >= 1 && d <= daysInMonth) {
        return { year: y, month: m, day: d };
    }
    return null;
}

async function findHoliday(year: number, month: number, day: number) {
    const key = calendarPath(year, month, day).slice('/calendar/'.length).replace(/\//g, '-');
    const holidays = await fetchCambodiaHolidays(year);
    return { holidays, holiday: holidays.find(h => h.date === key) };
}

export async function generateStaticParams() {
    const targetYears = getCalendarYears();
    const paramsList: { slug: string[] }[] = [];

    for (const year of targetYears) {
        const yStr = String(year);
        // /calendar/YYYY
        paramsList.push({ slug: [yStr] });

        // /calendar/YYYY/MM and /calendar/YYYY/M
        for (let m = 1; m <= 12; m++) {
            const mPad = String(m).padStart(2, '0');
            const mRaw = String(m);
            paramsList.push({ slug: [yStr, mPad] });
            if (mPad !== mRaw) {
                paramsList.push({ slug: [yStr, mRaw] });
            }
        }

        // Specific Public Holiday dates: /calendar/YYYY/MM/DD and unpadded variants
        try {
            const holidays = await fetchCambodiaHolidays(year);
            for (const h of holidays) {
                if (h.date) {
                    const [y, m, d] = h.date.split('-');
                    if (y && m && d) {
                        const mNum = parseInt(m, 10);
                        const dNum = parseInt(d, 10);
                        paramsList.push({ slug: [y, m, d] });
                        paramsList.push({ slug: [y, String(mNum), String(dNum)] });
                        paramsList.push({ slug: [y, m, String(dNum)] });
                        paramsList.push({ slug: [y, String(mNum), d] });
                    }
                }
            }
        } catch {
            // Ignore fetch errors during static params generation
        }
    }

    // Pre-render every day (/calendar/YYYY/MM/DD) in the target years. The site is a
    // static export, so any day page not generated here does not exist in production.
    for (const year of targetYears) {
        const yStr = String(year);
        for (let m = 1; m <= 12; m++) {
            const mPad = String(m).padStart(2, '0');
            const daysInMonth = new Date(year, m, 0).getDate();
            for (let d = 1; d <= daysInMonth; d++) {
                paramsList.push({ slug: [yStr, mPad, String(d).padStart(2, '0')] });
            }
        }
    }

    // Deduplicate
    const seen = new Set<string>();
    return paramsList.filter(p => {
        const key = p.slug.join('/');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const parsed = parseSlug(slug);
    const year = slug[0];
    const month = slug[1];
    const day = slug[2];
    const canonical = parsed ? calendarPath(parsed.year, parsed.month, parsed.day) : `/calendar/${slug.join('/')}`;

    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    let dynamicTitle = `Khmer Lunar Calendar ${year || ''} | ប្រតិទិនចន្ទគតិខ្មែរ`;
    let dynamicDesc = `Explore the Khmer lunar calendar for ${year || ''}. Check Buddhist Era, moon phases, and Cambodian holidays.`;

    if (year && month && day) {
        const mIdx = parseInt(month, 10) - 1;
        const mName = monthNames[mIdx] || month;
        dynamicTitle = `Khmer Lunar Date: ${mName} ${parseInt(day, 10)}, ${year} | ប្រតិទិនចន្ទគតិខ្មែរ`;
        dynamicDesc = `Exact Khmer lunar date details for ${mName} ${day}, ${year}. Check waxing and waning moon phase, Buddhist Era, and Cambodian holidays.`;
        if (parsed?.day !== undefined) {
            const { holiday } = await findHoliday(parsed.year, parsed.month!, parsed.day);
            if (holiday) {
                const khmerName = KHMER_HOLIDAY_NAMES[holiday.name];
                dynamicTitle = `${holiday.name}: ${mName} ${parsed.day}, ${year} Khmer Lunar Date${khmerName ? ` | ${khmerName}` : ''}`;
                dynamicDesc = `${holiday.name}${khmerName ? ` (${khmerName})` : ''} is a Cambodian public holiday on ${mName} ${parsed.day}, ${year}. See the Khmer lunar date, moon phase, and Buddhist Era.`;
            }
        }
    } else if (year && month) {
        const mIdx = parseInt(month, 10) - 1;
        const mName = monthNames[mIdx] || month;
        dynamicTitle = `Khmer Lunar Calendar ${mName} ${year} | ប្រតិទិនចន្ទគតិខ្មែរ`;
        dynamicDesc = `Monthly Khmer lunar calendar for ${mName} ${year}. View Buddhist holy days (ថ្ងៃសីល), moon phases, and Cambodian public holidays.`;
    }

    return {
        title: dynamicTitle,
        description: dynamicDesc,
        alternates: {
            canonical,
        },
        openGraph: {
            title: dynamicTitle,
            description: dynamicDesc,
            url: canonical,
            images: [
                {
                    url: "/thumbnail/calendar.webp",
                    width: 1200,
                    height: 630,
                    alt: dynamicTitle,
                }
            ]
        },
        twitter: {
            card: "summary_large_image",
            title: dynamicTitle,
            description: dynamicDesc,
            images: ["/thumbnail/calendar.webp"]
        }
    };
}

export default async function CalendarSlugPage({
    params,
}: {
    params: Promise<{ slug: string[] }>;
}) {
    const { slug } = await params;
    const parsed = parseSlug(slug);
    if (parsed?.month !== undefined && parsed.day !== undefined) {
        // Holidays are resolved at build time so the static HTML already contains them.
        // Only this date's entry is passed to keep the page payload small. If the build-time
        // fetch failed (empty list), pass nothing so the client fetches the data itself.
        const { holidays, holiday } = await findHoliday(parsed.year, parsed.month, parsed.day);
        const initialHolidays = holidays.length > 0 ? (holiday ? [holiday] : []) : undefined;
        return <DateDetailView year={parsed.year} month={parsed.month} day={parsed.day} initialHolidays={initialHolidays} />;
    }
    return <CalendarView slug={slug} />;
}
