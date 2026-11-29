"use client";

import { useState, useTransition } from "react";
import { regenerarToken } from "./actions";

export function BotoRegenerar() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pendent, start] = useTransition();
  return (
    <div className="text-center">
      <button
        type="button"
        disabled={pendent}
        className="text-sm text-tinta/60 underline"
        onClick={() => {
          if (!confirm("Crear un enllaç nou? L'antic deixarà de funcionar.")) return;
          start(async () => {
            const r = await regenerarToken();
            setMsg(r?.error ?? r?.ok ?? null);
          });
        }}
      >
        He compartit l&apos;enllaç per error: crea&apos;n un de nou
      </button>
      {msg && <p className="mt-1 text-sm">{msg}</p>}
    </div>
  );
}
