/** Texto para mostrar a la persona. P0001 son mensajes nuestros, escritos en la base de datos. */
export function errorMessage(error: unknown, fallback = 'Algo salió mal. Intenta de nuevo.'): string {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  if (code === 'P0001' && message) return message;
  console.error(error);
  return fallback;
}
