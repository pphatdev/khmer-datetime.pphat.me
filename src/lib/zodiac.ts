import { FormatDateTime, KhmerDate } from '@pphatdev/format-datetime';

/** A constellation drawn in a 100 x 100 box: star positions and the lines joining them. */
export interface Constellation {
    stars: [number, number][];
    lines: [number, number][];
}

export interface ZodiacAnimal {
    khmer: string;
    english: string;
    constellation: Constellation;
}

const KHMER_ANIMALS = KhmerDate.getAnimalYearNames(); // ជូត … កុរ, in cycle order
const ENGLISH_ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

/** Stylized star patterns for each animal (decorative, not real constellations). */
const CONSTELLATIONS: Constellation[] = [
    // Rat: round body, pointed nose, long tail
    { stars: [[14, 50], [30, 38], [50, 36], [64, 46], [52, 60], [32, 60], [78, 64], [92, 74]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [3, 6], [6, 7]] },
    // Ox: wide horns over a heavy head
    { stars: [[12, 22], [30, 36], [50, 34], [70, 36], [88, 22], [38, 58], [62, 58], [50, 78]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [3, 6], [5, 7], [6, 7]] },
    // Tiger: long crouching body, raised tail
    { stars: [[10, 46], [24, 36], [44, 40], [64, 40], [80, 32], [90, 16], [70, 62], [36, 64], [18, 70]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [3, 6], [2, 7], [7, 8]] },
    // Rabbit: two tall ears and a round body
    { stars: [[36, 10], [44, 34], [58, 12], [54, 36], [48, 50], [32, 66], [52, 80], [70, 68]], lines: [[0, 1], [2, 3], [1, 4], [3, 4], [4, 5], [5, 6], [6, 7], [7, 4]] },
    // Dragon: winding serpentine body with a crest
    { stars: [[8, 62], [22, 44], [38, 56], [52, 38], [66, 50], [78, 30], [92, 36], [84, 18]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7]] },
    // Snake: S-curve ending in a head
    { stars: [[10, 80], [28, 70], [40, 54], [30, 38], [44, 22], [62, 18], [74, 30], [88, 26]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
    // Horse: arched neck, head and galloping legs
    { stars: [[74, 12], [86, 24], [64, 30], [50, 48], [28, 48], [16, 66], [32, 82], [56, 66], [70, 82]], lines: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7], [7, 8]] },
    // Goat: curled horns, beard
    { stars: [[30, 14], [20, 30], [36, 34], [64, 34], [80, 30], [70, 14], [50, 52], [50, 74]], lines: [[0, 1], [1, 2], [2, 6], [3, 6], [3, 4], [4, 5], [6, 7]] },
    // Monkey: arms out, curling tail
    { stars: [[50, 16], [50, 38], [24, 30], [76, 30], [50, 60], [34, 80], [66, 80], [82, 62], [90, 44]], lines: [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [4, 6], [6, 7], [7, 8]] },
    // Rooster: comb, raised chest, fanned tail
    { stars: [[30, 12], [38, 26], [34, 44], [52, 58], [74, 48], [88, 28], [86, 58], [44, 82]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7]] },
    // Dog: pointed ears, long back, wagging tail
    { stars: [[16, 20], [24, 34], [12, 40], [44, 42], [70, 42], [86, 26], [74, 66], [40, 66]], lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [4, 6], [3, 7]] },
    // Pig: round body, snout, short legs
    { stars: [[10, 46], [24, 34], [50, 28], [76, 36], [88, 52], [72, 68], [44, 70], [22, 60], [36, 84], [66, 84]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [6, 8], [5, 9]] },
];

export const ZODIAC_ANIMALS: ZodiacAnimal[] = KHMER_ANIMALS.map((khmer, i) => ({
    khmer,
    english: ENGLISH_ANIMALS[i],
    constellation: CONSTELLATIONS[i],
}));

