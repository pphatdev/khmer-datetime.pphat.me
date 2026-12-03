'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * True in the browser after hydration, false during server rendering and the hydration pass.
 * Replaces the `useEffect(() => setMounted(true), [])` pattern without a cascading render.
 */
export function useIsClient(): boolean {
    return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

let clockSnapshot: Date | null = null;
let clockSecond = -1;

function subscribeClock(onTick: () => void) {
    const id = setInterval(onTick, 1000);
    return () => clearInterval(id);
}

function getClockSnapshot(): Date {
    // Return the same Date object within one second so React sees a stable snapshot.
    const second = Math.floor(Date.now() / 1000);
    if (second !== clockSecond || clockSnapshot === null) {
        clockSecond = second;
        clockSnapshot = new Date();
    }
    return clockSnapshot;
}

/**
 * Current time, updated every second in the browser. Null on the server and during hydration.
 */
export function useNow(): Date | null {
    return useSyncExternalStore(subscribeClock, getClockSnapshot, () => null);
}
