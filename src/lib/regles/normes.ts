/**
 * Normes des joc en TypeScript, per donar avisos a la UI abans d'enviar.
 * La validació definitiva la fa la base de dades (supabase/migrations/*_plans.sql):
 * si canvies una regla aquí, canvia-la també allà.
 */
import { diesEntre, partsMadrid } from "./temps";

export const DIES_ANTELACIO_ANUNCI = 7;
export const DIES_MAX_MOURE = 7;
/** Fase 2: si queden aquests dies i el pla no s'ha anunciat, avís push a l'organitzadora. */
export const DIES_RECORDATORI_ANUNCI = 14;
export const PRESSUPOST_PER_BLOC = 100;

/** Bloc de pressupost (1..4) d'un mes (1..12). */
export function blocDeMes(mes: number): 1 | 2 | 3 | 4 {
  return (Math.floor((mes - 1) / 3) + 1) as 1 | 2 | 3 | 4;
}

/** Mesos (1..12) que formen un bloc. */
export function mesosDelBloc(bloc: number): number[] {
  return [0, 1, 2].map((i) => (bloc - 1) * 3 + 1 + i);
}

export function tipusDeMes(mes: number): "sola" | "parella" {
  return mes <= 8 ? "sola" : "parella";
}

/** Error (en català) si la data no és dins del mes del pla, o null. */
export function errorDataDinsMes(inici: Date, any: number, mes: number): string | null {
  const p = partsMadrid(inici);
  return p.any === any && p.mes === mes ? null : "Sa data ha de ser dins es teu mes";
}

/** Error si encara no es pot anunciar el pla (cal fer-ho 7 dies abans). */
export function errorAnunci(inici: Date, ara: Date = new Date()): string | null {
  const limit = ara.getTime() + DIES_ANTELACIO_ANUNCI * 24 * 3600 * 1000;
  return inici.getTime() >= limit ? null : "Cal anunciar es pla com a mínim 7 dies abans";
}

/** Error si un pla anunciat es vol moure massa (±7 dies de la data anunciada). */
export function errorMoure(nova: Date, anunciada: Date, ara: Date = new Date()): string | null {
  if (nova.getTime() <= ara.getTime()) return "No es pot moure un pla an es passat";
  if (diesEntre(nova, anunciada) > DIES_MAX_MOURE)
    return "Un cop anunciat, es pla només es pot moure 7 dies endavant o enrere";
  return null;
}

/** Mínim de dades d'un pla per calcular la guardiola. */
type PlaCost = { mes: number; estat: string; cost_real: number | null; cost_previst: number | null };

/**
 * Estat de la guardiola d'un bloc (per persona): gastat (cost real, o previst
 * si encara no hi ha el real), restant i suggeriment per a cada pla pendent.
 * `excepteMes` treu un pla del càlcul (per avaluar-lo abans de desar-lo).
 */
export function estatBloc(plans: PlaCost[], bloc: number, excepteMes?: number) {
  const delBloc = plans.filter((p) => blocDeMes(p.mes) === bloc && p.mes !== excepteMes);
  const gastat = delBloc.reduce((s, p) => s + Number(p.cost_real ?? p.cost_previst ?? 0), 0);
  const restant = PRESSUPOST_PER_BLOC - gastat;
  const senseCost = delBloc.filter((p) => p.cost_real == null && p.cost_previst == null).length
    + (excepteMes ? 1 : 0);
  return {
    gastat,
    restant,
    perPla: senseCost > 0 ? Math.max(0, restant) / senseCost : 0,
  };
}
