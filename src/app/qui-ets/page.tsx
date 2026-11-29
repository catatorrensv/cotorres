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
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <div className="flex flex-col items-center text-center">
        <Mascota className="size-16" />
        <h1 className="mt-5 text-[32px] leading-tight font-normal">Quina cotorra ets?</h1>
        <p className="mt-2 text-stone-500">Tria es teu nom. Només es pot triar una vegada.</p>
      </div>
      {lliures && lliures.length > 0 ? (
        <FormulariQuiEts lliures={lliures} />
      ) : (
        <p className="rounded-xl bg-coral-50 p-4 text-center text-coral-700">
          No queda cap nom lliure. Si creus que és un error, digues-ho a na Cata.
        </p>
      )}
      <form action="/sortir" method="post" className="text-center">
        <button className="min-h-11 text-sm text-stone-500 underline-offset-4 hover:underline">Tancar sa sessió</button>
      </form>
    </main>
  );
}
