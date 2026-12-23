import Image from 'next/image';
import Lashes from '@/components/lashes/Lashes';
import type { ServiceImage } from '@/types';

/** Foto que llena su contenedor (que debe ser `relative`), o el dibujo de pestañas si todavía no hay. */
export default function ServicePhoto({ image, sizes, alt = '' }: { image?: ServiceImage; sizes: string; alt?: string }) {
  if (!image?.url) return <span className="absolute inset-0 flex justify-center bg-blush pt-[30%]"><Lashes className="h-fit w-1/2" /></span>;
  return <Image src={image.url} alt={alt && (image.alt || alt)} fill sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-105" />;
}
