import type { Metadata } from 'next';
import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';

export const metadata: Metadata = { title: 'Términos del servicio' };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-4xl font-bold">Términos del servicio</h1>
        <p className="mb-10 mt-2 text-muted-foreground">Última actualización: 13 de abril, 2026</p>
        <div className="space-y-8 leading-relaxed">
          <section>
          <h2 className="mb-3 text-2xl font-bold">1. Aceptación de los Términos</h2>
          <p>
          Al acceder y utilizar el sitio web y los servicios de reserva de <strong>La Sirena</strong>, aceptas cumplir con estas Condiciones del Servicio. Si no estás de acuerdo con alguno de estos términos, por favor abstente de utilizar nuestra plataforma.
          </p>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">2. Servicios y Reservas</h2>
          <p>
          La Sirena ofrece servicios de pestañas, cejas, maquillaje, peinado y belleza. Las citas están sujetas a disponibilidad y deben ser confirmadas a través de nuestro sistema. Nos reservamos el derecho de modificar los precios o descripciones de los servicios en cualquier momento previa notificación.
          </p>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">3. Política de Cancelación y Retrasos</h2>
          <p>Para mantener la calidad de nuestro servicio:</p>
          <ul className="list-disc space-y-2 pl-6">
          <li><strong>Cancelaciones:</strong> Deben realizarse con al menos 24 horas de antelación.</li>
          <li><strong>Retrasos:</strong> Si llegas más de 15 minutos tarde, es posible que debamos reasignar tu cita para no afectar a otras clientas.</li>
          <li><strong>Inasistencias:</strong> Las inasistencias sin previo aviso pueden afectar tu capacidad de realizar futuras reservas.</li>
          </ul>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">4. Uso de la Cuenta</h2>
          <p>
          Al registrarte mediante correo electrónico o Google Login, eres responsable de la confidencialidad de tu sesión. La Sirena se reserva el derecho de suspender cuentas que hagan un uso indebido del sistema de reservas (e.g., spam de citas).
          </p>
          </section>
          <section>
          <h2 className="mb-3 text-2xl font-bold">5. Limitación de Responsabilidad</h2>
          <p>
          La Sirena no se hace responsable por daños indirectos derivados del uso de este sitio web. Nos esforzamos por garantizar que la información sea precisa, pero no garantizamos la disponibilidad ininterrumpida del sistema de reservas online.
          </p>
          </section>
          <section>
          <p>Gracias por elegir La Sirena. Estamos comprometidos con realzar tu mirada con profesionalismo y elegancia.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
