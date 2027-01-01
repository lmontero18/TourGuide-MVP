-- Medir al equipo por persona aunque compartan un correo (flag attendantLock).
-- `attendants` ya guarda el nombre de quien escribe, pero era facil dejar el de
-- otro: ahora la cuenta compartida lo pide en cada chat y al marcar una venta.
--
--   users.is_shared               el admin marca que cuentas usan varias
--                                 personas. Solo esas piden el nombre.
--   leads.closed_by_attendant_id  quien hizo la venta (closed_by es la cuenta).
--   get_team_metrics_by_person()  lo mismo que get_team_metrics() con una fila
--                                 por persona. La de antes no cambia: la usan
--                                 las orgs sin el flag y la pantalla Agentes.

alter table public.users add column if not exists is_shared boolean not null default false;
comment on column public.users.is_shared is 'La usan varias personas: pide el nombre de quien atiende en cada chat.';
-- Se lee desde el panel; la cambia solo el admin por la API (service role).
grant select (is_shared) on public.users to authenticated;

alter table public.leads
  add column if not exists closed_by_attendant_id uuid references public.attendants(id) on delete set null;

create index if not exists idx_leads_closed_by_attendant
  on public.leads (closed_by_attendant_id)
  where closed_by_attendant_id is not null;

create or replace function public.get_team_metrics_by_person(p_from timestamptz, p_to timestamptz)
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

  with accounts as (
    select u.id, coalesce(nullif(btrim(u.full_name), ''), u.email) as name, u.role::text as role, u.is_shared
      from public.users u
     where u.org_id = v_org and u.role::text in ('admin', 'agent')
  ),
  msgs as (
    -- Una semana antes del periodo para encontrar la pregunta de una
    -- respuesta que cae al principio.
    select m.conversation_id, m.role, m.sender_id, m.created_at,
           case when ac.is_shared and m.attendant_id is not null then m.attendant_id else m.sender_id end as person_id
      from public.messages m
      join public.conversations c on c.id = m.conversation_id
      left join accounts ac on ac.id = m.sender_id
     where c.org_id = v_org
       and c.deleted_at is null
       and m.created_at >= p_from - interval '7 days'
       and m.created_at < p_to
       and not m.imported
  ),
  replies as (
    select a.conversation_id, a.person_id, a.created_at as replied_at,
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
    select conversation_id, person_id, public.business_minutes(asked_at, replied_at, v_tz, v_hours) as minutes
      from replies
     where asked_at is not null
  ),
  -- Ultima vez que cada nombre escribio desde una cuenta compartida, y cual.
  used as (
    select distinct on (m.attendant_id) m.attendant_id, m.created_at as last_used, ac.name as account
      from public.messages m
      join accounts ac on ac.id = m.sender_id and ac.is_shared
     where m.attendant_id is not null and m.role = 'agent'
     order by m.attendant_id, m.created_at desc
  ),
  -- De quien es cada conversacion asignada: en una cuenta compartida, del
  -- ultimo nombre que contesto ahi.
  held as (
    select c.id, c.status, c.deleted_at,
           coalesce(case when ac.is_shared then
             (select m.attendant_id from public.messages m
               where m.conversation_id = c.id and m.sender_id = ac.id and m.attendant_id is not null
               order by m.created_at desc limit 1) end, c.assigned_agent_id) as person_id
      from public.conversations c
      left join accounts ac on ac.id = c.assigned_agent_id
     where c.org_id = v_org and c.assigned_agent_id is not null
  ),
  org_leads as (
    select l.status, l.amount, l.currency, l.created_at, l.closed_at,
           coalesce(case when ac.is_shared then l.closed_by_attendant_id end, l.closed_by, h.person_id) as person_id
      from public.leads l
      left join accounts ac on ac.id = l.closed_by
      left join held h on h.id = l.conversation_id
     where l.org_id = v_org
  ),
  sold as (
    select l.person_id, l.amount, coalesce(l.currency, 'USD') as currency
      from org_leads l
     where l.status = 'converted' and l.closed_at >= p_from and l.closed_at < p_to
  ),
  handoffs as (
    select e.conversation_id, e.created_at
      from public.conversation_events e
      join public.conversations c on c.id = e.conversation_id
     where e.org_id = v_org and c.deleted_at is null and e.type = 'handoff'
       and e.created_at >= p_from and e.created_at < p_to
  ),
  people as (
    select ac.id, ac.name, case when ac.is_shared then 'unnamed' else 'account' end as kind, ac.role, null::text as account,
           (select max(m.created_at) from public.messages m
             where m.sender_id = ac.id and m.role = 'agent' and (not ac.is_shared or m.attendant_id is null)) as last_used,
           not ac.is_shared as always
      from accounts ac
    union all
    select a.id, a.name, 'attendant', null, us.account, us.last_used, a.archived_at is null and us.last_used is not null
      from public.attendants a
      left join used us on us.attendant_id = a.id
     where a.org_id = v_org
  ),
  stats as (
    select p.id, p.name, p.kind, p.role, p.account,
           (select count(distinct m.conversation_id) from msgs m where m.person_id = p.id and m.role = 'agent' and m.created_at >= p_from) as chats,
           (select count(*) from msgs m where m.person_id = p.id and m.role = 'agent' and m.created_at >= p_from) as messages,
           (select percentile_cont(0.5) within group (order by w.minutes) from waits w where w.person_id = p.id) as response_minutes,
           (select count(*) from waits w where w.person_id = p.id) as response_samples,
           (select count(*) from held h
             where h.person_id = p.id and h.deleted_at is null and h.status <> 'resolved'
               and (select m.role from public.messages m where m.conversation_id = h.id order by m.created_at desc limit 1) = 'user') as unanswered,
           (select count(*) from sold s where s.person_id = p.id) as sales,
           (select coalesce(jsonb_object_agg(x.currency, x.total), '{}'::jsonb)
              from (select s.currency, sum(s.amount) as total from sold s
                     where s.person_id = p.id and s.amount is not null group by s.currency) x) as sales_amount,
           (select count(*) from org_leads l
             where l.person_id = p.id and l.created_at >= p_from and l.created_at < p_to) as leads,
           p.last_used, p.always
      from people p
  ),
  members as (
    select s.id, s.name, s.kind, s.role, s.account, s.chats, s.messages, s.response_minutes, s.response_samples,
           s.unanswered, s.sales, s.sales_amount, s.leads, s.last_used
      from stats s
     where s.always or s.chats > 0 or s.unanswered > 0 or s.sales > 0
  ),
  -- Lo que el equipo escribio desde la app de WhatsApp: no se sabe quien.
  phone as (
    select count(distinct m.conversation_id) as chats, count(*) as messages, max(m.created_at) as last_used
      from msgs m
     where m.role = 'agent' and m.sender_id is null and m.created_at >= p_from
  )
  select jsonb_build_object(
    'members', coalesce((select jsonb_agg(to_jsonb(m) order by m.chats desc, m.name) from members m), '[]'::jsonb),
    'phone', (select to_jsonb(p) from phone p),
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
      'unassigned_sales', (select count(*) from sold where person_id is null)
    )
  ) into v_result;

  -- Starter (CODE-204): las conversaciones por persona si; ventas y leads por
  -- persona no. Se sacan del resultado, no solo de la pantalla.
  if public.auth_org_starter_gated() then
    v_result := jsonb_build_object(
      'members', coalesce((select jsonb_agg(m.value - 'sales' - 'sales_amount' - 'leads' order by m.ord)
                             from jsonb_array_elements(v_result->'members') with ordinality as m(value, ord)), '[]'::jsonb),
      'phone', v_result->'phone',
      'team', (v_result->'team') - 'sales' - 'sales_amount' - 'unassigned_sales'
    );
  end if;

  return v_result;
end;
$$;

revoke all on function public.get_team_metrics_by_person(timestamptz, timestamptz) from public, anon;
grant execute on function public.get_team_metrics_by_person(timestamptz, timestamptz) to authenticated;
