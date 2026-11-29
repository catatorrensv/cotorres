import type { Metadata } from "next";
import Link from "next/link";
import { Mascota } from "@/components/Mascota";
import { classesBotoEnllac } from "@/components/ui/Boto";
import { getCotorra } from "@/lib/sessio";

export const metadata: Metadata = { title: "Benvinguda" };

/** Onboarding (versió inicial; la guia completa d'instal·lació arriba a la Fase 1). */
export default async function BenvingudaPage() {
  const { perfil } = await getCotorra();
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <Mascota className="size-32" balanceja />
      <h1 className="text-3xl font-semibold text-cotorra-700">Benvinguda, {perfil.nom}!</h1>
      <p>Ja ets oficialment a la gàbia de les cotorres 🎉</p>
      <Link href="/" className={classesBotoEnllac}>Som-hi!</Link>
    </div>
  );
}
