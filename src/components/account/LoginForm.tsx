'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { AuthError } from '@supabase/supabase-js';
import ErrorText from '@/components/ui/ErrorText';
import PasswordInput from '@/components/ui/PasswordInput';
import { callbackUrl } from '@/lib/redirect';
import { supabase } from '@/lib/supabase';

type Mode = 'login' | 'register' | 'forgot';

const SUBMIT: Record<Mode, string> = { login: 'Entrar', register: 'Crear mi cuenta', forgot: 'Enviarme el correo' };
const ERRORS: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no coinciden.',
  email_not_confirmed: 'Falta confirmar tu correo. Busca nuestro mensaje en tu bandeja o en spam.',
  user_already_exists: 'Ese correo ya tiene cuenta. Entra con tu contraseña.',
  weak_password: 'Usa una contraseña de al menos 8 caracteres.',
  over_email_send_rate_limit: 'Ya te enviamos un correo. Espera un momento antes de pedir otro.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
};

/** `next`: a dónde volver después de Google o del correo de confirmación. */
export default function LoginForm({ next, onDone, staffOnly }: { next: string; onDone?: () => void; staffOnly?: boolean }) {
  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const changeMode = (m: Mode) => { setMode(m); setError(''); setNotice(''); };
  const fail = (e: AuthError) => setError(ERRORS[e.code ?? ''] ?? 'No pudimos continuar. Intenta de nuevo.');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    setBusy(true);
    setError('');
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) fail(error); else onDone?.();
    } else if (mode === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: String(form.get('name')).trim() }, emailRedirectTo: callbackUrl(next) },
      });
      if (error) fail(error);
      else if (data.session) onDone?.();
      else setNotice(`Te enviamos un correo a ${email}. Ábrelo en este mismo dispositivo para confirmar tu cuenta y seguir.`);
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: callbackUrl('/nueva-clave') });
      if (error) fail(error); else setNotice('Si ese correo tiene cuenta, en unos minutos te llega un enlace para cambiar tu contraseña.');
    }
    setBusy(false);
  };

  const google = async () => {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl(next) } });
    if (error) fail(error);
  };

  if (notice) {
    return (
      <div className="text-center">
        <p role="status" className="mb-4 rounded-xl bg-blush p-4">{notice}</p>
        <button type="button" onClick={() => changeMode('login')} className="btn-quiet">Volver a entrar</button>
      </div>
    );
  }

  return (
    <div>
      {mode !== 'forgot' && (
        <>
          <button type="button" onClick={google} className="btn w-full border-2 border-field hover:bg-blush"><GoogleLogo /> Continuar con Google</button>
          <p className="my-5 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o con tu correo</p>
        </>
      )}
      <form onSubmit={submit} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="label">Nombre</label>
            <input id="auth-name" name="name" required minLength={2} maxLength={100} autoComplete="name" className="field" />
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className="label">Correo</label>
          <input id="auth-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        {mode !== 'forgot' && (
          <div>
            <label htmlFor="auth-password" className="label">Contraseña</label>
            <PasswordInput id="auth-password" name="password" minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
            {mode === 'register' && <p className="hint">Mínimo 8 caracteres.</p>}
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Un momento…' : SUBMIT[mode]}</button>
      </form>
      {mode === 'register' && (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Al crear tu cuenta aceptas los <Link href="/terms" target="_blank" className="link">Términos</Link> y el <Link href="/privacy" target="_blank" className="link">Aviso de privacidad</Link>.
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-x-2">
        {mode === 'login' && !staffOnly && <button type="button" onClick={() => changeMode('register')} className="btn-quiet">Crear cuenta</button>}
        {mode === 'login' && <button type="button" onClick={() => changeMode('forgot')} className="btn-quiet">Olvidé mi contraseña</button>}
        {mode !== 'login' && <button type="button" onClick={() => changeMode('login')} className="btn-quiet">Ya tengo cuenta</button>}
      </div>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}
