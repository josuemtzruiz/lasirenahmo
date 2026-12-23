import { Loader2 } from 'lucide-react';

export default function Loading({ children = 'Cargando…' }: { children?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
      <Loader2 className="animate-spin text-primary" size={28} /> {children}
    </div>
  );
}
