import { Plus } from 'lucide-react';

const FAQS = [
  { q: '¿Qué debo avisarles antes de mi cita?', a: 'Si tienes alergias, ojos sensibles, usas lentes de contacto, estás embarazada o necesitas apoyo para moverte: escríbelo en la nota de tu cita. Con una condición o cirugía reciente en los ojos, pregunta antes a tu médico.' },
  { q: '¿Cuánto duran las extensiones de pestañas?', a: 'Depende del cuidado y el ciclo natural de tus pestañas, pero en promedio de 3 a 4 semanas. Recomendamos un retoque cada 2 o 3 semanas para mantenerlas perfectas.' },
  { q: '¿Duele el procedimiento?', a: 'No, es un proceso indoloro. La mayoría de nuestras clientas se relajan e incluso se duermen durante la aplicación.' },
  { q: '¿Puedo bañarme o lavarme la cara?', a: 'Sí, pero evita mojar las pestañas las primeras 24 a 48 horas para que el adhesivo se cure bien. Después puedes lavarte con normalidad.' },
  { q: '¿Dañan mis pestañas naturales?', a: 'No, cuando las aplica correctamente una profesional. Usamos adhesivos de alta calidad y extensiones ligeras. Es importante no jalarlas y acudir a que te las retiren.' },
  { q: '¿Cómo pago?', a: 'En el estudio, en efectivo o por transferencia. Por ahora no recibimos tarjeta.' },
];

export default function Faq() {
  return (
    <section id="preguntas" className="section grid gap-x-16 md:grid-cols-[1fr_1.4fr]">
      <h2 className="section-title">¿Dudas?</h2>
      <div className="divide-y border-y">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group">
            <summary className="flex min-h-18 list-none items-center justify-between gap-4 py-4 text-xl font-bold [&::-webkit-details-marker]:hidden">
              {q} <Plus size={24} className="shrink-0 text-primary transition-transform group-open:rotate-45" />
            </summary>
            <p className="pb-6 text-lg">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
