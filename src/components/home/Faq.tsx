import { ChevronDown } from 'lucide-react';

const FAQS = [
  { q: '¿Cómo reservo una cita?', a: 'Elige uno o varios servicios, después el día y la hora, y confirma con tu cuenta. Puedes cambiar o cancelar en línea hasta 24 horas antes.' },
  { q: '¿Puedo hacerme varios servicios el mismo día?', a: 'Sí. Agrega todos los que quieras y te mostramos los horarios donde caben juntos. Si los hacen profesionales distintas, reserva una cita con cada una.' },
  { q: '¿Qué debo avisarles antes de mi cita?', a: 'Cuéntanos en las notas de tu reserva si tienes alergias, ojos sensibles, usas lentes de contacto, estás embarazada o necesitas apoyo para moverte. Si tienes una condición o cirugía reciente en los ojos, consulta primero con tu médico.' },
  { q: '¿Cuánto duran las extensiones de pestañas?', a: 'Depende del cuidado y el ciclo natural de tus pestañas, pero en promedio de 3 a 4 semanas. Recomendamos un retoque cada 2 o 3 semanas para mantenerlas perfectas.' },
  { q: '¿Duele el procedimiento?', a: 'No, es un proceso indoloro. La mayoría de nuestras clientas se relajan e incluso se duermen durante la aplicación.' },
  { q: '¿Puedo bañarme o lavarme la cara?', a: 'Sí, pero evita mojar las pestañas las primeras 24 a 48 horas para que el adhesivo se cure bien. Después puedes lavarte con normalidad.' },
  { q: '¿Dañan mis pestañas naturales?', a: 'No, cuando las aplica correctamente una profesional. Usamos adhesivos de alta calidad y extensiones ligeras. Es importante no jalarlas y acudir a que te las retiren.' },
  { q: '¿Cómo pago?', a: 'En el estudio, en efectivo o por transferencia. Por ahora no recibimos tarjeta.' },
];

export default function Faq() {
  return (
    <section id="preguntas" className="section max-w-3xl">
      <h2 className="section-title">Preguntas frecuentes</h2>
      <div className="space-y-3">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="card group">
            <summary className="flex min-h-14 list-none items-center justify-between gap-4 px-5 py-3 font-bold [&::-webkit-details-marker]:hidden">
              {q} <ChevronDown size={20} className="shrink-0 text-primary transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-5 pb-5">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
