-- PARCHE DE SEGURIDAD URGENTE. Compatible con el sitio que ya está publicado:
-- se puede aplicar hoy, sin desplegar código nuevo.
--
-- Cierra:
--   1. `profiles` sin RLS: cualquiera con la llave pública podía leer correos y teléfonos y volverse admin.
--   2. Política "Actualizar citas" (true): cualquier cuenta podía modificar citas.
--   3. Alta de citas sin sesión, a nombre de otra persona, ya confirmadas o con precio inventado.
--   4. Cualquier cuenta podía subir, reemplazar o borrar imágenes del sitio.
--   5. Reseñas sobre citas ajenas o no realizadas.
-- Arregla de paso: las clientas no veían sus propias citas (faltaba la política de lectura).

-- ---------- Ayudantes de rol ----------
-- SECURITY DEFINER para poder leer `profiles` desde sus propias políticas sin recursión.
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function private.manages_staff(p_staff_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (role = 'admin' or (role = 'staff' and id = p_staff_id))
  );
$$;

create or replace function private.is_api_role() returns boolean
language sql stable set search_path = '' as $$
  select current_user in ('anon', 'authenticated');
$$;

-- ---------- Empezar de cero con las políticas ----------
-- Se borran por tabla y no por nombre: algunas quedaron en producción con acentos dañados.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where (schemaname = 'public' and tablename in ('profiles', 'appointments', 'services', 'service_images',
            'business_availability', 'business_availability_overrides', 'business_settings', 'reviews'))
       or (schemaname = 'storage' and tablename = 'objects' and policyname in (
            'Public_Access_Avatars', 'Auth_Modifications_Avatars', 'Cualquiera puede ver imágenes de servicios',
            'Solo autenticados pueden subir imágenes', 'Solo autenticados pueden actualizar imágenes'))
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

alter table public.profiles enable row level security;

-- ---------- Permisos base ----------
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;

-- ---------- profiles ----------
update public.profiles set role = 'user' where role is null;
alter table public.profiles alter column role set not null;
alter table public.profiles add constraint profiles_role_check check (role in ('user', 'staff', 'admin'));

create policy "profiles: ver el propio o todo si es admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "profiles: equipo visible" on public.profiles for select to anon, authenticated
  using (role in ('staff', 'admin') and is_visible);
create policy "profiles: editar el propio o cualquiera si es admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

create or replace function private.guard_profile_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not private.is_api_role() then return new; end if;

  if new.role is distinct from old.role then
    if not private.is_admin() then
      raise exception 'No tienes permiso para cambiar roles.' using errcode = '42501';
    end if;
    if new.id = auth.uid() then
      raise exception 'No puedes cambiar tu propio rol.' using errcode = '42501';
    end if;
    if new.role = 'admin' or old.role = 'admin' then
      raise exception 'El rol de administradora solo se cambia desde la base de datos.' using errcode = '42501';
    end if;
  end if;

  if not private.is_admin() and (
       new.id is distinct from old.id
    or new.email is distinct from old.email
    or new.loyalty_points is distinct from old.loyalty_points
    or new.is_visible is distinct from old.is_visible) then
    raise exception 'No tienes permiso para cambiar ese dato.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function private.guard_profile_update();

-- ---------- appointments ----------
create policy "citas: ver las propias o las que administra" on public.appointments for select to authenticated
  using (user_id = (select auth.uid()) or private.manages_staff(staff_id));
create policy "citas: reservar para sí misma" on public.appointments for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');
create policy "citas: el equipo agenda" on public.appointments for insert to authenticated
  with check (private.manages_staff(staff_id));
create policy "citas: cancelar la propia" on public.appointments for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "citas: el equipo actualiza" on public.appointments for update to authenticated
  using (private.manages_staff(staff_id)) with check (private.manages_staff(staff_id));
create policy "citas: solo admin borra" on public.appointments for delete to authenticated
  using ((select private.is_admin()));

create or replace function private.guard_appointment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not private.is_api_role() or private.manages_staff(new.staff_id) then return new; end if;

  if tg_op = 'INSERT' then
    -- El precio lo pone el catálogo, nunca el navegador.
    select price into new.price_at_booking from public.services where id = new.service_id and is_active;
    if not found then raise exception 'Ese servicio no está disponible.'; end if;
    return new;
  end if;

  -- Una clienta solo puede cancelar: cualquier otra columna debe quedar igual.
  if new.status is distinct from 'cancelled'
     or old.status not in ('pending', 'confirmed')
     or (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Solo puedes cancelar tu cita.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger guard_appointment before insert or update on public.appointments
  for each row execute function private.guard_appointment();

-- El límite anti-spam no contaba nada: corría con los permisos de la clienta, que no podía leer citas.
create or replace function public.check_appointment_spam() returns trigger
language plpgsql security definer set search_path = '' as $$
declare recent integer;
begin
  if new.status <> 'pending' or private.manages_staff(new.staff_id) then return new; end if;
  select count(*) into recent from public.appointments
  where status = 'pending' and created_at >= now() - interval '1 day'
    and (user_id = new.user_id or customer_phone = new.customer_phone);
  if recent >= 3 then
    raise exception 'Ya tienes 3 citas pendientes creadas hoy. Escríbenos si necesitas agendar más.';
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (new.id, new.email,
          left(new.raw_user_meta_data->>'full_name', 100),
          left(new.raw_user_meta_data->>'phone', 20), 'user')
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user(), public.check_appointment_spam() from public, anon, authenticated;

-- ---------- Catálogo, horarios y configuración ----------
create policy "servicios: lectura" on public.services for select to anon, authenticated using (true);
create policy "servicios: admin" on public.services for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "fotos: lectura" on public.service_images for select to anon, authenticated using (true);
create policy "fotos: admin" on public.service_images for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "horario: lectura" on public.business_availability for select to anon, authenticated using (true);
create policy "horario: el equipo" on public.business_availability for all to authenticated
  using (private.manages_staff(staff_id)) with check (private.manages_staff(staff_id));
create policy "excepciones: lectura" on public.business_availability_overrides for select to anon, authenticated using (true);
create policy "excepciones: el equipo" on public.business_availability_overrides for all to authenticated
  using (private.manages_staff(staff_id)) with check (private.manages_staff(staff_id));
create policy "config: lectura" on public.business_settings for select to anon, authenticated using (true);
create policy "config: admin" on public.business_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Reseñas ----------
create policy "reseñas: lectura" on public.reviews for select to anon, authenticated using (true);
create policy "reseñas: solo de una cita propia realizada" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.appointments a
    where a.id = appointment_id and a.user_id = (select auth.uid()) and a.status = 'completed'));
create policy "reseñas: admin" on public.reviews for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ---------- Imágenes ----------
-- Los buckets son públicos: las fotos se siguen viendo por URL sin política de lectura.
create policy "imagenes: solo admin" on storage.objects for all to authenticated
  using (bucket_id in ('avatars', 'services') and (select private.is_admin()))
  with check (bucket_id in ('avatars', 'services') and (select private.is_admin()));
update storage.buckets
set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id in ('avatars', 'services');
