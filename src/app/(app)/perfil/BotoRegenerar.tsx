"use client";

import { useState, useTransition } from "react";
import { DialegConfirmacio } from "@/components/ui/Dialeg";
import { regenerarToken } from "./actions";

export function BotoRegenerar() {
  const [msg, setMsg] = useState<string | null>(null);
  const [obert, setObert] = useState(false);
  const [pendent, start] = useTransition();
  return (
    <div className="text-center">
      <button
        type="button"
        disabled={pendent}
        className="min-h-11 text-[13px] text-stone-500 underline underline-offset-4"
        onClick={() => setObert(true)}
      >
        He compartit s&apos;enllaç per error: crea&apos;n un de nou
      </button>
      {msg && <p className="mt-1 text-sm">{msg}</p>}
      <DialegConfirmacio
        obert={obert}
        confirmacio={{
          titol: "Crear un enllaç nou?",
          text: "S'antic deixarà de funcionar i t'hauràs de tornar a subscriure al calendari amb es nou.",
          boto: "Crear un enllaç nou",
        }}
        onTancar={() => setObert(false)}
        onConfirmar={() =>
          start(async () => {
            const r = await regenerarToken();
            setMsg(r?.error ?? r?.ok ?? null);
          })
        }
      />
    </div>
  );
}
