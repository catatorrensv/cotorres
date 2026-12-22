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
  if (nova.getTime() <= ara.getTime()) return "No es pot moure un pla al passat";
  if (diesEntre(nova, anunciada) > DIES_MAX_MOURE)
    return "Un cop anunciat, es pla només es pot moure 7 dies endavant o enrere";
  return null;
}

/** Mínim de dades d'un pla per calcular la guardiola. */
export type PlaCost = {
  mes: number;
  titol?: string | null;
  estat: string;
  cost_real: number | string | null;
  cost_previst: number | string | null;
};

export type BlocGuardiola = {
  bloc: number;
  mesos: number[];
  /** 100 € de base per bloc. */
  base: number;
  /** Sobrant que arriba del bloc anterior (mai negatiu). */
  arrossegat: number;
  /** base + arrossegat */
  pressupost: number;
  gastat: number;
  /** Pot ser negatiu si el bloc s'ha passat (però no es resta del següent). */
  restant: number;
  plans: { mes: number; titol: string | null; cost: number | null; tipus: "real" | "previst" | null }[];
  /** Plans del bloc que encara no tenen cost. */
  pendents: number;
  /** Suggeriment per a cada pla pendent. */
  perPla: number;
  /** Els 3 plans ja s'han fet: el sobrant es pot passar al bloc següent. */
  tancat: boolean;
  /** El bloc anterior encara no s'ha tancat: el seu sobrant encara no és definitiu. */
  esperaSobrant: boolean;
};

const costDe = (p: PlaCost) => {
  if (p.cost_real != null) return { cost: Number(p.cost_real), tipus: "real" as const };
  if (p.cost_previst != null) return { cost: Number(p.cost_previst), tipus: "previst" as const };
  return { cost: null, tipus: null };
};

/**
 * Guardiola de l'any, per persona. Cada bloc té 100 €; si en sobren, passen
 * al bloc següent (un cop fets els tres plans del bloc); si un bloc es passa,
 * NO es descompta del següent.
 * Es compta el cost real del pla, o el previst si encara no hi ha el real.
 * El pla extra no hi compta mai (és fora de pressupost).
 */
export function guardiola(plans: PlaCost[]): BlocGuardiola[] {
  const blocs: BlocGuardiola[] = [];
  let arrossegat = 0;
  for (const bloc of [1, 2, 3, 4]) {
    const mesos = mesosDelBloc(bloc);
    const delBloc = mesos.map((mes) => {
      const p = plans.find((x) => x.mes === mes);
      const c = p ? costDe(p) : { cost: null, tipus: null };
      return { mes, titol: p?.titol ?? null, fet: p?.estat === "fet", ...c };
    });
    const gastat = delBloc.reduce((s, p) => s + (p.cost ?? 0), 0);
    const pressupost = PRESSUPOST_PER_BLOC + arrossegat;
    const restant = pressupost - gastat;
    const pendents = delBloc.filter((p) => p.cost == null).length;
    const tancat = delBloc.every((p) => p.fet && p.cost != null);
    const anterior = blocs.at(-1);
    blocs.push({
      bloc, mesos, base: PRESSUPOST_PER_BLOC, arrossegat, pressupost, gastat, restant,
      plans: delBloc.map((p) => ({ mes: p.mes, titol: p.titol, cost: p.cost, tipus: p.tipus })),
      pendents, perPla: pendents ? Math.max(0, restant) / pendents : 0,
      tancat,
      esperaSobrant: !!anterior && !anterior.tancat && anterior.gastat > 0 && anterior.restant > 0,
    });
    // Només passa al bloc següent el sobrant d'un bloc ja tancat (i mai un dèficit).
    arrossegat = tancat ? Math.max(0, restant) : 0;
  }
  return blocs;
}

/** El que queda al bloc d'un mes sense comptar el pla d'aquell mes (per avisar en editar-lo). */
export function restantSensePla(plans: PlaCost[], mes: number): number {
  const sense = plans.map((p) => (p.mes === mes ? { ...p, cost_real: null, cost_previst: null } : p));
  return guardiola(sense)[blocDeMes(mes) - 1].restant;
}
