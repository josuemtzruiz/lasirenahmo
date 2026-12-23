'use client';

import { useState, type ComponentProps } from 'react';
import { formatPhone } from '@/lib/phone';

/** Teléfono a 10 dígitos con formato mientras se escribe. En el formulario viaja como "(662) 123-4567". */
export default function PhoneInput({ defaultValue, ...props }: Omit<ComponentProps<'input'>, 'defaultValue'> & { defaultValue?: string }) {
  const [value, setValue] = useState(formatPhone(defaultValue ?? ''));
  return (
    <input {...props} type="tel" inputMode="numeric" autoComplete="tel-national" value={value} onChange={e => setValue(formatPhone(e.target.value))}
      pattern="\(\d{3}\) \d{3}-\d{4}" title="Escribe los 10 dígitos, por ejemplo 662 123 4567" className="field" />
  );
}
