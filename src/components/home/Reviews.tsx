import Stars from '@/components/ui/Stars';
import type { PublicReview } from '@/types';

export default function Reviews({ reviews }: { reviews: PublicReview[] }) {
  if (reviews.length === 0) return null;
  return (
    <section id="opiniones" className="section">
      <h2 className="section-title">Lo que dicen nuestras clientas</h2>
      <ul className="grid gap-4 md:grid-cols-2">
        {reviews.map(review => (
          <li key={review.id} className="card p-6">
            <Stars rating={review.rating} />
            {review.comment && <p className="my-3">“{review.comment}”</p>}
            <p className="font-bold">{review.author}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
