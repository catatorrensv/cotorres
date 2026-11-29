import type { Metadata } from "next";
import { Mascota } from "@/components/Mascota";
import { FormulariEntrar } from "./FormulariEntrar";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { invitacio } = await searchParams;
  const codi = typeof invitacio === "string" ? invitacio : undefined;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 px-6 py-12">
      <div className="flex flex-col items-center text-center">
        <Mascota className="size-20" />
        <h1 className="mt-5 text-[40px] leading-none font-normal">Cotorrades</h1>
        <p className="mt-3 text-stone-500">
          {codi ? "T'han convidat a la gàbia. Benvinguda." : "Un pla cada mes, les vuit juntes."}
        </p>
      </div>
      <FormulariEntrar invitacio={codi} />
      <p className="text-center text-xs tracking-wide text-stone-400">Temporada 2027</p>
    </main>
  );
}
