'use client';

import { useState } from 'react';
import { handRotation, LUNAR_MONTHS, ZODIAC_ANIMALS, type Constellation } from '@/lib/zodiac';

const SIZE = 400;
const C = SIZE / 2;

/** Animals sit on the outer ring, months on the inner ring; slot 0 is at the top. */
const R = {
    rim: 194,
    ticks: 186,
    animal: 158,
    animalLabel: 128,
    monthRingOuter: 114,
    month: 98,
    monthRingInner: 82,
    core: 62,
};

function polar(radius: number, slot: number, slots = 12): [number, number] {
    const angle = ((slot / slots) * 360 - 90) * (Math.PI / 180);
    return [C + radius * Math.cos(angle), C + radius * Math.sin(angle)];
}

function ConstellationMark({ constellation, x, y, size, active }: { constellation: Constellation; x: number; y: number; size: number; active: boolean }) {
    const scale = size / 100;
    const at = ([sx, sy]: [number, number]) => [x + (sx - 50) * scale, y + (sy - 50) * scale] as const;
    return (
        <g className={active ? 'text-teal-200' : 'text-neutral-400'} opacity={active ? 1 : 0.55}>
            {constellation.lines.map(([a, b]) => {
                const [x1, y1] = at(constellation.stars[a]);
                const [x2, y2] = at(constellation.stars[b]);
                return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={active ? 0.9 : 0.6} strokeOpacity={0.6} />;
            })}
            {constellation.stars.map((star, i) => {
                const [sx, sy] = at(star);
                return <circle key={i} cx={sx} cy={sy} r={active ? 1.6 : 1.1} fill="currentColor" />;
            })}
        </g>
    );
}

/** A dial hand that turns to `slot` the short way round, animated with CSS. */
function useHandAngle(slot: number): number {
    const [hand, setHand] = useState({ slot, angle: slot * 30 });
    if (hand.slot !== slot) {
        // Adjusting state during render (not in an effect) keeps the hand in step without an extra pass
        setHand({ slot, angle: handRotation(hand.angle, slot) });
    }
    return hand.angle;
}

/**
 * A dial hand that rotates about the dial's center. The outer group moves the origin to the
 * center, so the CSS rotation needs no transform-origin (which SVG renderers handle unevenly).
 */
function Hand({ angle, length, className }: { angle: number; length: number; className: string }) {
    return (
        <g transform={`translate(${C} ${C})`}>
            <g
                className={`${className} motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-[cubic-bezier(0.34,1.3,0.5,1)]`}
                style={{ transform: `rotate(${angle}deg)`, transformOrigin: '0 0' }}
            >
                <line x1={0} y1={0} x2={0} y2={-length} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
                <path d={`M0 ${-length - 7} L4 ${-length} L0 ${-length + 7} L-4 ${-length}Z`} fill="currentColor" />
            </g>
        </g>
    );
}

/**
 * A celestial dial: the 12 Khmer zodiac animals drawn as constellations on the outer ring and
 * the 12 lunar months on the inner ring. Two hands point at the year's animal and the month.
 */
