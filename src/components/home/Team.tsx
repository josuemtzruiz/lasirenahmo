import Avatar from '@/components/ui/Avatar';
import type { TeamMember } from '@/types';

export default function Team({ team }: { team: TeamMember[] }) {
  if (team.length === 0) return null;
  return (
    <section id="equipo" className="section">
      <h2 className="section-title">Quién te atiende</h2>
      <ul className="flex flex-wrap justify-center gap-6">
        {team.map(member => (
          <li key={member.id} className="card flex w-full max-w-xs flex-col items-center p-6 text-center">
            <Avatar url={member.avatar_url} size={112} />
            <h3 className="mt-4 text-xl font-bold">{member.full_name ?? 'Profesional'}</h3>
            {member.specialty && <p className="font-bold text-primary">{member.specialty}</p>}
            {member.bio && <p className="mt-2 text-muted-foreground">{member.bio}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
