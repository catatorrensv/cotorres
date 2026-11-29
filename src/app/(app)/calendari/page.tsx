import type { Metadata } from "next";
import Link from "next/link";
import { Avatars } from "@/components/Avatar";
import { EtiquetaEstat } from "@/components/app/EtiquetaEstat";
import { getAny } from "@/lib/dades";
import { MESOS, formatData, partsMadrid } from "@/lib/regles/temps";

export const metadata: Metadata = { title: "Calendari" };

const NOMS_BLOCS = ["", "Gener – març", "Abril – juny", "Juliol – setembre", "Octubre – desembre"];

/** Els 12 mesos de l'any, agrupats pels blocs de pressupost. */
export default async function CalendariPage() {
  const { plans, perfil, organitzadores } = await getAny();
  const ara = partsMadrid(new Date());

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-semibold text-cotorra-700">Calendari 2027</h1>
      {[1, 2, 3, 4].map((bloc) => (
        <section key={bloc} className="flex flex-col gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-tinta/60">{NOMS_BLOCS[bloc]}</h2>
          <ul className="flex flex-col gap-2">
            {plans
              .filter((p) => p.bloc === bloc)
              .map((p) => {
                const actual = p.year === ara.any && p.mes === ara.mes;
                const persones = p.organitzadores.map((id) => perfil(id)).filter((x) => !!x);
                return (
                  <li key={p.slot_id}>
                    <Link
                      href={`/pla/${p.mes}`}
                      className={`flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 transition active:scale-[0.99] ${
                        actual ? "ring-2 ring-cotorra-500" : p.es_meva ? "ring-groc-400" : "ring-black/5"
                      } ${p.estat === "fet" ? "opacity-80" : ""}`}
                    >
                      <div className="w-12 shrink-0 text-center">
                        <div className="font-display text-lg font-semibold capitalize leading-tight text-cotorra-700">
                          {MESOS[p.mes - 1].slice(0, 3)}
                        </div>
                        {p.tipus === "parella" && <div className="text-[10px] font-bold text-coral-600">PARELLA</div>}
                      </div>
                      {persones.length ? (
                        <Avatars persones={persones} className="size-9 text-sm" />
                      ) : (
                        <span className="grid size-9 place-items-center rounded-full bg-black/5" aria-hidden>🎲</span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {persones.length ? organitzadores(p).replace(/^./, (c) => c.toUpperCase()) : "Per sortejar"}
                          {p.es_meva && <span className="ml-1 text-groc-600">(tu!)</span>}
                        </p>
                        <p className="truncate text-sm text-tinta/70">
                          {p.titol ?? (p.pista ? `🔮 ${p.pista}` : "—")}
                          {p.inici && ` · ${formatData(new Date(p.inici)).replace(/^\w+, /, "")}`}
                        </p>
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
