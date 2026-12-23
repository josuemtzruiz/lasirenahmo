'use client';

import { createContext, Fragment, useState, type ReactNode } from 'react';

/** Cuando hay función, el contenido ya se cerró y debe llamarla al terminar su animación de salida. */
export const ExitContext = createContext<(() => void) | null>(null);

/** Envuelve `{abierto && <Dialogo />}` para que el diálogo alcance a animar su salida antes de quitarse. */
export default function Presence({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<{ node: ReactNode; open: boolean; id: number }>({ node: null, open: false, id: 0 });
  const open = Boolean(children);

  // Cada apertura estrena `id`: así no hereda nada de la anterior si todavía iba saliendo.
  if (open && (shown.node !== children || !shown.open)) setShown({ node: children, open, id: shown.open ? shown.id : shown.id + 1 });
  if (!open && shown.open) setShown({ ...shown, open });

  if (!shown.node) return null;
  return (
    <ExitContext value={shown.open ? null : () => setShown(s => (s.open ? s : { ...s, node: null }))}>
      <Fragment key={shown.id}>{shown.node}</Fragment>
    </ExitContext>
  );
}
