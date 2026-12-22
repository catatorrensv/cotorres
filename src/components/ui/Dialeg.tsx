"use client";

import { useEffect, useRef } from "react";
import { Boto } from "@/components/ui/Boto";

export type Confirmacio = {
  titol: string;
  text?: string;
  /** Text del botó que confirma (p. ex. "Llançar"). */
  boto: string;
  /** Acció destructiva o irreversible: botó en color d'avís. */
  perill?: boolean;
};

/**
 * Diàleg de confirmació dins l'app (substitueix el confirm() del navegador).
 * Fa servir <dialog> natiu: focus atrapat, tecla Esc i fons enfosquit.
 * Al mòbil surt des de baix (com un "sheet"); en pantalles grans, centrat.
 */
export function DialegConfirmacio({
  obert,
  confirmacio,
  onConfirmar,
  onTancar,
}: {
  obert: boolean;
  confirmacio: Confirmacio;
  onConfirmar: () => void;
  onTancar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (obert && !d.open) d.showModal();
    if (!obert && d.open) d.close();
  }, [obert]);

  return (
    <dialog
      ref={ref}
      onClose={onTancar}
      onClick={(e) => {
        // Tocar el fons tanca el diàleg.
        if (e.target === e.currentTarget) onTancar();
      }}
      aria-labelledby="dialeg-titol"
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-tinta/40 backdrop:backdrop-blur-[2px] open:animate-apareix sm:m-auto sm:max-w-sm"
    >
      <div
        className="rounded-t-3xl bg-white px-6 pt-6 sm:rounded-3xl sm:pb-6"
        style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
      >
        <div aria-hidden className="mx-auto -mt-2 mb-5 h-1 w-10 rounded-full bg-stone-200 sm:hidden" />
        <h2 id="dialeg-titol" className="text-[22px] leading-snug font-normal text-tinta">
          {confirmacio.titol}
        </h2>
        {confirmacio.text && <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{confirmacio.text}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <Boto
            type="button"
            variant={confirmacio.perill ? "alerta" : "principal"}
            onClick={() => {
              onTancar();
              onConfirmar();
            }}
          >
            {confirmacio.boto}
          </Boto>
          <Boto type="button" variant="neutre" onClick={onTancar} autoFocus>
            Cancel·lar
          </Boto>
        </div>
      </div>
    </dialog>
  );
}
