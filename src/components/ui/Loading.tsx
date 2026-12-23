import { LoaderCircle } from 'lucide-react';

export default function Loading({ children = 'Cargando…' }: { children?: string }) {
  return (
    <div role="status" className="flex flex-col items-center py-16">
      <LoaderCircle size={36} className="animate-spin text-primary motion-reduce:animate-none" /> <span className="sr-only">{children}</span>
    </div>
  );
}
