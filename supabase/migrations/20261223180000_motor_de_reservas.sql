-- Motor de reservas en la base de datos. Se aplica JUNTO con el despliegue del código nuevo:
-- desde aquí las clientas ya no escriben directo en `appointments`, usan las funciones de abajo.

create extension if not exists btree_gist with schema extensions;

-- ---------- Configuración ----------
insert into public.business_settings (key, value) values ('booking_policy', jsonb_build_object(
  'cancel_hours', 24,        -- igual que en Términos y Condiciones
  'min_notice_minutes', 60,  -- anticipación mínima para reservar
  'slot_step_minutes', 60,   -- cada cuánto empieza un horario
  'max_days_ahead', 120))
on conflict (key) do nothing;

create or replace function private.policy(p_key text) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select (value ->> p_key)::integer from public.business_settings where key = 'booking_policy'),
    case p_key when 'cancel_hours' then 24 when 'min_notice_minutes' then 60
               when 'slot_step_minutes' then 60 when 'max_days_ahead' then 120 end);
$$;

-- Hora de Hermosillo, sin depender del reloj del navegador.
create or replace function private.local_now() returns timestamp
language sql stable set search_path = '' as $$
  select now() at time zone 'America/Hermosillo';
$$;

-- ---------- Duración en minutos ----------
-- El texto libre fallaba: "2" se interpretaba como 2 minutos.
alter table public.services add column duration_minutes integer;
update public.services set duration_minutes = coalesce(case
  when duration ~* '^\s*\d+(\.\d+)?\s*h' then round((substring(duration from '\d+(?:\.\d+)?'))::numeric * 60)
  when duration ~* '^\s*\d+\s*m' then (substring(duration from '\d+'))::numeric
  when duration ~ '^\s*\d+(\.\d+)?\s*$' then
    case when trim(duration)::numeric <= 12 then round(trim(duration)::numeric * 60) else trim(duration)::numeric end
end, 60)::integer;
update public.services set duration_minutes = 60 where duration_minutes not between 15 and 720;
alter table public.services
  alter column duration_minutes set not null,
  alter column duration_minutes set default 60,
  add constraint services_duration_check check (duration_minutes between 15 and 720),
  add constraint services_price_check check (price >= 0);
comment on column public.services.duration is 'Obsoleta: usar duration_minutes.';

-- ---------- Categorías, fotos y qué hace cada profesional ----------
create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 2 and 60),
  sort_order integer not null default 0
);
insert into public.service_categories (name, sort_order) values
  ('Pestañas', 1), ('Cejas', 2), ('Maquillaje y peinado', 3);

alter table public.services add column category_id uuid references public.service_categories(id) on delete restrict;
update public.services set category_id = (select id from public.service_categories where name = 'Pestañas');
alter table public.services alter column category_id set not null;

create table public.staff_services (
  staff_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  primary key (staff_id, service_id)
);
create index staff_services_service_idx on public.staff_services (service_id);
-- Punto de partida: quien ya atiende hace todos los servicios que existen hoy.
insert into public.staff_services
select p.id, s.id from public.profiles p cross join public.services s
where p.role = 'staff' or (p.role = 'admin' and p.is_visible);

-- La portada es la primera foto. `image_url` e `is_primary` quedan obsoletas.
insert into public.service_images (service_id, url, sort_order, is_primary)
select s.id, s.image_url, 0, true from public.services s
where s.image_url is not null and not exists (select 1 from public.service_images i where i.service_id = s.id);
update public.service_images set sort_order = -1 where is_primary;
alter table public.service_images alter column sort_order set not null;
create index service_images_service_idx on public.service_images (service_id, sort_order);
comment on column public.services.image_url is 'Obsoleta: la portada es la primera de service_images.';

alter table public.service_categories enable row level security;
alter table public.staff_services enable row level security;
revoke all on public.service_categories, public.staff_services from anon, authenticated;
grant select on public.service_categories, public.staff_services to anon, authenticated;
grant insert, update, delete on public.service_categories, public.staff_services to authenticated;
create policy "categorias: lectura" on public.service_categories for select to anon, authenticated using (true);
create policy "categorias: admin" on public.service_categories for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "quien hace que: lectura" on public.staff_services for select to anon, authenticated using (true);
create policy "quien hace que: admin" on public.staff_services for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- El público solo ve servicios activos.
drop policy "servicios: lectura" on public.services;
create policy "servicios: lectura" on public.services for select to anon, authenticated
  using (is_active or (select private.is_admin()));

