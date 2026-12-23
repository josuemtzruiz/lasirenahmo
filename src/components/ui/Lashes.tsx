import { cn } from '@/lib/utils';

const COUNT = 17;
const LASHES = Array.from({ length: COUNT }, (_, i) => {
  const t = i / (COUNT - 1);
  const angle = Math.PI * (1.14 + 0.72 * t);
  const point = (r: number, a: number) => `${(100 + r * 1.15 * Math.cos(a)).toFixed(1)} ${(104 + r * Math.sin(a)).toFixed(1)}`;
  const length = 24 + 14 * t;
  const curl = (t - 0.35) * 0.3;
  return `M${point(60, angle)} Q${point(60 + length * 0.6, angle)} ${point(60 + length, angle + curl)}`;
});

/** Pestañas que se van llenando: el avance de la reserva (0 a 1). */
export default function Lashes({ progress = 1, className }: { progress?: number; className?: string }) {
  return (
    <svg viewBox="22 2 160 82" aria-hidden className={cn('w-36', className)} fill="none" strokeLinecap="round">
      <path d="M37 78 Q100 12 163 78" className="stroke-field" strokeWidth="2.5" />
      {LASHES.map((d, i) => (
        <path key={d} d={d} strokeWidth="3" className={cn('transition-colors duration-500', i / (COUNT - 1) <= progress ? 'stroke-primary' : 'stroke-border')} />
      ))}
    </svg>
  );
}
