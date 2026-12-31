-- Reacciones sobre el mensaje, como en WhatsApp (flag `messageReactions`).
-- WhatsApp permite una reaccion por lado en cada mensaje: la del cliente y la
-- de la agencia (desde el panel o desde el celular). null = sin reaccion.
-- Las escribe solo el service role (webhook y API): no hay policy de UPDATE en
-- messages para el equipo.
alter table public.messages
  add column if not exists client_reaction text check (char_length(client_reaction) <= 64),
  add column if not exists agent_reaction text check (char_length(agent_reaction) <= 64);
