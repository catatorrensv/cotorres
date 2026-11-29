"use server";

import { getCotorra } from "@/lib/sessio";

/** Marca que aquesta usuària ja ha vist la revelació d'un sorteig. */
export async function marcarVist(drawId: string) {
  const { supabase, perfil } = await getCotorra();
  await supabase.from("draw_views").upsert(
    { draw_id: drawId, profile_id: perfil.id },
    { onConflict: "draw_id,profile_id", ignoreDuplicates: true },
  );
}