export function ZodiacAstrolabe({ animalIndex, monthIndex }: { animalIndex: number; monthIndex: number }) {
    const yearAngle = useHandAngle(animalIndex);
    const monthAngle = useHandAngle(monthIndex);
    const animal = ZODIAC_ANIMALS[animalIndex];
    const month = LUNAR_MONTHS[monthIndex];

    return (
        <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`Zodiac dial: year of the ${animal.english} (ឆ្នាំ${animal.khmer}), lunar month ${month.latin} (ខែ${month.khmer})`}
            className="w-full h-auto select-none"
        >
            <defs>
                <radialGradient id="astrolabe-face" cx="50%" cy="45%" r="55%">
                    <stop offset="0%" stopColor="#2b165e" stopOpacity="0.85" />
                    <stop offset="60%" stopColor="#150b2e" stopOpacity="0.75" />
                    <stop offset="100%" stopColor="#0c0816" stopOpacity="0.4" />
                </radialGradient>
                <radialGradient id="astrolabe-core" cx="50%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#3b1a83" />
                    <stop offset="100%" stopColor="#150b2e" />
                </radialGradient>
                <filter id="astrolabe-glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="4" />
                </filter>
            </defs>

            {/* Face and rims */}
            <circle cx={C} cy={C} r={R.rim} fill="url(#astrolabe-face)" />
            <g transform={`translate(${C} ${C})`}>
                <circle
                    r={R.rim}
                    fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="2 6"
                    className="text-teal-300/40 motion-safe:animate-[spin_160s_linear_infinite]"
                    style={{ transformOrigin: '0 0' }}
                />
            </g>
            <circle cx={C} cy={C} r={R.ticks + 4} fill="none" stroke="currentColor" strokeWidth={0.75} className="text-white/15" />

            {/* Degree ticks, longer between zodiac slots */}
            <g className="text-white/25">
                {Array.from({ length: 72 }, (_, i) => {
                    const major = i % 6 === 3;
                    const [x1, y1] = polar(R.ticks, i, 72);
                    const [x2, y2] = polar(R.ticks - (major ? 10 : 4), i, 72);
                    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={major ? 1 : 0.6} />;
                })}
            </g>

            {/* Month ring */}
            <circle cx={C} cy={C} r={R.monthRingOuter} fill="none" stroke="currentColor" strokeWidth={0.75} className="text-white/15" />
            <circle cx={C} cy={C} r={R.monthRingInner} fill="none" stroke="currentColor" strokeWidth={0.75} className="text-white/10" />
            {Array.from({ length: 12 }, (_, i) => {
                const [x1, y1] = polar(R.monthRingOuter, i + 0.5);
                const [x2, y2] = polar(R.ticks - 10, i + 0.5);
                return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={0.6} className="text-white/10" />;
            })}

            {/* Hands sit under the labels so text stays readable */}
            <Hand angle={yearAngle} length={R.monthRingOuter - 2} className="text-teal-300/80" />
            <Hand angle={monthAngle} length={R.month - 14} className="text-amber-300/80" />

            {/* Animals */}
            {ZODIAC_ANIMALS.map((a, i) => {
                const active = i === animalIndex;
                const [x, y] = polar(R.animal, i);
                const [lx, ly] = polar(R.animalLabel, i);
                return (
                    <g key={a.khmer}>
                        {active && <circle cx={x} cy={y} r={20} className="fill-teal-400/25" filter="url(#astrolabe-glow)" />}
                        <ConstellationMark constellation={a.constellation} x={x} y={y} size={30} active={active} />
                        <text
                            x={lx} y={ly} textAnchor="middle" dominantBaseline="central"
                            className={`font-kantumruy ${active ? 'fill-teal-200 font-bold' : 'fill-neutral-400'}`}
                            fontSize={active ? 12 : 10}
                        >
                            {a.khmer}
                        </text>
                    </g>
                );
            })}

            {/* Months */}
            {LUNAR_MONTHS.map((m, i) => {
                const active = i === monthIndex;
                const [x, y] = polar(R.month, i);
                return (
                    <text
                        key={m.khmer}
                        x={x} y={y} textAnchor="middle" dominantBaseline="central"
                        className={`font-kantumruy ${active ? 'fill-amber-300 font-bold' : 'fill-neutral-500'}`}
                        fontSize={active ? 9.5 : 8}
                    >
                        {m.khmer}
                    </text>
                );
            })}

            {/* Core: this year's animal */}
            <circle cx={C} cy={C} r={R.core} fill="url(#astrolabe-core)" stroke="currentColor" strokeWidth={1} className="text-teal-300/30" />
            <ConstellationMark constellation={animal.constellation} x={C} y={C - 14} size={44} active />
            <text x={C} y={C + 24} textAnchor="middle" className="font-kantumruy fill-white font-bold" fontSize={15}>
                ឆ្នាំ{animal.khmer}
            </text>
            <text x={C} y={C + 40} textAnchor="middle" className="fill-teal-200/80 uppercase" fontSize={8} letterSpacing={2}>
                {animal.english}
            </text>
        </svg>
    );
}
