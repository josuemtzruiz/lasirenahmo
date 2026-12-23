export type Role = 'admin' | 'staff' | 'user';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  avatar_url: string | null;
  bio: string | null;
  specialty: string | null;
  is_visible: boolean;
}

/** Lo que cualquiera puede ver del equipo (función get_team). */
export interface TeamMember extends Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'bio' | 'specialty'> {
  service_ids: string[];
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  author: string;
}

export interface Category {
  id: string;
  name: string;
  sort_order: number;
}

export interface ServiceImage {
  id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export interface Service {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  /** Ordenadas: la primera es la portada. */
  service_images: ServiceImage[];
}

/** Copia de cada servicio al momento de reservar. */
export interface AppointmentService {
  position: number;
  service_id: string | null;
  name: string;
  price: number;
  duration_minutes: number;
}

export interface Appointment {
  id: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  user_id: string | null;
  staff_id: string;
  /** Total de la cita. */
  price_at_booking: number | null;
  duration_minutes: number;
  /** Hora local del estudio, ej. 2026-12-24T13:00:00 */
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
  reminder_sent_at: string | null;
  /** Llave del enlace para confirmar o cancelar. */
  confirmation_token: string;
  appointment_services: AppointmentService[];
}

export interface WorkShift {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface DayOverride {
  id: string;
  override_date: string;
  start_time: string | null;
  end_time: string | null;
  is_off_day: boolean;
}
