-- Réplica del esquema REAL de producción leído el 2026-12-23 (políticas inseguras incluidas).
-- En producción NO se ejecuta: se marca como aplicada con
--   supabase migration repair --status applied 20261223000000
-- Su única función es que local arranque igual que producción antes de aplicar los arreglos.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  email text,
  phone text,
  role text default 'user',
  avatar_url text,
  bio text,
  specialty text,
  is_visible boolean default true,
  loyalty_points integer default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null,
  duration text,
  image_url text,
  created_at timestamptz not null default timezone('utc', now()),
  is_active boolean default true
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  service_id uuid references public.services(id),
  appointment_date date not null,
  appointment_time text not null,
  status text default 'pending',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  staff_id uuid references public.profiles(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  price_at_booking numeric(10,2),
  confirmation_token text,
  reminder_sent_at timestamptz,
  constraint no_double_booking unique (appointment_date, appointment_time, staff_id)
);

create table public.business_availability (
  id uuid primary key default gen_random_uuid(),
  day_of_week integer not null,
  start_time time not null,
  end_time time not null,
  is_active boolean default true,
  staff_id uuid references public.profiles(id) on delete cascade,
  constraint unique_staff_availability unique (day_of_week, start_time, end_time, staff_id)
);

create table public.business_availability_overrides (
  id uuid primary key default gen_random_uuid(),
  override_date date not null,
  start_time time,
  end_time time,
  is_off_day boolean default false,
  created_at timestamptz not null default timezone('utc', now()),
  staff_id uuid references public.profiles(id) on delete cascade,
  constraint business_availability_overrides_override_date_key unique (override_date)
);

create table public.business_settings (
  key text primary key,
  value jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.service_images (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  url text not null,
  alt text,
  sort_order integer default 0,
  is_primary boolean default false,
  created_at timestamptz not null default timezone('utc', now())
);
create unique index idx_service_images_primary on public.service_images (service_id) where is_primary = true;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamptz not null default timezone('utc', now())
);

create function public.handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'user')
  on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.check_appointment_spam() returns trigger language plpgsql as $$
declare
  recent_pending_count integer;
begin
  if new.status = 'pending' then
    select count(*) into recent_pending_count from appointments
    where status = 'pending' and created_at >= now() - interval '1 day'
      and ((new.user_id is not null and user_id = new.user_id)
        or (new.customer_email is not null and customer_email = new.customer_email)
        or (new.customer_phone is not null and customer_phone = new.customer_phone));
    if recent_pending_count >= 3 then
      raise exception 'Has excedido el límite de citas pendientes (máx 3/día). Por favor, contacta soporte.';
    end if;
  end if;
  return new;
end;
$$;
create trigger prevent_appointment_spam before insert on public.appointments
  for each row execute function public.check_appointment_spam();

-- OJO: en producción `profiles` tiene políticas pero RLS APAGADO.
alter table public.appointments enable row level security;
alter table public.services enable row level security;
alter table public.business_availability enable row level security;
alter table public.business_availability_overrides enable row level security;
alter table public.business_settings enable row level security;
alter table public.service_images enable row level security;
alter table public.reviews enable row level security;

create policy "Admins pueden actualizar perfiles" on public.profiles for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Admins pueden ver todos los perfiles" on public.profiles for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Público puede ver perfiles de staff" on public.profiles for select to public
  using (role in ('staff', 'admin') and is_visible = true);
create policy "Usuarios pueden actualizar su propio perfil" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "Actualizar citas" on public.appointments for update to authenticated using (true) with check (true);
create policy "Admins y Staff pueden actualizar citas" on public.appointments for update to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and (role = 'admin' or (role = 'staff' and appointments.staff_id = auth.uid()))))
  with check (exists (select 1 from public.profiles where profiles.id = auth.uid() and (role = 'admin' or (role = 'staff' and appointments.staff_id = auth.uid()))));
create policy "Insert citas con email válido" on public.appointments for insert to public
  with check (auth.uid() is not null or (
    customer_email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
    and length(customer_name) between 2 and 100
    and customer_phone ~ '^[+]?[0-9\s()\-.]{7,20}$'));
create policy "Solo admins pueden borrar citas" on public.appointments for delete to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and role = 'admin'));
create policy "Staff y Admins pueden ver citas" on public.appointments for select to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and (role = 'admin' or (role = 'staff' and appointments.staff_id = auth.uid()))));
create policy "Usuarios pueden actualizar sus propias citas" on public.appointments for update to authenticated
  using (user_id = auth.uid() or customer_email = (auth.jwt() ->> 'email'))
  with check (user_id = auth.uid() or customer_email = (auth.jwt() ->> 'email'));

create policy "Público puede ver servicios" on public.services for select to public using (true);
create policy "Solo admins pueden modificar servicios" on public.services for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and role = 'admin'));
create policy "Público puede ver imágenes de servicios" on public.service_images for select to public using (true);
create policy "Solo admins pueden modificar imágenes de servicios" on public.service_images for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and role = 'admin'));
create policy "Cualquiera puede ver disponibilidad" on public.business_availability for select to public using (true);
create policy "Admins y Staff pueden todo en su disponibilidad" on public.business_availability for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and (role = 'admin' or (role = 'staff' and business_availability.staff_id = auth.uid()))));
create policy "Cualquiera puede ver disponibilidad específica" on public.business_availability_overrides for select to public using (true);
create policy "Admins y Staff pueden todo en sus excepciones" on public.business_availability_overrides for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and (role = 'admin' or (role = 'staff' and business_availability_overrides.staff_id = auth.uid()))));
create policy "Cualquiera puede ver configuración pública" on public.business_settings for select to public using (true);
create policy "Admins pueden todo en configuración" on public.business_settings for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and role = 'admin'));
create policy "Pública puede ver reseñas" on public.reviews for select to public using (true);
create policy "Usuarios pueden crear sus reseñas" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
create policy "Admins pueden todo en reseñas" on public.reviews for all to authenticated
  using (exists (select 1 from public.profiles where profiles.id = auth.uid() and role = 'admin'));

grant all on all tables in schema public to anon, authenticated, service_role;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true), ('services', 'services', true)
on conflict (id) do nothing;
create policy "Public_Access_Avatars" on storage.objects for select to public using (bucket_id = 'avatars');
create policy "Auth_Modifications_Avatars" on storage.objects for all to authenticated
  using (bucket_id = 'avatars') with check (bucket_id = 'avatars');
create policy "Cualquiera puede ver imágenes de servicios" on storage.objects for select to public using (bucket_id = 'services');
create policy "Solo autenticados pueden subir imágenes" on storage.objects for insert to authenticated with check (bucket_id = 'services');
create policy "Solo autenticados pueden actualizar imágenes" on storage.objects for update to authenticated using (bucket_id = 'services');

alter publication supabase_realtime add table public.appointments;
