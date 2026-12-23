import Avatar from '@/components/ui/Avatar';
import type { TeamMember } from '@/types';

export default function StaffPicker({ team, onSelect }: { team: TeamMember[]; onSelect: (id: string) => void }) {
  return (
    <ul className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
      {team.map(member => (
        <li key={member.id}>
          <button type="button" onClick={() => onSelect(member.id)} className="card flex w-full items-center gap-4 p-4 text-left hover:border-primary hover:bg-blush">
            <Avatar url={member.avatar_url} />
            <span>
              <span className="block text-lg font-bold">{member.full_name ?? 'Profesional'}</span>
              {member.specialty && <span className="text-muted-foreground">{member.specialty}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