-- Reemplaza de un jalón las profesionales de un servicio (corre con los permisos de quien llama).
create or replace function public.set_service_staff(p_service_id uuid, p_staff_ids uuid[]) returns void
language sql set search_path = '' as $$
  delete from public.staff_services where service_id = p_service_id and staff_id <> all (p_staff_ids);
  insert into public.staff_services (staff_id, service_id)
  select unnest(p_staff_ids), p_service_id on conflict do nothing;
$$;

-- ---------- Citas: inicio y fin reales, uno o varios servicios ----------
alter table public.appointments
  add column duration_minutes integer,
  add column starts_at timestamp,  -- hora local del estudio
  add column ends_at timestamp;
comment on column public.appointments.service_id is 'Obsoleta: usar appointment_services.';
comment on column public.appointments.price_at_booking is 'Total de la cita.';

update public.appointments a set duration_minutes = coalesce(
  (select s.duration_minutes from public.services s where s.id = a.service_id), 60);

-- Copia de nombre, precio y duración: editar o borrar un servicio no cambia el historial.
create table public.appointment_services (
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  position integer not null,
  service_id uuid references public.services(id) on delete set null,
  name text not null,
  price numeric(10,2) not null,
  duration_minutes integer not null,
  primary key (appointment_id, position)
);
create index appointment_services_service_idx on public.appointment_services (service_id);
insert into public.appointment_services
select a.id, 1, s.id, s.name, coalesce(a.price_at_booking, s.price), s.duration_minutes
from public.appointments a join public.services s on s.id = a.service_id;

alter table public.appointment_services enable row level security;
revoke all on public.appointment_services from anon, authenticated;
grant select on public.appointment_services to authenticated;
create policy "servicios de la cita: quien ve la cita" on public.appointment_services for select to authenticated
  using (exists (select 1 from public.appointments a where a.id = appointment_id));

create or replace function private.set_appointment_range() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.starts_at := new.appointment_date + new.appointment_time::time;
  new.ends_at := new.starts_at + make_interval(mins => new.duration_minutes);
  new.appointment_time := to_char(new.starts_at, 'FMHH12:MI AM');
  return new;
end;
$$;
create trigger set_appointment_range before insert or update of appointment_date, appointment_time, duration_minutes
  on public.appointments for each row execute function private.set_appointment_range();

update public.appointments set status = 'pending' where status is null;
update public.appointments set appointment_time = appointment_time;  -- rellena starts_at / ends_at

alter table public.appointments
  alter column duration_minutes set not null,
  alter column starts_at set not null,
  alter column ends_at set not null,
  alter column staff_id set not null,
  alter column status set not null,
  alter column confirmation_token set default gen_random_uuid()::text,
  add constraint appointments_status_check check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  add constraint appointments_notes_check check (length(notes) <= 500) not valid;

-- La restricción vieja bloqueaba para siempre los horarios cancelados y dejaba pasar traslapes.
alter table public.appointments drop constraint no_double_booking;
alter table public.appointments add constraint citas_sin_traslape
  exclude using gist (staff_id with =, tsrange(starts_at, ends_at) with &&)
  where (status in ('pending', 'confirmed', 'completed'));

-- Borrar una cuenta o un servicio ya no borra ni bloquea el historial de citas.
alter table public.appointments drop constraint appointments_staff_id_fkey;
alter table public.appointments add constraint appointments_staff_id_fkey
  foreign key (staff_id) references public.profiles(id) on delete restrict;
alter table public.appointments drop constraint appointments_service_id_fkey;
alter table public.appointments add constraint appointments_service_id_fkey
  foreign key (service_id) references public.services(id) on delete set null;

create index appointments_user_idx on public.appointments (user_id, starts_at);
create index appointments_starts_idx on public.appointments (starts_at);
create unique index appointments_token_idx on public.appointments (confirmation_token);

