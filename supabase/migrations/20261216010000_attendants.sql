-- Quien esta atendiendo (flag `attendants`). Varias agencias usan una sola
-- cuenta para todo el equipo (en Ecoterra el 97% de las respuestas salen del
-- mismo correo): no se sabe quien contesto ni quien cerro cada venta. En vez de
-- pedirles una cuenta por persona, al abrir el panel cada uno toca su nombre
-- (se recuerda en ese aparato) y cada mensaje que manda lleva ese nombre.
--
--   attendants            nombres del equipo de cada org. Cualquiera del equipo
--                         se agrega ("No estoy en la lista"); el admin los
--                         saca (archived_at, los mensajes viejos lo conservan).
--   messages.attendant_id quien mando el mensaje desde el panel.

create table public.attendants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);

-- Un mismo nombre no se repite en la lista (sin importar mayusculas/espacios).
create unique index attendants_org_name_active
  on public.attendants (org_id, lower(btrim(name)))
  where archived_at is null;

alter table public.attendants enable row level security;

revoke all on table public.attendants from anon, authenticated, public;
grant select, insert on table public.attendants to authenticated;
grant update (name, archived_at) on table public.attendants to authenticated;

create policy attendants_select_own_org on public.attendants
  for select to authenticated using (org_id = public.auth_org_id());

-- Cualquiera del equipo se agrega, menos el owner (solo mira Metricas).
create policy attendants_insert_team on public.attendants
  for insert to authenticated
  with check (org_id = public.auth_org_id() and public.auth_role() <> 'owner' and archived_at is null);

-- Corregir o sacar un nombre: solo el admin.
create policy attendants_update_admin on public.attendants
  for update to authenticated
  using (org_id = public.auth_org_id() and public.auth_role() = 'admin')
  with check (org_id = public.auth_org_id() and public.auth_role() = 'admin');

alter table public.messages
  add column if not exists attendant_id uuid references public.attendants(id) on delete set null;

create index if not exists idx_messages_attendant
  on public.messages (attendant_id)
  where attendant_id is not null;
