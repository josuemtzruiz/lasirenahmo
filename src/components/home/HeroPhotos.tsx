'use client';

import { useEffect, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

const EVERY = 5000;

/** Fotos de portada que se van turnando. Se pueden pausar; con "reducir movimiento" no avanzan solas. */
export default function HeroPhotos({ photos }: { photos: { src: string | StaticImageData; alt: string }[] }) {
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const many = photos.length > 1;

  useEffect(() => {
    if (!many || !ready || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setCurrent(i => (i + 1) % photos.length), EVERY);
    return () => clearInterval(timer);
  }, [many, ready, paused, photos.length]);

  return (
    <>
      {photos.map((photo, i) => (i === 0 || ready) && (
        <Image key={i} src={photo.src} alt={photo.alt} aria-hidden={i !== current} fill priority={i === 0} loading={i === 0 ? undefined : 'eager'} onLoad={() => setReady(true)}
          sizes="(max-width: 768px) 100vw, 55vw" className={cn('object-cover transition-opacity duration-1000', i === current ? 'opacity-100' : 'opacity-0')} />
      ))}
      {many && (
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Reanudar las fotos' : 'Pausar las fotos'}
          className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white motion-reduce:hidden">
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
      )}
    </>
  );
}
