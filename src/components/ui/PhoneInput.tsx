'use client';

import { useState, type ComponentProps } from 'react';
import { formatPhone } from '@/lib/phone';

type Props = Omit<ComponentProps<'input'>, 'defaultValue'> & { defaultValue?: string; onValue?: (digits: string) => void };

/** Teléfono a 10 dígitos con formato mientras se escribe. En el formulario viaja como "(662) 123-4567". */
export default function PhoneInput({ defaultValue, onValue, ...props }: Props) {
  const [value, setValue] = useState(formatPhone(defaultValue ?? ''));
  const change = (text: string) => {
    const next = formatPhone(text);
    setValue(next);
    onValue?.(next.replace(/\D/g, ''));
  };
  return (
    <input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="662 123 4567" pattern="\(\d{3}\) \d{3}-\d{4}" title="Son 10 dígitos"
      {...props} value={value} onChange={e => change(e.target.value)} className="field" />
  );
}
