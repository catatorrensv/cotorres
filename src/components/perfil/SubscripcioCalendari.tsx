"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { classesBoto } from "@/components/ui/Boto";
import { enllacosSubscripcio } from "@/lib/ics";

/** Botons per subscriure's al calendari de l'any (Apple, Google o copiar). */
export function SubscripcioCalendari({ url }: { url: string }) {
  const e = enllacosSubscripcio(url);
  const [copiat, setCopiat] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <a href={e.webcal} className={classesBoto("principal")}>Afegir a Apple Calendar</a>
      <a href={e.google} target="_blank" rel="noopener noreferrer" className={classesBoto("secundari")}>
        Afegir a Google Calendar
      </a>
      <button
        type="button"
        className={classesBoto("subtil")}
        onClick={async () => {
          await navigator.clipboard.writeText(e.https);
          setCopiat(true);
          setTimeout(() => setCopiat(false), 2000);
        }}
      >
        {copiat ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        {copiat ? "Copiat" : "Copiar l'enllaç"}
      </button>
      <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
        Els plans s&apos;hi afegeixen i s&apos;actualitzen sols. Apple ho refresca cada hora aproximadament; Google pot
        trigar fins a un dia. Si amb Google no funciona des del mòbil, fes-ho des de l&apos;ordinador: Google Calendar →
        «Altres calendaris» → «+» → «Des d&apos;un URL». L&apos;enllaç és personal: no el comparteixis.
      </p>
    </div>
  );
}
