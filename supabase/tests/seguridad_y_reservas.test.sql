-- Ejecutar con: npm run db:test   (usa los datos de seed.sql y deshace todo al terminar)
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(61);

create function pg_temp.entrar(p_email text) returns void language plpgsql as $$
declare v uuid;
begin
  reset role;
  select id into v from auth.users where email = p_email;
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated', 'email', p_email)::text, true);
  set local role authenticated;
end $$;
create function pg_temp.anonima() returns void language plpgsql as $$
begin reset role; perform set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon; end $$;

-- Primer día laborable (lun-sáb) a partir de p_dias
create function pg_temp.dia(p_dias int) returns date language sql as $$
  select d::date from generate_series((now() at time zone 'America/Hermosillo')::date + p_dias,
    (now() at time zone 'America/Hermosillo')::date + p_dias + 1, interval '1 day') d
  where extract(dow from d) <> 0 order by 1 limit 1 $$;
\set lash '''00000000-0000-0000-0000-0000000000b1'''
\set clienta '''00000000-0000-0000-0000-0000000000c1'''
\set otra '''00000000-0000-0000-0000-0000000000c2'''
\set clasicas '''00000000-0000-0000-0000-000000000051'''
\set hibridas '''00000000-0000-0000-0000-000000000052'''
\set cejas '''00000000-0000-0000-0000-000000000053'''
\set maquillaje '''00000000-0000-0000-0000-000000000054'''
\set maqui '''00000000-0000-0000-0000-0000000000b2'''

-- ===== Visitante sin sesión =====
select pg_temp.anonima();
select is_empty('select * from profiles', 'anónima no lee perfiles');
select throws_ok($$update profiles set role = 'admin'$$, '42501', null, 'anónima no puede volverse admin');
select throws_ok($$delete from profiles$$, '42501', null, 'anónima no borra perfiles');
select is_empty('select * from appointments', 'anónima no lee citas');
select throws_ok($$insert into appointments (customer_name, customer_phone, customer_email, staff_id, service_id, appointment_date, appointment_time, status)
  values ('X Y', '6621111111', 'x@y.com', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000051', current_date + 5, '10:00 AM', 'confirmed')$$,
  '42501', null, 'anónima no inserta citas');
select throws_ok(format('select book_appointment(array[%L]::uuid[], %L, current_date + 5, ''10:00'', ''6621111111'')', :clasicas, :lash), '42501', null, 'anónima no reserva');
select results_eq('select full_name from get_team()', array['Lashista Prueba', 'Maquillista Prueba'], 'el equipo público solo muestra a quien está visible');
select isnt_empty(format('select * from get_available_slots(%L, array[%L]::uuid[]) where slot_date = %L', :lash, :clasicas, pg_temp.dia(7)), 'anónima ve horarios');

-- ===== Clienta =====
select pg_temp.entrar('clienta@sirena.test');
select results_eq('select email from profiles', array['clienta@sirena.test'], 'clienta solo ve su perfil');
select throws_ok(format($$update profiles set role = 'admin' where id = %L$$, :clienta), '42501', null, 'clienta no se vuelve admin');
select throws_ok(format($$update profiles set loyalty_points = 9999 where id = %L$$, :clienta), '42501', null, 'clienta no se regala puntos');
select lives_ok(format($$update profiles set full_name = 'Clienta Nueva' where id = %L$$, :clienta), 'clienta sí edita su nombre');
select is((select count(*)::int from appointments where user_id <> :clienta), 0, 'clienta no ve citas ajenas');
select is((select count(*)::int from appointments), 1, 'clienta sí ve sus citas');
with u as (update appointments set status = 'confirmed' returning 1) select is((select count(*)::int from u), 0, 'clienta no modifica citas directamente');
select throws_ok(format($$insert into appointments (customer_name, customer_phone, user_id, staff_id, service_id, appointment_date, appointment_time, price_at_booking)
  values ('X Y', '6621111111', %L, %L, %L, current_date + 5, '10:00 AM', 0)$$, :clienta, :lash, :clasicas), '42501', null, 'clienta no inserta citas directamente');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('avatars', 'x.png')$$, '42501', null, 'clienta no sube imágenes');
select throws_ok(format('select staff_book_appointment(array[%L]::uuid[], %L, current_date + 5, ''10:00'', ''Xx'', ''6621111111'')', :clasicas, :lash), '42501', null, 'clienta no agenda como equipo');

