import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import type { ServiceImage } from '@/types';

/** Foto que llena su contenedor (que debe ser `relative`), o un adorno si todavía no hay. */
export default function ServicePhoto({ image, sizes, alt = '' }: { image?: ServiceImage; sizes: string; alt?: string }) {
  if (!image) return <span className="absolute inset-0 flex items-center justify-center bg-blush text-primary"><Sparkles size={32} /></span>;
  return <Image src={image.url} alt={alt && (image.alt || alt)} fill sizes={sizes} className="object-cover" />;
}
