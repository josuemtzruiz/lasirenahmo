import Stars from '@/components/ui/Stars';
import type { PublicReview } from '@/types';

export default function Reviews({ reviews }: { reviews: PublicReview[] }) {
  const written = reviews.filter(r => r.comment);
  if (written.length === 0) return null;
  return (
    <section id="opiniones" aria-label="Opiniones" className="section">
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4">
        {written.map(review => (
          <li key={review.id} className="flex w-[85%] max-w-md shrink-0 snap-center flex-col justify-between gap-6 rounded-3xl bg-card p-7">
            <p className="font-heading text-2xl font-bold leading-snug">“{review.comment}”</p>
            <div className="flex items-center justify-between"><strong>{review.author}</strong><Stars rating={review.rating} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
