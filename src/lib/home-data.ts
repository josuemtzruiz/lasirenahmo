import { createClient } from '@supabase/supabase-js';
import type { Category, PublicReview, Service, TeamMember } from '@/types';
import { byOrder } from './booking';

const db = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });

export async function getTeam(): Promise<TeamMember[]> {
  const { data } = await db().rpc('get_team').throwOnError();
  return data as TeamMember[];
}

/** Todo lo público de la página de inicio. Si algo falla lanza error: Next conserva la última versión buena. */
export async function getHomeData() {
  const [categories, services, team, reviews] = await Promise.all([
    db().from('service_categories').select('*').order('sort_order').throwOnError(),
    db().from('services').select('*, service_images(id, url, alt, sort_order)').eq('is_active', true).order('price').throwOnError(),
    getTeam(),
    db().rpc('get_public_reviews').throwOnError(),
  ]);
  return {
    categories: categories.data as Category[],
    // Sin profesional asignada no se puede reservar, así que no se muestra.
    services: (services.data as Service[])
      .filter(s => team.some(t => t.service_ids.includes(s.id)))
      .map(s => ({ ...s, service_images: s.service_images.sort(byOrder) })),
    team,
    reviews: reviews.data as PublicReview[],
  };
}
