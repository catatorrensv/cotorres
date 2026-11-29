"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Mascota } from "@/components/Mascota";
import { Boto } from "@/components/ui/Boto";
import { Targeta } from "@/components/ui/Targeta";
import { SubscripcioCalendari } from "@/components/perfil/SubscripcioCalendari";
import { marcarOnboarding } from "../perfil/actions";

type Plataforma = "ios" | "android" | "altre";

/** Detecció al client (al servidor sempre retorna "altre"). */
function useDispositiu() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      const ua = navigator.userAgent;
      const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const plataforma: Plataforma = ios ? "ios" : /Android/.test(ua) ? "android" : "altre";
      const instal = window.matchMedia("(display-mode: standalone)").matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const safari = ios && !/CriOS|FxiOS|EdgiOS|GSA|Instagram|FBAN|FBAV|WhatsApp/.test(ua);
      return `${plataforma}|${instal ? 1 : 0}|${safari ? 1 : 0}`;
    },
    () => "altre|0|0",
  );
}

type BeforeInstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const PASSOS = ["Hola", "Instal·la", "Avisos", "Calendari", "Som-hi"];

export function Onboarding({ nom, urlCalendari }: { nom: string; urlCalendari: string | null }) {
  const router = useRouter();
  const [pas, setPas] = useState(0);
  const [plat, instalRaw, safariRaw] = useDispositiu().split("|");
  const [triada, setTriada] = useState<Plataforma | null>(null);
  const plataforma = triada ?? (plat as Plataforma);
  const instalada = instalRaw === "1";
  const [prompt, setPrompt] = useState<BeforeInstallPrompt | null>(null);

  useEffect(() => {
    const f = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", f);
    return () => window.removeEventListener("beforeinstallprompt", f);
  }, []);

  const seguent = () => setPas((p) => Math.min(p + 1, PASSOS.length - 1));

  return (
    <div className="flex flex-col gap-5">
      {/* Indicador de passos */}
      <ol className="flex justify-center gap-2" aria-label="Passos">
        {PASSOS.map((p, i) => (
          <li key={p} aria-current={i === pas ? "step" : undefined}
            className={`h-2 rounded-full transition-all ${i === pas ? "w-8 bg-cotorra-500" : i < pas ? "w-2 bg-cotorra-300" : "w-2 bg-black/10"}`}>
            <span className="sr-only">{p}</span>
          </li>
        ))}
      </ol>

      <div key={pas} className="animate-apareix flex flex-col gap-4">
        {pas === 0 && (
          <div className="flex flex-col items-center gap-3 text-center">
            <Mascota className="size-36" balanceja />
            <h1 className="text-3xl font-semibold text-cotorra-700">Benvinguda, {nom}!</h1>
            <p className="text-lg">Ja ets oficialment a la gàbia de les cotorres 🎉</p>
            <p className="text-tinta/70">
              Et preparem l&apos;app en 3 passets perquè no et perdis cap cotorrada: instal·lar-la, avisos i calendari.
            </p>
          </div>
        )}

        {pas === 1 && (
          <>
            <h1 className="text-center text-3xl font-semibold text-cotorra-700">📲 Posa&apos;m a la pantalla d&apos;inici</h1>
            {instalada ? (
              <Targeta className="text-center">✅ Ja tens l&apos;app instal·lada. Molt bé!</Targeta>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-black/5 p-1" role="tablist">
                  {(["ios", "android"] as const).map((p) => (
                    <button key={p} type="button" role="tab" aria-selected={plataforma === p} onClick={() => setTriada(p)}
                      className={`min-h-11 rounded-xl font-bold ${plataforma === p ? "bg-white shadow" : "text-tinta/60"}`}>
                      {p === "ios" ? "🍎 iPhone" : "🤖 Android"}
                    </button>
                  ))}
                </div>
                {plataforma === "android" ? (
                  <Targeta className="flex flex-col gap-3">
                    {prompt ? (
                      <Boto type="button" onClick={async () => { await prompt.prompt(); setPrompt(null); }}>
                        Instal·lar Cotorrades
                      </Boto>
                    ) : (
                      <ol className="flex list-decimal flex-col gap-2 pl-5">
                        <li>Obre aquesta pàgina amb <strong>Chrome</strong>.</li>
                        <li>Toca el menú <strong>⋮</strong> (a dalt a la dreta).</li>
                        <li>Tria <strong>«Instal·la l&apos;aplicació»</strong> o <strong>«Afegeix a la pantalla d&apos;inici»</strong>.</li>
                      </ol>
                    )}
                    <p className="text-sm text-tinta/70">Després obre-la des de la icona de la cotorra 🦜.</p>
                  </Targeta>
                ) : (
                  <Targeta className="flex flex-col gap-3">
                    {safariRaw !== "1" && plat === "ios" && (
                      <p className="rounded-xl bg-coral-100 px-3 py-2 text-sm">
                        ⚠️ A l&apos;iPhone només es pot instal·lar des de <strong>Safari</strong>. Copia l&apos;adreça i obre-la amb Safari.
                      </p>
                    )}
                    <ol className="flex list-decimal flex-col gap-2 pl-5">
                      <li>Toca el botó <strong>Comparteix</strong> <span aria-hidden>(el quadrat amb una fletxa ⬆️)</span> a la barra de Safari.</li>
                      <li>Baixa i tria <strong>«Afegeix a la pantalla d&apos;inici»</strong>.</li>
                      <li>Toca <strong>«Afegeix»</strong>.</li>
                      <li>Obre l&apos;app des de la icona de la cotorra 🦜 i torna a entrar amb el teu correu i el codi (només aquest cop).</li>
                    </ol>
                  </Targeta>
                )}
              </>
            )}
          </>
        )}

        {pas === 2 && (
          <>
            <h1 className="text-center text-3xl font-semibold text-cotorra-700">🔔 Piu piu!</h1>
            <Targeta className="flex flex-col gap-2">
              <p>
                L&apos;app t&apos;avisarà quan algú publiqui una pista, quan s&apos;acosti una cotorrada i quan toqui votar.
              </p>
              <p>
                Les notificacions arriben al <strong>gener</strong>: quan estiguin a punt, l&apos;app te les demanarà i
                només hauràs de dir que sí.
              </p>
              {plataforma === "ios" && (
                <p className="rounded-xl bg-groc-100 px-3 py-2 text-sm">
                  A l&apos;iPhone només funcionen si l&apos;app està <strong>instal·lada a la pantalla d&apos;inici</strong> (pas anterior)
                  i tens iOS 16.4 o més nou.
                </p>
              )}
            </Targeta>
          </>
        )}

        {pas === 3 && (
          <>
            <h1 className="text-center text-3xl font-semibold text-cotorra-700">📅 Tots els plans al teu calendari</h1>
            <Targeta className="flex flex-col gap-3">
              <p>Subscriu-t&apos;hi un cop i cada pla nou (o canvi de data) hi apareixerà sol.</p>
              {urlCalendari && <SubscripcioCalendari url={urlCalendari} />}
            </Targeta>
          </>
        )}

        {pas === 4 && (
          <div className="flex flex-col items-center gap-3 text-center">
            <Mascota className="size-36" balanceja />
            <h1 className="text-3xl font-semibold text-cotorra-700">A punt!</h1>
            <p>Si mai ho necessites, tot això ho trobaràs al teu perfil.</p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {pas < PASSOS.length - 1 ? (
          <Boto type="button" onClick={seguent}>{pas === 0 ? "Comencem!" : "Següent"}</Boto>
        ) : (
          <Boto type="button" onClick={async () => { await marcarOnboarding(); router.push("/"); }}>
            Som-hi! 🦜
          </Boto>
        )}
        {pas > 0 && pas < PASSOS.length - 1 && (
          <button type="button" onClick={seguent} className="min-h-11 text-sm text-tinta/60 underline">Ara no</button>
        )}
      </div>
    </div>
  );
}
