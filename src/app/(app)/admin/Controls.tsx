"use client";

import { useActionState, useState, useTransition } from "react";
import { Boto, classesBoto } from "@/components/ui/Boto";
import { Camp, Missatge } from "@/components/ui/Camp";
import { DialegConfirmacio, type Confirmacio } from "@/components/ui/Dialeg";
import { canviarCodi, type Resultat } from "./actions";

/** Botó que demana confirmació i executa una acció d'admin. */
export function BotoAccio({
  text,
  confirmacio,
  accio,
  variant = "secundari",
  petit = false,
}: {
  text: string;
  confirmacio: Confirmacio;
  accio: () => Promise<Resultat>;
  variant?: "principal" | "secundari" | "perill";
  /** Botó compacte (per a llistes). */
  petit?: boolean;
}) {
  const [r, setR] = useState<Resultat>(null);
  const [obert, setObert] = useState(false);
  const [pendent, start] = useTransition();
  return (
    <div className={`flex flex-col gap-2 ${petit ? "shrink-0" : ""}`}>
      <Boto
        type="button"
        variant={variant}
        className={petit ? "min-h-9 w-auto px-3 text-[13px]" : ""}
        disabled={pendent}
        onClick={() => setObert(true)}
      >
        {pendent ? "Un moment…" : text}
      </Boto>
      <Missatge r={r} />
      <DialegConfirmacio
        obert={obert}
        confirmacio={confirmacio}
        onTancar={() => setObert(false)}
        onConfirmar={() => start(async () => setR(await accio()))}
      />
    </div>
  );
}

export function EnllacInvitacio({ url }: { url: string }) {
  const [copiat, setCopiat] = useState(false);
  const [r, accio, pendent] = useActionState(canviarCodi, null);
  const text = `🦜 Piu piu! Entra a Cotorrades, sa nostra app per a 2027: ${url}`; // (al WhatsApp sí que hi va la cotorra)
  return (
    <div className="flex flex-col gap-3">
      <p className="break-all rounded-lg bg-stone-100 px-3 py-2.5 font-mono text-[13px] text-stone-700">{url}</p>
      <div className="grid grid-cols-2 gap-2">
        <Boto type="button" variant="secundari" onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopiat(true);
          setTimeout(() => setCopiat(false), 2000);
        }}>
          {copiat ? "Copiat" : "Copiar"}
        </Boto>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
          className={classesBoto("principal")}>
          Enviar per WhatsApp
        </a>
      </div>
      <form action={accio} className="flex flex-col gap-2">
        <Camp etiqueta="Canviar es codi" name="codi" minLength={6} required placeholder="codi-nou-secret"
          ajuda="Fes-ho si s'enllaç ha arribat a qui no toca. Qui ja és dins no es veu afectada." />
        <Missatge r={r} />
        <Boto type="submit" variant="secundari" disabled={pendent}>Canviar es codi</Boto>
      </form>
    </div>
  );
}
