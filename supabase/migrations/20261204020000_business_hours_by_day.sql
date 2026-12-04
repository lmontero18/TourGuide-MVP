-- Horario por cada dia de la semana (flag hoursByDay). business_hours suma
-- `days`: 7 rangos o null (cerrado), indice 0 = domingo como extract(dow) y
-- Date.getDay(). Configuracion lo guarda junto con weekdays/weekend (lunes y
-- sabado) para que todo lo que lee el formato de antes siga andando.
--
-- Va en su propio PR, antes del codigo que escribe `days`. Sin `days` todo
-- da igual que antes: ninguna org lo tiene todavia.

-- Rango {start,end} de un dia o null si cierra. Mismo criterio que
-- lib/bot/businessHours.ts:rangeForDay.
create or replace function public.business_hours_for_day(p_hours jsonb, p_dow int)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when p_hours is null or jsonb_typeof(p_hours) <> 'object' then '{"start":"09:00","end":"18:00"}'::jsonb
    when jsonb_typeof(p_hours->'days') = 'array' then
      case when jsonb_typeof(p_hours->'days'->p_dow) = 'object' then p_hours->'days'->p_dow end
    when p_hours ? 'weekdays' then
      case when p_dow in (0, 6) then nullif(p_hours->'weekend', 'null'::jsonb) else p_hours->'weekdays' end
    else p_hours
  end
$$;

revoke all on function public.business_hours_for_day(jsonb, int) from public, anon;
grant execute on function public.business_hours_for_day(jsonb, int) to authenticated;

-- business_minutes (tiempo de respuesta del equipo en horario): el rango de
-- cada dia sale de business_hours_for_day.
create or replace function public.business_minutes(p_from timestamptz, p_to timestamptz, p_tz text, p_hours jsonb)
returns numeric
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_total numeric := 0;
  v_day date;
  v_last date;
  v_range jsonb;
  v_start timestamptz;
  v_end timestamptz;
begin
  if p_from is null or p_to is null or p_to <= p_from then
    return 0;
  end if;
  if p_hours is null or (jsonb_typeof(p_hours->'weekdays') is distinct from 'object'
                         and jsonb_typeof(p_hours->'days') is distinct from 'array') then
    return extract(epoch from p_to - p_from) / 60;
  end if;

  v_day := (p_from at time zone p_tz)::date;
  -- Tope de 92 dias por las dudas: nadie espera mas que eso.
  v_last := least((p_to at time zone p_tz)::date, v_day + 92);
  while v_day <= v_last loop
    v_range := public.business_hours_for_day(p_hours, extract(dow from v_day)::int);
    if jsonb_typeof(v_range) = 'object' then
      v_start := (v_day + (v_range->>'start')::time) at time zone p_tz;
      v_end := (v_day + (v_range->>'end')::time) at time zone p_tz;
      v_total := v_total + greatest(0, extract(epoch from least(v_end, p_to) - greatest(v_start, p_from)) / 60);
    end if;
    v_day := v_day + 1;
  end loop;
  return v_total;
end;
$function$;

