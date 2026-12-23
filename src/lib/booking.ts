import type { Appointment, Service, TeamMember } from '@/types';

export const MAX_SERVICES = 6;

/** Profesionales que hacen TODOS los servicios elegidos (una cita la atiende una sola persona). */
export const teamFor = (team: TeamMember[], serviceIds: string[]) =>
  team.filter(member => serviceIds.every(id => member.service_ids.includes(id)));

export const totals = (services: Service[]) => ({
  price: services.reduce((sum, s) => sum + Number(s.price), 0),
  minutes: services.reduce((sum, s) => sum + s.duration_minutes, 0),
});

/** "Clásicas + Diseño de cejas" */
export const serviceNames = (appointment: Pick<Appointment, 'appointment_services'>) =>
  [...appointment.appointment_services].sort((a, b) => a.position - b.position).map(s => s.name).join(' + ') || 'Servicio';

export const byOrder = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;
