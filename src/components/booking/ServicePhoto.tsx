import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { ServiceImage } from '@/types';

/** Mismo tamaño en tarjeta y galería: lo que ya se descargó en una abre al instante en la otra. */
export const PHOTO_SIZES = '(max-width: 640px) 100vw, 640px';

/** Foto que llena su contenedor (que debe ser `relative`), o un fondo rosa si todavía no hay. */
export default function ServicePhoto({ image, sizes = PHOTO_SIZES, alt = '', whole, eager, onLoad }: {
  image?: ServiceImage; sizes?: string; alt?: string; whole?: boolean; eager?: boolean; onLoad?: () => void;
}) {
  if (!image?.url) return <span className="absolute inset-0 bg-gradient-to-br from-primary/60 to-blush" />;
  return (
    <Image src={image.url} alt={alt && (image.alt || alt)} fill sizes={sizes} loading={eager ? 'eager' : 'lazy'} onLoad={onLoad} draggable={false}
      className={cn(whole ? 'object-contain' : 'object-cover')} />
  );
}
