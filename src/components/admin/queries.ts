'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { addDays, format, parseISO } from 'date-fns';
import { byOrder } from '@/lib/booking';
import { studioToday } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { useAction } from '@/hooks/useAction';
import type { Appointment, AppointmentStatus, Category, Profile, Service } from '@/types';

/** Citas del último año en adelante. Se refrescan solas cada minuto. RLS decide cuáles ve cada quien. */
export const useAppointments = () => useQuery({
  queryKey: ['admin', 'appointments'],
  queryFn: async () => (await supabase.from('appointments').select('*, appointment_services(*)')
    .gte('starts_at', format(addDays(parseISO(studioToday()), -365), 'yyyy-MM-dd'))
    .order('starts_at').limit(5000).throwOnError()).data as unknown as Appointment[],
  refetchInterval: 60_000,
});

export type AdminService = Service & { staff_services: { staff_id: string }[] };

export const useServices = () => useQuery({
  queryKey: ['admin', 'services'],
  queryFn: async () => {
    const { data } = await supabase.from('services').select('*, service_images(id, url, alt, sort_order), staff_services(staff_id)').order('name').throwOnError();
    return (data as unknown as AdminService[]).map(s => ({ ...s, service_images: s.service_images.sort(byOrder) }));
  },
});

export const useCategories = () => useQuery({
  queryKey: ['admin', 'categories'],
  queryFn: async () => (await supabase.from('service_categories').select('*').order('sort_order').throwOnError()).data as Category[],
});

/** Admin y profesionales. Una profesional solo se ve a sí misma. */
export const useStaff = () => useQuery({
  queryKey: ['admin', 'staff'],
  queryFn: async () => (await supabase.from('profiles').select('*').in('role', ['admin', 'staff']).order('full_name').throwOnError()).data as Profile[],
});

/** Lo que cambia al agendar, mover o cerrar una cita. */
export function useRefreshAgenda() {
  const queryClient = useQueryClient();
  return () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin', 'appointments'] }),
    queryClient.invalidateQueries({ queryKey: ['slots'] }),
  ]);
}

const DONE: Partial<Record<AppointmentStatus, string>> = { confirmed: 'Confirmada', completed: 'Realizada', no_show: 'No asistió', cancelled: 'Cancelada' };

export function useSetStatus() {
  const refresh = useRefreshAgenda();
  const { busy, error, run } = useAction();
  const setStatus = (id: string, status: AppointmentStatus, onDone?: () => void) => run(async () => {
    await supabase.from('appointments').update({ status }).eq('id', id).select('id').single().throwOnError();
    toast.success(DONE[status]);
    onDone?.();
    await refresh();
  });
  return { busy, error, setStatus };
}
