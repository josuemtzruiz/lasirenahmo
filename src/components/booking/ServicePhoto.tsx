import Image from 'next/image';
import type { ServiceImage } from '@/types';

/** Foto que llena su contenedor (que debe ser `relative`), o un fondo rosa si todavía no hay. */
export default function ServicePhoto({ image, sizes, alt = '' }: { image?: ServiceImage; sizes: string; alt?: string }) {
  if (!image?.url) return <span className="absolute inset-0 bg-gradient-to-br from-primary/60 to-blush" />;
  return <Image src={image.url} alt={alt && (image.alt || alt)} fill sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-105" />;
}
