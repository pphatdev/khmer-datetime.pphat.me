/**
 * Software renderer for a lit, textured 3D moon. Pure functions over typed arrays so it can
 * draw into a canvas ImageData (or be tested in Node). No WebGL or dependencies.
 *
 * Phase convention matches khmerLunarPhaseValue: 0 = new moon, 0.25 = first quarter
 * (right half lit), 0.5 = full, 0.75 = last quarter (left half lit).
 */

export const TEXTURE_WIDTH = 1024;
export const TEXTURE_HEIGHT = 512;

/** Fraction of the visible disc that is lit, 0..1. */
export function illuminatedFraction(phase: number): number {
    return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

/** Unit vector pointing at the sun, in view space (x right, y up, z toward the viewer). */
export function sunDirection(phase: number): { x: number; z: number } {
    const angle = 2 * Math.PI * phase;
    return { x: Math.sin(angle), z: -Math.cos(angle) };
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

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Tileable value noise on a cols x rows grid, sampled at u, v in 0..1. */
function makeGridNoise(cols: number, rows: number, rand: () => number) {
    const grid = new Float32Array(cols * (rows + 1));
    for (let i = 0; i < grid.length; i++) grid[i] = rand();
    return (u: number, v: number) => {
        const x = u * cols;
        const y = v * rows;
        const x0 = Math.floor(x);
        const y0 = Math.min(Math.floor(y), rows - 1);
        const fx = smooth(x - x0);
        const fy = smooth(y - y0);
        const c0 = ((x0 % cols) + cols) % cols;
        const c1 = (c0 + 1) % cols;
        const a = grid[y0 * cols + c0];
        const b = grid[y0 * cols + c1];
        const c = grid[(y0 + 1) * cols + c0];
        const d = grid[(y0 + 1) * cols + c1];
        return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
}

let cachedTexture: Float32Array | null = null;

/**
 * Equirectangular albedo map (row 0 = north pole), values around 0.35..1.
 * Deterministic and cached: the same moon is drawn on every visit.
 */
export function moonTexture(): Float32Array {
    if (cachedTexture) return cachedTexture;
    const W = TEXTURE_WIDTH;
    const H = TEXTURE_HEIGHT;
    const tex = new Float32Array(W * H);
    const rand = mulberry32(20260415);

    // Highlands: a few octaves of soft noise
    const octaves = [makeGridNoise(16, 8, rand), makeGridNoise(48, 24, rand), makeGridNoise(160, 80, rand)];
    // Maria (dark "seas"), mostly on the near side (longitude around 0)
    const maria = [
        { lon: -0.45, lat: 0.4, r: 0.5 }, { lon: 0.2, lat: 0.4, r: 0.34 }, { lon: 0.6, lat: 0.12, r: 0.26 },
        { lon: -0.95, lat: -0.05, r: 0.55 }, { lon: 0.05, lat: -0.12, r: 0.3 }, { lon: 0.65, lat: -0.3, r: 0.24 },
        { lon: -0.3, lat: -0.42, r: 0.28 }, { lon: 2.5, lat: 0.35, r: 0.2 },
    ].map(m => ({ ...m, sinLat: Math.sin(m.lat), cosLat: Math.cos(m.lat), cosR: Math.cos(m.r) }));
    const edgeNoise = makeGridNoise(24, 12, rand);

    for (let y = 0; y < H; y++) {
        const v = (y + 0.5) / H;
        const lat = (0.5 - v) * Math.PI;
        for (let x = 0; x < W; x++) {
            const u = (x + 0.5) / W;
            const lon = (u - 0.5) * 2 * Math.PI;
            let value = 0.8 + 0.1 * (octaves[0](u, v) - 0.5) + 0.07 * (octaves[1](u, v) - 0.5) + 0.05 * (octaves[2](u, v) - 0.5);
            const sinLat = Math.sin(lat);
            const cosLat = Math.cos(lat);
            const ragged = 0.6 + 0.8 * edgeNoise(u, v); // irregular coastlines
            for (const m of maria) {
                const cosD = sinLat * m.sinLat + cosLat * m.cosLat * Math.cos(lon - m.lon);
                if (cosD <= m.cosR) continue;
                // 0 at the centre, 1 at the nominal radius (cheap stand-in for angular distance)
                const t = (1 - cosD) / (1 - m.cosR) / ragged;
                if (t < 1) value -= 0.22 * (1 - smooth(t)) * (0.7 + 0.6 * octaves[1](u, v));
            }
            tex[y * W + x] = value;
        }
    }

    // Craters: dark floor, bright raised rim. Widened by 1/cos(lat) to stay round on the sphere.
    for (let i = 0; i < 700; i++) {
        const cu = rand();
        const cv = 0.08 + rand() * 0.84;
        const radius = 0.0015 + Math.pow(rand(), 4) * 0.028; // in v units; many small, few large
        const lat = (0.5 - cv) * Math.PI;
        const stretch = 1 / Math.max(0.2, Math.cos(lat));
        const ry = radius * H;
        const rx = ry * stretch * 0.5;
        const cx = cu * W;
        const cy = cv * H;
        for (let y = Math.max(0, Math.floor(cy - ry * 1.4)); y <= Math.min(H - 1, Math.ceil(cy + ry * 1.4)); y++) {
            for (let dx = Math.floor(-rx * 1.4); dx <= Math.ceil(rx * 1.4); dx++) {
                const x = ((Math.floor(cx) + dx) % W + W) % W;
                const d = Math.hypot(dx / rx, (y - cy) / ry);
                if (d > 1.4) continue;
                // Bowl-shaped floor, soft rim and a faint ejecta halo; relief comes mostly from the bump shading
                let delta;
                if (d < 0.9) delta = -0.05 * smooth(1 - d / 0.9) - 0.015;
                else if (d < 1.1) delta = 0.035 * (1 - Math.abs(d - 1) / 0.1);
                else delta = 0.012 * (1 - (d - 1.1) / 0.3);
                tex[y * W + x] += delta * (0.7 + radius * 12);
            }
        }
    }

    cachedTexture = tex;
    return tex;
}

/** Per-pixel sphere geometry for a square canvas of `pixels` x `pixels`, computed once per size. */
export interface MoonGeometry {
    pixels: number;
    index: Uint32Array;  // pixel index in the canvas
    nx: Float32Array;
    nz: Float32Array;
    lon: Float32Array;   // longitude of the pixel before rotation
    row: Uint32Array;    // texture row offset (row * TEXTURE_WIDTH)
    alpha: Float32Array; // anti-aliased disc edge
}

export function moonGeometry(pixels: number): MoonGeometry {
    const r = pixels / 2;
    const index: number[] = [];
    const nx: number[] = [];
    const nz: number[] = [];
    const lon: number[] = [];
    const row: number[] = [];
    const alpha: number[] = [];
    for (let y = 0; y < pixels; y++) {
        for (let x = 0; x < pixels; x++) {
            const dx = (x + 0.5 - r) / r;
            const dy = (y + 0.5 - r) / r;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const a = Math.min(1, Math.max(0, (1 - dist) * r + 0.5));
            if (a <= 0) continue;
            // Edge pixels just outside the disc are clamped onto the rim
            const scale = dist > 1 ? 1 / dist : 1;
            const cx = dx * scale;
            const cy = dy * scale;
            const z = Math.sqrt(Math.max(0, 1 - cx * cx - cy * cy));
            const lat = Math.asin(Math.max(-1, Math.min(1, -cy)));
            const v = 0.5 - lat / Math.PI;
            index.push(y * pixels + x);
            nx.push(cx);
            nz.push(z);
            lon.push(Math.atan2(cx, z));
            row.push(Math.min(TEXTURE_HEIGHT - 1, Math.floor(v * TEXTURE_HEIGHT)) * TEXTURE_WIDTH);
            alpha.push(a);
        }
    }
    return {
        pixels,
        index: Uint32Array.from(index),
        nx: Float32Array.from(nx),
        nz: Float32Array.from(nz),
        lon: Float32Array.from(lon),
        row: Uint32Array.from(row),
        alpha: Float32Array.from(alpha),
    };
}

/**
 * Draws the moon into `out` (RGBA, pixels * pixels * 4), rotated by `rotation` radians around
 * its axis and lit for `phase`. The dark side keeps a faint bluish earthshine.
 */
export function renderMoon(out: Uint8ClampedArray, geometry: MoonGeometry, texture: Float32Array, phase: number, rotation: number) {
    const W = TEXTURE_WIDTH;
    const sun = sunDirection(phase);
    const twoPi = 2 * Math.PI;
    const { index, nx, nz, lon, row, alpha } = geometry;
    out.fill(0);
    for (let i = 0; i < index.length; i++) {
        let u = (lon[i] + rotation) / twoPi + 0.5;
        u -= Math.floor(u);
        const tx = (u * W) | 0;
        const base = row[i];
        const albedo = texture[base + tx];
        // Bump from the texture slope along the east-west tangent, so craters catch the light
        const slope = texture[base + ((tx + 1) % W)] - texture[base + ((tx - 1 + W) % W)];
        const tangentDotSun = nz[i] * sun.x - nx[i] * sun.z;
        const normalDotSun = nx[i] * sun.x + nz[i] * sun.z + slope * 2.5 * tangentDotSun * nz[i];

        const soft = normalDotSun <= -0.04 ? 0 : normalDotSun >= 0.1 ? 1 : smooth((normalDotSun + 0.04) / 0.14);
        const direct = Math.max(0, normalDotSun);
        const lit = soft * (0.12 + 0.88 * Math.pow(direct, 0.75));
        const limb = 0.8 + 0.2 * nz[i];
        const shade = albedo * lit * limb;
        const earthshine = albedo * 0.16 * limb;

        const p = index[i] * 4;
        out[p] = shade * 255 + earthshine * 120;
        out[p + 1] = shade * 247 + earthshine * 135;
        out[p + 2] = shade * 228 + earthshine * 170;
        out[p + 3] = alpha[i] * 255;
    }
}
