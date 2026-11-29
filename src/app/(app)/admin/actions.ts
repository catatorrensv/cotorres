"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCotorra } from "@/lib/sessio";

export type Resultat = { ok?: string; error?: string } | null;

/** Totes les accions comproven is_admin també a la BD; aquí només per UX. */
async function admin() {
  const s = await getCotorra();
  if (!s.perfil.is_admin) throw new Error("Només s'administradora");
  return s.supabase;
}

function fet(ok: string): Resultat {
  revalidatePath("/", "layout");
  return { ok };
}

export async function llancarSorteig(tipus: "ordre_individual" | "parelles"): Promise<Resultat> {
  const supabase = await admin();
  const { data, error } = await supabase.rpc(tipus === "parelles" ? "admin_sorteig_parelles" : "admin_sorteig_ordre");
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  redirect(`/sorteig/${data}`);
}

export async function resetSorteig(tipus: "ordre_individual" | "parelles"): Promise<Resultat> {
  const supabase = await admin();
  const { error } = await supabase.rpc("admin_reset_sorteig", { p_tipus: tipus });
  if (error) return { error: error.message };
  return fet("Sorteig anul·lat. Ja el pots tornar a llançar.");
}

export async function canviarCodi(_prev: Resultat, form: FormData): Promise<Resultat> {
  const supabase = await admin();
  const { error } = await supabase.rpc("admin_codi_invitacio", { p_nou: String(form.get("codi") ?? "") });
  if (error) return { error: error.message };
  return fet("Codi canviat. S'enllaç antic ja no serveix.");
}

export async function alliberarPerfil(id: string): Promise<Resultat> {
  const supabase = await admin();
  const { error } = await supabase.rpc("admin_alliberar_perfil", { p_profile_id: id });
  if (error) return { error: error.message };
  return fet("Perfil alliberat.");
}

export async function desanunciarPla(slot: number): Promise<Resultat> {
  const supabase = await admin();
  const { error } = await supabase.rpc("admin_desanunciar_pla", { p_slot: slot });
  if (error) return { error: error.message };
  return fet("Es pla torna a ser un esborrany.");
}
