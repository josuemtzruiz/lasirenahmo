import Image from 'next/image';
import type { TeamMember } from '@/types';

export default function StaffPicker({ team, onSelect }: { team: TeamMember[]; onSelect: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-6">
      {team.map(member => (
        <li key={member.id}>
          <button type="button" onClick={() => onSelect(member.id)} className="group relative flex aspect-[3/4] w-full items-end overflow-hidden rounded-3xl bg-blush p-4 text-left text-white">
            {member.avatar_url
              ? <Image src={member.avatar_url} alt="" fill sizes="50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
              : <span aria-hidden className="absolute inset-0 flex items-center justify-center bg-primary font-heading text-9xl font-bold text-on-primary">{member.full_name?.[0]}</span>}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent to-50%" />
            <span className="relative font-heading text-2xl font-bold leading-tight sm:text-4xl">{member.full_name ?? 'Profesional'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
