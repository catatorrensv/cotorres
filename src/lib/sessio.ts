import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Perfil } from "@/lib/tipus";

/**
 * Sessió de la petició actual (memoritzada per petició amb React cache).
 * - sense sessió         → /entrar
 * - sessió sense perfil  → /qui-ets
 */
export const getSessio = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/entrar");

  const { data: perfil } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle<Perfil>();

  return { supabase, userId, perfil };
});

/** Com getSessio, però garanteix que és una de les 8 cotorres. */
export const getCotorra = cache(async () => {
  const s = await getSessio();
  if (!s.perfil) redirect("/qui-ets");
  return { ...s, perfil: s.perfil };
});