-- Una excepción de horario por profesional y fecha, no una para todo el estudio.
alter table public.business_availability_overrides drop constraint business_availability_overrides_override_date_key;
alter table public.business_availability_overrides add constraint excepcion_por_profesional
  unique nulls not distinct (staff_id, override_date);

-- Una reseña por cita.
create unique index reviews_one_per_appointment on public.reviews (appointment_id) where appointment_id is not null;
alter table public.reviews add constraint reviews_comment_check check (length(comment) <= 500) not valid;

-- ---------- Datos públicos sin correos ni teléfonos ----------
drop policy "profiles: equipo visible" on public.profiles;

create or replace function public.get_team()
returns table (id uuid, full_name text, avatar_url text, bio text, specialty text, service_ids uuid[])
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.avatar_url, p.bio, p.specialty,
         array(select ss.service_id from public.staff_services ss join public.services s on s.id = ss.service_id
               where ss.staff_id = p.id and s.is_active)
  from public.profiles p where p.role in ('staff', 'admin') and p.is_visible
  order by p.full_name;
$$;

create or replace function public.get_public_reviews()
returns table (id uuid, rating integer, comment text, created_at timestamptz, author text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.rating, r.comment, r.created_at,
         coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Clienta verificada')
  from public.reviews r left join public.profiles p on p.id = r.user_id
  order by r.created_at desc limit 6;
$$;
drop policy "reseñas: lectura" on public.reviews;
create policy "reseñas: ver las propias" on public.reviews for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Disponibilidad ----------
-- Horarios libres de una profesional para una cita de cierta duración.
create or replace function private.free_slots(p_staff_id uuid, p_minutes integer, p_ignore uuid default null)
returns table (slot_date date, slot_time time)
language sql stable security definer set search_path = '' as $$
  with days as (
    select d::date as day from generate_series(
      private.local_now()::date::timestamp,
      private.local_now()::date + make_interval(days => private.policy('max_days_ahead')),
      interval '1 day') d
  ), windows as (
    select d.day, o.start_time, o.end_time
    from days d join public.business_availability_overrides o
      on o.staff_id = p_staff_id and o.override_date = d.day
    where not coalesce(o.is_off_day, false) and o.start_time is not null and o.end_time is not null
    union
    select d.day, a.start_time, a.end_time
    from days d join public.business_availability a
      on a.staff_id = p_staff_id and a.is_active and a.day_of_week = extract(dow from d.day)
    where not exists (
      select 1 from public.business_availability_overrides o
      where o.staff_id = p_staff_id and o.override_date = d.day
        and (coalesce(o.is_off_day, false) or (o.start_time is not null and o.end_time is not null)))
  ), candidates as (
    select distinct t as starts, t + make_interval(mins => p_minutes) as ends
    from windows w, generate_series(
      w.day + w.start_time, w.day + w.end_time - make_interval(mins => p_minutes),
      make_interval(mins => private.policy('slot_step_minutes'))) t
    where t >= private.local_now() + make_interval(mins => private.policy('min_notice_minutes'))
  )
  select c.starts::date, c.starts::time from candidates c
  where not exists (
    select 1 from public.appointments a
    where a.staff_id = p_staff_id and a.status in ('pending', 'confirmed', 'completed')
      and a.starts_at < c.ends and a.ends_at > c.starts and a.id is distinct from p_ignore)
  order by c.starts;
$$;

-- Duración total si esa profesional hace TODOS los servicios pedidos; null si no se puede reservar.
create or replace function private.booking_minutes(p_staff_id uuid, p_service_ids uuid[]) returns integer
language sql stable security definer set search_path = '' as $$
  select sum(s.duration_minutes)::integer
  from public.services s
  join public.staff_services ss on ss.service_id = s.id and ss.staff_id = p_staff_id
  join public.profiles p on p.id = p_staff_id and p.role in ('staff', 'admin')
  where s.id = any (p_service_ids) and s.is_active and (p.is_visible or private.manages_staff(p.id))
  having count(*) = cardinality(p_service_ids) and count(*) between 1 and 6;
$$;

create or replace function public.get_available_slots(p_staff_id uuid, p_service_ids uuid[])
returns table (slot_date date, slot_time time)
language sql stable security definer set search_path = '' as $$
  select f.slot_date, f.slot_time
  from (select private.booking_minutes(p_staff_id, p_service_ids) as mins) b,
       lateral private.free_slots(p_staff_id, b.mins) f
  where b.mins is not null;
$$;

-- Para mover una cita: su propio lugar cuenta como libre.
create or replace function public.get_reschedule_slots(p_id uuid)
returns table (slot_date date, slot_time time)
language sql stable security definer set search_path = '' as $$
  select f.slot_date, f.slot_time
  from public.appointments a, lateral private.free_slots(a.staff_id, a.duration_minutes, a.id) f
  where a.id = p_id and (a.user_id = auth.uid() or private.manages_staff(a.staff_id));
$$;

-- ---------- Reservar ----------
create or replace function private.create_appointment(
  p_service_ids uuid[], p_staff_id uuid, p_minutes integer, p_date date, p_time time,
  p_user_id uuid, p_name text, p_email text, p_phone text, p_notes text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.appointments (staff_id, user_id, customer_name, customer_email, customer_phone, notes, status,
                                   appointment_date, appointment_time, duration_minutes, price_at_booking)
  values (p_staff_id, p_user_id, p_name, p_email, p_phone, nullif(trim(p_notes), ''), 'pending',
          p_date, p_time::text, p_minutes, (select sum(price) from public.services where id = any (p_service_ids)))
  returning id into v_id;

  insert into public.appointment_services
  select v_id, x.n, s.id, s.name, s.price, s.duration_minutes
  from unnest(p_service_ids) with ordinality as x(id, n) join public.services s on s.id = x.id;
  return v_id;
exception when exclusion_violation then
  raise exception 'Ese horario se empalma con otra cita. Elige otro, por favor.';
end;
$$;

create or replace function public.book_appointment(
  p_service_ids uuid[], p_staff_id uuid, p_date date, p_time time, p_phone text, p_notes text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_minutes integer := private.booking_minutes(p_staff_id, p_service_ids);
  v_profile public.profiles;
begin
  if v_uid is null then raise exception 'Inicia sesión para reservar.'; end if;
  if length(v_phone) <> 10 then raise exception 'El teléfono debe tener 10 dígitos.'; end if;
  if length(p_notes) > 500 then raise exception 'Las notas no pueden pasar de 500 caracteres.'; end if;
  if v_minutes is null then raise exception 'Esa combinación de servicios no está disponible con esa profesional.'; end if;
  if not exists (select 1 from private.free_slots(p_staff_id, v_minutes) f where f.slot_date = p_date and f.slot_time = p_time) then
    raise exception 'Ese horario ya no está disponible. Elige otro, por favor.';
  end if;

  update public.profiles set phone = v_phone where id = v_uid returning * into v_profile;
  return private.create_appointment(p_service_ids, p_staff_id, v_minutes, p_date, p_time, v_uid,
    coalesce(nullif(trim(v_profile.full_name), ''), split_part(v_profile.email, '@', 1), 'Clienta'),
    v_profile.email, v_phone, p_notes);
end;
$$;

-- El equipo agenda: teléfono, Instagram, mostrador o próxima visita. Puede salirse del horario, pero no encimar.
create or replace function public.staff_book_appointment(
  p_service_ids uuid[], p_staff_id uuid, p_date date, p_time time,
  p_name text, p_phone text, p_email text default null, p_user_id uuid default null, p_notes text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_minutes integer := private.booking_minutes(p_staff_id, p_service_ids);
begin
  if not private.manages_staff(p_staff_id) then
    raise exception 'No tienes permiso para agendar en esa agenda.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Escribe el nombre de la clienta.'; end if;
  if v_minutes is null then raise exception 'Esa profesional no hace todos los servicios elegidos.'; end if;
  if p_date + p_time < private.local_now() then raise exception 'Esa fecha ya pasó.'; end if;
  return private.create_appointment(p_service_ids, p_staff_id, v_minutes, p_date, p_time, p_user_id,
    trim(p_name), p_email, regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), p_notes);
end;
$$;

-- ---------- Cancelar y mover ----------
-- Devuelve la cita si quien llama todavía la puede cambiar; si no, explica por qué.
create or replace function private.changeable_appointment(p_id uuid) returns public.appointments
language plpgsql security definer set search_path = '' as $$
declare v public.appointments; v_hours integer := private.policy('cancel_hours');
begin
  select * into v from public.appointments a
  where a.id = p_id and (a.user_id = auth.uid() or private.manages_staff(a.staff_id)) for update;
  if not found then raise exception 'No encontramos esa cita.'; end if;
  if v.status not in ('pending', 'confirmed') then raise exception 'Esta cita ya no se puede modificar.'; end if;
  if not private.manages_staff(v.staff_id) and v.starts_at < private.local_now() + make_interval(hours => v_hours) then
    raise exception 'Los cambios se hacen con al menos % horas de anticipación. Escríbenos por Instagram y lo vemos.', v_hours;
  end if;
  return v;
end;
$$;

create or replace function public.cancel_appointment(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.changeable_appointment(p_id);
  update public.appointments set status = 'cancelled' where id = p_id;
end;
$$;

create or replace function public.reschedule_appointment(p_id uuid, p_date date, p_time time) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.appointments := private.changeable_appointment(p_id);
begin
  if not exists (select 1 from private.free_slots(v.staff_id, v.duration_minutes, p_id) f
                 where f.slot_date = p_date and f.slot_time = p_time) then
    raise exception 'Ese horario ya no está disponible. Elige otro, por favor.';
  end if;
  update public.appointments
  set appointment_date = p_date, appointment_time = p_time::text, status = 'pending', reminder_sent_at = null
  where id = p_id;
exception when exclusion_violation then
  raise exception 'Alguien acaba de tomar ese horario. Elige otro, por favor.';
end;
$$;

-- ---------- Enlace del recordatorio de WhatsApp ----------
-- La llave es el token secreto de la cita. Solo devuelve lo que la página necesita mostrar.
create or replace function public.get_appointment_by_token(p_token text)
returns table (first_name text, services text, status text, starts_at timestamp, is_past boolean)
language sql stable security definer set search_path = '' as $$
  select split_part(trim(a.customer_name), ' ', 1),
         (select string_agg(s.name, ' + ' order by s.position) from public.appointment_services s where s.appointment_id = a.id),
         a.status, a.starts_at, a.starts_at < private.local_now()
  from public.appointments a where a.confirmation_token = p_token;
$$;

create or replace function public.respond_by_token(p_token text, p_confirm boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.appointments set status = case when p_confirm then 'confirmed' else 'cancelled' end
  where confirmation_token = p_token and status in ('pending', 'confirmed') and starts_at > private.local_now();
  if not found then raise exception 'Esta cita ya no se puede modificar.'; end if;
end;
$$;

-- Nadie inserta citas directo en la tabla: todo pasa por las funciones de arriba.
drop policy "citas: reservar para sí misma" on public.appointments;
drop policy "citas: cancelar la propia" on public.appointments;
drop policy "citas: el equipo agenda" on public.appointments;

-- ---------- Quién puede llamar qué ----------
revoke execute on all functions in schema private from public;
grant execute on function private.is_admin(), private.manages_staff(uuid), private.is_api_role() to anon, authenticated, service_role;
revoke execute on function
  public.set_service_staff(uuid, uuid[]),
  public.get_reschedule_slots(uuid),
  public.book_appointment(uuid[], uuid, date, time, text, text),
  public.staff_book_appointment(uuid[], uuid, date, time, text, text, text, uuid, text),
  public.cancel_appointment(uuid),
  public.reschedule_appointment(uuid, date, time)
from public, anon;
grant execute on function
  public.set_service_staff(uuid, uuid[]),
  public.get_reschedule_slots(uuid),
  public.book_appointment(uuid[], uuid, date, time, text, text),
  public.staff_book_appointment(uuid[], uuid, date, time, text, text, text, uuid, text),
  public.cancel_appointment(uuid),
  public.reschedule_appointment(uuid, date, time)
to authenticated;
