"use client";

import { useSyncExternalStore } from "react";

function subscriu(cb: () => void) {
  const t = setInterval(cb, 1000);
  return () => clearInterval(t);
}
const segonsAra = () => Math.floor(Date.now() / 1000);

/** Compte enrere fins a una data (dies, hores, minuts i segons). */
export function CompteEnrere({ fins }: { fins: string }) {
  const ara = useSyncExternalStore(subscriu, segonsAra, () => null);
  if (ara === null) return <div className="h-20" aria-hidden />;

  const queda = Math.floor(new Date(fins).getTime() / 1000) - ara;
  if (queda <= 0) {
    return <p className="font-display text-3xl font-semibold text-coral-600">És ara! 🎉</p>;
  }
  const parts = [
    { v: Math.floor(queda / 86400), t: "dies" },
    { v: Math.floor((queda % 86400) / 3600), t: "hores" },
    { v: Math.floor((queda % 3600) / 60), t: "min" },
    { v: queda % 60, t: "seg" },
  ];
  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label={`Falten ${parts[0].v} dies i ${parts[1].v} hores`}>
      {parts.map((p) => (
        <div key={p.t} className="rounded-2xl bg-white/80 py-2 text-center">
          <div className="font-display text-3xl font-semibold tabular-nums text-cotorra-700">{p.v}</div>
          <div className="text-xs font-bold uppercase text-tinta/60">{p.t}</div>
        </div>
      ))}
    </div>
  );
}