-- Reservar
create temp table t (id uuid) on commit drop;
select lives_ok(format('insert into t select book_appointment(array[%L]::uuid[], %L, %L, ''11:00'', ''(662) 123-4567'', ''hola'')', :clasicas, :lash, pg_temp.dia(7)), 'clienta reserva');
select results_eq('select status, price_at_booking::int, appointment_time, customer_phone, (ends_at - starts_at) from appointments where id = (select id from t)',
  $$values ('pending', 550, '11:00 AM', '6621234567', interval '90 minutes')$$, 'precio, estado y duración los pone la base');
select is_empty(format('select 1 from get_available_slots(%L, array[%L]::uuid[]) where slot_date = %L and slot_time in (''10:00'', ''11:00'', ''12:00'')', :lash, :clasicas, pg_temp.dia(7)),
  'los horarios que se empalman desaparecen');
select throws_like(format('select book_appointment(array[%L]::uuid[], %L, %L, ''12:00'', ''6621234567'')', :clasicas, :lash, pg_temp.dia(7)), '%ya no está disponible%', 'no se puede reservar encimado');
select throws_like(format('select book_appointment(array[%L]::uuid[], %L, %L, ''03:00'', ''6621234567'')', :clasicas, :lash, pg_temp.dia(7)), '%ya no está disponible%', 'no se puede reservar fuera de horario');
select throws_like(format('select book_appointment(array[%L]::uuid[], %L, %L, ''13:00'', ''123'')', :clasicas, :lash, pg_temp.dia(7)), '%10 dígitos%', 'teléfono inválido');
select lives_ok(format('select reschedule_appointment((select id from t), %L, ''12:00'')', pg_temp.dia(7)), 'reagendar encima de su propio horario funciona');
select lives_ok('select cancel_appointment((select id from t))', 'clienta cancela con anticipación');
select isnt_empty(format('select 1 from get_available_slots(%L, array[%L]::uuid[]) where slot_date = %L and slot_time = ''12:00''', :lash, :clasicas, pg_temp.dia(7)), 'lo cancelado se vuelve a liberar');
select throws_like('select cancel_appointment((select id from t))', '%ya no se puede modificar%', 'no se cancela dos veces');

-- Varios servicios en una cita
create temp table multi (id uuid) on commit drop;
select lives_ok(format('insert into multi select book_appointment(array[%L, %L]::uuid[], %L, %L, ''14:00'', ''6621234567'')', :clasicas, :cejas, :lash, pg_temp.dia(8)), 'reserva pestañas y cejas juntas');
select results_eq('select price_at_booking::int, duration_minutes from appointments where id = (select id from multi)', 'values (800, 120)', 'suma precio y duración');
select results_eq('select name from appointment_services where appointment_id = (select id from multi) order by position', array['Clásicas', 'Diseño de cejas'], 'guarda cada servicio');
select is_empty(format('select 1 from get_available_slots(%L, array[%L]::uuid[]) where slot_date = %L and slot_time in (''14:00'', ''15:00'')', :lash, :cejas, pg_temp.dia(8)), 'bloquea la duración completa');
select is_empty(format('select 1 from get_available_slots(%L, array[%L, %L]::uuid[])', :lash, :clasicas, :maquillaje), 'sin horarios si la profesional no hace todos');
select throws_like(format('select book_appointment(array[%L, %L]::uuid[], %L, %L, ''10:00'', ''6621234567'')', :clasicas, :maquillaje, :lash, pg_temp.dia(8)), '%no está disponible con esa profesional%', 'no reserva lo que la profesional no hace');
select throws_like(format('select book_appointment(array[%L, %L]::uuid[], %L, %L, ''10:00'', ''6621234567'')', :clasicas, :clasicas, :lash, pg_temp.dia(8)), '%no está disponible con esa profesional%', 'no repite el mismo servicio');
select throws_like(format('select book_appointment(array[]::uuid[], %L, %L, ''10:00'', ''6621234567'')', :lash, pg_temp.dia(8)), '%no está disponible con esa profesional%', 'no reserva sin servicios');
select isnt_empty(format('select 1 from get_available_slots(%L, array[%L]::uuid[]) where slot_date = %L and slot_time = ''14:00''', :maqui, :cejas, pg_temp.dia(8)), 'la agenda de cada profesional es independiente');
select throws_ok(format('insert into staff_services values (%L, %L)', :lash, :maquillaje), '42501', null, 'clienta no asigna profesionales');
select throws_ok($$insert into service_categories (name) values ('Uñas')$$, '42501', null, 'clienta no crea categorías');

