/** Solo deja redirigir dentro del sitio: "//otro.com" o "@otro.com" caen en el inicio. */
export function safePath(next: string | null, origin: string): string {
  if (!next?.startsWith('/')) return '/';
  const url = new URL(next, origin);
  return url.origin === origin ? url.pathname + url.search + url.hash : '/';
}

/** URL a la que Supabase regresa después de Google o de un correo. */
export const callbackUrl = (next: string) =>
  `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
