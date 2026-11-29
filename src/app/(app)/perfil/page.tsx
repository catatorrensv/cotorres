import type { Metadata } from "next";
import { Aviat } from "@/components/app/Aviat";
import { getCotorra } from "@/lib/sessio";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const { perfil } = await getCotorra();
  return (
    <div className="flex flex-col gap-4">
      <Aviat titol={perfil.nom} text="Aviat podràs posar la teva foto i veure les teves insígnies." />
      <form action="/sortir" method="post" className="text-center">
        <button className="text-sm text-tinta/70 underline">Tancar la sessió</button>
      </form>
    </div>
  );
}
