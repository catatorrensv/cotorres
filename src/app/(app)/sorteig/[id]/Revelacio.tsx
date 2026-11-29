"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatars } from "@/components/Avatar";
import { Confeti } from "@/components/Confeti";
import { Mascota } from "@/components/Mascota";
import { Boto } from "@/components/ui/Boto";
import { MESOS } from "@/lib/regles/temps";
import { iNoms } from "@/lib/text";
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
    <div className="flex flex-col items-center gap-4 text-center">
      {fase === "fi" && <Confeti />}
      <Mascota className={`size-28 ${fase === "revelant" ? "animate-bot" : "animate-balanceig"}`} />
      <h1 className="text-3xl font-semibold text-cotorra-700">{titol}</h1>

      {fase === "intro" && (
        <div className="flex w-full flex-col gap-4 animate-apareix">
          <p className="text-lg">
            {tipus === "parelles"
              ? "Ha arribat l'hora de saber amb qui organitzaràs el pla de tardor…"
              : "Ha arribat el moment de saber quin mes organitzarà cadascuna…"}{" "}
            🥁
          </p>
          <Boto type="button" onClick={() => setFase("revelant")}>Revela-ho! 🎲</Boto>
          <button type="button" onClick={() => { setRevelades(entrades.length); setFase("fi"); }}
            className="text-sm text-tinta/60 underline">
            Mostra-ho tot directament
          </button>
        </div>
      )}

      {fase === "revelant" && actual && ruleta && (
        <div className="w-full rounded-3xl bg-groc-400 p-5 shadow-lg" aria-live="polite">
          <p className="font-display text-xl capitalize">{MESOS[actual.mes - 1]}</p>
          <p className="mt-2 h-10 font-display text-3xl font-semibold text-cotorra-800">{ruleta}</p>
        </div>
      )}

      <ol className="flex w-full flex-col gap-2">
        {entrades.slice(0, revelades).map((e) => (
          <li key={e.mes} className="animate-girar flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-black/5">
            <span className="w-24 font-display text-lg font-semibold capitalize text-cotorra-700">{MESOS[e.mes - 1]}</span>
            <Avatars persones={e.persones} className="size-10 text-base" />
            <span className="flex-1 font-semibold">{iNoms(e.persones.map((p) => p.nom)).replace(/^./, (c) => c.toUpperCase())}</span>
          </li>
        ))}
      </ol>

      {fase === "fi" && (
        <div className="flex w-full flex-col gap-2 animate-apareix">
          <p className="text-lg font-semibold">Piu piu! Que comenci la temporada de cotorrades! 🎉</p>
          <Boto type="button" onClick={acabar}>Al calendari!</Boto>
        </div>
      )}
    </div>
  );
}
