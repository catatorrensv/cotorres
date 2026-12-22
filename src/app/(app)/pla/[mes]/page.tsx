import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, CalendarPlus, ChevronDown, ChevronLeft, EyeOff, Wrench, MapPin, Wallet, type LucideIcon } from "lucide-react";
import { Avatars } from "@/components/Avatar";
import { classesBoto } from "@/components/ui/Boto";
import { EtiquetaEstat } from "@/components/app/EtiquetaEstat";
import { Mascota } from "@/components/Mascota";
import { Targeta } from "@/components/ui/Targeta";
import { getAny } from "@/lib/dades";
import { enllacGoogle } from "@/lib/ics";
import { restantSensePla } from "@/lib/regles/normes";
import { MESOS, deMes, formatData, formatHora } from "@/lib/regles/temps";
import { euros, majuscula } from "@/lib/text";
import { getCotorra } from "@/lib/sessio";
import type { Assistencia as Resposta } from "@/lib/tipus";
import { Assistencia } from "./Assistencia";
import { EditorPla } from "./EditorPla";

function mesDeParams(mes: string) {
  const n = Number(mes);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

export async function generateMetadata({ params }: PageProps<"/pla/[mes]">): Promise<Metadata> {
  const mes = mesDeParams((await params).mes);
  return { title: mes ? `Pla de ${MESOS[mes - 1]}` : "Pla" };
}

/** Fitxa del pla d'un mes. */
export default async function PlaPage({ params }: PageProps<"/pla/[mes]">) {
  const mes = mesDeParams((await params).mes);
  if (!mes) notFound();

  const { plans, jo, perfil, perfils, organitzadores } = await getAny();
  const pla = plans.find((p) => p.mes === mes);
  if (!pla) notFound();

  const persones = pla.organitzadores.map((id) => perfil(id)).filter((x) => !!x);
  // L'organitzadora edita el seu pla. Les altres el veuen en mode lectura.
  // L'admin, a més, pot corregir plans ja anunciats des d'un desplegable tancat.
  const potEditar = persones.length > 0 && pla.es_meva;
  const potCorregir = !pla.es_meva && jo.is_admin && !!pla.anunciat_at;
  const inici = pla.inici ? new Date(pla.inici) : null;
  const final = pla.final_aprox ? new Date(pla.final_aprox) : null;
  const restant = restantSensePla(plans, pla.mes);

  const acabat = pla.estat === "fet";

  // Assistència (només quan el pla és anunciat).
  const { supabase } = await getCotorra();
  const { data: respostes } = pla.plan_id && pla.anunciat_at
    ? await supabase
        .from("assistencia")
        .select("profile_id, ve, extra, updated_at")
        .eq("plan_id", pla.plan_id)
        .overrideTypes<Resposta[], { merge: false }>()
    : { data: [] as Resposta[] };
  const ara = new Date().getTime();
  const obert =
    !!pla.anunciat_at && !!inici && inici.getTime() > ara &&
    (!pla.limit_confirmacio || new Date(pla.limit_confirmacio).getTime() >= ara);

  return (
    <div className="flex flex-col gap-6">
      <Link href="/calendari" className="-ml-1 inline-flex w-fit items-center gap-0.5 pt-1 text-sm font-medium text-stone-500 hover:text-tinta">
        <ChevronLeft className="size-4" aria-hidden /> Calendari
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
            Cotorrada {deMes(mes)}
          </p>
          <EtiquetaEstat estat={pla.estat} />
        </div>
        <h1 className="text-[34px] leading-[1.1] font-normal">
          {pla.visible && pla.titol ? pla.titol : majuscula(MESOS[mes - 1])}
        </h1>
        <div className="flex items-center gap-2.5">
          {persones.length > 0 && <Avatars persones={persones} className="size-7 text-xs" anell="ring-crema" />}
          <p className="text-sm text-stone-600">
            {persones.length
              ? `Organitza ${organitzadores(pla)}${pla.es_meva ? " (tu)" : ""}`
              : "Organitzadora per sortejar"}
          </p>
        </div>
      </header>

      {pla.visible && pla.titol ? (
        <Targeta className="flex flex-col gap-5">
          {!pla.anunciat_at && (
            <p className="flex items-center gap-2 rounded-lg bg-groc-50 px-3 py-2 text-sm text-groc-700">
              <EyeOff className="size-4" aria-hidden /> Esborrany: encara només el veus tu.
            </p>
          )}
          <dl className="flex flex-col gap-4 text-[15px]">
            {inici && (
              <Dada Icona={CalendarDays} etiqueta="Quan">
                {majuscula(formatData(inici))}
                <span className="block text-stone-500">
                  {formatHora(inici)}
                  {final && ` – ${formatHora(final)} aprox.`}
                </span>
              </Dada>
            )}
            {pla.lloc_nom && (
              <Dada Icona={MapPin} etiqueta="On">
                {pla.lloc_url ? (
                  <a href={pla.lloc_url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-cotorra-700 underline decoration-cotorra-300 underline-offset-4">
                    {pla.lloc_nom} <ArrowUpRight className="size-3.5" aria-hidden />
                  </a>
                ) : (
                  pla.lloc_nom
                )}
              </Dada>
            )}
            {pla.cost_previst != null && (
              <Dada Icona={Wallet} etiqueta="Cost per persona">
                <span className="tabular-nums">{euros(Number(pla.cost_previst))}</span> per persona
                {pla.cost_real != null && (
                  <span className="text-stone-500 tabular-nums"> · real {euros(Number(pla.cost_real))}</span>
                )}
              </Dada>
            )}
          </dl>
          {pla.descripcio && (
            <p className="border-t border-stone-100 pt-5 leading-relaxed whitespace-pre-line text-stone-700">{pla.descripcio}</p>
          )}

          {pla.extra_titol && (
            <div className="rounded-xl border border-dashed border-stone-300 p-4">
              <p className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
                Pla extra <span className="normal-case tracking-normal font-medium text-stone-400">fora de pressupost</span>
              </p>
              <p className="mt-1.5 text-[15px] font-medium">{pla.extra_titol}</p>
              {pla.extra_descripcio && (
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-stone-600">{pla.extra_descripcio}</p>
              )}
              {pla.extra_cost != null && (
                <p className="mt-1 text-sm text-stone-500 tabular-nums">Uns {euros(Number(pla.extra_cost))} per persona</p>
              )}
            </div>
          )}

          {pla.anunciat_at && inici && !acabat && (
            <div className="grid grid-cols-2 gap-2 border-t border-stone-100 pt-5">
              <a
                href={enllacGoogle({
                  uid: `pla-${pla.plan_id}@cotorrades`,
                  titol: pla.titol,
                  descripcio: pla.descripcio,
                  lloc: pla.lloc_nom,
                  inici,
                  final,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className={classesBoto("secundari") + " text-sm"}
              >
                <CalendarPlus className="size-4" aria-hidden /> Google
              </a>
              <a href={`/pla/${mes}/ics`} className={classesBoto("secundari") + " text-sm"}>
                <CalendarPlus className="size-4" aria-hidden /> Apple
              </a>
            </div>
          )}
        </Targeta>
      ) : (
        <Targeta className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <Mascota className="size-16" />
          {pla.pista ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Pista misteriosa</p>
              <p className="font-display text-[26px] leading-snug italic">«{pla.pista}»</p>
            </>
          ) : (
            <p className="font-display text-xl italic text-stone-500">
              {persones.length ? "Encara és un misteri." : "Aquest mes encara no té organitzadora."}
            </p>
          )}
        </Targeta>
      )}

      {pla.anunciat_at && pla.plan_id && (
        <Assistencia
          slot={pla.slot_id}
          jo={jo.id}
          persones={perfils.filter((p) => p.user_id || pla.organitzadores.includes(p.id))}
          organitzadores={pla.organitzadores}
          respostes={respostes ?? []}
          limit={pla.limit_confirmacio}
          extraTitol={pla.extra_titol}
          obert={obert}
          ara={ara}
        />
      )}

      {potEditar && <EditorPla pla={pla} restantBloc={restant} esAdmin={false} />}

      {potCorregir && (
        <details className="group rounded-2xl border border-dashed border-stone-300">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-5 text-sm font-medium text-stone-500 [&::-webkit-details-marker]:hidden">
            <Wrench className="size-4" aria-hidden />
            Corregir com a administradora
            <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="px-1 pb-1">
            <p className="px-4 pb-3 text-[13px] text-stone-500">
              Només per corregir errors: aquí no s&apos;apliquen ses normes de dates.
            </p>
            <EditorPla pla={pla} restantBloc={restant} esAdmin />
          </div>
        </details>
      )}
    </div>
  );
}

function Dada({ Icona, etiqueta, children }: { Icona: LucideIcon; etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3.5">
      <Icona className="mt-0.5 size-[18px] shrink-0 text-stone-400" strokeWidth={1.8} aria-hidden />
      <div>
        <dt className="sr-only">{etiqueta}</dt>
        <dd>{children}</dd>
      </div>
    </div>
  );
}
