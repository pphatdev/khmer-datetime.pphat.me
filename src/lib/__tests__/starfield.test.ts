import { describe, expect, it } from 'vitest';
import { createShootingStar, generateStars, shootingStarAt, starAlpha, starCount } from '@/lib/starfield';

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
});
