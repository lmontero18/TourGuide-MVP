-- supabase/tests/customers_test.sql
-- =====================================================================
-- Clientes (20270102020000_customers): la lista sale completa y solo de la org,
-- sin negocios ni chats borrados; busca por nombre sin tildes, telefono y nota;
-- las notas no cruzan de agencia y el owner no las ve.
-- Mismo metodo que rls_isolation_test.sql (set role + request.jwt.claims).
-- =====================================================================

begin;
select plan(18);

insert into public.organizations (id, name, slug) values
  ('c1000000-0000-4000-8000-00000000000a', 'Org CL A (test)', 'org-cl-a-test'),
  ('c1000000-0000-4000-8000-00000000000b', 'Org CL B (test)', 'org-cl-b-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'cl-owner@customers.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'c1000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'cl-agent@customers.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

update public.users set role = 'owner', org_id = 'c1000000-0000-4000-8000-00000000000a' where id = 'c1000000-0000-4000-8000-0000000000a1';
update public.users set role = 'agent', org_id = 'c1000000-0000-4000-8000-00000000000a' where id = 'c1000000-0000-4000-8000-0000000000a2';

insert into public.contacts (id, org_id, phone, name, kind) values
  ('c1000000-0000-4000-8000-0000000000c1', 'c1000000-0000-4000-8000-00000000000a', '+50688880001', 'Sofía Vargas', 'customer'),
  ('c1000000-0000-4000-8000-0000000000c2', 'c1000000-0000-4000-8000-00000000000a', '+50688880002', null, 'customer'),
  ('c1000000-0000-4000-8000-0000000000c3', 'c1000000-0000-4000-8000-00000000000a', '+50688880003', 'Hotel Socio', 'business'),
  ('c1000000-0000-4000-8000-0000000000c4', 'c1000000-0000-4000-8000-00000000000a', '+50688880004', 'Chat Borrado', 'customer'),
  ('c1000000-0000-4000-8000-0000000000c5', 'c1000000-0000-4000-8000-00000000000a', '+50688880005', 'Sin Chat', 'customer'),
  ('c1000000-0000-4000-8000-0000000000d1', 'c1000000-0000-4000-8000-00000000000b', '+50688880001', 'Sofía de otra org', 'customer');

insert into public.conversations (id, org_id, contact_id, last_message_at, deleted_at) values
  ('c1000000-0000-4000-8000-0000000000e1', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c1', now() - interval '2 days', null),
  ('c1000000-0000-4000-8000-0000000000e2', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c2', now() - interval '1 day', null),
  ('c1000000-0000-4000-8000-0000000000e3', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c3', now(), null),
  ('c1000000-0000-4000-8000-0000000000e4', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c4', now(), now()),
  ('c1000000-0000-4000-8000-0000000000e5', 'c1000000-0000-4000-8000-00000000000b', 'c1000000-0000-4000-8000-0000000000d1', now(), null);

insert into public.leads (org_id, contact_id, conversation_id, tour_interest, status, created_at) values
  ('c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c1', 'c1000000-0000-4000-8000-0000000000e1', 'Canopy', 'converted', now() - interval '90 days'),
  ('c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c1', 'c1000000-0000-4000-8000-0000000000e1', 'Rafting', 'contacted', now() - interval '2 days');

insert into public.contact_notes (id, org_id, contact_id, body) values
  ('c1000000-0000-4000-8000-0000000000f9', 'c1000000-0000-4000-8000-00000000000b', 'c1000000-0000-4000-8000-0000000000d1', 'Nota de B');

-- ---------- Agente ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);

insert into public.contact_notes (id, org_id, contact_id, author_id, body) values
  ('c1000000-0000-4000-8000-0000000000f1', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c2', 'c1000000-0000-4000-8000-0000000000a2', 'Uno es vegetariano'),
  ('c1000000-0000-4000-8000-0000000000f2', 'c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c2', 'c1000000-0000-4000-8000-0000000000a2', 'Borrar');
delete from public.contact_notes where id in ('c1000000-0000-4000-8000-0000000000f2', 'c1000000-0000-4000-8000-0000000000f9');

select is((public.search_customers()->>'total')::int, 2, 'Lista: sin negocios, sin chats borrados, sin otra org');
select is(public.search_customers()->'rows'->0->>'phone', '+50688880002', 'Lista: primero el mensaje mas reciente');
select is((public.search_customers('', 'all', 1, 1)->'rows'->0->>'name'), 'Sofía Vargas', 'Lista: segunda pagina');
select is((public.search_customers('', 'all', 1, 1)->>'total')::int, 2, 'Lista: el total no depende de la pagina');
select is((public.search_customers('SOFIA')->>'total')::int, 1, 'Busca por nombre sin tildes');
select is((public.search_customers('8888 0002')->'rows'->0->>'phone'), '+50688880002', 'Busca por telefono con espacios');
select is((public.search_customers('vegetariano')->'rows'->0->>'phone'), '+50688880002', 'Busca por nota');
select is((public.search_customers('%')->>'total')::int, 0, 'El % no es comodin');
select is((public.search_customers('', 'booked')->'rows'->0->>'booked')::int, 1, 'Ya reservaron: cuenta las reservas');
select is((public.search_customers('', 'booked')->'rows'->0->>'last_tour'), 'Rafting', 'El ultimo tour es el mas reciente');
select is((public.search_customers('', 'never')->>'total')::int, 1, 'Sin reservas');
select is((select string_agg(body, ',') from public.contact_notes), 'Uno es vegetariano', 'Notas: borra las suyas y solo ve las de su org');

select throws_ok($$insert into public.contact_notes (org_id, contact_id, author_id, body) values
  ('c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000d1', 'c1000000-0000-4000-8000-0000000000a2', 'x')$$,
  '42501', null, 'Notas: no se cuelgan de un cliente de otra org');
select throws_ok($$insert into public.contact_notes (org_id, contact_id, author_id, body) values
  ('c1000000-0000-4000-8000-00000000000a', 'c1000000-0000-4000-8000-0000000000c1', 'c1000000-0000-4000-8000-0000000000a1', 'x')$$,
  '42501', null, 'Notas: no se firman por otra persona');
reset role;

-- ---------- Owner ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select is((select count(*)::int from public.contact_notes), 0, 'Owner: no ve las notas');
select throws_ok($$select public.search_customers()$$, '42501', null, 'Owner: no ve la lista');
reset role;

-- ---------- Starter ----------
update public.organizations set plan = 'starter', features = array['plans'] where id = 'c1000000-0000-4000-8000-00000000000a';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
select throws_ok($$select public.search_customers()$$, '42501', null, 'Starter: la lista es Pro');
reset role;

select is((select body from public.contact_notes where id = 'c1000000-0000-4000-8000-0000000000f9'), 'Nota de B', 'Notas: no se borran las de otra org');

select * from finish();
rollback;
