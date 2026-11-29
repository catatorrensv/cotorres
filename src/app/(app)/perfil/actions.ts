"use server";

import { revalidatePath } from "next/cache";
import { getCotorra } from "@/lib/sessio";

export type Resultat = { ok?: string; error?: string } | null;

export async function canviarNom(_prev: Resultat, form: FormData): Promise<Resultat> {
  const nom = String(form.get("nom") ?? "").trim();
  if (nom.length < 1 || nom.length > 40) return { error: "El nom ha de tenir entre 1 i 40 lletres." };
  const { supabase, perfil } = await getCotorra();
  const { error } = await supabase.from("profiles").update({ nom }).eq("id", perfil.id);
  if (error) return { error: "No s'ha pogut desar." };
  revalidatePath("/", "layout");
  return { ok: "Nom desat!" };
}

/** Desa la ruta de l'avatar nou (ja pujat des del navegador) i esborra l'antic. */
export async function desarAvatar(path: string): Promise<Resultat> {
  const { supabase, perfil } = await getCotorra();
  if (!path.startsWith(`${perfil.id}/`)) return { error: "Ruta no vàlida." };
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", perfil.id);
  if (error) return { error: "No s'ha pogut desar la foto." };
  if (perfil.avatar_path && perfil.avatar_path !== path) {
    await supabase.storage.from("avatars").remove([perfil.avatar_path]);
  }
  revalidatePath("/", "layout");
  return { ok: "Quina foto més maca! 📸" };
}

export async function regenerarToken(): Promise<Resultat> {
  const { supabase } = await getCotorra();
  const { error } = await supabase.rpc("regenerar_token_calendari");
  if (error) return { error: "No s'ha pogut canviar l'enllaç." };
  revalidatePath("/perfil");
  return { ok: "Enllaç nou creat. Torna't a subscriure amb el nou." };
}

export async function marcarOnboarding(): Promise<void> {
  const { supabase, perfil } = await getCotorra();
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", perfil.id);
  revalidatePath("/", "layout");
}
