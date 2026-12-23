import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { TeamMember } from '@/types';

export default function Team({ team }: { team: TeamMember[] }) {
  if (team.length === 0) return null;
  const alone = team.length === 1;
  return (
    <section id="equipo" aria-label="Quién te atiende" className="bg-primary text-on-primary">
      <ul className={cn('mx-auto max-w-6xl', !alone && 'grid gap-4 px-4 py-16 sm:grid-cols-2', team.length > 2 && 'lg:grid-cols-3')}>
        {team.map(member => (
          <li key={member.id} className={cn(alone && 'items-end md:grid md:grid-cols-2')}>
            <div className={cn('relative aspect-square overflow-hidden', !alone && 'rounded-3xl')}>
              {member.avatar_url
                ? <Image src={member.avatar_url} alt="" fill sizes="(max-width: 768px) 100vw, 576px" className="object-cover" />
                : <span className="flex h-full items-center justify-center bg-on-primary/10 font-heading text-9xl font-bold">{member.full_name?.[0] ?? 'S'}</span>}
            </div>
            <div className={alone ? 'px-4 py-10 md:p-12' : 'pb-6 pt-4'}>
              <h2 className={alone ? 'text-6xl leading-[0.9] md:text-8xl' : 'text-4xl leading-none'}>{member.full_name ?? 'Profesional'}</h2>
              <p className="mt-4 text-xl font-bold">{[member.specialty, member.bio].filter(Boolean).join('. ')}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
