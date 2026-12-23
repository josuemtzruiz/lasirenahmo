-- Datos FALSOS solo para desarrollo local. `supabase db push` no los sube.
-- Cuentas (contraseña: sirena123): admin@sirena.test, lashista@sirena.test, clienta@sirena.test, otra@sirena.test
do $$
declare u record;
begin
  for u in select * from (values
    ('00000000-0000-0000-0000-0000000000a1'::uuid, 'admin@sirena.test', 'Admin Prueba', '6620000001'),
    ('00000000-0000-0000-0000-0000000000b1'::uuid, 'lashista@sirena.test', 'Lashista Prueba', '6620000002'),
    ('00000000-0000-0000-0000-0000000000c1'::uuid, 'clienta@sirena.test', 'Clienta Prueba', '6620000003'),
    ('00000000-0000-0000-0000-0000000000c2'::uuid, 'otra@sirena.test', 'Otra Clienta', '6620000004')
  ) as t(id, email, name, phone) loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('sirena123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.name, 'phone', u.phone),
      now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text, 'email', jsonb_build_object('sub', u.id, 'email', u.email), now(), now(), now());
  end loop;
end $$;

update public.profiles set role = 'admin', is_visible = false where email = 'admin@sirena.test';
update public.profiles set role = 'staff', specialty = 'Lashista profesional', bio = 'Perfil de prueba'
where email = 'lashista@sirena.test';

insert into public.services (id, name, description, price, duration_minutes) values
  ('00000000-0000-0000-0000-000000000051', 'Clásicas', 'Realce natural y elegante para el día a día.', 550, 90),
  ('00000000-0000-0000-0000-000000000052', 'Híbridas', 'El equilibrio perfecto entre volumen y naturalidad.', 700, 120);

insert into public.business_availability (day_of_week, start_time, end_time, staff_id)
select d, '10:00', '18:00', '00000000-0000-0000-0000-0000000000b1' from generate_series(1, 6) d;

-- Un día con traslapes reales, una cita realizada (para reseñar) y una hoy.
insert into public.appointments (customer_name, customer_email, customer_phone, user_id, staff_id, service_id,
  price_at_booking, appointment_date, appointment_time, status)
select 'Otra Clienta', 'otra@sirena.test', '6620000004', '00000000-0000-0000-0000-0000000000c2',
  '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000052', 700, d, t, s
from (values
  ((now() at time zone 'America/Hermosillo')::date, '9:00 AM', 'confirmed'),
  ((now() at time zone 'America/Hermosillo')::date, '11:59 PM', 'pending'),
  ((now() at time zone 'America/Hermosillo')::date + 3, '12:00 PM', 'confirmed')
) as x(d, t, s);
insert into public.appointments (customer_name, customer_email, customer_phone, user_id, staff_id, service_id,
  price_at_booking, appointment_date, appointment_time, status)
values ('Clienta Prueba', 'clienta@sirena.test', '6620000003', '00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000051', 550,
  (now() at time zone 'America/Hermosillo')::date - 10, '10:00 AM', 'completed');
