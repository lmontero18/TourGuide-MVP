-- Las recogidas siguen a los tours. pickup_tours/pickup_times guardan el id del
-- tour dentro de organizations.tours (jsonb, sin FK), asi que al borrar o
-- reemplazar un tour sus horas quedaban colgadas. Visto en Agencia Test (10/12):
-- datos de una agencia anterior que el bot seguia usando.
--
-- Este trigger borra las horas y salidas de los tours que ya no estan, sin
-- importar quien cambie los tours (la app, un script o SQL a mano). Zonas y
-- hoteles no se tocan: son de la agencia, no de un tour.

create or replace function public.pickups_follow_tours()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if jsonb_typeof(new.tours) is distinct from 'array' then
    delete from public.pickup_times where org_id = new.id;
    delete from public.pickup_tours where org_id = new.id;
    return null;
  end if;

  delete from public.pickup_times pt
  where pt.org_id = new.id
    and not exists (select 1 from jsonb_array_elements(new.tours) t where t->>'id' = pt.tour_id);

  delete from public.pickup_tours pt
  where pt.org_id = new.id
    and not exists (select 1 from jsonb_array_elements(new.tours) t where t->>'id' = pt.tour_id);

  return null;
end;
$$;

revoke all on function public.pickups_follow_tours() from public, anon, authenticated;

create trigger organizations_pickups_follow_tours
  after update of tours on public.organizations
  for each row
  when (old.tours is distinct from new.tours)
  execute function public.pickups_follow_tours();
