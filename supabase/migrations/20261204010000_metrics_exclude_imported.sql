-- Historial importado (flag historyImport, lib/whatsapp/history.ts) fuera de
-- las metricas. Al conectar el numero con coexistencia, Meta manda hasta 6
-- meses de chats del celular: sin esta marca contaban como consultas,
-- mensajes fuera de horario y contactos nuevos del dia en que se importaron
-- (pedido para la prueba de Efrain's Nature Tours, 11/12/2026).
--
-- Va en su propio PR, antes del codigo que la escribe (history.ts). Todo lo
-- que existe hoy queda en false: ninguna org importo historial todavia
-- (verificado en prod el 4/12: los 152 mensajes de Agencia Test anteriores a
-- su conexion son los de ejemplo de la demo).

alter table public.messages add column if not exists imported boolean not null default false;
alter table public.contacts add column if not exists imported boolean not null default false;

comment on column public.messages.imported is 'Vino del historial del celular (coexistencia). No cuenta en metricas.';
comment on column public.contacts.imported is 'Se creo al importar el historial del celular. No cuenta como contacto nuevo.';

-- get_org_metrics: mensajes y contactos nuevos sin lo importado.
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
  select
    org.id,
    org.tz,
    case
      when org.bh is null or jsonb_typeof(org.bh) <> 'object' then '{"start":"09:00","end":"18:00"}'::jsonb
      when org.bh ? 'weekdays' then org.bh->'weekdays'
      else org.bh
    end as wd,
    case
      when org.bh is null or jsonb_typeof(org.bh) <> 'object' then '{"start":"09:00","end":"18:00"}'::jsonb
      when org.bh ? 'weekdays' then nullif(org.bh->'weekend', 'null'::jsonb)
      else org.bh
    end as we
  from org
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
    hours.wd,
    hours.we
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
      when cc.local_ts::time >= (cc.wd->>'end')::time then 'evening'
      else 'night'
    end as slot,
    not coalesce(
      cc.local_ts::time >= ((case when cc.dow >= 6 then cc.we else cc.wd end)->>'start')::time
      and cc.local_ts::time < ((case when cc.dow >= 6 then cc.we else cc.wd end)->>'end')::time,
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

-- get_team_metrics: tiempos de respuesta sin mensajes importados.
create or replace function public.get_team_metrics(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_org uuid := public.get_user_org_id();
  v_role text := public.auth_role();
  v_tz text;
  v_hours jsonb;
  v_result jsonb;
begin
  if v_org is null or v_role is null or v_role not in ('admin', 'owner') then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select case when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = o.bot_config->>'timezone')
              then o.bot_config->>'timezone' else 'America/Lima' end,
         o.bot_config->'business_hours'
    into v_tz, v_hours
    from public.organizations o
   where o.id = v_org;

  with msgs as (
    -- Una semana antes del periodo para encontrar la pregunta de una
    -- respuesta que cae al principio.
    select m.conversation_id, m.role, m.sender_id, m.created_at
      from public.messages m
      join public.conversations c on c.id = m.conversation_id
     where c.org_id = v_org
       and c.deleted_at is null
       and m.created_at >= p_from - interval '7 days'
       and m.created_at < p_to
       and not m.imported
  ),
  replies as (
    select a.conversation_id, a.sender_id, a.created_at as replied_at,
      least(
        -- primer mensaje del cliente despues de la ultima respuesta (bot o equipo)
        (select min(u.created_at) from msgs u
          where u.conversation_id = a.conversation_id and u.role = 'user' and u.created_at < a.created_at
            and u.created_at > coalesce((select max(x.created_at) from msgs x
                                          where x.conversation_id = a.conversation_id and x.role in ('agent', 'assistant')
                                            and x.created_at < a.created_at), '-infinity'::timestamptz)),
        -- o el traspaso del bot al equipo despues de la ultima respuesta humana
        (select max(e.created_at) from public.conversation_events e
          where e.conversation_id = a.conversation_id and e.type = 'handoff' and e.created_at < a.created_at
            and e.created_at > coalesce((select max(x.created_at) from msgs x
                                          where x.conversation_id = a.conversation_id and x.role = 'agent'
                                            and x.created_at < a.created_at), '-infinity'::timestamptz))
      ) as asked_at
      from msgs a
     where a.role = 'agent' and a.sender_id is not null and a.created_at >= p_from
  ),
  waits as (
    select conversation_id, sender_id, public.business_minutes(asked_at, replied_at, v_tz, v_hours) as minutes
      from replies
     where asked_at is not null
  ),
  sold as (
    select coalesce(l.closed_by, c.assigned_agent_id) as user_id, l.amount, coalesce(l.currency, 'USD') as currency
      from public.leads l
      left join public.conversations c on c.id = l.conversation_id
     where l.org_id = v_org and l.status = 'converted' and l.closed_at >= p_from and l.closed_at < p_to
  ),
  handoffs as (
    select e.conversation_id, e.created_at
      from public.conversation_events e
      join public.conversations c on c.id = e.conversation_id
     where e.org_id = v_org and c.deleted_at is null and e.type = 'handoff'
       and e.created_at >= p_from and e.created_at < p_to
  ),
  members as (
    select u.id,
           coalesce(nullif(btrim(u.full_name), ''), u.email) as name,
           u.role::text as role,
           (select count(distinct m.conversation_id) from msgs m where m.sender_id = u.id and m.role = 'agent' and m.created_at >= p_from) as chats,
           (select count(*) from msgs m where m.sender_id = u.id and m.role = 'agent' and m.created_at >= p_from) as messages,
           (select percentile_cont(0.5) within group (order by w.minutes) from waits w where w.sender_id = u.id) as response_minutes,
           (select count(*) from waits w where w.sender_id = u.id) as response_samples,
           (select count(*) from public.conversations c
             where c.org_id = v_org and c.deleted_at is null and c.assigned_agent_id = u.id and c.status <> 'resolved'
               and (select m.role from public.messages m where m.conversation_id = c.id order by m.created_at desc limit 1) = 'user') as unanswered,
           (select count(*) from sold s where s.user_id = u.id) as sales,
           (select coalesce(jsonb_object_agg(x.currency, x.total), '{}'::jsonb)
              from (select s.currency, sum(s.amount) as total from sold s
                     where s.user_id = u.id and s.amount is not null group by s.currency) x) as sales_amount,
           (select count(*) from public.leads l
              left join public.conversations c on c.id = l.conversation_id
             where l.org_id = v_org and l.created_at >= p_from and l.created_at < p_to
               and coalesce(l.closed_by, c.assigned_agent_id) = u.id) as leads,
           (select max(m.created_at) from public.messages m where m.sender_id = u.id and m.role = 'agent') as last_used
      from public.users u
     where u.org_id = v_org and u.role::text in ('admin', 'agent')
  )
  select jsonb_build_object(
    'members', coalesce((select jsonb_agg(to_jsonb(m) order by m.chats desc, m.name) from members m), '[]'::jsonb),
    'team', jsonb_build_object(
      'response_minutes', (select percentile_cont(0.5) within group (order by w.minutes) from waits w),
      'response_samples', (select count(*) from waits),
      'long_waits', (select count(distinct w.conversation_id) from waits w where w.minutes > 60),
      'handoffs', (select count(*) from handoffs),
      'handoffs_unanswered', (select count(*) from handoffs h
                               where not exists (select 1 from public.messages m
                                                  where m.conversation_id = h.conversation_id and m.role = 'agent'
                                                    and m.created_at > h.created_at)),
      'sales', (select count(*) from sold),
      'sales_amount', (select coalesce(jsonb_object_agg(x.currency, x.total), '{}'::jsonb)
                         from (select currency, sum(amount) as total from sold where amount is not null group by currency) x),
      'unassigned_sales', (select count(*) from sold where user_id is null)
    )
  ) into v_result;

  -- Starter (CODE-204): las conversaciones por persona si; ventas y leads por
  -- persona no. Se sacan del resultado, no solo de la pantalla.
  if public.auth_org_starter_gated() then
    v_result := jsonb_build_object(
      'members', coalesce((select jsonb_agg(m.value - 'sales' - 'sales_amount' - 'leads' order by m.ord)
                             from jsonb_array_elements(v_result->'members') with ordinality as m(value, ord)), '[]'::jsonb),
      'team', (v_result->'team') - 'sales' - 'sales_amount' - 'unassigned_sales'
    );
  end if;

  return v_result;
end;
$$;
