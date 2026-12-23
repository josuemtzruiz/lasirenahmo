import type { Metadata } from 'next';
import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';

export const metadata: Metadata = { title: 'Aviso de privacidad' };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-4xl font-bold">Aviso de privacidad</h1>
        <p className="mb-10 mt-2 text-muted-foreground">Última actualización: 23 de diciembre, 2026</p>
        <div className="space-y-8 leading-relaxed">
          <section>
          <h2 className="mb-3 text-2xl font-bold">1. Introducción</h2>
          <p>
          En <strong>La Sirena</strong>, valoramos tu privacidad y nos comprometemos a proteger tus datos personales. Esta política describe cómo recopilamos, usamos y resguardamos tu información cuando utilizas nuestros servicios de reserva y navegación.
          </p>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">2. Información que Recopilamos</h2>
          <p>Recopilamos información necesaria para la prestación de nuestros servicios de belleza, incluyendo:</p>
          <ul className="list-disc space-y-2 pl-6">
          <li><strong>Datos de Identificación:</strong> Nombre completo.</li>
          <li><strong>Datos de Contacto:</strong> Correo electrónico y número de teléfono.</li>
          <li><strong>Información de Reserva:</strong> Tipo de servicio, fecha, hora y notas adicionales.</li>
          <li><strong>Datos de salud que tú decidas contarnos:</strong> Por ejemplo alergias, ojos sensibles o embarazo, en las notas de tu reserva. Es opcional, solo los ve el equipo que te atiende y los usamos únicamente para cuidarte durante el servicio.</li>
          <li><strong>Datos de Autenticación:</strong> Si utilizas Google Login, recibimos tu nombre y correo electrónico vinculados a tu cuenta de Google.</li>
          </ul>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">3. Uso de la Información</h2>
          <p>Utilizamos tus datos exclusivamente para:</p>
          <ul className="list-disc space-y-2 pl-6">
          <li>Gestionar y confirmar tus citas de belleza.</li>
          <li>Enviarte recordatorios y notificaciones sobre tus reservas.</li>
          <li>Mejorar nuestra atención y personalizar tu experiencia en el estudio.</li>
          <li>Contactarte en caso de cambios imprevistos en tu reserva.</li>
          </ul>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">4. Protección de Datos</h2>
          <p>
          Implementamos medidas de seguridad técnicas y organizativas para proteger tus datos contra acceso no autorizado, alteración o pérdida. No vendemos ni compartimos tu información personal con terceros para fines comerciales ajenos a La Sirena. Para operar usamos Supabase (base de datos y cuentas), Vercel (alojamiento), Google (inicio de sesión y mapa) y GreenAPI (mensajes de WhatsApp). Solo usamos cookies necesarias para mantener tu sesión.
          </p>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">5. Tus Derechos</h2>
          <p>
          Tienes derecho a acceder, rectificar o solicitar la eliminación de tus datos personales de nuestra base de datos en cualquier momento. Puedes ejercer estos derechos contactándonos a través de nuestros canales oficiales.
          </p>
          </section>
          <section>
          <p>Si tienes dudas sobre esta política, contáctanos en nuestro estudio en Hermosillo, Sonora.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
