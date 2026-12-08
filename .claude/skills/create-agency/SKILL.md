---
name: create-agency
description: Crear una agencia nueva en Tourfy prod (org + admin + suscripción + bot preconfigurado) antes de la llamada de onboarding. Usar cuando Luis pida "crear una agencia", "dar de alta a <agencia>" o preparar la cuenta de un cliente nuevo.
---

# Crear una agencia en Tourfy (prod)

El registro público está cerrado: las agencias las creamos nosotros. Este skill
deja la cuenta lista antes de la llamada (ver `docs/onboarding-call.md`). En la
llamada solo falta que el admin entre, conecte WhatsApp y cargue los tours.

Todo pasa en **Supabase prod** (`bppgwfzzrurlqzfzcpzf`) con el MCP de Supabase
(`execute_sql`). `.env.local` apunta a la DB local: no sirve para esto.

**Reglas**
- Es prod y le llega un correo a un cliente real. Mostrá el SQL y esperá el OK
  de Luis antes de cada escritura (pasos 3 y 5).
- Hacé solo lo que este skill dice. No conectes WhatsApp, no cargues tours, no
  prendas flags beta ni le escribas a la agencia, salvo que Luis lo pida.

## 1. Datos (preguntar lo que falte, en un solo mensaje)

| Dato | Ejemplo | Default |
|---|---|---|
| Nombre de la agencia | Efrain's Nature Tours | — |
| Correo del admin | — | — |
| Nombre del admin | — | null |
| Zona horaria | America/Costa_Rica | America/Costa_Rica |
| Horario de atención | 06:30–22:00 todos los días | 09:00–18:00 lunes a viernes, sábado y domingo cerrado |
| ¿Bot solo fuera de horario? | sí | no |
| ¿Hoteles y agencias como clientes? | sí (vende por medio de hoteles) | no |

Si la agencia salió de una demo o llamada de la conversación, tomá los datos de
ahí y confirmalos con Luis.

## 2. Revisar que no exista

```sql
select u.email, u.org_id, u.role, o.name
  from public.users u left join public.organizations o on o.id = u.org_id
 where lower(u.email) = lower('<correo>');

select id, name, slug from public.organizations
 where slug = '<slug>' or name ilike '%<nombre>%';
```

- El slug se arma como en el onboarding: minúsculas, todo lo que no sea `a-z0-9`
  pasa a `-` y se recortan los guiones de las puntas. Ej. `efrain-s-nature-tours`.
- Un usuario pertenece a una sola org. Si el correo ya tiene `org_id`, parar y
  avisar a Luis.
- Si ya hay una org con ese nombre, preguntar si es la misma agencia antes de
  seguir.

## 3. Crear la org y la suscripción (con OK de Luis)

`business_hours` usa el formato semanal (`types/index.ts`, `lib/bot/businessHours.ts`):
`days` lleva los 7 días, 0 = domingo, y `null` = cerrado; `weekdays`/`weekend`
se sacan de ahí (el lunes y el sábado) para el código viejo.

```sql
with org as (
  insert into public.organizations (name, slug, bot_config)
  values (
    '<nombre>', '<slug>',
    jsonb_build_object(
      'timezone', '<zona>',
      'business_hours', jsonb_build_object(
        'weekdays', jsonb_build_object('start', '06:30', 'end', '22:00'),
        'weekend',  jsonb_build_object('start', '06:30', 'end', '22:00'),   -- o null si cierra
        'days', jsonb_build_array(<domingo>, <lunes>, ..., <sábado>)         -- objetos {start,end} o null
      ),
      'after_hours_only', <true|false>,
      'partners_are_customers', <true|false>
    )
  )
  returning id
)
insert into public.subscriptions (org_id, plan, status)
select id, 'starter', 'trialing' from org
returning org_id;
```

Igual que en `POST /api/onboarding`, la org nace sin `onboarded_at`. Así el admin
entra al wizard y termina ahí (WhatsApp, tours, tono), y al terminar se compila
el prompt.

## 4. Invitar al admin (lo hace Luis)

No hay tool para mandar la invitación. Pedirle a Luis:

> Supabase prod → Authentication → Users → **Invite user** → `<correo>`.
> Avisame cuando lo mandes.

## 5. Asignar el admin a la org, apenas se mande la invitación (con OK de Luis)

Hay que hacerlo **antes de que acepte**. Si acepta sin org, en el onboarding
crearía otra agencia. El trigger `handle_new_user` ya creó la fila en
`public.users`.

```sql
update public.users
   set org_id = '<org id>', role = 'admin', full_name = coalesce('<nombre admin>', full_name)
 where lower(email) = lower('<correo>')
returning id, email, org_id, role;
```

Si no devuelve filas, la invitación todavía no se creó: esperar a Luis y repetir.

## 6. Verificar y reportar

```sql
select o.id, o.name, o.slug, o.bot_config, o.onboarded_at, s.plan, s.status,
       u.email, u.role
  from public.organizations o
  join public.subscriptions s on s.org_id = o.id
  left join public.users u on u.org_id = o.id
 where o.id = '<org id>';
```

Reportar a Luis en pocas líneas:
- el org id y el slug;
- el admin y que la invitación está pendiente;
- qué quedó configurado (horario, bot fuera de horario, hoteles como clientes);
- lo que queda para la llamada: el admin define su contraseña (`/set-password`),
  en el wizard conecta WhatsApp (si usa la app WhatsApp Business: coexistencia, y
  que **apague la respuesta automática de ausencia** de la app para que no
  conteste junto al bot), importa los tours y paga en Meta. Checklist completo
  en `docs/onboarding-call.md`.

Si es una agencia nueva de verdad (no de prueba), ofrecerle a Luis guardar el org
id en memoria, como se hizo con Ecoterra.
