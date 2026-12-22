"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { madridADate } from "@/lib/regles/temps";

export type Resultat = { ok?: string; error?: string } | null;

function num(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").replace(",", ".").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
function data(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return s ? madridADate(s).toISOString() : null;
}

function fet(ok: string): Resultat {
  revalidatePath("/", "layout");
  return { ok };
}

export async function desarPla(_prev: Resultat, form: FormData): Promise<Resultat> {
  const supabase = await createClient();
  const url = String(form.get("lloc_url") ?? "").trim();
  const { error } = await supabase.rpc("desar_pla", {
    p_slot: Number(form.get("slot")),
    p_titol: String(form.get("titol") ?? ""),
    p_descripcio: String(form.get("descripcio") ?? ""),
    p_inici: data(form.get("inici")),
    p_final_aprox: data(form.get("final_aprox")),
    p_lloc_nom: String(form.get("lloc_nom") ?? ""),
    p_lloc_url: url && !/^https?:\/\//.test(url) ? `https://${url}` : url,
    p_cost_previst: num(form.get("cost_previst")),
    p_limit_confirmacio: data(form.get("limit_confirmacio")),
    p_extra_titol: String(form.get("extra_titol") ?? ""),
    p_extra_descripcio: String(form.get("extra_descripcio") ?? ""),
    p_extra_cost: num(form.get("extra_cost")),
  });
  if (error) return { error: error.message };
  return fet("Desat.");
}

export async function publicarPista(_prev: Resultat, form: FormData): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("publicar_pista", {
    p_slot: Number(form.get("slot")),
    p_pista: String(form.get("pista") ?? ""),
  });
  if (error) return { error: error.message };
  return fet(String(form.get("pista") ?? "").trim() ? "Pista publicada." : "Pista esborrada");
}

export async function anunciarPla(_prev: Resultat, form: FormData): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("anunciar_pla", { p_slot: Number(form.get("slot")) });
  if (error) return { error: error.message };
  return fet("Pla anunciat. Ja el poden veure totes.");
}

export async function desarResultat(_prev: Resultat, form: FormData): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("desar_resultat_pla", {
    p_slot: Number(form.get("slot")),
    p_cost_real: num(form.get("cost_real")),
    p_hores_juntes: num(form.get("hores_juntes")),
  });
  if (error) return { error: error.message };
  return fet("Apuntat. Gràcies!");
}

/** "Hi vaig" / "No hi puc anar" (i si em quedo al pla extra). */
export async function respondreAssistencia(slot: number, ve: boolean, extra: boolean | null): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("respondre_assistencia", { p_slot: slot, p_ve: ve, p_extra: extra });
  if (error) return { error: error.message };
  revalidatePath(`/pla/${slot}`);
  return { ok: ve ? "Apuntada!" : "Entesos, una altra vegada serà." };
}
