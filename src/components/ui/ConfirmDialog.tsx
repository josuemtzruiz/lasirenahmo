'use client';

import type { ReactNode } from 'react';
import { useAction } from '@/hooks/useAction';
import ErrorText from './ErrorText';
import Modal from './Modal';

/** Pregunta antes de algo delicado. Si `onConfirm` falla, muestra el motivo y se queda abierto. */
export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: {
  title: string; children: ReactNode; confirmLabel: string; onConfirm: () => Promise<unknown>; onClose: () => void;
}) {
  const { busy, error, run } = useAction();
  return (
    <Modal title={title} onClose={onClose}>
      <div className="mb-6">{children}</div>
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={onClose} className="btn-outline">No, volver</button>
        <button type="button" disabled={busy} onClick={() => run(async () => { await onConfirm(); onClose(); })} className="btn-danger">
          {busy ? 'Un momento…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
