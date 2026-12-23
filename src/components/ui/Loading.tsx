import Lashes from '@/components/lashes/Lashes';

export default function Loading({ children = 'Cargando…' }: { children?: string }) {
  return (
    <div role="status" className="flex flex-col items-center py-16">
      <Lashes restless className="w-28" /> <span className="sr-only">{children}</span>
    </div>
  );
}
