"use client";

import { useState } from "react";
import { enllacosSubscripcio } from "@/lib/ics";

/** Botons per subscriure's al calendari de l'any (Apple, Google o copiar). */
export function SubscripcioCalendari({ url }: { url: string }) {
  const e = enllacosSubscripcio(url);
  const [copiat, setCopiat] = useState(false);
  const boto = "flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-3 text-center font-bold ring-2 ring-cotorra-200 active:bg-cotorra-50";
  return (
    <div className="flex flex-col gap-2">
      <a href={e.webcal} className={boto}>🍎 Apple Calendar (iPhone)</a>
      <a href={e.google} target="_blank" rel="noopener noreferrer" className={boto}>📆 Google Calendar</a>
      <button
        type="button"
        className={boto}
        onClick={async () => {
          await navigator.clipboard.writeText(e.https);
          setCopiat(true);
          setTimeout(() => setCopiat(false), 2000);
        }}
      >
        {copiat ? "✅ Copiat!" : "🔗 Copiar l'enllaç"}
      </button>
      <p className="text-xs text-tinta/60">
        Els plans s&apos;hi afegeixen i s&apos;actualitzen sols. Apple ho refresca cada hora aprox.; Google pot trigar
        fins a un dia. Si amb Google no et funciona des del mòbil, fes-ho des de l&apos;ordinador: Google Calendar →
        «Altres calendaris» → «+» → «Des d&apos;un URL» i enganxa-hi l&apos;enllaç. És personal: no el comparteixis.
      </p>
    </div>
  );
}
