"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatars } from "@/components/Avatar";
import { Confeti } from "@/components/Confeti";
import { Mascota } from "@/components/Mascota";
import { Boto } from "@/components/ui/Boto";
import { MESOS } from "@/lib/regles/temps";
import { iNoms, majuscula } from "@/lib/text";
import { marcarVist } from "./actions";

type Persona = { nom: string; avatar_path: string | null; ordre: number };
export type Entrada = { mes: number; persones: Persona[] };

const DURADA_RULETA = 1800;
const PAUSA = 700;

/**
 * Animació de revelació d'un sorteig: per a cada mes, una "ruleta" de noms
 * gira i s'atura a la guanyadora, i la carta es gira. Al final, confeti.
 */
export function Revelacio({
  drawId,
  tipus,
  entrades,
  totsElsNoms,
}: {
  drawId: string;
  tipus: "ordre_individual" | "parelles";
  entrades: Entrada[];
  totsElsNoms: string[];
}) {
  const router = useRouter();
  const [fase, setFase] = useState<"intro" | "revelant" | "fi">("intro");
  const [revelades, setRevelades] = useState(0);
  const [ruleta, setRuleta] = useState("");
  useEffect(() => {
    if (fase !== "revelant") return;
    if (revelades >= entrades.length) {
      const t = window.setTimeout(() => setFase("fi"), PAUSA);
      return () => clearTimeout(t);
    }
    let gir = 0;
    let i = 0;
    // Petita pausa entre mes i mes perquè es vegi la carta girant.
    const inici = window.setTimeout(() => {
      gir = window.setInterval(() => setRuleta(totsElsNoms[i++ % totsElsNoms.length]), 80);
    }, revelades ? PAUSA : 0);
    const fi = window.setTimeout(() => {
      clearInterval(gir);
      setRuleta("");
      setRevelades((n) => n + 1);
    }, DURADA_RULETA + (revelades ? PAUSA : 0));
    return () => {
      clearTimeout(inici);
      clearTimeout(fi);
      clearInterval(gir);
    };
  }, [fase, revelades, entrades.length, totsElsNoms]);

  const actual = entrades[revelades];
  const titol = tipus === "parelles" ? "Sorteig de parelles" : "Sorteig dels mesos";

  async function acabar() {
    await marcarVist(drawId);
    router.push("/calendari");
  }

  return (
    <div className="relative -mx-4 -mt-4 -mb-28 flex min-h-dvh flex-col overflow-hidden bg-cotorra-950 px-6 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] text-white">
      {fase === "fi" && <Confeti />}
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-cotorra-500/20 blur-3xl" />

      <div className="relative flex flex-col items-center text-center">
        <Mascota className={`size-16 ${fase === "revelant" ? "animate-bot" : ""}`} />
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-groc-300">
          {tipus === "parelles" ? "Setembre – desembre" : "Gener – agost"}
        </p>
        <h1 className="mt-2 text-[36px] leading-tight font-normal">{titol}</h1>
      </div>

      {fase === "intro" && (
        <div className="relative mt-auto flex flex-col gap-3 animate-apareix">
          <p className="mb-6 text-center font-display text-xl leading-relaxed text-white/80 italic">
            {tipus === "parelles"
              ? "Ha arribat l'hora de saber amb qui organitzaràs el pla de tardor."
              : "Ha arribat el moment de saber quin mes organitzarà cadascuna."}
          </p>
          <Boto type="button" variant="clar" onClick={() => setFase("revelant")}>
            Revelar
          </Boto>
          <button type="button" onClick={() => { setRevelades(entrades.length); setFase("fi"); }}
            className="min-h-11 text-sm text-white/60">
            Mostrar-ho tot directament
          </button>
        </div>
      )}

      {fase === "revelant" && actual && ruleta && (
        <div className="relative mt-8 border-y border-white/15 py-6 text-center" aria-live="polite">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/50">{MESOS[actual.mes - 1]}</p>
          <p className="mt-2 h-11 font-display text-[38px] leading-none font-light text-groc-300">{ruleta}</p>
        </div>
      )}

      <ol className="relative mt-6 flex flex-col divide-y divide-white/10">
        {entrades.slice(0, revelades).map((e) => (
          <li key={e.mes} className="animate-girar flex items-center gap-4 py-3">
            <span className="w-24 font-display text-lg">{majuscula(MESOS[e.mes - 1])}</span>
            <Avatars persones={e.persones} className="size-8 text-[13px]" anell="ring-cotorra-950" />
            <span className="flex-1 text-[15px] text-white/90">{majuscula(iNoms(e.persones.map((p) => p.nom)))}</span>
          </li>
        ))}
      </ol>

      {fase === "fi" && (
        <div className="relative mt-auto flex flex-col gap-4 pt-8 animate-apareix">
          <p className="text-center font-display text-2xl">Que comenci la temporada.</p>
          <Boto type="button" variant="clar" onClick={acabar}>
            Veure el calendari
          </Boto>
        </div>
      )}
    </div>
  );
}
