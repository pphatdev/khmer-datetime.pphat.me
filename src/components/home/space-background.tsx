'use client';

import { useEffect, useRef } from 'react';
import { createShootingStar, generateStars, shootingStarAt, starAlpha, starCount, type ShootingStar } from '@/lib/starfield';

/** Twinkling is slow, so 30 frames per second is plenty */
const FRAME_INTERVAL_MS = 33;
/** Seconds between shooting stars (randomized within this range), dark mode only */
const SHOOTING_STAR_GAP: [number, number] = [6, 14];
/** How much nearer stars lag behind scrolling, for depth */
const PARALLAX = 0.18;

function isDark(): boolean {
    return document.documentElement.classList.contains('dark');
}

function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Canvas starfield: twinkling stars, a faint Milky Way band and the odd shooting star. */
function Starfield() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;

        const reducedMotion = prefersReducedMotion();
        let width = 0;
        let height = 0;
        let stars = generateStars(0);
        let dark = isDark();
        let shooting: ShootingStar | null = null;
        let nextShooting = SHOOTING_STAR_GAP[0];
        let scrollY = window.scrollY;
        let visible = true;
        let dirty = true;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            stars = generateStars(starCount(width, height));
            dirty = true;
        };

        const draw = (time: number) => {
            context.clearRect(0, 0, width, height);
            for (const star of stars) {
                const alpha = (reducedMotion ? star.alpha : starAlpha(star, time)) * (dark ? 1 : 0.45);
                const [r, g, b] = dark ? star.tint : [71, 85, 120];
                const x = star.x * width;
                const y = star.y * height - scrollY * PARALLAX * star.depth;
                if (y < -4 || y > height + 4) continue;
                context.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
                if (star.radius < 0.8) {
                    const size = star.radius * 2;
                    context.fillRect(x - star.radius, y - star.radius, size, size);
                } else {
                    context.beginPath();
                    context.arc(x, y, star.radius, 0, Math.PI * 2);
                    context.fill();
                    if (dark && star.radius > 1.2) {
                        // soft glow around the brightest stars
                        context.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.12})`;
                        context.beginPath();
                        context.arc(x, y, star.radius * 4, 0, Math.PI * 2);
                        context.fill();
                    }
                }
            }

            if (dark && !reducedMotion) {
                if (!shooting && time >= nextShooting) {
                    shooting = createShootingStar(width, height, time);
                }
                const streak = shooting ? shootingStarAt(shooting, time) : null;
                if (streak) {
                    const gradient = context.createLinearGradient(streak.tailX, streak.tailY, streak.headX, streak.headY);
                    gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
                    gradient.addColorStop(1, `rgba(220, 245, 255, ${0.9 * streak.opacity})`);
                    context.strokeStyle = gradient;
                    context.lineWidth = 1.4;
                    context.lineCap = 'round';
                    context.beginPath();
                    context.moveTo(streak.tailX, streak.tailY);
                    context.lineTo(streak.headX, streak.headY);
                    context.stroke();
                } else if (shooting) {
                    shooting = null;
                    const [min, max] = SHOOTING_STAR_GAP;
                    nextShooting = time + min + Math.random() * (max - min);
                }
            }
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        const intersectionObserver = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
        });
        intersectionObserver.observe(canvas);
        // Follow theme switches (next-themes toggles the class on <html>)
        const themeObserver = new MutationObserver(() => {
            dark = isDark();
            dirty = true;
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        const onScroll = () => {
            scrollY = window.scrollY;
            dirty = true;
        };
        window.addEventListener('scroll', onScroll, { passive: true });

        let frame = 0;
        let lastDraw = -Infinity;
        const start = performance.now();
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            if (!visible) return;
            // With reduced motion, redraw only when something changed (resize, theme, scroll)
            if (reducedMotion ? !dirty : now - lastDraw < FRAME_INTERVAL_MS) return;
            lastDraw = now;
            dirty = false;
            draw((now - start) / 1000);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            themeObserver.disconnect();
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

/**
 * Space backdrop for the top of the home page: a night sky with nebula glows and a faint
 * Milky Way in dark mode, a pale dawn sky with faint stars in light mode. Fades into the page.
 */
export function SpaceBackground() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[min(1100px,120vh)] overflow-hidden mask-[linear-gradient(to_bottom,black_55%,transparent)]"
        >
            {/* Sky base: deep space at night, a soft dawn wash by day */}
            <div className="absolute inset-0 bg-linear-to-b from-indigo-100/70 via-sky-50/40 to-transparent dark:from-[oklch(0.17_0.05_275)] dark:via-[oklch(0.14_0.035_268)] dark:to-transparent" />

            {/* Milky Way: a faint diagonal band */}
            <div className="absolute left-1/2 top-1/2 h-[38%] w-[160%] -translate-x-1/2 -translate-y-1/2 -rotate-[28deg] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.10),transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(165,180,252,0.10),rgba(45,212,191,0.04)_45%,transparent_70%)] blur-2xl" />

            {/* Nebula glows */}
            <div className="absolute -top-40 -left-32 h-130 w-130 rounded-full bg-indigo-400/25 dark:bg-indigo-600/25 blur-[120px]" />
            <div className="absolute top-10 right-[-8%] h-120 w-120 rounded-full bg-teal-300/25 dark:bg-teal-500/15 blur-[120px]" />
            <div className="absolute top-[45%] left-[30%] h-90 w-90 rounded-full bg-sky-300/20 dark:bg-indigo-400/10 blur-[110px]" />

            <Starfield />
        </div>
    );
}
