-- supabase/tests/pickups_follow_tours_test.sql
-- =====================================================================
-- Las recogidas siguen a los tours (20261210010000_pickups_follow_tours):
-- al sacar un tour de organizations.tours se borran sus salidas y horas;
-- las del tour que queda y las zonas/hoteles no se tocan.
-- =====================================================================

begin;
select plan(5);

insert into public.organizations (id, name, slug, tours) values
  ('a2000000-0000-4000-8000-00000000000a', 'Org PFT (test)', 'org-pft-test',
   '[{"id":"t-a","name":"Canopy","info":""},{"id":"t-b","name":"Rafting","info":""}]');

insert into public.pickup_zones (id, org_id, name, sort) values
  ('a2000000-0000-4000-8000-0000000f000a', 'a2000000-0000-4000-8000-00000000000a', 'Centro', 0);
insert into public.pickup_tours (org_id, tour_id, departures) values
  ('a2000000-0000-4000-8000-00000000000a', 't-a', '{8:00}'),
  ('a2000000-0000-4000-8000-00000000000a', 't-b', '{8:00}');
insert into public.pickup_times (org_id, tour_id, departure, zone_id, pickup_time) values
  ('a2000000-0000-4000-8000-00000000000a', 't-a', 0, 'a2000000-0000-4000-8000-0000000f000a', '7:40'),
  ('a2000000-0000-4000-8000-00000000000a', 't-b', 0, 'a2000000-0000-4000-8000-0000000f000a', '7:30');

-- Se borra el rafting.
update public.organizations set tours = '[{"id":"t-a","name":"Canopy","info":""}]'
where id = 'a2000000-0000-4000-8000-00000000000a';

select is((select count(*)::int from public.pickup_tours where org_id = 'a2000000-0000-4000-8000-00000000000a' and tour_id = 't-b'), 0, 'salidas del tour borrado se van');
select is((select count(*)::int from public.pickup_times where org_id = 'a2000000-0000-4000-8000-00000000000a' and tour_id = 't-b'), 0, 'horas del tour borrado se van');
select is((select count(*)::int from public.pickup_times where org_id = 'a2000000-0000-4000-8000-00000000000a' and tour_id = 't-a'), 1, 'horas del tour que queda siguen');

-- Se vacian los tours (otra agencia en la org de demo).
update public.organizations set tours = '[]' where id = 'a2000000-0000-4000-8000-00000000000a';

select is((select count(*)::int from public.pickup_tours where org_id = 'a2000000-0000-4000-8000-00000000000a'), 0, 'sin tours no quedan salidas');
select is((select count(*)::int from public.pickup_zones where org_id = 'a2000000-0000-4000-8000-00000000000a'), 1, 'zonas y hoteles no se tocan');

select * from finish();
rollback;
