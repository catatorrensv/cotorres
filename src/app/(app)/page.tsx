import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, PenLine } from "lucide-react";
import { Avatars } from "@/components/Avatar";
import { CompteEnrere } from "@/components/CompteEnrere";
import { Mascota } from "@/components/Mascota";
import { Seccio, Targeta } from "@/components/ui/Targeta";
import { getAny, properPla } from "@/lib/dades";
import { blocDeMes, guardiola as calcularGuardiola } from "@/lib/regles/normes";
import { MESOS, deMes, formatData, formatHora, partsMadrid } from "@/lib/regles/temps";
import { getCotorra } from "@/lib/sessio";
import { euros, majuscula } from "@/lib/text";

/** Pantalla d'inici: la propera cotorrada, el teu pla i la guardiola. */
export default async function IniciPage() {
  const { jo, plans, perfil, organitzadores } = await getAny();
  if (!jo.onboarded_at) redirect("/benvinguda");

  // Hi ha algun sorteig que encara no ha vist? → animació de revelació.
  const { supabase } = await getCotorra();
  const [{ data: draws }, { data: vistos }] = await Promise.all([
    supabase.from("draws").select("id").is("anulat_at", null).order("llancat_at"),
    supabase.from("draw_views").select("draw_id").eq("profile_id", jo.id),
  ]);
  const vist = new Set((vistos ?? []).map((v) => v.draw_id));
  const pendent = (draws ?? []).find((d) => !vist.has(d.id));
  if (pendent) redirect(`/sorteig/${pendent.id}`);

  const proper = properPla(plans);
  const persones = proper ? proper.organitzadores.map((id) => perfil(id)).filter((x) => !!x) : [];
  const elMeu = plans.find((p) => p.es_meva && !p.anunciat_at);
  const avui = new Date();
  const ara = partsMadrid(avui);
  const blocActual = ara.any < 2027 ? 1 : ara.any > 2027 ? 4 : blocDeMes(ara.mes);
  const guardiola = calcularGuardiola(plans)[blocActual - 1];
  const percent = Math.min(100, (guardiola.gastat / guardiola.pressupost) * 100);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4 pt-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
            {majuscula(formatData(avui))}
          </p>
          <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Hola, {jo.nom}</h1>
        </div>
        <Mascota className="size-12 shrink-0" />
      </header>

      {/* Protagonista: la propera cotorrada. */}
      <section
        className="animate-apareix relative overflow-hidden rounded-3xl bg-cotorra-900 p-6 text-white shadow-[0_12px_32px_-12px_rgb(15_51_35/0.5)]"
        aria-label="Propera cotorrada"
      >
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-cotorra-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-groc-400/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-groc-300">Propera cotorrada</p>
          {!proper ? (
            <p className="mt-4 font-display text-2xl">S&apos;any de cotorrades s&apos;ha acabat. Quin any.</p>
          ) : persones.length === 0 ? (
            <p className="mt-4 font-display text-2xl leading-snug">
              Falta es sorteig per saber qui organitza es pla {deMes(proper.mes)}.
            </p>
          ) : (
            <Link href={`/pla/${proper.mes}`} className="mt-4 flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <Avatars persones={persones} className="size-9 text-sm" anell="ring-cotorra-900" />
                <p className="text-sm text-white/75">
                  {majuscula(MESOS[proper.mes - 1])} · organitza {organitzadores(proper)}
                </p>
              </div>
              {proper.titol && proper.anunciat_at ? (
                <>
                  <div>
                    <p className="font-display text-[30px] leading-[1.1] font-normal">{proper.titol}</p>
                    {proper.inici && (
                      <p className="mt-2 text-sm text-white/70">
                        {majuscula(formatData(new Date(proper.inici)))} · {formatHora(new Date(proper.inici))}
                      </p>
                    )}
                  </div>
                  {proper.inici && (
                    <div className="border-t border-white/15 pt-5">
                      <CompteEnrere fins={proper.inici} clar />
                    </div>
                  )}
                </>
              ) : proper.pista ? (
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-white/50">Pista</p>
                  <p className="mt-1 font-display text-[26px] leading-snug italic">«{proper.pista}»</p>
                </div>
              ) : (
                <p className="font-display text-[26px] leading-snug italic text-white/85">Encara és un misteri.</p>
              )}
            </Link>
          )}
        </div>
      </section>

      {elMeu && (
        <Link href={`/pla/${elMeu.mes}`} className="group">
          <Targeta className="flex items-center gap-4 transition-colors group-hover:bg-stone-50">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-groc-100 text-groc-700">
              <PenLine className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                Et toca es pla {deMes(elMeu.mes)}
                {elMeu.tipus === "parella" ? " (en parella)" : ""}
              </p>
              <p className="text-sm text-stone-500">
                {elMeu.titol ? "Tens un esborrany. Anuncia'l com a mínim 7 dies abans." : "Prepara'l i anuncia'l com a mínim 7 dies abans."}
              </p>
            </div>
            <ChevronRight className="size-5 text-stone-400" aria-hidden />
          </Targeta>
        </Link>
      )}

      <Link href="/guardiola" className="group">
        <Targeta className="flex flex-col gap-4 transition-colors group-hover:bg-stone-50">
          <Seccio
            etiqueta={`Guardiola · ${MESOS[(blocActual - 1) * 3].slice(0, 3)}–${MESOS[(blocActual - 1) * 3 + 2].slice(0, 3)}`}
            accio={<ChevronRight className="size-5 text-stone-400" aria-hidden />}
          />
          <p>
            <span className="font-display text-4xl font-light tabular-nums">{euros(Math.max(0, guardiola.restant))}</span>
            <span className="ml-2 text-sm text-stone-500">disponibles per persona</span>
          </p>
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
              <div
                className={`h-full rounded-full ${guardiola.restant < 0 ? "bg-coral-400" : "bg-cotorra-600"}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 flex justify-between text-xs text-stone-500 tabular-nums">
              <span>Gastat {euros(guardiola.gastat)}</span>
              <span>
                Pressupost {euros(guardiola.pressupost)}
                {guardiola.arrossegat > 0 && ` (inclou ${euros(guardiola.arrossegat)} de sobrant)`}
              </span>
            </p>
          </div>
        </Targeta>
      </Link>
    </div>
  );
}
