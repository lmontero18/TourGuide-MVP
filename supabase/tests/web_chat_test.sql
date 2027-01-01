-- supabase/tests/web_chat_test.sql
-- =====================================================================
-- Chat web (20270101010000_web_chat): las sesiones no se ven desde el
-- cliente, el telefono solo falta en el canal web y los mensajes de la
-- pagina no cuentan en los costos de WhatsApp.
-- =====================================================================

begin;
select plan(5);

insert into public.organizations (id, name, slug) values
  ('c0000000-0000-4000-8000-00000000000a', 'Org Web (test)', 'org-web-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'web-admin@webchat.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
update public.users set role = 'admin', org_id = 'c0000000-0000-4000-8000-00000000000a'
 where id = 'c0000000-0000-4000-8000-0000000000a1';

select lives_ok(
  $$ insert into public.contacts (id, org_id, name, channel) values
     ('c0000000-0000-4000-8000-0000000000c1', 'c0000000-0000-4000-8000-00000000000a', 'Visitante 1001', 'web'),
     ('c0000000-0000-4000-8000-0000000000c2', 'c0000000-0000-4000-8000-00000000000a', 'Visitante 1002', 'web') $$,
  'dos visitantes sin telefono en la misma org');
select throws_ok(
  $$ insert into public.contacts (org_id, name, channel) values ('c0000000-0000-4000-8000-00000000000a', 'X', 'whatsapp') $$,
  '23514', null, 'en WhatsApp el telefono sigue siendo obligatorio');

insert into public.conversations (id, org_id, contact_id) values
  ('c0000000-0000-4000-8000-0000000000d1', 'c0000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-0000000000c1');
insert into public.messages (conversation_id, role, content, from_bot, channel) values
  ('c0000000-0000-4000-8000-0000000000d1', 'assistant', 'web', true, 'web');
insert into public.web_chat_sessions (org_id, contact_id, conversation_id, token_hash) values
  ('c0000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-0000000000c1', 'c0000000-0000-4000-8000-0000000000d1', repeat('a', 64));

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select throws_ok('select id from public.web_chat_sessions', '42501', null, 'ni el admin lee las sesiones');
select set_config('t.before', public.get_org_monthly_usage()::text, true);
reset role;

delete from public.messages where conversation_id = 'c0000000-0000-4000-8000-0000000000d1';
set local role authenticated;
select is(public.get_org_monthly_usage()::text, current_setting('t.before'), 'un mensaje de la pagina no cambia los costos de WhatsApp');
reset role;
set local role anon;
select throws_ok('select id from public.web_chat_sessions', '42501', null, 'anon tampoco');

select * from finish();
rollback;