-- get_org_metrics: fuera de horario con el rango de cada dia.
create or replace function public.get_org_metrics(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with org as (
  select
    o.id,
    case
      when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = o.bot_config->>'timezone')
        then o.bot_config->>'timezone'
      else 'America/Lima'
    end as tz,
    o.bot_config->'business_hours' as bh
  from public.organizations o
  where o.id = public.get_user_org_id()
),
hours as (
  select org.id, org.tz, org.bh from org
),
win as (
  select p_from as cur_from, p_to as cur_to, p_from - (p_to - p_from) as prev_from
),
msgs as (
  select m.conversation_id, m.role, m.created_at
  from public.messages m
  join public.conversations c on c.id = m.conversation_id
  join org on c.org_id = org.id
  cross join win
  where m.created_at >= win.prev_from and m.created_at < win.cur_to
    and not m.imported
),
cur as (
  select msgs.* from msgs, win where msgs.created_at >= win.cur_from
),
client_cur as (
  select
    cur.conversation_id,
    cur.created_at,
    (cur.created_at at time zone hours.tz) as local_ts,
    extract(isodow from (cur.created_at at time zone hours.tz))::int as dow,
    public.business_hours_for_day(hours.bh, extract(dow from (cur.created_at at time zone hours.tz))::int) as rng
  from cur, hours
  where cur.role = 'user'
),
classified as (
  select
    cc.conversation_id,
    cc.created_at,
    cc.local_ts::date as local_date,
    case
      when cc.dow >= 6 then 'weekend'
      when cc.rng is not null and cc.local_ts::time >= (cc.rng->>'end')::time then 'evening'
      else 'night'
    end as slot,
    not coalesce(
      cc.local_ts::time >= (cc.rng->>'start')::time
      and cc.local_ts::time < (cc.rng->>'end')::time,
      false
    ) as after_hours
  from client_cur cc
),
after_hours_first as (
  select distinct on (conversation_id) conversation_id, slot
  from classified
  where after_hours
  order by conversation_id, created_at
),
burst_starts as (
  select b.conversation_id, b.created_at
  from (
    select cur.conversation_id, cur.role, cur.created_at,
           lag(cur.role) over (partition by cur.conversation_id order by cur.created_at) as prev_role
    from cur
  ) b
  where b.role = 'user' and b.prev_role is distinct from 'user'
),
responses as (
  select extract(epoch from (nxt.created_at - bs.created_at)) as seconds
  from burst_starts bs
  cross join lateral (
    select cur.role, cur.created_at
    from cur
    where cur.conversation_id = bs.conversation_id
      and cur.created_at > bs.created_at
      and cur.role <> 'user'
    order by cur.created_at
    limit 1
  ) nxt
  where nxt.role = 'assistant'
    and nxt.created_at - bs.created_at < interval '1 day'
),
active_cur as (
  select distinct conversation_id from cur where role = 'user'
),
-- Eventos de traspaso (conversation_events, desde 2026-09-30): clientes que
-- el bot paso a un humano y cuanto tardo el equipo en tomarlos.
handoff_events as (
  select e.conversation_id, e.created_at
  from public.conversation_events e
  join org on e.org_id = org.id
  cross join win
  where e.type = 'handoff' and e.created_at >= win.cur_from and e.created_at < win.cur_to
),
pickups as (
  select extract(epoch from (t.created_at - h.created_at)) as seconds
  from handoff_events h
  cross join lateral (
    select e.created_at
    from public.conversation_events e
    where e.conversation_id = h.conversation_id
      and e.type = 'taken'
      and e.created_at >= h.created_at
    order by e.created_at
    limit 1
  ) t
),
days as (
  select d::date as local_date
  from hours, win,
       generate_series(
         (win.cur_from at time zone hours.tz)::date,
         ((win.cur_to - interval '1 microsecond') at time zone hours.tz)::date,
         interval '1 day'
       ) d
)
select jsonb_build_object(
  'timezone', (select tz from hours),
  'active_conversations', (select count(*) from active_cur),
  'active_conversations_prev', (
    select count(distinct msgs.conversation_id) from msgs, win
    where msgs.role = 'user' and msgs.created_at < win.cur_from),
  'new_contacts', (
    select count(*) from public.contacts ct join org on ct.org_id = org.id, win
    where ct.created_at >= win.cur_from and ct.created_at < win.cur_to and not ct.imported),
  'new_contacts_prev', (
    select count(*) from public.contacts ct join org on ct.org_id = org.id, win
    where ct.created_at >= win.prev_from and ct.created_at < win.cur_from and not ct.imported),
  'messages', jsonb_build_object(
    'client', (select count(*) from cur where role = 'user'),
    'bot', (select count(*) from cur where role = 'assistant'),
    'agent', (select count(*) from cur where role = 'agent')),
  'handoffs', (
    select count(*) from active_cur a
    join public.conversations c on c.id = a.conversation_id
    where c.bot_active = false
       or c.assigned_agent_id is not null
       or exists (select 1 from cur where cur.conversation_id = a.conversation_id and cur.role = 'agent')),
  'handoff_events', (select count(*) from handoff_events),
  'pickup', jsonb_build_object(
    'median_seconds', (select percentile_cont(0.5) within group (order by seconds) from pickups),
    'samples', (select count(*) from pickups)),
  'after_hours', jsonb_build_object(
    'conversations', (select count(*) from after_hours_first),
    'messages', (select count(*) from classified where after_hours),
    'evening', (select count(*) from after_hours_first where slot = 'evening'),
    'night', (select count(*) from after_hours_first where slot = 'night'),
    'weekend', (select count(*) from after_hours_first where slot = 'weekend')),
  'response_time', jsonb_build_object(
    'median_seconds', (select percentile_cont(0.5) within group (order by seconds) from responses),
    'samples', (select count(*) from responses)),
  'daily', coalesce((
    select jsonb_agg(jsonb_build_object(
             'date', days.local_date,
             'conversations', (select count(distinct cl.conversation_id) from classified cl where cl.local_date = days.local_date))
           order by days.local_date)
    from days), '[]'::jsonb)
)
$$;
