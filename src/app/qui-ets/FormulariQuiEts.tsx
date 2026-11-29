"use client";

import { useActionState } from "react";
import { Boto } from "@/components/ui/Boto";
import { Missatge } from "@/components/ui/Camp";
import { agafarPerfil } from "./actions";

type Lliure = { id: string; nom_complet: string };

export function FormulariQuiEts({ lliures }: { lliures: Lliure[] }) {
  const [error, accio, pendent] = useActionState(agafarPerfil, null);
  return (
    <form action={accio} className="flex flex-col gap-3">
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Tria es teu nom</legend>
        {lliures.map((p) => (
          <label
            key={p.id}
            className="flex min-h-14 cursor-pointer items-center justify-center rounded-xl border border-stone-200 bg-white px-3 text-center text-[15px] font-medium transition-colors hover:bg-stone-50 has-checked:border-cotorra-800 has-checked:bg-cotorra-800 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-cotorra-600"
          >
            <input type="radio" name="profile_id" value={p.id} className="sr-only" required />
            {p.nom_complet}
          </label>
        ))}
      </fieldset>
      <Missatge r={error ? { error } : null} />
      <Boto type="submit" disabled={pendent} className="mt-2">Continuar</Boto>
    </form>
  );
}
