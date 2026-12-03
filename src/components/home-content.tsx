'use client';

import { useEffect, useState } from 'react';
import { useNow } from '@/lib/hooks';
import { cambodiaWallClock } from '@/lib/cambodia-time';
import { fetchCambodiaHolidays, type PublicHoliday } from '@/lib/holidays';
import Footer from "@/components/sections/footer";
import Header from "@/components/sections/header";
import { TodaySection } from "@/components/home/today-section";
import { SpaceBackground } from "@/components/home/space-background";
import { UpcomingSection } from "@/components/home/upcoming-section";
import { DeveloperSection } from "@/components/home/developer-section";
import { PlaygroundSection } from "@/components/sections/playground-section";
import { FaqSection } from "@/components/sections/faq-section";

const NO_HOLIDAYS: PublicHoliday[] = [];

export default function HomeContent() {
    const now = useNow();
    const mounted = now !== null;
    const year = now ? cambodiaWallClock(now).getFullYear() : null;

    // This year's and next year's holidays, so "coming up" still works in December.
    const [holidays, setHolidays] = useState<{ year: number; list: PublicHoliday[] } | null>(null);
    useEffect(() => {
        if (year === null) return;
        let active = true;
        Promise.all([fetchCambodiaHolidays(year), fetchCambodiaHolidays(year + 1)])
            .then(([current, next]) => {
                if (active) setHolidays({ year, list: [...current, ...next] });
            })
            .catch(() => {
                if (active) setHolidays({ year, list: [] });
            });
        return () => {
            active = false;
        };
    }, [year]);
    const holidayList = holidays?.list ?? NO_HOLIDAYS;

    return (
        <div className="min-h-screen font-sans w-full selection:bg-teal-500/30 relative">
            {/* Background Elements */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                <SpaceBackground />

                {/* Soft brand glows further down the page */}
                <div className="absolute top-[30%] left-[-10%] w-150 h-150 opacity-10 dark:opacity-20 blur-[150px] bg-teal-500 rounded-full mix-blend-multiply dark:mix-blend-screen" />
                <div className="absolute top-[60%] right-[-10%] w-150 h-150 opacity-10 dark:opacity-20 blur-[150px] bg-sky-500 rounded-full mix-blend-multiply dark:mix-blend-screen" />
            </div>

            <Header />

            <main className="relative z-10 flex flex-col items-center pt-20 sm:pt-28 pb-24 px-4 sm:px-8 w-full max-w-6xl mx-auto gap-20 sm:gap-28">
                <TodaySection now={now} holidays={holidayList} />
                <UpcomingSection now={now} holidays={holidayList} holidaysLoaded={holidays !== null} />
                <DeveloperSection />
                <PlaygroundSection mounted={mounted} now={now} />
                <FaqSection />
            </main>

            <Footer />
        </div>
    );
}
