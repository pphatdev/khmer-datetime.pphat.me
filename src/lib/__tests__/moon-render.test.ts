import { describe, expect, it } from 'vitest';
import { illuminatedFraction, moonGeometry, moonTexture, renderMoon, sunDirection } from '@/lib/moon-render';

describe('lighting helpers', () => {
    it('lights none of the disc at new moon and all of it at full moon', () => {
        expect(illuminatedFraction(0)).toBeCloseTo(0);
        expect(illuminatedFraction(0.25)).toBeCloseTo(0.5);
        expect(illuminatedFraction(0.5)).toBeCloseTo(1);
    });

    it('puts the sun on the right while waxing and on the left while waning', () => {
        expect(sunDirection(0.25).x).toBeCloseTo(1);
        expect(sunDirection(0.75).x).toBeCloseTo(-1);
        expect(sunDirection(0.5).z).toBeCloseTo(1); // behind the viewer at full moon
    });
});

describe('renderMoon', () => {
    const size = 64;
    const geometry = moonGeometry(size);
    const texture = moonTexture();
    const brightness = (out: Uint8ClampedArray, x: number, y: number) => out[(y * size + x) * 4];

    const draw = (phase: number) => {
        const out = new Uint8ClampedArray(size * size * 4);
        renderMoon(out, geometry, texture, phase, 0);
        return out;
    };

    it('only fills the disc', () => {
        const out = draw(0.5);
        expect(out[3]).toBe(0); // corner is transparent
        expect(out[((size / 2) * size + size / 2) * 4 + 3]).toBe(255);
    });

    it('is bright at full moon and dark at new moon', () => {
        expect(brightness(draw(0.5), 32, 32)).toBeGreaterThan(120);
        expect(brightness(draw(0), 32, 32)).toBeLessThan(40);
    });

    it('lights the right half at first quarter and the left half at last quarter', () => {
        const first = draw(0.25);
        expect(brightness(first, 48, 32)).toBeGreaterThan(brightness(first, 16, 32) + 60);
        const last = draw(0.75);
        expect(brightness(last, 16, 32)).toBeGreaterThan(brightness(last, 48, 32) + 60);
    });
});
