-- Dos defensas contra abuso: un tope de citas que no se puede saltar y horarios más baratos de calcular.

-- El tope contaba solo las pendientes: confirmando cada cita con su propio enlace, una cuenta podía llenar la agenda.
create or replace function public.check_appointment_spam() returns trigger
language plpgsql security definer set search_path = '' as $$
declare upcoming integer; today integer;
begin
  if new.user_id is null or private.manages_staff(new.staff_id) then return new; end if;
  -- Un intento a la vez por cuenta: varias peticiones juntas no se cuelan.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));

  select count(*) filter (where status in ('pending', 'confirmed') and starts_at > private.local_now()),
         count(*) filter (where created_at > now() - interval '1 day')
  into upcoming, today
  from public.appointments where user_id = new.user_id;

  if upcoming >= 3 then
    raise exception 'Ya tienes 3 citas próximas. Escríbenos por Instagram si necesitas agendar más.';
  end if;
  if today >= 10 then  -- apartar y cancelar sin parar
    raise exception 'Hiciste muchos cambios hoy. Escríbenos por Instagram y te ayudamos.';
  end if;
  return new;
end;
$$;

-- Igual que antes, pero lee la configuración una vez y no por cada horario.
create or replace function private.free_slots(p_staff_id uuid, p_minutes integer, p_ignore uuid default null)
returns table (slot_date date, slot_time time)
language sql stable security definer set search_path = '' as $$
  with cfg as materialized (
    select private.local_now()::date as today,
           private.local_now() + make_interval(mins => private.policy('min_notice_minutes')) as earliest,
           make_interval(days => private.policy('max_days_ahead')) as ahead,
           make_interval(mins => private.policy('slot_step_minutes')) as step
  ), days as (
    select d::date as day from cfg, generate_series(cfg.today::timestamp, cfg.today + cfg.ahead, interval '1 day') d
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
    from cfg, windows w, generate_series(
      w.day + w.start_time, w.day + w.end_time - make_interval(mins => p_minutes), cfg.step) t
    where t >= cfg.earliest
  )
  select c.starts::date, c.starts::time from candidates c
  where not exists (
    select 1 from public.appointments a
    where a.staff_id = p_staff_id and a.status in ('pending', 'confirmed', 'completed')
      and a.starts_at < c.ends and a.ends_at > c.starts and a.id is distinct from p_ignore)
  order by c.starts;
$$;
