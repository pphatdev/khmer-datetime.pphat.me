'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Fades and lifts its content into view the first time it scrolls into the viewport.
 * Content already on screen at load, and everything under reduced motion, is never hidden.
 * The state lives in a data attribute (styled in globals.css), so React does not re-render.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (element.getBoundingClientRect().top < window.innerHeight) return;

        element.dataset.reveal = 'hidden';
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                element.dataset.reveal = 'shown';
                observer.disconnect();
            },
            { rootMargin: '0px 0px -12% 0px' },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={ref} className={className ?? 'w-full'}>
            {children}
        </div>
    );
}
