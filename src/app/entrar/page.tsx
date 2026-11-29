import type { Metadata } from "next";
import { Mascota } from "@/components/Mascota";
import { FormulariEntrar } from "./FormulariEntrar";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { invitacio } = await searchParams;
  const codi = typeof invitacio === "string" ? invitacio : undefined;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <Mascota className="size-32" balanceja />
        <h1 className="text-4xl font-semibold text-cotorra-700">Cotorrades</h1>
        <p className="text-lg">
          {codi ? "Benvinguda a la gàbia! 🎉" : "Un pla cada mes, les 8 cotorres juntes."}
        </p>
      </div>
      <FormulariEntrar invitacio={codi} />
    </main>
  );
}
