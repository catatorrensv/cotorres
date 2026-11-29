import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatars } from "@/components/Avatar";
import { CompteEnrere } from "@/components/CompteEnrere";
import { Mascota } from "@/components/Mascota";
import { Targeta } from "@/components/ui/Targeta";
import { getAny, properPla } from "@/lib/dades";
import { blocDeMes, estatBloc, PRESSUPOST_PER_BLOC } from "@/lib/regles/normes";
import { MESOS, deMes, formatData, formatHora, partsMadrid } from "@/lib/regles/temps";
import { getCotorra } from "@/lib/sessio";
import { euros, majuscula } from "@/lib/text";

/** Pantalla d'inici: compte enrere, el teu proper pla i la guardiola. */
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
  const ara = partsMadrid(new Date());
  const blocActual = ara.any < 2027 ? 1 : ara.any > 2027 ? 4 : blocDeMes(ara.mes);
  const guardiola = estatBloc(plans, blocActual);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Mascota className="size-14" />
        <div>
          <p className="text-sm text-tinta/70">Piu piu!</p>
          <h1 className="text-2xl font-semibold text-cotorra-700">Hola, {jo.nom}!</h1>
        </div>
      </header>

      <Targeta className="animate-apareix bg-gradient-to-br from-cotorra-100 to-groc-100">
        <p className="text-sm font-bold uppercase tracking-wide text-cotorra-800">Propera cotorrada</p>
        {!proper ? (
          <p className="mt-2">L&apos;any de cotorrades s&apos;ha acabat. Quin any! 🏆</p>
        ) : persones.length === 0 ? (
          <p className="mt-2">Falta el sorteig per saber qui organitza {deMes(proper.mes)}! 🎲</p>
        ) : (
          <Link href={`/pla/${proper.mes}`} className="mt-2 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatars persones={persones} className="size-11 text-lg" />
              <p className="text-sm">
                <span className="capitalize font-semibold">{MESOS[proper.mes - 1]}</span> · organitza{" "}
                {organitzadores(proper)}
              </p>
            </div>
            {proper.titol && proper.anunciat_at ? (
              <>
                <p className="font-display text-2xl font-semibold text-cotorra-800">{proper.titol}</p>
                {proper.inici && (
                  <>
                    <p>
                      {majuscula(formatData(new Date(proper.inici)))} · {formatHora(new Date(proper.inici))}
                    </p>
                    <CompteEnrere fins={proper.inici} />
                  </>
                )}
              </>
            ) : proper.pista ? (
              <p className="font-display text-2xl text-cotorra-800">🔮 {proper.pista}</p>
            ) : (
              <p className="text-tinta/70">Encara és un misteri… 🤫</p>
            )}
          </Link>
        )}
      </Targeta>

      {elMeu && (
        <Link href={`/pla/${elMeu.mes}`}>
          <Targeta className="flex items-center gap-3 bg-groc-100 ring-groc-400">
            <span className="text-3xl" aria-hidden>📝</span>
            <div>
              <p className="font-semibold">
                Et toca organitzar el pla {deMes(elMeu.mes)}{elMeu.tipus === "parella" ? " (en parella)" : ""}!
              </p>
              <p className="text-sm text-tinta/70">
                {elMeu.titol ? "Tens un esborrany. Recorda anunciar-lo 7 dies abans." : "Prepara'l i anuncia'l com a mínim 7 dies abans."}
              </p>
            </div>
          </Targeta>
        </Link>
      )}

      <Targeta>
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">🐷 Guardiola del bloc</h2>
          <span className="text-sm text-tinta/60 capitalize">
            {MESOS[(blocActual - 1) * 3].slice(0, 3)}–{MESOS[(blocActual - 1) * 3 + 2].slice(0, 3)}
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-black/5">
          <div
            className={`h-full rounded-full ${guardiola.restant < 0 ? "bg-coral-400" : "bg-cotorra-500"}`}
            style={{ width: `${Math.min(100, (guardiola.gastat / PRESSUPOST_PER_BLOC) * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-sm">
          Gastat <strong>{euros(guardiola.gastat)}</strong> de {euros(PRESSUPOST_PER_BLOC)} per persona · queden{" "}
          <strong>{euros(Math.max(0, guardiola.restant))}</strong>
        </p>
      </Targeta>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/calendari" className="rounded-3xl bg-white p-4 text-center font-semibold shadow-sm ring-1 ring-black/5">
          <span className="block text-3xl" aria-hidden>📅</span>Calendari
        </Link>
        <Link href="/normes" className="rounded-3xl bg-white p-4 text-center font-semibold shadow-sm ring-1 ring-black/5">
          <span className="block text-3xl" aria-hidden>📜</span>Normes
        </Link>
      </div>
    </div>
  );
}
