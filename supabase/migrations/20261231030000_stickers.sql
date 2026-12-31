-- Stickers de la agencia (flag `stickers`): los que el equipo guardo de un chat
-- o subio como imagen, para mandarlos desde el panel con un toque.
--
--   stickers         un sticker por fila, compartido por todo el equipo.
--   bucket stickers  el archivo ({org_id}/{uuid}.webp), ya en el formato que
--                    pide WhatsApp. Va aparte de chat-media porque aquel se
--                    limpia a los 90 dias y estos se quedan.
--
-- Solo lectura para authenticated: guardar y quitar pasan por /api/stickers
-- (service role), que convierte la imagen y aplica el tope por agencia.

create table public.stickers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  path text not null,
  -- sha256 del archivo: guardar dos veces el mismo no lo repite.
  hash text not null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index stickers_org_hash on public.stickers (org_id, hash);
create index stickers_org_created on public.stickers (org_id, created_at desc);

alter table public.stickers enable row level security;

revoke all on table public.stickers from anon, authenticated, public;
grant select on table public.stickers to authenticated;

create policy stickers_select_own_org on public.stickers
  for select to authenticated using (org_id = public.auth_org_id());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stickers', 'stickers', false, 524288, array['image/webp'])
on conflict (id) do nothing;

create policy "stickers_files_select_own_org"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'stickers'
    and (storage.foldername(name))[1] = public.auth_org_id()::text
  );
