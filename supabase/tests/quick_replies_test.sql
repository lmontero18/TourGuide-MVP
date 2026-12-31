-- supabase/tests/quick_replies_test.sql
-- =====================================================================
-- Respuestas rapidas (20261231050000_quick_replies): un agente crea, corrige y
-- borra las de su org, no ve ni toca las de otra; el owner solo las lee.
-- Mismo metodo que rls_isolation_test.sql (set role + request.jwt.claims).
-- =====================================================================

begin;
select plan(8);

insert into public.organizations (id, name, slug) values
  ('e1000000-0000-4000-8000-00000000000a', 'Org QR A (test)', 'org-qr-a-test'),
  ('e1000000-0000-4000-8000-00000000000b', 'Org QR B (test)', 'org-qr-b-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'qr-owner@quick.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'qr-agent@quick.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

update public.users set role = 'owner', org_id = 'e1000000-0000-4000-8000-00000000000a'
 where id = 'e1000000-0000-4000-8000-0000000000a1';
update public.users set role = 'agent', org_id = 'e1000000-0000-4000-8000-00000000000a'
 where id = 'e1000000-0000-4000-8000-0000000000a2';

insert into public.quick_replies (id, org_id, name, body) values
  ('e1000000-0000-4000-8000-0000000000b1', 'e1000000-0000-4000-8000-00000000000b', 'De otra org', 'Texto B');

-- ---------- Agente ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);

insert into public.quick_replies (id, org_id, name, body) values
  ('e1000000-0000-4000-8000-0000000000c1', 'e1000000-0000-4000-8000-00000000000a', 'Peso', 'Texto'),
  ('e1000000-0000-4000-8000-0000000000c2', 'e1000000-0000-4000-8000-00000000000a', 'Borrar', 'Texto');
update public.quick_replies set body = 'Corregido' where id = 'e1000000-0000-4000-8000-0000000000c1';
delete from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000c2';

do $$
begin
  insert into public.quick_replies (org_id, name, body) values ('e1000000-0000-4000-8000-00000000000b', 'Intruso', 'x');
  perform set_config('t.other_org', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.other_org', 'blocked', true);
end $$;

select set_config('t.visible', (select string_agg(name, ',') from public.quick_replies), true);
update public.quick_replies set body = 'Hackeado' where id = 'e1000000-0000-4000-8000-0000000000b1';
delete from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000b1';
reset role;

-- ---------- Owner ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

do $$
begin
  insert into public.quick_replies (org_id, name, body) values ('e1000000-0000-4000-8000-00000000000a', 'Del owner', 'x');
  perform set_config('t.owner', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.owner', 'blocked', true);
end $$;
update public.quick_replies set body = 'Del owner' where id = 'e1000000-0000-4000-8000-0000000000c1';
delete from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000c1';
reset role;

select is((select body from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000c1'), 'Corregido', 'Agente crea y corrige; el owner no la cambia ni la borra');
select is((select count(*)::int from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000c2'), 0, 'Agente: borra una de su org');
select is(current_setting('t.other_org'), 'blocked', 'Agente: no crea en otra org');
select is(current_setting('t.visible'), 'Peso', 'Agente: solo ve las de su org');
select is((select body from public.quick_replies where id = 'e1000000-0000-4000-8000-0000000000b1'), 'Texto B', 'Agente: no cambia ni borra las de otra org');
select is(current_setting('t.owner'), 'blocked', 'Owner: no crea');
select throws_ok($$insert into public.quick_replies (org_id, name, body) values ('e1000000-0000-4000-8000-00000000000a', '  ', 'x')$$, '23514', null, 'El nombre no puede quedar vacio');
select throws_ok($$insert into public.quick_replies (org_id, name, body) values ('e1000000-0000-4000-8000-00000000000a', 'x', repeat('a', 4097))$$, '23514', null, 'El texto no pasa del tope de WhatsApp');

select * from finish();
rollback;
