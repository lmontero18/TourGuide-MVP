-- Clientes (flag `customers`, Pro): la base de contactos de la agencia, no solo
-- los leads abiertos. Pedido de Arenal Mundo Aventura.
--
--   contact_notes       notas del equipo sobre un cliente. El cliente no las ve
--                       y el bot no las lee.
--   search_customers()  una pagina de la lista, con busqueda y filtro en la DB:
--                       hay agencias con mas de 5000 contactos.

create table public.contact_notes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  author_id uuid references public.users(id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index contact_notes_contact on public.contact_notes (contact_id, created_at desc);
create index contact_notes_org on public.contact_notes (org_id);

alter table public.contact_notes enable row level security;

revoke all on table public.contact_notes from anon, authenticated, public;
grant select, insert, delete on table public.contact_notes to authenticated;

-- El owner solo mira Metricas: no lee ni escribe notas.
create policy contact_notes_select_team on public.contact_notes
  for select to authenticated
  using (org_id = public.auth_org_id() and public.auth_role() <> 'owner');

-- La FK de contact_id no mira org_id: sin el exists se podria colgar una nota
-- de un cliente de otra agencia. author_id es siempre quien la escribe.
create policy contact_notes_insert_team on public.contact_notes
  for insert to authenticated
  with check (
    org_id = public.auth_org_id()
    and public.auth_role() <> 'owner'
    and author_id = auth.uid()
    and not public.auth_org_starter_gated()
    and exists (select 1 from public.contacts c where c.id = contact_id and c.org_id = public.auth_org_id())
  );

create policy contact_notes_delete_team on public.contact_notes
  for delete to authenticated
  using (org_id = public.auth_org_id() and public.auth_role() <> 'owner');

-- Minusculas y sin tildes: "sofia" encuentra a "Sofía".
create or replace function public.search_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select translate(lower(coalesce(p_text, '')), 'áàâäãéèêëíìîïóòôöõúùûüñç', 'aaaaaeeeeiiiiooooouuuunc')
$$;

revoke all on function public.search_text(text) from public, anon;
grant execute on function public.search_text(text) to authenticated;

-- Clientes con una conversacion (sin los de Negocios ni los chats borrados),
-- del ultimo mensaje al mas viejo. Corre con RLS de quien llama.
-- p_filter: 'all' | 'booked' (ya reservaron) | 'never' (sin reservas).
create or replace function public.search_customers(
  p_query text default '',
  p_filter text default 'all',
  p_limit integer default 50,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_org uuid := public.auth_org_id();
  v_role text := public.auth_role();
  v_q text := public.search_text(btrim(left(coalesce(p_query, ''), 100)));
  v_digits text := regexp_replace(coalesce(p_query, ''), '\D', '', 'g');
  v_result jsonb;
begin
  if v_org is null or v_role is null or v_role not in ('admin', 'agent') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if public.auth_org_starter_gated() then
    raise exception 'pro only' using errcode = '42501';
  end if;
  -- "ana 2" no es un telefono: solo se busca por numero si no hay letras.
  if v_q ~ '[a-z]' or length(v_digits) < 3 then v_digits := ''; end if;

  with chats as (
    select distinct on (v.contact_id) v.contact_id, v.id as conversation_id, v.last_message_at
      from public.conversations v
     where v.org_id = v_org and v.deleted_at is null
     order by v.contact_id, v.last_message_at desc nulls last
  ),
  trips as (
    select l.contact_id,
           count(*)::int as trips,
           count(*) filter (where l.status = 'converted')::int as booked,
           (array_agg(l.tour_interest order by l.created_at desc)
              filter (where nullif(btrim(l.tour_interest), '') is not null))[1] as last_tour,
           string_agg(concat_ws(' ', l.tour_interest, l.metadata->>'full_name', l.metadata->>'email'), ' ') as words
      from public.leads l
     where l.org_id = v_org
     group by l.contact_id
  ),
  found as (
    select c.id, c.name, c.phone, c.channel, ch.conversation_id, ch.last_message_at,
           coalesce(t.trips, 0) as trips, coalesce(t.booked, 0) as booked, t.last_tour
      from public.contacts c
      join chats ch on ch.contact_id = c.id
      left join trips t on t.contact_id = c.id
     where c.org_id = v_org
       and c.kind <> 'business'
       and case p_filter when 'booked' then coalesce(t.booked, 0) > 0
                         when 'never' then coalesce(t.booked, 0) = 0
                         else true end
       and (
         v_q = ''
         or strpos(public.search_text(concat_ws(' ', c.name, c.phone, t.words)), v_q) > 0
         or (v_digits <> '' and strpos(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), v_digits) > 0)
         or exists (select 1 from public.contact_notes n
                     where n.contact_id = c.id and strpos(public.search_text(n.body), v_q) > 0)
       )
  ),
  page as (
    select * from found
     order by last_message_at desc nulls last, id
     limit least(greatest(coalesce(p_limit, 50), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
           'total', (select count(*) from found),
           'rows', coalesce((select jsonb_agg(to_jsonb(p) order by p.last_message_at desc nulls last, p.id) from page p), '[]'::jsonb)
         )
    into v_result;
  return v_result;
end;
$$;

revoke all on function public.search_customers(text, text, integer, integer) from public, anon;
grant execute on function public.search_customers(text, text, integer, integer) to authenticated;
