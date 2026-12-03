'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import {
    createShootingStar,
    generateStars,
    shootingStarAt,
    starAlpha,
    starCount,
    starScreenY,
    streakLength,
    type ShootingStar,
} from '@/lib/starfield';

/** Idle twinkling only needs 30 frames per second; scrolling redraws every frame */
const IDLE_FRAME_MS = 33;
/** Seconds between shooting stars (randomized within this range) */
const SHOOTING_STAR_GAP: [number, number] = [6, 14];

function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Publishes the scroll position as the `--scroll` CSS variable on <html> (unitless pixels).
 * Parallax layers, the receding moon and the scroll cue read it in CSS, so scrolling never
 * re-renders React.
 */
function useScrollVariable() {
    useEffect(() => {
        const root = document.documentElement;
        let frame = 0;
        const update = () => {
            frame = 0;
            root.style.setProperty('--scroll', String(Math.round(window.scrollY)));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            cancelAnimationFrame(frame);
            root.style.removeProperty('--scroll');
        };
    }, []);
}

/**
 * Full-viewport starfield. Stars drift past at speeds set by their depth as the page scrolls,
 * wrap around so the field never ends, and stretch into streaks while scrolling fast.
 */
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
        let shooting: ShootingStar | null = null;
        let nextShooting = SHOOTING_STAR_GAP[0];
        let lastScroll = window.scrollY;
        let velocity = 0; // smoothed scroll speed, pixels per second
        let dirty = true;

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            stars = generateStars(starCount(width, height));
            dirty = true;
        };

        const draw = (time: number, scroll: number) => {
            context.clearRect(0, 0, width, height);
            context.lineCap = 'round';
            for (const star of stars) {
                const alpha = reducedMotion ? star.alpha : starAlpha(star, time);
                const [r, g, b] = star.tint;
                const x = star.x * width;
                const y = starScreenY(star, height, reducedMotion ? 0 : scroll);
                const streak = reducedMotion ? 0 : streakLength(star, velocity);

                if (streak > 0) {
                    // Scrolling down moves stars up, so the trail points down (and vice versa)
                    const tailY = y + Math.sign(velocity) * streak;
                    const gradient = context.createLinearGradient(x, y, x, tailY);
                    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
                    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
                    context.strokeStyle = gradient;
                    context.lineWidth = Math.max(0.8, star.radius * 1.4);
                    context.beginPath();
                    context.moveTo(x, y);
                    context.lineTo(x, tailY);
                    context.stroke();
                    continue;
                }

                context.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
                if (star.radius < 0.8) {
                    const size = star.radius * 2;
                    context.fillRect(x - star.radius, y - star.radius, size, size);
                } else {
                    context.beginPath();
                    context.arc(x, y, star.radius, 0, Math.PI * 2);
                    context.fill();
                    if (star.radius > 1.2) {
                        context.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.12})`;
                        context.beginPath();
                        context.arc(x, y, star.radius * 4, 0, Math.PI * 2);
                        context.fill();
                    }
                }
            }

            if (reducedMotion) return;
            if (!shooting && time >= nextShooting) {
                shooting = createShootingStar(width, height, time);
            }
            const trail = shooting ? shootingStarAt(shooting, time) : null;
            if (trail) {
                const gradient = context.createLinearGradient(trail.tailX, trail.tailY, trail.headX, trail.headY);
                gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
                gradient.addColorStop(1, `rgba(220, 245, 255, ${0.9 * trail.opacity})`);
                context.strokeStyle = gradient;
                context.lineWidth = 1.4;
                context.beginPath();
                context.moveTo(trail.tailX, trail.tailY);
                context.lineTo(trail.headX, trail.headY);
                context.stroke();
            } else if (shooting) {
                shooting = null;
                const [min, max] = SHOOTING_STAR_GAP;
                nextShooting = time + min + Math.random() * (max - min);
            }
        };

        resize();
        window.addEventListener('resize', resize);

        let frame = 0;
        let lastDraw = -Infinity;
        let lastTick = performance.now();
        const start = lastTick;
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            const scroll = window.scrollY;
            const dt = Math.max(1, now - lastTick) / 1000;
            lastTick = now;
            // Exponentially smoothed scroll velocity, so streaks grow and fade gently
            velocity = velocity * 0.82 + ((scroll - lastScroll) / dt) * 0.18;
            if (Math.abs(velocity) < 1) velocity = 0;
            const scrolled = scroll !== lastScroll;
            lastScroll = scroll;

            if (reducedMotion) {
                if (!dirty) return;
            } else if (!scrolled && velocity === 0 && now - lastDraw < IDLE_FRAME_MS) {
                return;
            }
            lastDraw = now;
            dirty = false;
            draw((now - start) / 1000, scroll);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

/** A layer that moves `speed` times the scroll distance (see `.parallax` in globals.css). */
function Layer({ speed, className, children }: { speed: number; className?: string; children?: ReactNode }) {
    return (
        <div className={`parallax absolute inset-x-0 top-0 ${className ?? ''}`} style={{ '--speed': speed } as CSSProperties}>
            {children}
        </div>
    );
}

/** A small planet with a tilted ring, drawn with gradients. */
function RingedPlanet() {
    return (
        <div className="relative size-28 sm:size-36">
            <div className="absolute left-1/2 top-1/2 h-[34%] w-[190%] -translate-x-1/2 -translate-y-1/2 -rotate-18 rounded-[50%] border-[3px] border-amber-200/40 shadow-[0_0_20px_rgba(253,230,138,0.15)]" />
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fde68a_0%,#d97706_45%,#451a03_100%)] shadow-[inset_-14px_-10px_30px_rgba(0,0,0,0.65)]" />
            {/* Front half of the ring, drawn over the planet */}
            <div className="absolute left-1/2 top-1/2 h-[34%] w-[190%] -translate-x-1/2 -translate-y-1/2 -rotate-18 rounded-[50%] border-[3px] border-amber-100/60 [clip-path:inset(50%_0_0_0)]" />
        </div>
    );
}

/**
 * Fixed space backdrop for the whole home page. Layers sit at different depths and move at
 * different speeds as the page scrolls, so the visitor seems to travel through space:
 * deep-space gradient, Milky Way, nebulae, passing planets and a galaxy, then the starfield.
 */
export function SpaceBackground() {
    useScrollVariable();

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-night">
            {/* Deep space: violet near the top, fading to near-black indigo further down */}
            <Layer speed={0.05} className="h-[300vh] bg-linear-to-b from-[oklch(0.23_0.085_290)] via-[oklch(0.155_0.05_293)] to-[oklch(0.12_0.03_296)]" />

            {/* Milky Way bands */}
            <Layer speed={0.08} className="h-[300vh]">
                <div className="absolute left-1/2 top-[18vh] h-[45vh] w-[170%] -translate-x-1/2 -rotate-28 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(199,185,250,0.11),rgba(76,34,166,0.07)_45%,transparent_70%)] blur-2xl" />
                <div className="absolute left-1/2 top-[150vh] h-[40vh] w-[170%] -translate-x-1/2 rotate-22 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(160,199,249,0.07),transparent_70%)] blur-2xl" />
            </Layer>

            {/* Nebulae drifting past */}
            <Layer speed={0.18} className="h-[400vh]">
                <div className="absolute -top-40 -left-32 h-130 w-130 rounded-full bg-teal-800/45 blur-[120px]" />
                <div className="absolute top-[5vh] right-[-8%] h-120 w-120 rounded-full bg-teal-400/14 blur-[120px]" />
                {/* Warm nebula core: rose glow around a gold heart */}
                <div className="absolute top-[40vh] left-[28%] h-110 w-110 rounded-full bg-rose-600/14 blur-[130px]" />
                <div className="absolute top-[52vh] left-[38%] h-60 w-60 rounded-full bg-amber-400/10 blur-[90px]" />
                <div className="absolute top-[95vh] left-[-12%] h-140 w-140 rounded-full bg-sky-600/15 blur-[140px]" />
                <div className="absolute top-[150vh] right-[-10%] h-150 w-150 rounded-full bg-teal-700/25 blur-[150px]" />
                <div className="absolute top-[230vh] left-[20%] h-130 w-130 rounded-full bg-teal-600/15 blur-[140px]" />
                <div className="absolute top-[300vh] right-[5%] h-120 w-120 rounded-full bg-indigo-500/10 blur-[140px]" />
            </Layer>

            {/* Celestial bodies passing by, nearer than the nebulae */}
            <Layer speed={0.45} className="h-[500vh]">
                <div className="absolute top-[120vh] right-[6%] opacity-80">
                    <RingedPlanet />
                </div>
                {/* Distant spiral galaxy */}
                <div className="absolute top-[210vh] left-[4%] h-40 w-72 -rotate-25 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.55)_0%,rgba(236,220,250,0.25)_18%,rgba(124,79,217,0.12)_45%,transparent_70%)] blur-[2px]" />
                {/* Small red planet */}
                <div className="absolute top-[300vh] right-[14%] size-14 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fecaca_0%,#dc2626_50%,#450a0a_100%)] shadow-[inset_-8px_-6px_16px_rgba(0,0,0,0.6),0_0_30px_rgba(248,113,113,0.2)] opacity-80" />
            </Layer>

            <Starfield />

            {/* Vignette keeps text readable at the edges */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(8,5,16,0.6)_100%)]" />
        </div>
    );
}