/** Khmer lunar month names, មិគសិរ … កត្ដិក (the leap months are not included). */
export const LUNAR_MONTHS: { khmer: string; latin: string }[] = KhmerDate.getKhmerMonthNames()
    .slice(0, 12)
    .map((khmer, i) => ({
        khmer,
        latin: ['Mikhaseyr', 'Buss', 'Meak', 'Phalkun', 'Chet', 'Visakh', 'Jesth', 'Asadh', 'Srapun', 'Bhadrapada', 'Assoch', 'Kattik'][i],
    }));

/** Index of អាសាឍ, the month that is doubled (បឋមាសាឍ / ទុតិយាសាឍ) in leap years. */
const ASADH = 7;

export interface ZodiacInfo {
    /** 0 = ជូត (Rat) … 11 = កុរ (Pig) */
    animalIndex: number;
    animal: ZodiacAnimal;
    /** 0 = មិគសិរ … 11 = កត្ដិក; leap months count as អាសាឍ */
    monthIndex: number;
    /** Lunar month name as the library writes it, e.g. "ទុតិយាសាឍ" in a leap year */
    monthKhmer: string;
    monthLatin: string;
    /** Era (ស័ក), e.g. "អដ្ឋស័ក" */
    era: string;
    /** Buddhist Era year in Khmer digits, e.g. "២៥៧០" */
    buddhistEra: string;
}

/**
 * Zodiac animal, lunar month, era and Buddhist Era year for a date. Like the rest of the
 * library, the date's local fields are read as Cambodian wall time. The animal changes at the
 * Khmer New Year moment in April, not on 1 January.
 */
export function getZodiacInfo(date: Date): ZodiacInfo {
    const [animalKhmer, monthKhmer, era, buddhistEra] = new FormatDateTime(date, 'lA|lM|lE|BBBB', 'km-KH')
        .formatDate()
        .split('|');
    const animalIndex = Math.max(0, KHMER_ANIMALS.indexOf(animalKhmer));
    const rawMonth = KhmerDate.getKhmerMonthNames().indexOf(monthKhmer);
    const monthIndex = rawMonth >= 12 ? ASADH : Math.max(0, rawMonth);
    return {
        animalIndex,
        animal: ZODIAC_ANIMALS[animalIndex],
        monthIndex,
        monthKhmer,
        monthLatin: rawMonth === 12 ? 'Pathama Asadh' : rawMonth === 13 ? 'Dutiya Asadh' : LUNAR_MONTHS[monthIndex].latin,
        era,
        buddhistEra,
    };
}

/**
 * The next Khmer New Year moment strictly after `date`, when the zodiac animal changes.
 * Both are wall-clock Dates (local fields read as Cambodian time).
 */
export function nextKhmerNewYear(date: Date): Date {
    const thisYear = KhmerDate.getKhNewYearMoment(date.getFullYear());
    return thisYear > date ? thisYear : KhmerDate.getKhNewYearMoment(date.getFullYear() + 1);
}

/**
 * Rotation in degrees for a dial hand moving from `previous` degrees to slot `target` of
 * `slots`, taking the shorter way round so the hand never spins backwards across the dial.
 */
export function handRotation(previous: number, target: number, slots = 12): number {
    const goal = (target * 360) / slots;
    const diff = ((((goal - previous) % 360) + 540) % 360) - 180;
    return previous + diff;
}

/**
 * SVG path (centered on 0,0) for the lit part of a moon of radius `r` at `phase`
 * (0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter, 1 = new).
 * The waxing moon is lit on the right, as seen from the northern hemisphere.
 */
export function moonLitPath(phase: number, r: number): string {
    const p = ((phase % 1) + 1) % 1;
    const waxing = p <= 0.5;
    const c = Math.cos(2 * Math.PI * p);
    const rx = Math.abs(c) * r;
    const crescent = c > 0;
    const outerSweep = waxing ? 1 : 0;
    const terminatorSweep = waxing === crescent ? 0 : 1;
    const f = (n: number) => Number(n.toFixed(3));
    return `M0 ${f(-r)} A${f(r)} ${f(r)} 0 0 ${outerSweep} 0 ${f(r)} A${f(rx)} ${f(r)} 0 0 ${terminatorSweep} 0 ${f(-r)}Z`;
}
