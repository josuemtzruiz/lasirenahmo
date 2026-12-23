'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { animateLashes } from './animate';
import { LASH_COUNT, lashPath, lidPath } from './geometry';

/**
 * Párpado cerrado con pestañas que aletean. `progress` (0 a 1) es qué tan largas las lleva.
 * Con "reducir movimiento" activado se quedan quietas.
 */
export default function Lashes({ progress = 1, restless = false, className }: { progress?: number; restless?: boolean; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const motion = useRef<ReturnType<typeof animateLashes>>(null);
  // React solo pinta el primer cuadro; después el movimiento lo lleva animateLashes.
  const [start] = useState(progress);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const running = animateLashes(svg.current!, start, restless);
    motion.current = running;
    if (start === 1) running.flutter();
    return () => { running.stop(); motion.current = null; };
  }, [start, restless]);

  useEffect(() => {
    if (motion.current) { motion.current.setProgress(progress); return; }
    svg.current!.querySelectorAll('[data-part="lash"]').forEach((lash, i) => lash.setAttribute('d', lashPath(i, 0, 0, progress)));
  }, [progress]);

  return (
    <svg ref={svg} viewBox="-12 54 228 96" aria-hidden className={cn('w-44 overflow-visible', className)}>
      <path data-part="lid" d={lidPath(0)} className="stroke-primary" strokeWidth="5" strokeLinecap="round" fill="none" />
      <g className="fill-primary">
        {Array.from({ length: LASH_COUNT }, (_, i) => <path key={i} data-part="lash" d={lashPath(i, 0, 0, start)} />)}
      </g>
    </svg>
  );
}
