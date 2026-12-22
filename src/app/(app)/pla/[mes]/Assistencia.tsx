"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Clock, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Missatge } from "@/components/ui/Camp";
import { Seccio, Targeta } from "@/components/ui/Targeta";
import { formatData, formatHora } from "@/lib/regles/temps";
import { majuscula } from "@/lib/text";
import type { Assistencia as Resposta } from "@/lib/tipus";
import { respondreAssistencia, type Resultat } from "./actions";

type Persona = { id: string; nom: string; avatar_path: string | null; ordre: number };

/**
 * Llista d'assistència d'un pla anunciat: cadascuna diu si hi va (i, si n'hi
 * ha, si es queda al pla extra) abans de la data límit. Les organitzadores
 * hi van per defecte.
 */
export function Assistencia({
  slot,
  jo,
  persones,
  organitzadores,
  respostes,
  limit,
  extraTitol,
  obert,
  ara,
}: {
  slot: number;
  jo: string;
  persones: Persona[];
  organitzadores: string[];
  respostes: Resposta[];
  limit: string | null;
  extraTitol: string | null;
  /** Encara es pot respondre (pla anunciat, no començat i abans de la data límit). */
  obert: boolean;
  ara: number;
}) {
  const [r, setR] = useState<Resultat>(null);
  const [pendent, start] = useTransition();
  const [optimista, aplicar] = useOptimistic(
    respostes,
    (actuals: Resposta[], nova: { ve: boolean; extra: boolean | null }) => [
      ...actuals.filter((x) => x.profile_id !== jo),
      { profile_id: jo, ve: nova.ve, extra: nova.extra, updated_at: new Date().toISOString() },
    ],
  );
  const perId = new Map(optimista.map((x) => [x.profile_id, x]));
  const meva = perId.get(jo);
  const soc = organitzadores.includes(jo);

  function respondre(ve: boolean, extra: boolean | null) {
    start(async () => {
      aplicar({ ve, extra: ve && extraTitol ? extra ?? false : null });
      setR(await respondreAssistencia(slot, ve, extra));
    });
  }

  const hiVan = persones.filter((p) => organitzadores.includes(p.id) || perId.get(p.id)?.ve).length;
  const noHiVan = persones.filter((p) => !organitzadores.includes(p.id) && perId.get(p.id)?.ve === false).length;
  const senseResposta = persones.length - hiVan - noHiVan;
  const alExtra = extraTitol
    ? persones.filter((p) => perId.get(p.id)?.extra).length
    : 0;
  const limitData = limit ? new Date(limit) : null;
  const limitPassat = !!limitData && limitData.getTime() < ara;

  const opcio = (actiu: boolean) =>
    `flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-semibold transition-colors disabled:opacity-50 ${
      actiu ? "bg-cotorra-800 text-white" : "bg-white text-tinta ring-1 ring-inset ring-stone-300 hover:bg-stone-50"
    }`;

  return (
    <Targeta className="flex flex-col gap-5">
      <Seccio etiqueta="Assistència">{soc ? "Qui hi ve?" : "Hi vens?"}</Seccio>

      {limitData && (
        <p className={`-mt-2 flex items-center gap-1.5 text-[13px] ${limitPassat ? "text-stone-500" : "text-groc-700"}`}>
          <Clock className="size-4" aria-hidden />
          {limitPassat
            ? "Sa data límit per confirmar ja ha passat."
            : `Confirma abans de ${formatData(limitData)} a les ${formatHora(limitData)}.`}
        </p>
      )}

      {!soc && obert && (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2" role="group" aria-label="Hi vens?">
            <button type="button" disabled={pendent} aria-pressed={meva?.ve === true}
              className={opcio(meva?.ve === true)} onClick={() => respondre(true, meva?.extra ?? null)}>
              <Check className="size-4" aria-hidden /> Hi vaig
            </button>
            <button type="button" disabled={pendent} aria-pressed={meva?.ve === false}
              className={opcio(meva?.ve === false)} onClick={() => respondre(false, null)}>
              <X className="size-4" aria-hidden /> No hi puc anar
            </button>
          </div>
          {extraTitol && meva?.ve && (
            <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
              <p className="text-sm text-stone-700">
                I al pla extra (<span className="font-medium">{extraTitol}</span>)?
              </p>
              <div className="flex gap-2" role="group" aria-label="Pla extra">
                <button type="button" disabled={pendent} aria-pressed={meva.extra === true}
                  className={opcio(meva.extra === true) + " min-h-10 text-sm"} onClick={() => respondre(true, true)}>
                  M&apos;hi quedo
                </button>
                <button type="button" disabled={pendent} aria-pressed={meva.extra === false}
                  className={opcio(meva.extra === false) + " min-h-10 text-sm"} onClick={() => respondre(true, false)}>
                  No, gràcies
                </button>
              </div>
            </div>
          )}
          <Missatge r={r?.error ? r : null} />
        </div>
      )}

      <div>
        <p className="text-[13px] text-stone-500 tabular-nums">
          {hiVan} hi van · {noHiVan} no · {senseResposta} sense resposta
          {extraTitol && ` · ${alExtra} al pla extra`}
        </p>
        <ul className="mt-2 divide-y divide-stone-100">
          {persones.map((p) => {
            const org = organitzadores.includes(p.id);
            const x = perId.get(p.id);
            const [text, color] = org
              ? ["Organitza", "text-cotorra-700"]
              : x?.ve
                ? [x.extra ? "Hi va · i al pla extra" : "Hi va", "text-cotorra-700"]
                : x?.ve === false
                  ? ["No hi va", "text-stone-500"]
                  : ["Sense resposta", "text-stone-400"];
            return (
              <li key={p.id} className="flex items-center gap-3 py-2.5">
                <Avatar nom={p.nom} path={p.avatar_path} ordre={p.ordre} className="size-8 text-[13px]" />
                <span className="flex-1 text-[15px]">
                  {majuscula(p.nom)}
                  {p.id === jo && <span className="text-stone-400"> (tu)</span>}
                </span>
                <span className={`text-[13px] font-medium ${color}`}>{text}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Targeta>
  );
}
