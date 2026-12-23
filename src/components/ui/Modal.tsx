'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/** <dialog> nativo: el navegador atrapa el foco, cierra con Esc y lo devuelve al botón que lo abrió. */
export default function Modal({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      className={cn('mx-auto mb-0 mt-auto max-h-[94dvh] w-full overflow-y-auto rounded-t-3xl border bg-card text-foreground shadow-2xl backdrop:bg-black/70 sm:mb-auto sm:rounded-3xl', wide ? 'max-w-2xl' : 'max-w-lg')}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-card py-3 pl-6 pr-3">
        <h2 className="text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="btn-icon"><X size={22} /></button>
      </div>
      <div className="p-5 pb-8 sm:p-6">{children}</div>
    </dialog>
  );
}
