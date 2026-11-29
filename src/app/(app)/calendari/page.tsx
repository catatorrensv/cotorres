import type { Metadata } from "next";
import Link from "next/link";
import { Dices } from "lucide-react";
import { Avatars } from "@/components/Avatar";
import { EtiquetaEstat } from "@/components/app/EtiquetaEstat";
import { getAny } from "@/lib/dades";
import { MESOS, partsMadrid } from "@/lib/regles/temps";
import { majuscula } from "@/lib/text";

export const metadata: Metadata = { title: "Calendari" };

const NOMS_BLOCS = ["", "Gener – març", "Abril – juny", "Juliol – setembre", "Octubre – desembre"];
const fmtDia = new Intl.DateTimeFormat("ca-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short" });

/** Els 12 mesos de l'any, agrupats pels blocs de pressupost. */
export default async function CalendariPage() {
  const { plans, perfil, organitzadores } = await getAny();
  const ara = partsMadrid(new Date());

  return (
    <div className="flex flex-col gap-8">
      <header className="pt-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Temporada</p>
        <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Calendari 2027</h1>
      </header>

      {[1, 2, 3, 4].map((bloc) => (
        <section key={bloc} className="flex flex-col gap-3">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">{NOMS_BLOCS[bloc]}</h2>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200/80 bg-white">
            {plans
              .filter((p) => p.bloc === bloc)
              .map((p) => {
                const actual = p.year === ara.any && p.mes === ara.mes;
                const persones = p.organitzadores.map((id) => perfil(id)).filter((x) => !!x);
                const subtitol = p.titol ?? (p.pista ? `«${p.pista}»` : null);
                return (
                  <li key={p.slot_id}>
                    <Link
                      href={`/pla/${p.mes}`}
                      className={`relative flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-stone-50 ${
                        p.estat === "fet" ? "opacity-70" : ""
                      }`}
                    >
                      {actual && <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-cotorra-600" />}
                      <div className="w-11 shrink-0">
                        <p className="font-display text-[22px] leading-none">{majuscula(MESOS[p.mes - 1].slice(0, 3))}</p>
                        {p.tipus === "parella" && (
                          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-coral-600">Parella</p>
                        )}
                      </div>
                      {persones.length ? (
                        <Avatars persones={persones} className="size-8 text-[13px]" />
                      ) : (
                        <span className="grid size-8 place-items-center rounded-full bg-stone-100 text-stone-400" aria-hidden>
                          <Dices className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium">
                          {persones.length ? majuscula(organitzadores(p)) : "Per sortejar"}
                          {p.es_meva && <span className="ml-1.5 text-xs font-semibold text-cotorra-700">· tu</span>}
                        </p>
                        {subtitol && (
                          <p className={`truncate text-sm text-stone-500 ${p.titol ? "" : "italic"}`}>
                            {subtitol}
                            {p.inici && <span className="tabular-nums"> · {fmtDia.format(new Date(p.inici))}</span>}
                          </p>
                        )}
                      </div>
                      <EtiquetaEstat estat={p.estat} />
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
