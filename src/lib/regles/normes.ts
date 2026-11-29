/**
 * Normes del joc en TypeScript, per donar avisos a la UI abans d'enviar.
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
  return p.any === any && p.mes === mes ? null : "La data ha de ser dins del teu mes";
}

/** Error si encara no es pot anunciar el pla (cal fer-ho 7 dies abans). */
export function errorAnunci(inici: Date, ara: Date = new Date()): string | null {
  const limit = ara.getTime() + DIES_ANTELACIO_ANUNCI * 24 * 3600 * 1000;
  return inici.getTime() >= limit ? null : "Cal anunciar el pla com a mínim 7 dies abans";
}

/** Error si un pla anunciat es vol moure massa (±7 dies de la data anunciada). */
export function errorMoure(nova: Date, anunciada: Date, ara: Date = new Date()): string | null {
  if (nova.getTime() <= ara.getTime()) return "No es pot moure un pla al passat";
  if (diesEntre(nova, anunciada) > DIES_MAX_MOURE)
    return "Un cop anunciat, el pla només es pot moure 7 dies endavant o enrere";
  return null;
}
