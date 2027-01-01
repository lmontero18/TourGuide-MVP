-- supabase/tests/attendant_per_chat_test.sql
-- =====================================================================
-- Nombre por chat en cuentas compartidas (flag attendantLock):
--   get_team_metrics_by_person() da una fila por nombre en la cuenta
--   compartida, una por cuenta en las demas, y aparte lo del celular.
--   Nadie se marca la cuenta como compartida por PostgREST.
-- =====================================================================

begin;
select plan(13);

insert into public.organizations (id, name, slug, plan) values
  ('e1000000-0000-4000-8000-00000000000a', 'Org Lock (test)', 'org-lock-test', 'pro');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'admin@lock.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'e1000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'reservas@lock.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');
update public.users set role = 'admin', org_id = 'e1000000-0000-4000-8000-00000000000a', full_name = 'Carla' where id = 'e1000000-0000-4000-8000-0000000000a1';
update public.users set role = 'agent', org_id = 'e1000000-0000-4000-8000-00000000000a', full_name = 'Reservas', is_shared = true where id = 'e1000000-0000-4000-8000-0000000000a2';

insert into public.attendants (id, org_id, name) values
  ('e1000000-0000-4000-8000-0000000000b1', 'e1000000-0000-4000-8000-00000000000a', 'Ana'),
  ('e1000000-0000-4000-8000-0000000000b2', 'e1000000-0000-4000-8000-00000000000a', 'Bruno'),
  ('e1000000-0000-4000-8000-0000000000b3', 'e1000000-0000-4000-8000-00000000000a', 'Carla');

insert into public.contacts (id, org_id, phone) values
  ('e1000000-0000-4000-8000-0000000000c1', 'e1000000-0000-4000-8000-00000000000a', '+50600000001'),
  ('e1000000-0000-4000-8000-0000000000c2', 'e1000000-0000-4000-8000-00000000000a', '+50600000002'),
  ('e1000000-0000-4000-8000-0000000000c3', 'e1000000-0000-4000-8000-00000000000a', '+50600000003');
insert into public.conversations (id, org_id, contact_id, status, bot_active, assigned_agent_id) values
  ('e1000000-0000-4000-8000-0000000000d1', 'e1000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-0000000000c1', 'open', false, 'e1000000-0000-4000-8000-0000000000a2'),
  ('e1000000-0000-4000-8000-0000000000d2', 'e1000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-0000000000c2', 'open', false, 'e1000000-0000-4000-8000-0000000000a2'),
  ('e1000000-0000-4000-8000-0000000000d3', 'e1000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-0000000000c3', 'open', false, 'e1000000-0000-4000-8000-0000000000a1');

-- d1: contesta Ana y el cliente vuelve a escribir. d2: Ana y despues Bruno.
-- d3: Carla desde su cuenta (con un nombre viejo) y uno desde el celular.
insert into public.messages (conversation_id, role, content, from_bot, sender_id, attendant_id, created_at) values
  ('e1000000-0000-4000-8000-0000000000d1', 'user',  'hola',  false, null, null, now() - interval '50 min'),
  ('e1000000-0000-4000-8000-0000000000d1', 'agent', 'buenas', false, 'e1000000-0000-4000-8000-0000000000a2', 'e1000000-0000-4000-8000-0000000000b1', now() - interval '45 min'),
  ('e1000000-0000-4000-8000-0000000000d1', 'user',  'precio?', false, null, null, now() - interval '5 min'),
  ('e1000000-0000-4000-8000-0000000000d2', 'agent', 'a', false, 'e1000000-0000-4000-8000-0000000000a2', 'e1000000-0000-4000-8000-0000000000b1', now() - interval '40 min'),
  ('e1000000-0000-4000-8000-0000000000d2', 'agent', 'b', false, 'e1000000-0000-4000-8000-0000000000a2', 'e1000000-0000-4000-8000-0000000000b2', now() - interval '30 min'),
  ('e1000000-0000-4000-8000-0000000000d3', 'agent', 'c', false, 'e1000000-0000-4000-8000-0000000000a1', 'e1000000-0000-4000-8000-0000000000b3', now() - interval '30 min'),
  ('e1000000-0000-4000-8000-0000000000d3', 'agent', 'd', false, null, null, now() - interval '20 min');

insert into public.leads (org_id, contact_id, conversation_id, status, amount, currency, closed_at, closed_by, closed_by_attendant_id) values
  ('e1000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-0000000000c1', 'e1000000-0000-4000-8000-0000000000d1', 'converted', 100, 'USD', now() - interval '10 min', 'e1000000-0000-4000-8000-0000000000a2', 'e1000000-0000-4000-8000-0000000000b2'),
  ('e1000000-0000-4000-8000-00000000000a', 'e1000000-0000-4000-8000-0000000000c3', 'e1000000-0000-4000-8000-0000000000d3', 'converted', 40, 'USD', now() - interval '10 min', 'e1000000-0000-4000-8000-0000000000a1', null);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
do $$ begin
  update public.users set is_shared = false where id = 'e1000000-0000-4000-8000-0000000000a2';
  perform set_config('t.self', 'allowed', true);
exception when insufficient_privilege then perform set_config('t.self', 'blocked', true); end $$;
do $$ begin
  perform public.get_team_metrics_by_person(now() - interval '7 days', now());
  perform set_config('t.agent', 'allowed', true);
exception when insufficient_privilege then perform set_config('t.agent', 'blocked', true); end $$;

select set_config('request.jwt.claims', '{"sub":"e1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select set_config('t.r', public.get_team_metrics_by_person(now() - interval '7 days', now())::text, true);
reset role;

create temp table m as
  select x->>'name' as name, x->>'kind' as kind, x as d
    from jsonb_array_elements(current_setting('t.r')::jsonb->'members') x;

select is(current_setting('t.self'), 'blocked', 'Un agente no se cambia is_shared');
select is(current_setting('t.agent'), 'blocked', 'Un agente no ve las metricas');
select is((select count(*)::int from m), 3, 'Una fila por persona: Ana, Bruno y Carla');
select is((select (d->>'chats')::int from m where name = 'Ana'), 2, 'Ana: 2 chats');
select is((select (d->>'chats')::int from m where name = 'Bruno'), 1, 'Bruno: 1 chat');
select is((select d->>'account' from m where name = 'Ana'), 'Reservas', 'Ana: dice la cuenta que usa');
select is((select kind from m where name = 'Carla'), 'account', 'Carla: cuenta propia, sin repetirse por su nombre viejo');
select is((select (d->>'unanswered')::int from m where name = 'Ana'), 1, 'Sin responder va a quien contesto por ultima vez');
select is((select (d->'sales_amount'->>'USD')::numeric from m where name = 'Bruno'), 100::numeric, 'La venta va a quien se eligio al marcarla');
select is((select (d->>'sales')::int from m where name = 'Carla'), 1, 'Cuenta propia: la venta va a la cuenta');
select is((select (d->>'response_samples')::int from m where name = 'Ana'), 1, 'El tiempo de respuesta va a Ana');
select is((current_setting('t.r')::jsonb->'phone'->>'chats')::int, 1, 'Lo del celular va aparte');
select is((current_setting('t.r')::jsonb->'team'->>'sales')::int, 2, 'El total del equipo no cambia');

select * from finish();
rollback;
