-- supabase/tests/stickers_test.sql
-- =====================================================================
-- Stickers de la agencia (20261231020000_stickers): cada org ve solo los
-- suyos (tabla y archivos) y nadie escribe desde el cliente, ni el admin.
-- Mismo metodo que rls_isolation_test.sql (set role + request.jwt.claims).
-- =====================================================================

begin;
select plan(5);

insert into public.organizations (id, name, slug) values
  ('e0000000-0000-4000-8000-00000000000a', 'Org ST A (test)', 'org-st-a-test'),
  ('e0000000-0000-4000-8000-00000000000b', 'Org ST B (test)', 'org-st-b-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'st-admin@stickers.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

update public.users set role = 'admin', org_id = 'e0000000-0000-4000-8000-00000000000a'
 where id = 'e0000000-0000-4000-8000-0000000000a1';

insert into public.stickers (org_id, path, hash) values
  ('e0000000-0000-4000-8000-00000000000a', 'e0000000-0000-4000-8000-00000000000a/1.webp', 'h1'),
  ('e0000000-0000-4000-8000-00000000000b', 'e0000000-0000-4000-8000-00000000000b/1.webp', 'h1');

insert into storage.objects (bucket_id, name) values
  ('stickers', 'e0000000-0000-4000-8000-00000000000a/1.webp'),
  ('stickers', 'e0000000-0000-4000-8000-00000000000b/1.webp');

select throws_ok(
  $$ insert into public.stickers (org_id, path, hash) values ('e0000000-0000-4000-8000-00000000000a', 'x.webp', 'h1') $$,
  '23505', null, 'el mismo sticker no se repite en una org');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

select set_config('t.rows', (select string_agg(path, ',') from public.stickers), true);
select set_config('t.files', (select string_agg(name, ',') from storage.objects where bucket_id = 'stickers'), true);

do $$
begin
  insert into public.stickers (org_id, path, hash) values ('e0000000-0000-4000-8000-00000000000a', 'y.webp', 'h2');
  perform set_config('t.insert', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.insert', 'blocked', true);
end $$;

do $$
begin
  delete from public.stickers;
  perform set_config('t.delete', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.delete', 'blocked', true);
end $$;

reset role;

select is(current_setting('t.rows'), 'e0000000-0000-4000-8000-00000000000a/1.webp', 'solo ve los stickers de su org');
select is(current_setting('t.files'), 'e0000000-0000-4000-8000-00000000000a/1.webp', 'solo lee los archivos de su org');
select is(current_setting('t.insert'), 'blocked', 'el cliente no inserta stickers');
select is(current_setting('t.delete'), 'blocked', 'el cliente no borra stickers');

select * from finish();
rollback;
