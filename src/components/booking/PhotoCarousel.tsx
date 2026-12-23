'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ServiceImage } from '@/types';
import ServicePhoto from './ServicePhoto';

/** Fotos que se deslizan con el dedo; con mouse salen flechas. Al cargar la primera se adelantan las demás. */
export default function PhotoCarousel({ photos, name, start = 0, whole, onOpen }: {
  photos: ServiceImage[]; name: string; start?: number; whole?: boolean; onOpen?: (index: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(start);
  const [ready, setReady] = useState(start > 0);
  const many = photos.length > 1;

  // Un cuadro después: dentro de un <dialog> recién montado el ancho todavía es 0.
  useEffect(() => {
    const frame = requestAnimationFrame(() => track.current?.scrollTo({ left: start * track.current.clientWidth, behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, [start]);
  const go = (index: number) => track.current!.scrollTo({ left: index * track.current!.clientWidth });

  const arrow = (to: number, label: string, side: string, Icon: typeof ChevronLeft) => (
    <button type="button" aria-label={`${label} de ${name}`} disabled={!photos[to]} onClick={() => go(to)}
      className={cn('absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-lg disabled:invisible', whole ? 'flex' : 'pointer-fine:flex', side)}>
      <Icon size={26} />
    </button>
  );

  return (
    <div className="absolute inset-0">
      <div ref={track} role="group" aria-label={`Fotos de ${name}`} tabIndex={many ? 0 : undefined}
        onScroll={e => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onClick={onOpen && (() => onOpen(current))}
        onKeyDown={onOpen && (e => { if (e.key === 'Enter') onOpen(current); })}
        className={cn('no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth focus-visible:-outline-offset-4', onOpen && 'cursor-pointer')}>
        {(many ? photos : [photos[0]]).map((photo, i) => (
          <div key={photo?.id ?? 'vacia'} className="relative h-full w-full shrink-0 snap-center snap-always bg-blush">
            {(i === 0 || ready) && <ServicePhoto image={photo} whole={whole} eager={whole || i > 0} onLoad={() => setReady(true)} alt={`${name}, foto ${i + 1}`} />}
          </div>
        ))}
      </div>
      {many && (
        <>
          {arrow(current - 1, 'Foto anterior', 'left-3', ChevronLeft)}
          {arrow(current + 1, 'Foto siguiente', 'right-3', ChevronRight)}
          <div aria-hidden className={cn('pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-2', whole ? 'bottom-3 left-1/2 -translate-x-1/2' : 'right-3 top-16 @xs:left-3 @xs:right-auto @xs:top-3')}>
            {photos.map((p, i) => <span key={p.id} className={cn('h-2 rounded-full bg-white transition-all', i === current ? 'w-5' : 'w-2 opacity-60')} />)}
          </div>
        </>
      )}
    </div>
  );
}
