-- Chat web (flag `webChat`): el bot de la agencia dentro de su pagina. El
-- visitante entra como un contacto mas, con channel = 'web', y su chat es una
-- conversacion normal: mismas tablas, misma bandeja.

-- Un visitante de la pagina no tiene telefono. El unique (org_id, phone) deja
-- varios null. Por cualquier otro canal el telefono sigue siendo obligatorio.
alter table public.contacts alter column phone drop not null;
alter table public.contacts
  add constraint contacts_phone_required check (phone is not null or channel = 'web');

-- Un navegador = una sesion. El token va solo en el navegador del visitante (y
-- en el boton del correo); aca queda su sha256. Quien lo tiene puede leer y
-- escribir en ESE chat y en nada mas.
create table public.web_chat_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  lang text not null default 'es' check (lang in ('es', 'en')),
  -- 'page': la abrio el visitante en la pagina. 'email': va en el boton de un
  -- correo con la respuesta del equipo; la ultima dice cuando salio el ultimo.
  source text not null default 'page' check (source in ('page', 'email')),
  -- Ultima vez que el chat estuvo abierto y a la vista: si ya no esta, la
  -- respuesta del equipo sale tambien por correo. null = todavia no lo abrio.
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create index web_chat_sessions_conversation on public.web_chat_sessions (conversation_id);
-- Tope de chats nuevos por agencia y hora.
create index web_chat_sessions_org_created on public.web_chat_sessions (org_id, created_at);

-- Solo service role: el visitante no tiene cuenta y entra por /api/web-chat.
alter table public.web_chat_sessions enable row level security;
revoke all on table public.web_chat_sessions from anon, authenticated, public;

-- "Costos de WhatsApp" cuenta lo que cobra Meta: los mensajes del chat web no
-- pasan por WhatsApp. Igual que 20261211010000 mas ese filtro.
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
  and m.channel is distinct from 'web'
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
        and msg.channel is distinct from 'web'
        and not (msg.role = 'agent' and msg.sender_id is null and msg.created_at >= '2026-10-05')
    )
  ) order by months.m), '[]'::jsonb)
  from months
$$;
