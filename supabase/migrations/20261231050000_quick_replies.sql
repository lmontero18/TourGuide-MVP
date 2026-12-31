-- Respuestas rapidas (flag `quickReplies`): textos que el equipo ya tiene
-- listos y agrega al mensaje escribiendo "/" en el chat, como en WhatsApp
-- Business. No son plantillas de Meta: viven solo en Tourfy, no se aprueban ni
-- se cobran. Las comparte toda la agencia (pedido de Arenal Mundo Aventura).

create table public.quick_replies (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  -- Con este nombre la busca el equipo; el cliente no lo ve.
  name text not null check (char_length(btrim(name)) between 1 and 80),
  -- 4096 = tope de un mensaje de texto de WhatsApp.
  body text not null check (char_length(btrim(body)) between 1 and 4096),
  created_at timestamptz not null default now()
);

create index quick_replies_org_name on public.quick_replies (org_id, name);

alter table public.quick_replies enable row level security;

revoke all on table public.quick_replies from anon, authenticated, public;
grant select, insert, delete on table public.quick_replies to authenticated;
grant update (name, body) on table public.quick_replies to authenticated;

create policy quick_replies_select_own_org on public.quick_replies
  for select to authenticated using (org_id = public.auth_org_id());

-- Todo el equipo las crea, corrige y borra, menos el owner (solo mira Metricas).
create policy quick_replies_insert_team on public.quick_replies
  for insert to authenticated
  with check (org_id = public.auth_org_id() and public.auth_role() <> 'owner');

create policy quick_replies_update_team on public.quick_replies
  for update to authenticated
  using (org_id = public.auth_org_id() and public.auth_role() <> 'owner')
  with check (org_id = public.auth_org_id() and public.auth_role() <> 'owner');

create policy quick_replies_delete_team on public.quick_replies
  for delete to authenticated
  using (org_id = public.auth_org_id() and public.auth_role() <> 'owner');
