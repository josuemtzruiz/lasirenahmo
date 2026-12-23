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

-- ---------- Citas: inicio y fin reales ----------
alter table public.appointments
  add column duration_minutes integer,
  add column starts_at timestamp,  -- hora local del estudio
  add column ends_at timestamp;

create or replace function private.set_appointment_range() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.duration_minutes is null or (tg_op = 'UPDATE' and new.service_id is distinct from old.service_id) then
    select duration_minutes into new.duration_minutes from public.services where id = new.service_id;
  end if;
  new.duration_minutes := coalesce(new.duration_minutes, 60);
  new.starts_at := new.appointment_date + new.appointment_time::time;
  new.ends_at := new.starts_at + make_interval(mins => new.duration_minutes);
  new.appointment_time := to_char(new.starts_at, 'FMHH12:MI AM');
  return new;
end;
$$;
create trigger set_appointment_range before insert or update of appointment_date, appointment_time, service_id, duration_minutes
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

-- Borrar la cuenta de una lashista ya no borra el historial de citas.
alter table public.appointments drop constraint appointments_staff_id_fkey;
alter table public.appointments add constraint appointments_staff_id_fkey
  foreign key (staff_id) references public.profiles(id) on delete restrict;

create index appointments_user_idx on public.appointments (user_id, starts_at);
create index appointments_starts_idx on public.appointments (starts_at);
create unique index appointments_token_idx on public.appointments (confirmation_token);

-- Una excepción de horario por lashista y fecha, no una para todo el estudio.
alter table public.business_availability_overrides drop constraint business_availability_overrides_override_date_key;
alter table public.business_availability_overrides add constraint excepcion_por_lashista
  unique nulls not distinct (staff_id, override_date);

-- Una reseña por cita.
create unique index reviews_one_per_appointment on public.reviews (appointment_id) where appointment_id is not null;
alter table public.reviews add constraint reviews_comment_check check (length(comment) <= 500) not valid;

-- ---------- Datos públicos sin correos ni teléfonos ----------
drop policy "profiles: equipo visible" on public.profiles;

