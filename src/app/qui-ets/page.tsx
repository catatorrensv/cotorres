import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Mascota } from "@/components/Mascota";
import { getSessio } from "@/lib/sessio";
import { FormulariQuiEts } from "./FormulariQuiEts";

export const metadata: Metadata = { title: "Qui ets?" };

/** Primer cop: cada persona tria el seu nom d'entre els que queden lliures. */
export default async function QuiEtsPage() {
  const { supabase, perfil } = await getSessio();
  if (perfil) redirect("/");

  const { data: lliures } = await supabase.rpc("perfils_lliures");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <Mascota className="size-24" />
        <h1 className="text-3xl font-semibold text-cotorra-700">Quina cotorra ets?</h1>
        <p>Tria el teu nom. Només es pot triar una vegada!</p>
      </div>
      {lliures && lliures.length > 0 ? (
        <FormulariQuiEts lliures={lliures} />
      ) : (
        <p className="rounded-2xl bg-coral-100 p-4 text-center">
          No queda cap nom lliure. Si creus que és un error, digues-ho a la Cata.
        </p>
      )}
      <form action="/sortir" method="post" className="text-center">
        <button className="text-sm text-tinta/70 underline">Tancar la sessió</button>
      </form>
    </main>
  );
}
