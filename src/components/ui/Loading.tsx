import Lashes from './Lashes';

export default function Loading({ children = 'Cargando…' }: { children?: string }) {
  return (
    <div role="status" className="flex flex-col items-center py-16">
      <Lashes className="w-24 animate-pulse" /> <span className="sr-only">{children}</span>
    </div>
  );
}
