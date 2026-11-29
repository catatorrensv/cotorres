"use client";

import { useSyncExternalStore } from "react";

function subscriu(cb: () => void) {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
}
const segonsAra = () => Math.floor(Date.now() / 1000);

/** Compte enrere tipogràfic (xifres en serif, separadors fins). */
export function CompteEnrere({ fins, clar = false }: { fins: string; clar?: boolean }) {
  const ara = useSyncExternalStore(subscriu, segonsAra, () => null);
  if (ara === null) return <div className="h-16" aria-hidden />;

  const queda = Math.floor(new Date(fins).getTime() / 1000) - ara;
  if (queda <= 0) {
    return <p className="font-display text-3xl">És ara.</p>;
  }
  const parts = [
    { v: Math.floor(queda / 86400), t: "dies" },
    { v: Math.floor((queda % 86400) / 3600), t: "hores" },
    { v: Math.floor((queda % 3600) / 60), t: "minuts" },
    { v: queda % 60, t: "segons" },
  ];
  return (
    <div
      className={`grid grid-cols-4 divide-x ${clar ? "divide-white/15" : "divide-stone-200"}`}
      role="timer"
      aria-label={`Falten ${parts[0].v} dies i ${parts[1].v} hores`}
    >
      {parts.map((p) => (
        <div key={p.t} className="px-1 text-center first:pl-0 last:pr-0">
          <div className="font-display text-[34px] leading-none font-light tabular-nums">{String(p.v).padStart(2, "0")}</div>
          <div className={`mt-1.5 text-[11px] uppercase tracking-[0.12em] ${clar ? "text-white/60" : "text-stone-500"}`}>{p.t}</div>
        </div>
      ))}
    </div>
  );
}
