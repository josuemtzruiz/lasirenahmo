import { Star } from 'lucide-react';

export default function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} de 5 estrellas`} className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => <Star key={n} size={18} className={n <= rating ? 'fill-star text-star' : 'text-field'} />)}
    </span>
  );
}
