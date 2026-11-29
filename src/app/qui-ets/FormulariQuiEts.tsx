"use client";

import { useActionState } from "react";
import { Boto } from "@/components/ui/Boto";
import { agafarPerfil } from "./actions";

type Lliure = { id: string; nom_complet: string };

export function FormulariQuiEts({ lliures }: { lliures: Lliure[] }) {
  const [error, accio, pendent] = useActionState(agafarPerfil, null);
  return (
    <form action={accio} className="flex flex-col gap-3">
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Tria el teu nom</legend>
        {lliures.map((p) => (
          <label
            key={p.id}
            className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl bg-white px-3 text-center font-semibold ring-2 ring-cotorra-100 has-checked:bg-cotorra-500 has-checked:text-white has-checked:ring-cotorra-600"
          >
            <input type="radio" name="profile_id" value={p.id} className="sr-only" required />
            {p.nom_complet}
          </label>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-coral-600">{error}</p>}
      <Boto type="submit" disabled={pendent} className="mt-2">Sóc jo!</Boto>
    </form>
  );
}
