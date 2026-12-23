-- Datos FALSOS solo para desarrollo local. `supabase db push` no los sube.
-- Cuentas (contraseña: sirena123): admin@sirena.test, lashista@sirena.test, maquillista@sirena.test, clienta@sirena.test, otra@sirena.test
do $$
declare u record;
begin
  for u in select * from (values
    ('00000000-0000-0000-0000-0000000000a1'::uuid, 'admin@sirena.test', 'Admin Prueba', '6620000001'),
    ('00000000-0000-0000-0000-0000000000b1'::uuid, 'lashista@sirena.test', 'Lashista Prueba', '6620000002'),
    ('00000000-0000-0000-0000-0000000000b2'::uuid, 'maquillista@sirena.test', 'Maquillista Prueba', '6620000005'),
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
update public.profiles set role = 'staff', specialty = 'Maquillaje y peinado', bio = 'Perfil de prueba'
where email = 'maquillista@sirena.test';

insert into public.services (id, category_id, name, description, price, duration_minutes)
select v.id::uuid, c.id, v.name, v.description, v.price, v.mins
from (values
  ('00000000-0000-0000-0000-000000000051', 'Pestañas', 'Clásicas', 'Realce natural y elegante para el día a día.', 550, 90),
  ('00000000-0000-0000-0000-000000000052', 'Pestañas', 'Híbridas', 'El equilibrio perfecto entre volumen y naturalidad.', 700, 120),
  ('00000000-0000-0000-0000-000000000053', 'Cejas', 'Diseño de cejas', 'Forma y definición según tu rostro.', 250, 30),
  ('00000000-0000-0000-0000-000000000054', 'Maquillaje y peinado', 'Maquillaje social', 'Para eventos y ocasiones especiales.', 900, 90)
) as v(id, category, name, description, price, mins)
join public.service_categories c on c.name = v.category;

-- La lashista hace pestañas y cejas; la maquillista, cejas y maquillaje.
insert into public.staff_services (staff_id, service_id) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000051'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000052'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000053'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000053'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000054');

insert into public.business_availability (day_of_week, start_time, end_time, staff_id)
select d, '10:00', '18:00', s::uuid from generate_series(1, 6) d,
  unnest(array['00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2']) s;

-- Citas de la lashista: dos hoy, una en 3 días y una ya realizada (para reseñar).
do $$
declare
  hoy date := (now() at time zone 'America/Hermosillo')::date;
  lash uuid := '00000000-0000-0000-0000-0000000000b1';
  c record;
  v_id uuid;
begin
  for c in select * from (values
    ('Otra Clienta', 'otra@sirena.test', '6620000004', '00000000-0000-0000-0000-0000000000c2', hoy, '9:00 AM', 'confirmed', array['52']),
    ('Otra Clienta', 'otra@sirena.test', '6620000004', '00000000-0000-0000-0000-0000000000c2', hoy, '11:59 PM', 'pending', array['52']),
    ('Otra Clienta', 'otra@sirena.test', '6620000004', '00000000-0000-0000-0000-0000000000c2', hoy + 3, '12:00 PM', 'confirmed', array['51', '53']),
    ('Clienta Prueba', 'clienta@sirena.test', '6620000003', '00000000-0000-0000-0000-0000000000c1', hoy - 10, '10:00 AM', 'completed', array['51'])
  ) as t(name, email, phone, uid, day, at, status, services) loop
    v_id := private.create_appointment(
      array(select ('00000000-0000-0000-0000-0000000000' || x)::uuid from unnest(c.services) x), lash,
      (select sum(duration_minutes)::int from public.services where right(id::text, 2) = any (c.services)),
      c.day, c.at::time, c.uid::uuid, c.name, c.email, c.phone, null);
    update public.appointments set status = c.status where id = v_id;
  end loop;
end $$;
