-- "Costos de WhatsApp" en Metricas cuenta solo los mensajes que Meta cobra:
-- los que salen por la API de Tourfy (bot y agentes desde el panel).
--
-- Visto en Cocos Tours el 10/12, el dia que conecto: la tarjeta decia
-- "2010 de 1000 mensajes gratis" y "Meta cobra 1010 mensajes extra". En
-- realidad por la API habian salido 17. El resto:
-- - 1.993 mensajes del historial importado del celular (imported = true).
-- - Mensajes que el dueño manda desde la app WhatsApp Business (ecos de
--   coexistencia, lib/whatsapp/coexistence.ts). Meta no los cobra como
--   mensajes de la API. Se reconocen porque no tienen sender_id: todo lo que
--   se manda desde el panel lo guarda (texto, archivos, plantillas) desde el
--   2026-10-05 (20261005010000_message_sender_template.sql). Antes de esa
--   fecha no habia coexistencia, asi que los de agente sin sender_id se cuentan.

create or replace function public.get_org_monthly_usage()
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
    end as tz
  from public.organizations o
  where o.id = public.get_user_org_id()
),
month_start as (
  select date_trunc('month', now() at time zone org.tz) at time zone org.tz as ts, org.tz
  from org
)
select jsonb_build_object(
  'period_start', (select ts from month_start),
  'timezone', (select tz from month_start),
  'sent', count(m.id)
)
from public.messages m
join public.conversations c on c.id = m.conversation_id
cross join month_start
where c.org_id = public.get_user_org_id()
  and m.role in ('assistant', 'agent')
  and m.created_at >= month_start.ts
  and not m.imported
  and not (m.role = 'agent' and m.sender_id is null and m.created_at >= '2026-10-05')
$$;

create or replace function public.get_org_monthly_usage_history(p_months integer default 6)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with org as (
    select o.id, case
      when exists (select 1 from pg_catalog.pg_timezone_names z where z.name = o.bot_config->>'timezone')
        then o.bot_config->>'timezone'
      else 'America/Lima'
    end as tz
    from public.organizations o
    where o.id = public.get_user_org_id()
  ),
  months as (
    select generate_series(
      date_trunc('month', now() at time zone org.tz) - make_interval(months => greatest(least(p_months, 24), 1) - 1),
      date_trunc('month', now() at time zone org.tz),
      interval '1 month'
    ) as m, org.tz, org.id
    from org
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'month', to_char(months.m, 'YYYY-MM'),
    'sent', (
      select count(*)
      from public.messages msg
      join public.conversations c on c.id = msg.conversation_id
      where c.org_id = months.id
        and msg.role in ('assistant', 'agent')
        and msg.created_at >= months.m at time zone months.tz
        and msg.created_at < (months.m + interval '1 month') at time zone months.tz
        and not msg.imported
        and not (msg.role = 'agent' and msg.sender_id is null and msg.created_at >= '2026-10-05')
    )
  ) order by months.m), '[]'::jsonb)
  from months
$$;
