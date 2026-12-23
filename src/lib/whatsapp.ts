import { toInternationalFormat } from './phone';

/** Envía un WhatsApp con GreenAPI. Regresa el motivo si falla. En desarrollo, sin llaves, solo lo imprime. */
export async function sendWhatsApp(phone: string, message: string): Promise<{ error?: string }> {
  const { GREEN_API_ID_INSTANCE: id, GREEN_API_API_TOKEN: token, GREEN_API_URL: base = 'https://api.greenapi.com' } = process.env;
  if (!id || !token) {
    if (process.env.NODE_ENV === 'production') return { error: 'Falta configurar WhatsApp (GreenAPI).' };
    console.warn(`[WhatsApp de prueba] ${phone}\n${message}`);
    return {};
  }
  try {
    const response = await fetch(`${base}/waInstance${id}/sendMessage/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: `${toInternationalFormat(phone)}@c.us`, message }),
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return {};
    if (response.status === 466) return { error: 'Se alcanzó el límite del plan de GreenAPI (el gratuito solo permite 3 contactos al mes).' };
    return { error: `WhatsApp no aceptó el mensaje (código ${response.status}).` };
  } catch {
    return { error: 'No hubo respuesta de WhatsApp. Intenta de nuevo.' };
  }
}
