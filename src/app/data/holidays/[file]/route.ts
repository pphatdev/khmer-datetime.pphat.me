import { fetchCambodiaHolidays } from '@/lib/holidays';
import { getCalendarYears } from '@/lib/site';

// Emits /data/holidays/YYYY.json at build time so the browser reads holidays
// from this site instead of calling the third-party holiday APIs.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
    return getCalendarYears().map(year => ({ file: `${year}.json` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
    const { file } = await params;
    const year = parseInt(file, 10);
    const holidays = await fetchCambodiaHolidays(year);
    if (holidays.length === 0) {
        // The browser falls back to the live APIs when this file is empty.
        console.warn(`No holiday data available for ${year} at build time`);
    }
    return Response.json(holidays);
}
