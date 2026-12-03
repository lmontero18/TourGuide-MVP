import "server-only";
import { unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { createLogger } from "@/lib/logger";

const log = createLogger({ route: "landing" });

// Cifra en vivo de la landing: mensajes que el bot contesto desde siempre,
// sin contar las orgs beta (las de prueba). Es un total de todas las agencias,
// no expone datos de ninguna. Tira si falla, asi unstable_cache no guarda el
// error y el proximo pedido vuelve a intentar.
async function countBotMessages(): Promise<number> {
  const supabase = await createServiceClient();
  const { data: orgs, error: orgsError } = await supabase.from("organizations").select("id").eq("is_beta", false);
  if (orgsError) throw orgsError;
  const ids = (orgs ?? []).map((o) => o.id as string);
  if (ids.length === 0) return 0;

  const { count, error } = await supabase
    .from("messages")
    .select("id, conversations!inner(org_id)", { count: "exact", head: true })
    .eq("role", "assistant")
    .in("conversations.org_id", ids);
  if (error) throw error;
  return count ?? 0;
}

// Se recalcula una vez al dia.
const cachedCount = unstable_cache(countBotMessages, ["landing-bot-messages"], { revalidate: 60 * 60 * 24 });

// null si la consulta falla: la landing muestra la cifra fija de content.ts.
export async function getBotMessagesAnswered(): Promise<number | null> {
  try {
    return await cachedCount();
  } catch (error) {
    // warn y no error: la landing sigue bien con la cifra fija. En local pasa
    // siempre que el Supabase local esta apagado.
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message ?? String(error);
    log.warn("no se pudo contar los mensajes del bot, se muestra la cifra fija", { reason: message });
    return null;
  }
}
