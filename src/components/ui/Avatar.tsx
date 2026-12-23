import Image from 'next/image';
import { User } from 'lucide-react';

export default function Avatar({ url, size = 64 }: { url: string | null; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-blush text-primary">
      {url ? <Image src={url} alt="" fill sizes={`${size}px`} className="object-cover" /> : <User size={size * 0.4} />}
    </span>
  );
}
