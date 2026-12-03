'use client';

import { useEffect, useRef, type PointerEvent } from 'react';
import { illuminatedFraction, moonGeometry, moonTexture, renderMoon } from '@/lib/moon-render';

interface Moon3DProps {
    /** 0 = new moon, 0.5 = full moon, 1 = new moon (see khmerLunarPhaseValue) */
    phase: number;
    /** Diameter in CSS pixels */
    size?: number;
    /** Accessible description, e.g. "Waning crescent, ៩រោច" */
    label: string;
}

/** Radians per second of axial rotation: one turn in about three minutes */
const ROTATION_SPEED = (2 * Math.PI) / 180;
/** Rotation is slow, so 15 frames per second is smooth and keeps CPU use low */
const FRAME_INTERVAL_MS = 66;

function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A slowly rotating, textured moon lit for the given phase, drawn on a canvas.
 * Tilts toward the pointer for depth. Pauses off-screen and stays still for reduced motion.
 */
export function Moon3D({ phase, size = 180, label }: Moon3DProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const tiltRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        if (!canvas || !context) return;

        // Cap the pixel ratio: the surface is soft, and pixels cost CPU every frame
        const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 1.25));
        canvas.width = pixels;
        canvas.height = pixels;
        const texture = moonTexture();
        const geometry = moonGeometry(pixels);
        const image = context.createImageData(pixels, pixels);

        // Start the near side facing us, with a small offset so maria sit off-centre
        const startRotation = 0.35;
        const draw = (rotation: number) => {
            renderMoon(image.data, geometry, texture, phase, rotation);
            context.putImageData(image, 0, 0);
        };

        if (prefersReducedMotion()) {
            draw(startRotation);
            return;
        }

        let visible = true;
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
        });
        observer.observe(canvas);

        let frame = 0;
        let lastDraw = -Infinity;
        const start = performance.now();
        const tick = (time: number) => {
            frame = requestAnimationFrame(tick);
            if (!visible || time - lastDraw < FRAME_INTERVAL_MS) return;
            lastDraw = time;
            draw(startRotation + ((time - start) / 1000) * ROTATION_SPEED);
        };
        draw(startRotation);
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [phase, size]);

    // Tilt is applied straight to the element style: no React re-render on pointer moves
    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const element = tiltRef.current;
        if (!element || prefersReducedMotion()) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        element.style.transform = `rotateX(${(-y * 18).toFixed(2)}deg) rotateY(${(x * 18).toFixed(2)}deg)`;
    };
    const handlePointerLeave = () => {
        if (tiltRef.current) tiltRef.current.style.transform = '';
    };

    const glow = 0.2 + 0.45 * illuminatedFraction(phase);
    const box = size * 1.4; // room around the moon for the glow and orbit

    return (
        <div
            className="relative w-full aspect-square"
            style={{ maxWidth: box }}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
        >
            {/* Warm halo, brighter when more of the moon is lit, over a cool teal glow */}
            <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full blur-3xl"
                style={{
                    background: `radial-gradient(circle, rgba(253, 230, 138, ${glow}) 0%, rgba(45, 212, 191, 0.12) 45%, rgba(45, 212, 191, 0) 68%)`,
                }}
            />
            {/* Contact shadow that sells the floating sphere */}
            <div
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 rounded-[50%] bg-neutral-900/20 dark:bg-black/60 blur-lg"
                style={{ width: '46%', height: '7%', bottom: '4%' }}
            />
            <div className="absolute inset-0 flex items-center justify-center animate-moon-bob" style={{ perspective: 900 }}>
                <div
                    ref={tiltRef}
                    className="relative aspect-square transition-transform duration-300 ease-out will-change-transform"
                    style={{ width: `${(size / box) * 100}%`, transformStyle: 'preserve-3d' }}
                >
                    <canvas
                        ref={canvasRef}
                        role="img"
                        aria-label={label}
                        width={size}
                        height={size}
                        className="absolute inset-0 block w-full h-full rounded-full shadow-[0_24px_60px_-24px_rgba(0,0,0,0.7)]"
                    />
                    {/* Orbit ring in the same 3D space as the moon, so its far side passes behind it */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 w-[138%] aspect-square -translate-x-1/2 -translate-y-1/2"
                        style={{ transformStyle: 'preserve-3d' }}
                    >
                        <div className="animate-orbit absolute inset-0 rounded-full border border-teal-600/30 dark:border-teal-300/30">
                            <span className="absolute -top-1 left-1/2 -translate-x-1/2 size-2 rounded-full bg-teal-500 dark:bg-teal-300 shadow-[0_0_12px_3px_rgba(45,212,191,0.7)]" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
