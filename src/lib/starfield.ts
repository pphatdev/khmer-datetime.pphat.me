/**
 * Deterministic starfield for the home page. Stars are generated in normalized coordinates
 * (0..1) so the same sky is drawn at any canvas size, and scroll past at speeds set by depth.
 */

export interface Star {
    x: number;        // 0..1
    y: number;        // 0..1
    radius: number;   // CSS pixels
    alpha: number;    // base brightness 0..1
    twinkle: number;  // radians per second
    phase: number;    // radians
    tint: [number, number, number]; // RGB
    depth: number;    // 0 (far) .. 1 (near): nearer stars scroll faster and streak
}

export interface ShootingStar {
    x: number;     // start, CSS pixels
    y: number;
    angle: number; // radians
    length: number;
    speed: number; // pixels per second
    start: number; // seconds
    duration: number;
}

function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const TINTS: [number, number, number][] = [
    [255, 255, 255],
    [255, 255, 255],
    [255, 255, 255],
    [202, 222, 255], // blue-white
    [255, 236, 210], // warm
    [175, 215, 232], // pale cyan hint, matching the brand
];

/**
 * Number of stars for an area, about one per 3,500 square CSS pixels, capped for performance.
 */
export function starCount(width: number, height: number): number {
    return Math.min(600, Math.max(60, Math.round((width * height) / 3500)));
}

/**
 * Stars weighted toward the faint and small end, with a few bright ones. A diagonal band
 * gets extra stars so it reads as a faint Milky Way.
 */
export function generateStars(count: number, seed = 1404): Star[] {
    const rand = mulberry32(seed);
    const stars: Star[] = [];
    for (let i = 0; i < count; i++) {
        let x = rand();
        let y = rand();
        // A third of the stars cluster around the band y = 0.85 - 0.7x
        if (i % 3 === 0) {
            const t = rand();
            x = t;
            y = 0.85 - 0.7 * t + (rand() - 0.5) * 0.22;
            if (y < 0 || y > 1) y = rand();
        }
        const bright = rand() < 0.06;
        stars.push({
            x,
            y,
            radius: bright ? 1.1 + rand() * 0.8 : 0.35 + Math.pow(rand(), 2) * 0.8,
            alpha: bright ? 0.85 + rand() * 0.15 : 0.25 + rand() * 0.55,
            twinkle: 0.6 + rand() * 2.2,
            phase: rand() * Math.PI * 2,
            tint: TINTS[Math.floor(rand() * TINTS.length)],
            depth: rand(),
        });
    }
    return stars;
}

/** Brightness of a star at `time` seconds: a gentle twinkle between 70% and 100% of its base alpha. */
export function starAlpha(star: Star, time: number): number {
    return star.alpha * (0.85 + 0.15 * Math.sin(time * star.twinkle + star.phase));
}

/**
 * A shooting star starting somewhere in the upper part of the sky, heading down and to the left.
 */
export function createShootingStar(width: number, height: number, start: number, rand: () => number = Math.random): ShootingStar {
    return {
        x: width * (0.35 + rand() * 0.6),
        y: height * rand() * 0.35,
        angle: Math.PI * (0.78 + rand() * 0.08),
        length: 90 + rand() * 90,
        speed: 700 + rand() * 400,
        start,
        duration: 0.7 + rand() * 0.4,
    };
}

/**
 * Head and tail positions plus opacity of a shooting star at `time`, or null when not visible.
 */
export function shootingStarAt(star: ShootingStar, time: number) {
    const elapsed = time - star.start;
    if (elapsed < 0 || elapsed > star.duration) return null;
    const progress = elapsed / star.duration;
    const distance = elapsed * star.speed;
    const dx = Math.cos(star.angle);
    const dy = Math.sin(star.angle);
    const headX = star.x + dx * distance;
    const headY = star.y + dy * distance;
    const tail = star.length * Math.min(1, progress * 3);
    return {
        headX,
        headY,
        tailX: headX - dx * tail,
        tailY: headY - dy * tail,
        // fade in quickly, fade out over the second half
        opacity: progress < 0.15 ? progress / 0.15 : progress > 0.5 ? (1 - progress) / 0.5 : 1,
    };
}

/** Stars wrap within the viewport plus this margin (CSS pixels) so none pop in at the edges. */
export const STAR_WRAP_MARGIN = 24;

/**
 * Scroll speed of a star relative to the page: far stars barely move, near ones drift quickly.
 * Returned as a fraction of the scroll distance.
 */
export function starSpeed(depth: number): number {
    return 0.04 + 0.5 * depth * depth;
}

/**
 * On-screen y of a star after scrolling `scroll` pixels. Stars wrap around the viewport,
 * so the field never runs out however far the page scrolls.
 */
export function starScreenY(star: Star, height: number, scroll: number): number {
    const span = height + STAR_WRAP_MARGIN * 2;
    const y = star.y * span - scroll * starSpeed(star.depth);
    return (((y % span) + span) % span) - STAR_WRAP_MARGIN;
}

/**
 * Length of a star's motion streak for a scroll velocity in pixels per second.
 * Only near stars streak noticeably, and only while scrolling fast.
 */
export function streakLength(star: Star, velocity: number): number {
    const length = Math.abs(velocity) * starSpeed(star.depth) * 0.035;
    return length < 1.5 ? 0 : Math.min(length, 70);
}
