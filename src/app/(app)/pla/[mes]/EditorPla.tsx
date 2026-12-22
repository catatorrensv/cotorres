"use client";

import { useActionState, useRef, useState } from "react";
import { Boto } from "@/components/ui/Boto";
import { Avis, Camp, CampText, Missatge } from "@/components/ui/Camp";
import { Targeta } from "@/components/ui/Targeta";
import { DialegConfirmacio } from "@/components/ui/Dialeg";
import { errorAnunci, errorDataDinsMes, errorMoure } from "@/lib/regles/normes";
import { dateAMadrid, madridADate } from "@/lib/regles/temps";
import { euros } from "@/lib/text";
import type { PlaVista } from "@/lib/tipus";
import { anunciarPla, desarPla, desarResultat, publicarPista } from "./actions";

type Props = {
  pla: PlaVista;
  /** Euros que queden al bloc sense comptar aquest pla. */
  restantBloc: number;
  esAdmin: boolean;
};

/** Editor del pla per a l'organitzadora (o l'admin). */
export function EditorPla({ pla, restantBloc, esAdmin }: Props) {
  const [rPla, accioPla, desant] = useActionState(desarPla, null);
  const [rPista, accioPista, publicant] = useActionState(publicarPista, null);
  const [rAnunci, accioAnunci, anunciant] = useActionState(anunciarPla, null);
  const [rResultat, accioResultat, desantResultat] = useActionState(desarResultat, null);

  const [inici, setInici] = useState(pla.inici ? dateAMadrid(new Date(pla.inici)) : "");
  const [cost, setCost] = useState(pla.cost_previst != null ? String(Number(pla.cost_previst)) : "");
  const [ara] = useState(() => Date.now());
  const [confirmarAnunci, setConfirmarAnunci] = useState(false);
  const formAnunci = useRef<HTMLFormElement>(null);

  const anunciat = !!pla.anunciat_at;
  const dataInici = inici ? madridADate(inici) : null;
  const avisData =
    dataInici && !esAdmin
      ? anunciat && pla.inici_anunciat
        ? errorMoure(dataInici, new Date(pla.inici_anunciat), new Date(ara))
        : errorDataDinsMes(dataInici, pla.year, pla.mes)
      : null;
  const costNum = Number(cost.replace(",", "."));
  const avisCost = cost && costNum > restantBloc
    ? `Aquest pla (${euros(costNum)}) supera allò que queda al bloc (${euros(Math.max(0, restantBloc))} per persona).`
    : null;
  const avisAnunci = pla.inici && !esAdmin ? errorAnunci(new Date(pla.inici), new Date(ara)) : null;

  // Límits del selector de data: dins del mes, o ±7 dies si ja està anunciat.
  const z = (n: number) => String(n).padStart(2, "0");
  const ultimDia = new Date(pla.year, pla.mes, 0).getDate();
  let min = `${pla.year}-${z(pla.mes)}-01T00:00`;
  let max = `${pla.year}-${z(pla.mes)}-${ultimDia}T23:59`;
  if (anunciat && pla.inici_anunciat) {
    const a = new Date(pla.inici_anunciat).getTime();
    min = dateAMadrid(new Date(Math.max(a - 7 * 864e5, ara))).slice(0, 10) + "T00:00";
    max = dateAMadrid(new Date(a + 7 * 864e5)).slice(0, 10) + "T23:59";
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Fora de la targeta d'anunci: quan s'anuncia, aquella targeta desapareix. */}
      {rAnunci?.ok && <Missatge r={rAnunci} />}
      {!anunciat && (
        <Targeta>
          <h2 className="text-xl font-normal">Pista misteriosa</h2>
          <p className="mt-1 text-sm text-stone-500">Opcional. Ses altres la veuran abans que anunciïs es pla.</p>
          <form key={`pista-${pla.updated_at}`} action={accioPista} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="slot" value={pla.slot_id} />
            <Camp etiqueta="Pista" name="pista" defaultValue={pla.pista ?? ""} maxLength={500} placeholder="Porta roba que es pugui embrutar…" />
            <Missatge r={rPista} />
            <Boto type="submit" variant="secundari" disabled={publicant}>
              {pla.pista ? "Actualitzar sa pista" : "Publicar sa pista"}
            </Boto>
          </form>
        </Targeta>
      )}

      <Targeta>
        <h2 className="text-xl font-normal">{anunciat ? "Editar es pla" : "Es teu pla"}</h2>
        {!anunciat && (
          <p className="mt-1 text-sm text-stone-500">Només tu el veus fins que l&apos;anunciïs.</p>
        )}
        {/* key: es torna a muntar amb les dades noves després de desar (React 19 reinicia els formularis) */}
        <form key={`pla-${pla.updated_at}`} action={accioPla} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="slot" value={pla.slot_id} />
          <Camp etiqueta="Títol" name="titol" defaultValue={pla.titol ?? ""} maxLength={120} required placeholder="Tast de vins" />
          <CampText etiqueta="Descripció" name="descripcio" defaultValue={pla.descripcio ?? ""} maxLength={4000}
            placeholder="Què farem, què cal portar, i on anirem després a fer sa xerradeta…" />
          <Camp etiqueta="Dia i hora d'inici" name="inici" type="datetime-local" value={inici}
            onChange={(e) => setInici(e.target.value)} min={esAdmin ? undefined : min} max={esAdmin ? undefined : max}
            ajuda={anunciat ? "Un cop anunciat, només es pot moure 7 dies amunt o avall." : "Qualsevol dia des teu mes."} />
          {avisData && <Avis>{avisData}</Avis>}
          <Camp etiqueta="Hora aproximada de final" name="final_aprox" type="datetime-local"
            defaultValue={pla.final_aprox ? dateAMadrid(new Date(pla.final_aprox)) : ""}
            ajuda="Recorda: s'ha de poder allargar per passar una estona juntes." />
          <Camp etiqueta="Lloc" name="lloc_nom" defaultValue={pla.lloc_nom ?? ""} maxLength={200} placeholder="Celler Can Xim, Binissalem" />
          <Camp etiqueta="Enllaç de mapes (opcional)" name="lloc_url" type="url" inputMode="url"
            defaultValue={pla.lloc_url ?? ""} placeholder="https://maps.app.goo.gl/…" />
          <Camp etiqueta="Cost previst per persona (€)" name="cost_previst" inputMode="decimal" value={cost}
            onChange={(e) => setCost(e.target.value)} placeholder="30"
            ajuda={`Queden ${euros(Math.max(0, restantBloc))} per persona en aquest bloc.`} />
          {avisCost && <Avis>{avisCost}</Avis>}

          <Camp etiqueta="Data límit per confirmar assistència (opcional)" name="limit_confirmacio" type="datetime-local"
            defaultValue={pla.limit_confirmacio ? dateAMadrid(new Date(pla.limit_confirmacio)) : ""}
            max={inici || undefined}
            ajuda="Fins quan poden dir si hi van. Ha de ser abans des pla." />

          <fieldset className="mt-2 flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 p-4">
            <legend className="px-1 text-sm font-medium text-stone-700">Pla extra (opcional)</legend>
            <p className="-mt-1 text-[13px] leading-snug text-stone-500">
              Per allargar sa vetlada: un sopar, una copa… Va <strong className="font-semibold">fora de pressupost</strong> i
              cadascuna tria si s&apos;hi queda.
            </p>
            <Camp etiqueta="Què farem" name="extra_titol" defaultValue={pla.extra_titol ?? ""} maxLength={120}
              placeholder="Sopar a sa pizzeria des poble" />
            <CampText etiqueta="Detalls" name="extra_descripcio" rows={2} defaultValue={pla.extra_descripcio ?? ""}
              maxLength={2000} placeholder="Qui vulgui, ens quedam a sopar." />
            <Camp etiqueta="Cost aproximat per persona (€)" name="extra_cost" inputMode="decimal"
              defaultValue={pla.extra_cost != null ? Number(pla.extra_cost) : ""} placeholder="20" />
          </fieldset>

          <Missatge r={rPla} />
          <Boto type="submit" disabled={desant}>{desant ? "Desant…" : "Desar"}</Boto>
        </form>
      </Targeta>

      {!anunciat && pla.plan_id && (
        <Targeta className="border-cotorra-200 bg-cotorra-50">
          <h2 className="text-xl font-normal">Anunciar es pla</h2>
          <p className="mt-1 text-sm text-stone-600">
            Quan l&apos;anunciïs, totes el veuran i sa data quedarà fixada (només es podrà moure ±7 dies).
            Cal fer-ho com a mínim 7 dies abans.
          </p>
          <form ref={formAnunci} action={accioAnunci} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="slot" value={pla.slot_id} />
            {!pla.titol || !pla.inici ? <Avis>Primer desa es pla amb un títol i una data.</Avis> : avisAnunci && <Avis>{avisAnunci}</Avis>}
            {rAnunci?.error && <Missatge r={rAnunci} />}
            <Boto type="button" onClick={() => setConfirmarAnunci(true)} disabled={anunciant || !pla.titol || !pla.inici}>
              {anunciant ? "Anunciant…" : "Anunciar es pla"}
            </Boto>
          </form>
          <DialegConfirmacio
            obert={confirmarAnunci}
            confirmacio={{
              titol: "Anunciar es pla?",
              text: "Totes el veuran i sa data quedarà fixada: només es podrà moure 7 dies endavant o enrere.",
              boto: "Anunciar es pla",
            }}
            onTancar={() => setConfirmarAnunci(false)}
            onConfirmar={() => formAnunci.current?.requestSubmit()}
          />
        </Targeta>
      )}

      {pla.estat === "fet" && (
        <Targeta>
          <h2 className="text-xl font-normal">Després des pla</h2>
          <form key={`res-${pla.updated_at}`} action={accioResultat} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="slot" value={pla.slot_id} />
            <Camp etiqueta="Cost real per persona (€)" name="cost_real" inputMode="decimal" defaultValue={pla.cost_real != null ? Number(pla.cost_real) : ""} />
            <Camp etiqueta="Hores totals juntes" name="hores_juntes" inputMode="decimal" defaultValue={pla.hores_juntes != null ? Number(pla.hores_juntes) : ""}
              ajuda="Des que vau quedar fins que sa darrera va partir." />
            <Missatge r={rResultat} />
            <Boto type="submit" variant="secundari" disabled={desantResultat}>Desar</Boto>
          </form>
        </Targeta>
      )}
    </div>
  );
}
