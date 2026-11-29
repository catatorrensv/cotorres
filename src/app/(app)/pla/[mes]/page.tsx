import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatars } from "@/components/Avatar";
import { EtiquetaEstat } from "@/components/app/EtiquetaEstat";
import { Mascota } from "@/components/Mascota";
import { Targeta } from "@/components/ui/Targeta";
import { getAny } from "@/lib/dades";
import { enllacGoogle } from "@/lib/ics";
import { estatBloc } from "@/lib/regles/normes";
import { MESOS, formatData, formatHora } from "@/lib/regles/temps";
import { euros, majuscula } from "@/lib/text";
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

  const { plans, jo, perfil, organitzadores } = await getAny();
  const pla = plans.find((p) => p.mes === mes);
  if (!pla) notFound();

  const persones = pla.organitzadores.map((id) => perfil(id)).filter((x) => !!x);
  const potEditar = persones.length > 0 && (pla.es_meva || jo.is_admin);
  const inici = pla.inici ? new Date(pla.inici) : null;
  const final = pla.final_aprox ? new Date(pla.final_aprox) : null;
  const restant = estatBloc(plans, pla.bloc, pla.mes).restant;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/calendari" className="text-sm font-semibold text-cotorra-700">← Calendari</Link>

      <header className="flex items-center gap-3">
        {persones.length > 0 && <Avatars persones={persones} className="size-12 text-lg" />}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold capitalize text-cotorra-700">{MESOS[mes - 1]}</h1>
          <p className="text-sm text-tinta/70">
            {persones.length
              ? `Organitza ${organitzadores(pla)}${pla.es_meva ? " (tu!)" : ""}`
              : "Organitzadora per sortejar 🎲"}
          </p>
        </div>
        <EtiquetaEstat estat={pla.estat} />
      </header>

      {pla.visible && pla.titol ? (
        <Targeta className="flex flex-col gap-3">
          {!pla.anunciat_at && (
            <p className="rounded-xl bg-groc-100 px-3 py-1.5 text-sm">🤫 Esborrany: encara només el veus tu.</p>
          )}
          <h2 className="text-2xl font-semibold">{pla.titol}</h2>
          {inici && (
            <p className="flex gap-2">
              <span aria-hidden>📅</span>
              <span>
                <span>{majuscula(formatData(inici))}</span>
                <br />
                {formatHora(inici)}
                {final && ` – ${formatHora(final)} aprox.`}
              </span>
            </p>
          )}
          {pla.lloc_nom && (
            <p className="flex gap-2">
              <span aria-hidden>📍</span>
              {pla.lloc_url ? (
                <a href={pla.lloc_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-cotorra-700 underline">
                  {pla.lloc_nom}
                </a>
              ) : (
                <span>{pla.lloc_nom}</span>
              )}
            </p>
          )}
          {pla.cost_previst != null && (
            <p className="flex gap-2">
              <span aria-hidden>💶</span>
              <span>
                {euros(Number(pla.cost_previst))} per persona
                {pla.cost_real != null && ` (real: ${euros(Number(pla.cost_real))})`}
              </span>
            </p>
          )}
          {pla.descripcio && <p className="whitespace-pre-line leading-relaxed">{pla.descripcio}</p>}

          {pla.anunciat_at && inici && pla.estat !== "fet" && (
            <div className="mt-1 grid grid-cols-2 gap-2">
              <a
                href={enllacGoogle({
                  uid: `pla-${pla.plan_id}@cotorrades`,
                  titol: `🦜 ${pla.titol}`,
                  descripcio: pla.descripcio,
                  lloc: pla.lloc_nom,
                  inici,
                  final,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-12 items-center justify-center rounded-2xl bg-white text-center text-sm font-bold ring-2 ring-cotorra-200"
              >
                + Google Calendar
              </a>
              <a
                href={`/pla/${mes}/ics`}
                className="flex min-h-12 items-center justify-center rounded-2xl bg-white text-center text-sm font-bold ring-2 ring-cotorra-200"
              >
                + Apple / altres
              </a>
            </div>
          )}
        </Targeta>
      ) : (
        <Targeta className="flex flex-col items-center gap-2 py-8 text-center">
          <Mascota className="size-24" balanceja />
          {pla.pista ? (
            <>
              <p className="text-sm font-bold uppercase tracking-wide text-tinta/60">Pista misteriosa</p>
              <p className="font-display text-2xl text-cotorra-700">🔮 {pla.pista}</p>
            </>
          ) : (
            <p className="text-tinta/70">
              {persones.length ? "Encara és un misteri… 🤫" : "Aquest mes encara no té organitzadora."}
            </p>
          )}
        </Targeta>
      )}

      {potEditar && <EditorPla pla={pla} restantBloc={restant} esAdmin={jo.is_admin && !pla.es_meva} />}
    </div>
  );
}
