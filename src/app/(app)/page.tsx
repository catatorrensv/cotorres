import { Mascota } from "@/components/Mascota";
import { Targeta } from "@/components/ui/Targeta";
import { getCotorra } from "@/lib/sessio";
import { deMes, formatData, formatHora } from "@/lib/regles/temps";
import { ambArticle } from "@/lib/text";
import type { Perfil, PlaVista } from "@/lib/tipus";

/** Pantalla d'inici (versió inicial: es completarà a la Fase 1). */
export default async function IniciPage() {
  const { supabase, perfil } = await getCotorra();

  const [{ data: plans }, { data: perfils }] = await Promise.all([
    supabase.from("v_plans").select("*").order("mes").overrideTypes<PlaVista[], { merge: false }>(),
    supabase.from("profiles").select("id, nom").overrideTypes<Pick<Perfil, "id" | "nom">[], { merge: false }>(),
  ]);
  const noms = new Map((perfils ?? []).map((p) => [p.id, p.nom]));
  const proper = (plans ?? []).find((p) => p.estat !== "fet");

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3">
        <Mascota className="size-14" />
        <div>
          <p className="text-sm text-tinta/70">Piu piu!</p>
          <h1 className="text-2xl font-semibold text-cotorra-700">Hola, {perfil.nom}!</h1>
        </div>
      </header>

      <Targeta className="animate-apareix">
        <h2 className="text-lg font-semibold">Propera cotorrada</h2>
        {!proper ? (
          <p className="mt-2 text-tinta/70">Encara no hi ha res a l&apos;horitzó.</p>
        ) : proper.organitzadores.length === 0 ? (
          <p className="mt-2 text-tinta/70">
            El mes {deMes(proper.mes)} encara no té organitzadora: falta el sorteig! 🎲
          </p>
        ) : (
          <div className="mt-2 flex flex-col gap-1">
            <p className="text-sm text-tinta/70">
              Mes {deMes(proper.mes)} · organitza {proper.organitzadores.map((id) => ambArticle(noms.get(id) ?? "?")).join(" i ")}
            </p>
            {proper.titol ? (
              <>
                <p className="font-display text-xl text-cotorra-700">{proper.titol}</p>
                {proper.inici && (
                  <p>
                    {formatData(new Date(proper.inici))} a les {formatHora(new Date(proper.inici))}
                  </p>
                )}
              </>
            ) : proper.pista ? (
              <p className="font-display text-xl text-cotorra-700">🔮 {proper.pista}</p>
            ) : (
              <p className="text-tinta/70">Encara és un misteri… 🤫</p>
            )}
          </div>
        )}
      </Targeta>
    </div>
  );
}
