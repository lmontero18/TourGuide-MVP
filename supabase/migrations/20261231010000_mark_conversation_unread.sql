-- "Marcar como no leido": el usuario deja un chat pendiente a mano, como en
-- WhatsApp. Va aparte de last_read_at porque tiene que verse aunque el ultimo
-- mensaje sea del bot o del equipo. Se quita solo al volver a abrir el chat.
-- Por usuario, igual que el resto de conversation_reads. RLS y grants de la
-- tabla ya cubren la columna nueva.

alter table public.conversation_reads
  add column marked_unread boolean not null default false;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.conversation_reads (user_id, conversation_id, last_read_at)
  values (auth.uid(), p_conversation_id, now())
  on conflict (user_id, conversation_id)
    do update set last_read_at = excluded.last_read_at, marked_unread = false
$$;

create or replace function public.mark_conversation_unread(p_conversation_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.conversation_reads (user_id, conversation_id, marked_unread)
  values (auth.uid(), p_conversation_id, true)
  on conflict (user_id, conversation_id) do update set marked_unread = true
$$;

revoke all on function public.mark_conversation_unread(uuid) from public, anon;
grant execute on function public.mark_conversation_unread(uuid) to authenticated;
