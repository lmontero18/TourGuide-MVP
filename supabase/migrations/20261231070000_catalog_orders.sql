-- Pedidos del catalogo de WhatsApp (flag `catalogOrders`). Meta manda el codigo,
-- la cantidad y el precio de cada producto, nunca el nombre. El detalle queda en
-- el mensaje y el nombre lo pone el equipo una vez por codigo.

-- { items: [{ code, qty, price, currency, name }], text } (lib/whatsapp/order.ts).
-- null = no es un pedido. Lo escribe solo el service role (webhook y API).
alter table public.messages add column if not exists order_data jsonb;

-- Para poner el nombre en los pedidos que ya llegaron con ese codigo.
create index messages_orders on public.messages (conversation_id) where order_data is not null;

create table public.catalog_products (
  org_id uuid not null references public.organizations(id) on delete cascade,
  -- product_retailer_id de Meta.
  code text not null check (char_length(code) between 1 and 256),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  updated_at timestamptz not null default now(),
  primary key (org_id, code)
);

-- Solo service role: el equipo la usa por la API y ve el nombre en el mensaje.
alter table public.catalog_products enable row level security;
revoke all on table public.catalog_products from anon, authenticated, public;
