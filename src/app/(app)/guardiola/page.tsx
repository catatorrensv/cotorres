import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ChevronLeft } from "lucide-react";
import { Targeta } from "@/components/ui/Targeta";
import { getAny } from "@/lib/dades";
import { blocDeMes, guardiola } from "@/lib/regles/normes";
import { MESOS, partsMadrid } from "@/lib/regles/temps";
import { euros, majuscula } from "@/lib/text";

export const metadata: Metadata = { title: "Guardiola" };

const NOMS_BLOCS = ["", "Gener – març", "Abril – juny", "Juliol – setembre", "Octubre – desembre"];

/**
 * Desglossament de sa guardiola: què s'ha gastat a cada pla i què queda per
 * als plans que falten. Es sobrant d'un bloc passa al següent; si un bloc es
 * passa, no es descompta del següent.
 */
export default async function GuardiolaPage() {
  const { plans } = await getAny();
  const blocs = guardiola(plans);
  const ara = partsMadrid(new Date());
  const actual = ara.any < 2027 ? 1 : ara.any > 2027 ? 4 : blocDeMes(ara.mes);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="-ml-1 inline-flex w-fit items-center gap-0.5 pt-1 text-sm font-medium text-stone-500 hover:text-tinta">
        <ChevronLeft className="size-4" aria-hidden /> Inici
      </Link>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Per persona</p>
        <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Guardiola</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-stone-600">
          Cada bloc de tres plans té 100 € per persona. Si en sobren, passen al bloc següent; si se&apos;n gasten més,
          no es descompten del següent. Es pla extra no hi compta.
        </p>
      </header>

      {blocs.map((b) => {
        const passat = b.restant < 0;
        const esActual = b.bloc === actual;
        return (
          <Targeta key={b.bloc} className={`flex flex-col gap-4 ${esActual ? "ring-2 ring-cotorra-600/30" : ""}`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
                {NOMS_BLOCS[b.bloc]}
                {esActual && <span className="ml-2 text-cotorra-700">· ara</span>}
              </h2>
              <p className="text-sm text-stone-500 tabular-nums">
                {euros(b.pressupost)}
              </p>
            </div>

            {b.esperaSobrant && (
              <p className="-mt-2 text-[13px] text-stone-500">
                Si sobren doblers des bloc anterior, s&apos;hi sumaran quan s&apos;hagin fet es seus tres plans.
              </p>
            )}
            {b.arrossegat > 0 && (
              <p className="-mt-2 flex items-center gap-1.5 text-[13px] text-cotorra-700">
                <ArrowDownRight className="size-4" aria-hidden />
                {euros(b.base)} + {euros(b.arrossegat)} que sobren des bloc anterior
              </p>
            )}

            <ul className="divide-y divide-stone-100">
              {b.plans.map((p) => (
                <li key={p.mes} className="flex items-baseline gap-3 py-2.5">
                  <Link href={`/pla/${p.mes}`} className="w-20 shrink-0 font-display text-lg">
                    {majuscula(MESOS[p.mes - 1])}
                  </Link>
                  <span className="min-w-0 flex-1 truncate text-sm text-stone-600">{p.titol ?? "—"}</span>
                  <span className="shrink-0 text-right text-[15px] tabular-nums">
                    {p.cost == null ? (
                      <span className="text-stone-400">pendent</span>
                    ) : (
                      <>
                        {euros(p.cost)}
                        {p.tipus === "previst" && <span className="block text-[11px] text-stone-400">previst</span>}
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-1 border-t border-stone-100 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-stone-500">Gastat</span>
                <span className="tabular-nums">{euros(b.gastat)}</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-stone-500">{passat ? "Ens hem passat" : "Queda"}</span>
                <span className={`font-display text-2xl tabular-nums ${passat ? "text-coral-600" : ""}`}>
                  {euros(Math.abs(b.restant))}
                </span>
              </div>
              {b.pendents > 0 && !passat && (
                <p className="mt-1 text-[13px] text-stone-500">
                  {b.pendents === 1 ? "Per al pla que falta" : `Per als ${b.pendents} plans que falten`}: uns{" "}
                  <strong className="font-semibold text-tinta tabular-nums">{euros(Math.floor(b.perPla))}</strong>
                  {b.pendents === 1 ? "" : " per pla"}.
                </p>
              )}
              {passat && (
                <p className="mt-1 text-[13px] text-stone-500">Aquest excés no es resta des bloc següent.</p>
              )}
              {!passat && b.pendents === 0 && b.bloc < 4 && b.restant > 0 && (
                <p className="mt-1 text-[13px] text-cotorra-700">Es {euros(b.restant)} que sobren passen al bloc següent.</p>
              )}
            </div>
          </Targeta>
        );
      })}
    </div>
  );
}
