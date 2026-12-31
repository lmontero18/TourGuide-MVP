-- supabase/tests/mark_unread_test.sql
-- =====================================================================
-- Marcar como no leido (20261231010000): solo cambia para quien lo marca, se
-- quita al abrir el chat y no se puede sobre una conversacion de otra org.
-- Mismo metodo que rls_isolation_test.sql (set role + request.jwt.claims).
-- =====================================================================

begin;
select plan(4);

insert into public.organizations (id, name, slug) values
  ('e0000000-0000-4000-8000-00000000000a', 'Org MU A (test)', 'org-mu-a-test'),
  ('e0000000-0000-4000-8000-00000000000b', 'Org MU B (test)', 'org-mu-b-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'mu-1@unread.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'e0000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'mu-2@unread.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

update public.users set role = 'agent', org_id = 'e0000000-0000-4000-8000-00000000000a'
 where id in ('e0000000-0000-4000-8000-0000000000a1', 'e0000000-0000-4000-8000-0000000000a2');

insert into public.contacts (id, org_id, phone) values
  ('e0000000-0000-4000-8000-0000000000d1', 'e0000000-0000-4000-8000-00000000000a', '+50600000001'),
  ('e0000000-0000-4000-8000-0000000000d2', 'e0000000-0000-4000-8000-00000000000b', '+50600000002');
insert into public.conversations (id, org_id, contact_id) values
  ('e0000000-0000-4000-8000-0000000000c1', 'e0000000-0000-4000-8000-00000000000a', 'e0000000-0000-4000-8000-0000000000d1'),
  ('e0000000-0000-4000-8000-0000000000c2', 'e0000000-0000-4000-8000-00000000000b', 'e0000000-0000-4000-8000-0000000000d2');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select public.mark_conversation_read('e0000000-0000-4000-8000-0000000000c1');
select public.mark_conversation_unread('e0000000-0000-4000-8000-0000000000c1');
select set_config('t.marked', (select count(*)::text from public.conversation_reads where marked_unread), true);

do $$
begin
  perform public.mark_conversation_unread('e0000000-0000-4000-8000-0000000000c2');
  perform set_config('t.other_org', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.other_org', 'blocked', true);
end $$;

-- Otro agente de la misma org no la ve marcada.
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
select set_config('t.teammate', (select count(*)::text from public.conversation_reads where marked_unread), true);

-- Al abrirla de nuevo se quita la marca.
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select public.mark_conversation_read('e0000000-0000-4000-8000-0000000000c1');
select set_config('t.reopened', (select count(*)::text from public.conversation_reads where marked_unread), true);
reset role;

select is(current_setting('t.marked'), '1', 'quien la marca la ve como no leida');
select is(current_setting('t.other_org'), 'blocked', 'no se puede marcar una conversacion de otra org');
select is(current_setting('t.teammate'), '0', 'la marca no le cambia nada al resto del equipo');
select is(current_setting('t.reopened'), '0', 'al abrirla se quita la marca');

select * from finish();
rollback;
