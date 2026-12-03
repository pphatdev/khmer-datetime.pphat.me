import { describe, expect, it } from 'vitest';
import { getZodiacInfo, handRotation, LUNAR_MONTHS, moonLitPath, nextKhmerNewYear, ZODIAC_ANIMALS } from '@/lib/zodiac';

describe('zodiac', () => {
    it('has 12 animals and 12 lunar months, each with a constellation', () => {
        expect(ZODIAC_ANIMALS).toHaveLength(12);
        expect(LUNAR_MONTHS).toHaveLength(12);
        expect(ZODIAC_ANIMALS[0]).toMatchObject({ khmer: 'ជូត', english: 'Rat' });
        expect(ZODIAC_ANIMALS[11]).toMatchObject({ khmer: 'កុរ', english: 'Pig' });
        for (const { constellation } of ZODIAC_ANIMALS) {
            for (const [a, b] of constellation.lines) {
                expect(constellation.stars[a]).toBeDefined();
                expect(constellation.stars[b]).toBeDefined();
            }
        }
    });

    it('changes the animal at Khmer New Year, not on 1 January', () => {
        expect(getZodiacInfo(new Date(2026, 0, 10, 12)).animal.english).toBe('Snake');
        expect(getZodiacInfo(new Date(2026, 3, 10, 12)).animal.english).toBe('Snake');
        expect(getZodiacInfo(new Date(2026, 3, 20, 12)).animal.english).toBe('Horse');
    });

    it('reads the lunar month, era and Buddhist Era', () => {
        const info = getZodiacInfo(new Date(2026, 11, 3, 12));
        expect(info).toMatchObject({ animalIndex: 6, monthIndex: 11, monthLatin: 'Kattik', era: 'អដ្ឋស័ក', buddhistEra: '២៥៧០' });
    });

    it('finds the next Khmer New Year after a date', () => {
        expect(nextKhmerNewYear(new Date(2026, 0, 1)).getFullYear()).toBe(2026);
        const after = nextKhmerNewYear(new Date(2026, 11, 3));
        expect(after.getFullYear()).toBe(2027);
        expect(after.getMonth()).toBe(3); // April
    });

    it('turns dial hands the short way round', () => {
        expect(handRotation(0, 3)).toBe(90);
        expect(handRotation(0, 11)).toBe(-30); // back one slot, not forward eleven
        expect(handRotation(330, 0)).toBe(360);
        expect(handRotation(-30, 1)).toBe(30);
    });

    it('draws moon phases lit on the correct side', () => {
        // full and new moons, quarters
        expect(moonLitPath(0.5, 10)).toBe('M0 -10 A10 10 0 0 1 0 10 A10 10 0 0 1 0 -10Z');
        expect(moonLitPath(0.25, 10)).toContain('A0 10');
        // waxing crescent: right limb, terminator bulging right; waning crescent mirrors it
        expect(moonLitPath(0.1, 10)).toMatch(/^M0 -10 A10 10 0 0 1 0 10 A[\d.]+ 10 0 0 0 0 -10Z$/);
        expect(moonLitPath(0.9, 10)).toMatch(/^M0 -10 A10 10 0 0 0 0 10 A[\d.]+ 10 0 0 1 0 -10Z$/);
    });
});