create or replace function public.get_team()
returns table (id uuid, full_name text, role text, avatar_url text, bio text, specialty text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.role, p.avatar_url, p.bio, p.specialty
  from public.profiles p where p.role in ('staff', 'admin') and p.is_visible
  order by p.role desc, p.full_name;
$$;

create or replace function public.get_public_reviews()
returns table (id uuid, rating integer, comment text, created_at timestamptz, author text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.rating, r.comment, r.created_at,
         coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Clienta verificada')
  from public.reviews r left join public.profiles p on p.id = r.user_id
  order by r.created_at desc limit 8;
$$;
drop policy "reseñas: lectura" on public.reviews;
create policy "reseñas: ver las propias" on public.reviews for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Disponibilidad ----------
-- Única fuente de verdad: el calendario la muestra y la reserva la vuelve a comprobar.
create or replace function public.get_available_slots(
  p_staff_id uuid, p_service_id uuid, p_from date, p_to date, p_ignore uuid default null)
returns table (slot_date date, slot_time time)
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select s.duration_minutes as mins, private.local_now() as now_local,
           private.policy('slot_step_minutes') as step
    from public.services s
    where s.id = p_service_id and s.is_active
      and exists (select 1 from public.profiles p
                  where p.id = p_staff_id and p.role in ('staff', 'admin')
                    and (p.is_visible or private.manages_staff(p.id)))
  ), days as (
    select d::date as day from cfg, generate_series(
      greatest(p_from, cfg.now_local::date)::timestamp,
      least(p_to, cfg.now_local::date + private.policy('max_days_ahead'))::timestamp,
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
    select distinct t as starts, t + make_interval(mins => cfg.mins) as ends
    from cfg, windows w, generate_series(
      w.day + w.start_time, w.day + w.end_time - make_interval(mins => cfg.mins), make_interval(mins => cfg.step)) t
    where t >= cfg.now_local + make_interval(mins => private.policy('min_notice_minutes'))
  )
  select c.starts::date, c.starts::time from candidates c
  where not exists (
    select 1 from public.appointments a
    where a.staff_id = p_staff_id and a.status in ('pending', 'confirmed', 'completed')
      and a.starts_at < c.ends and a.ends_at > c.starts
      -- al reagendar, la propia cita no estorba
      and (a.id is distinct from p_ignore
           or not (a.user_id is not distinct from auth.uid() or private.manages_staff(a.staff_id))))
  order by c.starts;
$$;

-- ---------- Acciones de la clienta ----------
create or replace function public.book_appointment(
  p_service_id uuid, p_staff_id uuid, p_date date, p_time time, p_phone text, p_notes text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_profile public.profiles;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Inicia sesión para reservar.'; end if;
  if length(v_phone) <> 10 then raise exception 'El teléfono debe tener 10 dígitos.'; end if;
  if length(p_notes) > 500 then raise exception 'Las notas no pueden pasar de 500 caracteres.'; end if;
  if not exists (select 1 from public.get_available_slots(p_staff_id, p_service_id, p_date, p_date) s where s.slot_time = p_time) then
    raise exception 'Ese horario ya no está disponible. Elige otro, por favor.';
  end if;

  update public.profiles set phone = v_phone where id = v_uid returning * into v_profile;

  insert into public.appointments (service_id, staff_id, user_id, price_at_booking, customer_name, customer_email,
                                   customer_phone, appointment_date, appointment_time, notes, status)
  select s.id, p_staff_id, v_uid, s.price,
         coalesce(nullif(trim(v_profile.full_name), ''), split_part(v_profile.email, '@', 1), 'Clienta'),
         v_profile.email, v_phone, p_date, p_time::text, nullif(trim(p_notes), ''), 'pending'
  from public.services s where s.id = p_service_id
  returning id into v_id;
  return v_id;
exception when exclusion_violation then
  raise exception 'Alguien acaba de tomar ese horario. Elige otro, por favor.';
end;
$$;

-- Devuelve la cita propia si todavía se puede cambiar; si no, explica por qué.
create or replace function private.own_changeable_appointment(p_id uuid) returns public.appointments
language plpgsql security definer set search_path = '' as $$
declare v public.appointments; v_hours integer := private.policy('cancel_hours');
begin
  select * into v from public.appointments where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'No encontramos esa cita.'; end if;
  if v.status not in ('pending', 'confirmed') then raise exception 'Esta cita ya no se puede modificar.'; end if;
  if v.starts_at < private.local_now() + make_interval(hours => v_hours) then
    raise exception 'Los cambios se hacen con al menos % horas de anticipación. Escríbenos por Instagram y lo vemos.', v_hours;
  end if;
  return v;
end;
$$;

create or replace function public.cancel_my_appointment(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.own_changeable_appointment(p_id);
  update public.appointments set status = 'cancelled' where id = p_id;
end;
$$;

create or replace function public.reschedule_my_appointment(p_id uuid, p_date date, p_time time) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.appointments;
begin
  v := private.own_changeable_appointment(p_id);
  if not exists (select 1 from public.get_available_slots(v.staff_id, v.service_id, p_date, p_date, p_id) s where s.slot_time = p_time) then
    raise exception 'Ese horario ya no está disponible. Elige otro, por favor.';
  end if;
  update public.appointments
  set appointment_date = p_date, appointment_time = p_time::text, status = 'pending', reminder_sent_at = null
  where id = p_id;
exception when exclusion_violation then
  raise exception 'Alguien acaba de tomar ese horario. Elige otro, por favor.';
end;
$$;

-- ---------- El equipo agenda (teléfono, Instagram, mostrador o próxima visita) ----------
create or replace function public.staff_book_appointment(
  p_service_id uuid, p_staff_id uuid, p_date date, p_time time,
  p_name text, p_phone text, p_email text default null, p_user_id uuid default null, p_notes text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not private.manages_staff(p_staff_id) then
    raise exception 'No tienes permiso para agendar en esa agenda.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Escribe el nombre de la clienta.'; end if;
  if p_date + p_time < private.local_now() then raise exception 'Esa fecha ya pasó.'; end if;

  insert into public.appointments (service_id, staff_id, user_id, price_at_booking, customer_name, customer_email,
                                   customer_phone, appointment_date, appointment_time, notes, status)
  select s.id, p_staff_id, p_user_id, s.price, trim(p_name), p_email,
         regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), p_date, p_time::text, nullif(trim(p_notes), ''), 'pending'
  from public.services s where s.id = p_service_id
  returning id into v_id;
  if v_id is null then raise exception 'Ese servicio no existe.'; end if;
  return v_id;
exception when exclusion_violation then
  raise exception 'Ese horario se empalma con otra cita.';
end;
$$;

-- Las clientas ya no escriben directo en la tabla.
drop policy "citas: reservar para sí misma" on public.appointments;
drop policy "citas: cancelar la propia" on public.appointments;

-- ---------- Quién puede llamar qué ----------
revoke execute on all functions in schema private from public;
grant execute on function private.is_admin(), private.manages_staff(uuid), private.is_api_role() to anon, authenticated, service_role;
revoke execute on function
  public.book_appointment(uuid, uuid, date, time, text, text),
  public.cancel_my_appointment(uuid),
  public.reschedule_my_appointment(uuid, date, time),
  public.staff_book_appointment(uuid, uuid, date, time, text, text, text, uuid, text)
from public, anon;
grant execute on function
  public.book_appointment(uuid, uuid, date, time, text, text),
  public.cancel_my_appointment(uuid),
  public.reschedule_my_appointment(uuid, date, time),
  public.staff_book_appointment(uuid, uuid, date, time, text, text, text, uuid, text)
to authenticated;
