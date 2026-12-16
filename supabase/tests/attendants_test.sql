-- supabase/tests/attendants_test.sql
-- =====================================================================
-- Quien esta atendiendo (20261216010000_attendants): un agente se agrega a la
-- lista de su org pero no a la de otra, no ve los nombres de otra org, no
-- repite un nombre y no puede sacar a nadie; el admin si.
-- Mismo metodo que rls_isolation_test.sql (set role + request.jwt.claims).
-- =====================================================================

begin;
select plan(7);

insert into public.organizations (id, name, slug) values
  ('d0000000-0000-4000-8000-00000000000a', 'Org AT A (test)', 'org-at-a-test'),
  ('d0000000-0000-4000-8000-00000000000b', 'Org AT B (test)', 'org-at-b-test');

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'at-admin@attendants.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-0000000000a2', 'authenticated', 'authenticated', 'at-agent@attendants.test', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}');

update public.users set role = 'admin', org_id = 'd0000000-0000-4000-8000-00000000000a'
 where id = 'd0000000-0000-4000-8000-0000000000a1';
update public.users set role = 'agent', org_id = 'd0000000-0000-4000-8000-00000000000a'
 where id = 'd0000000-0000-4000-8000-0000000000a2';

insert into public.attendants (id, org_id, name) values
  ('d0000000-0000-4000-8000-0000000000b1', 'd0000000-0000-4000-8000-00000000000b', 'De otra org');

-- ---------- Agente ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);

insert into public.attendants (id, org_id, name) values
  ('d0000000-0000-4000-8000-0000000000c1', 'd0000000-0000-4000-8000-00000000000a', 'Jordy');

do $$
begin
  insert into public.attendants (org_id, name) values ('d0000000-0000-4000-8000-00000000000b', 'Intruso');
  perform set_config('t.other_org', 'allowed', true);
exception when insufficient_privilege then
  perform set_config('t.other_org', 'blocked', true);
end $$;

do $$
begin
  insert into public.attendants (org_id, name) values ('d0000000-0000-4000-8000-00000000000a', ' jordy ');
  perform set_config('t.dup', 'allowed', true);
exception when unique_violation then
  perform set_config('t.dup', 'blocked', true);
end $$;

select set_config('t.visible', (select count(*)::text from public.attendants), true);

update public.attendants set archived_at = now() where id = 'd0000000-0000-4000-8000-0000000000c1';
reset role;
select set_config('t.agent_archived', (select (archived_at is not null)::text from public.attendants where id = 'd0000000-0000-4000-8000-0000000000c1'), true);

-- ---------- Admin ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
update public.attendants set archived_at = now() where id = 'd0000000-0000-4000-8000-0000000000c1';
reset role;

select is((select name from public.attendants where id = 'd0000000-0000-4000-8000-0000000000c1'), 'Jordy', 'Agente: se agrega a la lista de su org');
select is(current_setting('t.other_org'), 'blocked', 'Agente: no se agrega a otra org');
select is(current_setting('t.dup'), 'blocked', 'No se repite un nombre (mayusculas y espacios)');
select is(current_setting('t.visible'), '1', 'Agente: solo ve los nombres de su org');
select is(current_setting('t.agent_archived'), 'false', 'Agente: no saca a nadie de la lista');
select isnt((select archived_at from public.attendants where id = 'd0000000-0000-4000-8000-0000000000c1'), null, 'Admin: saca un nombre de la lista');
select has_column('public', 'messages', 'attendant_id', 'messages.attendant_id existe');

select * from finish();
rollback;
