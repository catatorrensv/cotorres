import "server-only";
import { cache } from "react";
import { getCotorra } from "@/lib/sessio";
import type { Perfil, PlaVista } from "@/lib/tipus";
import { iNoms } from "@/lib/text";

export type PerfilCurt = Pick<Perfil, "id" | "nom" | "avatar_path" | "ordre" | "is_admin" | "user_id">;

/**
 * Totes les dades de l'any que necessiten la majoria de pantalles: els 12
 * mesos (vista v_plans) i els perfils. Memoritzat per petició.
 */
export const getAny = cache(async () => {
  const { supabase, perfil } = await getCotorra();
  const [{ data: plans }, { data: perfils }] = await Promise.all([
    supabase.from("v_plans").select("*").order("mes").overrideTypes<PlaVista[], { merge: false }>(),
    supabase
      .from("profiles")
      .select("id, nom, avatar_path, ordre, is_admin, user_id")
      .order("ordre")
      .overrideTypes<PerfilCurt[], { merge: false }>(),
  ]);
  const perId = new Map((perfils ?? []).map((p) => [p.id, p]));
  return {
    jo: perfil,
    plans: plans ?? [],
    perfils: perfils ?? [],
    perfil: (id: string) => perId.get(id),
    /** "na Marta" o "na Marta i n'Espe" */
    organitzadores: (pla: PlaVista) => iNoms(pla.organitzadores.map((id) => perId.get(id)?.nom ?? "?")),
  };
});

/** Proper pla que encara no s'ha fet (o undefined). */
export function properPla(plans: PlaVista[]) {
  return plans.find((p) => p.estat !== "fet");
}
