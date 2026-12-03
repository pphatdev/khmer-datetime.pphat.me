import { moonLitPath } from '@/lib/zodiac';
import { cn } from '@/lib/utils';

/**
 * A small moon showing the phase (0 = new, 0.5 = full, 1 = new). Decorative: the cell or
 * label next to it carries the text.
 */
export function MoonPhaseIcon({ phase, className, glow = false }: { phase: number; className?: string; glow?: boolean }) {
    return (
        <svg viewBox="-12 -12 24 24" aria-hidden="true" className={cn('shrink-0', className)}>
            <circle r={10} className="fill-neutral-800" />
            <path d={moonLitPath(phase, 10)} className={glow ? 'fill-amber-200' : 'fill-neutral-200'} />
            <circle r={10} fill="none" strokeWidth={1} className={glow ? 'stroke-amber-300/80' : 'stroke-white/15'} />
        </svg>
    );
}
