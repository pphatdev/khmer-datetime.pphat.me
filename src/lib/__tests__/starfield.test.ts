import { describe, expect, it } from 'vitest';
import { createShootingStar, generateStars, shootingStarAt, starAlpha, starCount, starScreenY, starSpeed, STAR_WRAP_MARGIN, streakLength, type Star } from '@/lib/starfield';

describe('starfield', () => {
    it('scales the star count with area, within limits', () => {
        expect(starCount(100, 100)).toBe(60);
        expect(starCount(1400, 900)).toBe(360);
        expect(starCount(4000, 3000)).toBe(600);
    });

    it('generates the same sky for the same seed, inside the unit square', () => {
        const a = generateStars(200);
        expect(generateStars(200)).toEqual(a);
        for (const star of a) {
            expect(star.x).toBeGreaterThanOrEqual(0);
            expect(star.x).toBeLessThanOrEqual(1);
            expect(star.y).toBeGreaterThanOrEqual(0);
            expect(star.y).toBeLessThanOrEqual(1);
        }
    });

    it('keeps twinkling within 70-100% of base brightness', () => {
        const [star] = generateStars(1);
        for (let t = 0; t < 10; t += 0.37) {
            const alpha = starAlpha(star, t);
            expect(alpha).toBeGreaterThanOrEqual(star.alpha * 0.7 - 1e-9);
            expect(alpha).toBeLessThanOrEqual(star.alpha + 1e-9);
        }
    });

    it('shows a shooting star only during its lifetime, moving down and left', () => {
        const rand = () => 0.5;
        const star = createShootingStar(1000, 800, 10, rand);
        expect(shootingStarAt(star, 9.9)).toBeNull();
        expect(shootingStarAt(star, 10 + star.duration + 0.01)).toBeNull();
        const early = shootingStarAt(star, 10.1)!;
        const later = shootingStarAt(star, 10.4)!;
        expect(later.headX).toBeLessThan(early.headX);
        expect(later.headY).toBeGreaterThan(early.headY);
        expect(later.opacity).toBeGreaterThan(0);
    });

    describe('scrolling', () => {
        const star = (depth: number, y = 0.5): Star => ({ x: 0.5, y, radius: 1, alpha: 1, twinkle: 1, phase: 0, tint: [255, 255, 255], depth });

        it('moves near stars faster than far ones', () => {
            expect(starSpeed(1)).toBeGreaterThan(starSpeed(0.5));
            expect(starSpeed(0.5)).toBeGreaterThan(starSpeed(0));
            const height = 800;
            const far = starScreenY(star(0), height, 0) - starScreenY(star(0), height, 100);
            const near = starScreenY(star(1), height, 0) - starScreenY(star(1), height, 100);
            expect(near).toBeGreaterThan(far);
        });

        it('wraps stars around the viewport so the field never runs out', () => {
            const height = 800;
            for (const scroll of [0, 500, 12_345, 99_999, -300]) {
                for (const depth of [0, 0.3, 1]) {
                    const y = starScreenY(star(depth, 0.9), height, scroll);
                    expect(y).toBeGreaterThanOrEqual(-STAR_WRAP_MARGIN);
                    expect(y).toBeLessThan(height + STAR_WRAP_MARGIN);
                }
            }
        });

        it('streaks only near stars during fast scrolling, with a cap', () => {
            expect(streakLength(star(1), 50)).toBe(0);
            expect(streakLength(star(0), 500)).toBe(0);
            expect(streakLength(star(1), 500)).toBeGreaterThan(0);
            expect(streakLength(star(1), 2000)).toBeGreaterThan(10);
            expect(streakLength(star(1), -2000)).toBe(streakLength(star(1), 2000));
            expect(streakLength(star(1), 100_000)).toBe(70);
        });
    });
});