-- Reseñas
select throws_ok(format('insert into reviews (user_id, appointment_id, rating) select %L, id, 5 from t', :clienta), '42501', null, 'no se reseña una cita cancelada');
select lives_ok(format($$insert into reviews (user_id, appointment_id, rating) select %L, id, 5 from appointments where status = 'completed'$$, :clienta), 'sí se reseña una cita realizada');

-- ===== Otra clienta =====
select pg_temp.entrar('otra@sirena.test');
select throws_like('select cancel_appointment((select id from t))', '%', 'no se cancela la cita de otra');
select throws_like($$select cancel_appointment((select id from appointments where starts_at::date = (now() at time zone 'America/Hermosillo')::date and status = 'pending'))$$,
  '%24 horas%', 'se respeta la política de 24 horas');

select is_empty('select 1 from appointment_services s where appointment_id = (select id from multi)', 'no ve los servicios de citas ajenas');
select is_empty('select 1 from get_reschedule_slots((select id from multi))', 'no consulta horarios para mover citas ajenas');

-- ===== Enlace de WhatsApp (sin sesión) =====
reset role;
create temp table tok on commit drop as select confirmation_token t from appointments where id = (select id from multi);
grant select on tok to anon;
select pg_temp.anonima();
select results_eq('select first_name, services, status from get_appointment_by_token((select t from tok))', $$values ('Clienta', 'Clásicas + Diseño de cejas', 'pending')$$, 'el enlace muestra la cita');
select lives_ok('select respond_by_token((select t from tok), true)', 'confirma desde el enlace');
select throws_like($$select respond_by_token('inventado', false)$$, '%ya no se puede modificar%', 'un token inventado no hace nada');

-- ===== Tope de citas: confirmarlas con el propio enlace no libera lugares =====
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'nueva@sirena.test');
select pg_temp.entrar('nueva@sirena.test');
select lives_ok(format('select book_appointment(array[%L]::uuid[], %L, %L, h, ''6620000009'') from unnest(array[''10:00'', ''13:00'', ''16:00'']::time[]) h',
  :clasicas, :lash, pg_temp.dia(21)), 'tres citas próximas sí se pueden');
select lives_ok('select respond_by_token(confirmation_token, true) from appointments where status = ''pending''', 'las confirma con su enlace');
select throws_like(format('select book_appointment(array[%L]::uuid[], %L, %L, ''10:00'', ''6629998888'')', :clasicas, :lash, pg_temp.dia(24)), '%3 citas próximas%', 'la cuarta no pasa ni con otro teléfono');

-- ===== Lashista =====
select pg_temp.entrar('lashista@sirena.test');
select ok((select count(*) > 0 from appointments), 'lashista ve su agenda');
select throws_ok(format($$update profiles set role = 'admin' where id = %L$$, :lash), '42501', null, 'lashista no se vuelve admin');
select lives_ok(format('select staff_book_appointment(array[%L]::uuid[], %L, %L, ''13:00'', ''Clienta de Instagram'', ''6629999999'')', :clasicas, :lash, pg_temp.dia(7)), 'lashista agenda a mano');
select throws_like(format('select staff_book_appointment(array[%L]::uuid[], %L, %L, ''14:00'', ''Empalmada'', ''6629999999'')', :clasicas, :lash, pg_temp.dia(7)), '%empalma%', 'tampoco el equipo encima citas');

-- ===== Admin =====
select pg_temp.entrar('admin@sirena.test');
select lives_ok(format('select set_service_staff(%L, array[%L]::uuid[])', :cejas, :maqui), 'admin asigna profesionales');
select results_eq(format('select staff_id from staff_services where service_id = %L', :cejas), array['00000000-0000-0000-0000-0000000000b2'::uuid], 'y reemplaza a las anteriores');
select is((select count(*)::int from profiles), 6, 'admin ve todos los perfiles');
select lives_ok(format($$update profiles set role = 'staff' where id = %L$$, :otra), 'admin da de alta lashistas');
select throws_ok(format($$update profiles set role = 'admin' where id = %L$$, :otra), '42501', null, 'nadie crea admins desde la web');
select throws_ok($$update profiles set role = 'user' where id = auth.uid()$$, '42501', null, 'admin no se quita su propio rol');

select * from finish();
rollback;
