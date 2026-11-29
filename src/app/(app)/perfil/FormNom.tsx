"use client";

import { useActionState } from "react";
import { Boto } from "@/components/ui/Boto";
import { Camp, Missatge } from "@/components/ui/Camp";
import { canviarNom } from "./actions";

export function FormNom({ nom }: { nom: string }) {
  const [r, accio, pendent] = useActionState(canviarNom, null);
  return (
    <form action={accio} className="flex flex-col gap-3">
      <Camp etiqueta="Com et diuen a sa gàbia?" name="nom" defaultValue={nom} maxLength={40} required />
      <Missatge r={r} />
      <Boto type="submit" variant="secundari" disabled={pendent}>Desar es nom</Boto>
    </form>
  );
}
