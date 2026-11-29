"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Mascota } from "@/components/Mascota";
import { Boto } from "@/components/ui/Boto";
import { Targeta } from "@/components/ui/Targeta";
import { Avis } from "@/components/ui/Camp";
import { Bell, Check, Download, MoreVertical, Share, SquarePlus } from "lucide-react";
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

  const titol = "text-[30px] leading-tight font-normal";
  const etiqueta = "text-xs font-semibold uppercase tracking-[0.12em] text-stone-500";

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col gap-8 pt-2">
      {/* Indicador de passos */}
      <ol className="flex gap-1.5" aria-label="Passos">
        {PASSOS.map((p, i) => (
          <li key={p} aria-current={i === pas ? "step" : undefined}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= pas ? "bg-cotorra-700" : "bg-stone-200"}`}>
            <span className="sr-only">{p}</span>
          </li>
        ))}
      </ol>

      <div key={pas} className="animate-apareix flex flex-1 flex-col gap-5">
        {pas === 0 && (
          <div className="flex flex-1 flex-col justify-center gap-4">
            <Mascota className="size-20" />
            <h1 className="text-[38px] leading-[1.05] font-normal">Benvinguda a sa gàbia, {nom}.</h1>
            <p className="text-lg leading-relaxed text-stone-600">
              Un pla cada mes, ses vuit juntes, durant tot es 2027. Abans de començar, deixam s&apos;app a punt en tres passos.
            </p>
          </div>
        )}

        {pas === 1 && (
          <>
            <div>
              <p className={etiqueta}>Pas 1 de 3</p>
              <h1 className={`mt-1.5 ${titol}`}>Instal·la s&apos;app a sa pantalla d&apos;inici</h1>
            </div>
            {instalada ? (
              <Targeta className="flex items-center gap-3">
                <Check className="size-5 text-cotorra-600" aria-hidden /> Ja tens s&apos;app instal·lada.
              </Targeta>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-200/60 p-1" role="tablist">
                  {(["ios", "android"] as const).map((p) => (
                    <button key={p} type="button" role="tab" aria-selected={plataforma === p} onClick={() => setTriada(p)}
                      className={`min-h-10 rounded-lg text-sm font-medium transition-colors ${plataforma === p ? "bg-white shadow-sm" : "text-stone-500"}`}>
                      {p === "ios" ? "iPhone" : "Android"}
                    </button>
                  ))}
                </div>
                {plataforma === "android" ? (
                  <Targeta className="flex flex-col gap-4">
                    {prompt ? (
                      <Boto type="button" onClick={async () => { await prompt.prompt(); setPrompt(null); }}>
                        <Download className="size-4" aria-hidden /> Instal·lar Cotorrades
                      </Boto>
                    ) : (
                      // Les opcions de menú van tal com les escriu Chrome/iOS en català estàndard.
                      <Passos passos={[
                        <>Obre aquesta pàgina amb <strong className="font-semibold">Chrome</strong>.</>,
                        <>Toca es menú <MoreVertical className="inline size-4 align-[-3px]" aria-label="tres punts" /> a dalt a sa dreta.</>,
                        <>Tria <strong className="font-semibold">Instal·la l&apos;aplicació</strong> o <strong className="font-semibold">Afegeix a la pantalla d&apos;inici</strong>.</>,
                        <>Obre Cotorrades des de sa nova icona.</>,
                      ]} />
                    )}
                  </Targeta>
                ) : (
                  <Targeta className="flex flex-col gap-4">
                    {safariRaw !== "1" && plat === "ios" && (
                      <Avis>A s&apos;iPhone només es pot instal·lar des de Safari. Copia s&apos;adreça i obre-la amb Safari.</Avis>
                    )}
                    <Passos passos={[
                      <>Toca <Share className="inline size-4 align-[-3px]" aria-label="Comparteix" /> <strong className="font-semibold">Comparteix</strong> a sa barra de Safari.</>,
                      <>Tria <strong className="font-semibold">Afegeix a la pantalla d&apos;inici</strong> <SquarePlus className="inline size-4 align-[-3px]" aria-hidden />.</>,
                      <>Toca <strong className="font-semibold">Afegeix</strong>.</>,
                      <>Obre Cotorrades des de sa nova icona i torna a entrar amb es correu i es codi (només aquest cop).</>,
                    ]} />
                  </Targeta>
                )}
              </>
            )}
          </>
        )}

        {pas === 2 && (
          <>
            <div>
              <p className={etiqueta}>Pas 2 de 3</p>
              <h1 className={`mt-1.5 ${titol}`}>Avisos</h1>
            </div>
            <Targeta className="flex flex-col gap-4 leading-relaxed text-stone-700">
              <Bell className="size-6 text-cotorra-700" strokeWidth={1.6} aria-hidden />
              <p>
                S&apos;app t&apos;avisarà quan algú publiqui una pista, quan s&apos;acosti una cotorrada i quan toqui votar.
              </p>
              <p>
                Es avisos arriben dins <strong className="font-semibold">gener</strong>: quan estiguin a punt, s&apos;app te&apos;ls
                demanarà i només hauràs d&apos;acceptar.
              </p>
              {plataforma === "ios" && (
                <p className="border-t border-stone-100 pt-4 text-sm text-stone-500">
                  A s&apos;iPhone només funcionen si s&apos;app està instal·lada a sa pantalla d&apos;inici i tens iOS 16.4 o posterior.
                </p>
              )}
            </Targeta>
          </>
        )}

        {pas === 3 && (
          <>
            <div>
              <p className={etiqueta}>Pas 3 de 3</p>
              <h1 className={`mt-1.5 ${titol}`}>Tots es plans an es teu calendari</h1>
              <p className="mt-2 text-stone-600">Subscriu-t&apos;hi un cop i cada pla nou, o canvi de data, hi apareixerà sol.</p>
            </div>
            <Targeta>{urlCalendari && <SubscripcioCalendari url={urlCalendari} />}</Targeta>
          </>
        )}

        {pas === 4 && (
          <div className="flex flex-1 flex-col justify-center gap-4">
            <Mascota className="size-20" />
            <h1 className="text-[38px] leading-[1.05] font-normal">Tot a punt.</h1>
            <p className="text-lg leading-relaxed text-stone-600">
              Si mai ho necessites, ho tens tot an es teu perfil. Que comenci sa temporada.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {pas < PASSOS.length - 1 ? (
          <Boto type="button" onClick={seguent}>{pas === 0 ? "Començam" : "Següent"}</Boto>
        ) : (
          <Boto type="button" onClick={async () => { await marcarOnboarding(); router.push("/"); }}>
            Entrar a s&apos;app
          </Boto>
        )}
        {pas > 0 && pas < PASSOS.length - 1 && (
          <button type="button" onClick={seguent} className="min-h-11 text-sm text-stone-500">Ara no</button>
        )}
      </div>
    </div>
  );
}

function Passos({ passos }: { passos: React.ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-3.5">
      {passos.map((p, i) => (
        <li key={i} className="flex gap-3 leading-relaxed text-stone-700">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600 tabular-nums">
            {i + 1}
          </span>
          <span>{p}</span>
        </li>
      ))}
    </ol>
  );
}
