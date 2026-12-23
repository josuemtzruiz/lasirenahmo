'use client';

import type { ReactNode } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

export default function CopyButton({ text, children, className = 'btn-outline' }: { text: string; children: ReactNode; className?: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copiado. Pégalo en el chat.');
    } catch {
      toast.error('Tu navegador no dejó copiar.');
    }
  };
  return <button type="button" onClick={copy} className={className}><Copy size={18} /> {children}</button>;
}
