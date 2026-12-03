'use client';

import { useEffect, useState } from 'react';
import { useNow } from '@/lib/hooks';
import { cambodiaWallClock } from '@/lib/cambodia-time';
import { fetchCambodiaHolidays, type PublicHoliday } from '@/lib/holidays';
import Footer from "@/components/sections/footer";
import Header from "@/components/sections/header";
import { TodaySection } from "@/components/home/today-section";
import { SpaceBackground } from "@/components/home/space-background";
import { Reveal } from "@/components/home/reveal";
import { ChevronDown } from "lucide-react";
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
            {/* Fixed night sky behind the whole page; layers move with scroll */}
            <SpaceBackground />

            <Header />

            <main className="relative z-10 flex flex-col items-center pt-20 sm:pt-28 pb-24 px-4 sm:px-8 w-full max-w-6xl mx-auto gap-20 sm:gap-28">
                {/* Hero fills the first screen; the cue fades out as the journey starts */}
                <div className="relative w-full min-h-[calc(100svh-8rem)] flex flex-col justify-center pb-16">
                    <TodaySection now={now} holidays={holidayList} />
                    <a
                        href="#upcoming"
                        className="scroll-fade absolute bottom-0 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-1 text-xs font-medium uppercase tracking-[0.25em] text-neutral-400 hover:text-teal-300 transition-colors"
                    >
                        Scroll to explore
                        <ChevronDown className="animate-scroll-cue w-4 h-4" />
                    </a>
                </div>
                <Reveal>
                    <UpcomingSection now={now} holidays={holidayList} holidaysLoaded={holidays !== null} />
                </Reveal>
                <Reveal>
                    <DeveloperSection />
                </Reveal>
                <Reveal>
                    <PlaygroundSection mounted={mounted} now={now} />
                </Reveal>
                <Reveal>
                    <FaqSection />
                </Reveal>
            </main>

            <div className="relative z-10">
                <Footer />
            </div>
        </div>
    );
}
