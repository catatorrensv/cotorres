import type { Metadata } from "next";
import Link from "next/link";
import { PujarAvatar } from "@/components/perfil/PujarAvatar";
import { SubscripcioCalendari } from "@/components/perfil/SubscripcioCalendari";
import { Targeta } from "@/components/ui/Targeta";
import { urlCalendari } from "@/lib/origen";
import { getCotorra } from "@/lib/sessio";
import { BotoRegenerar } from "./BotoRegenerar";
import { FormNom } from "./FormNom";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const { supabase, perfil } = await getCotorra();
  const { data: token } = await supabase.from("calendar_tokens").select("token").maybeSingle();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-1 pt-2">
        <PujarAvatar perfil={perfil} />
        <h1 className="text-3xl font-semibold text-cotorra-700">{perfil.nom}</h1>
        {perfil.is_admin && <p className="text-sm font-bold text-groc-600">👑 Administradora</p>}
      </div>

      <Targeta>
        <FormNom nom={perfil.nom} />
      </Targeta>

      {token && (
        <Targeta className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">📅 Els plans al teu calendari</h2>
          <SubscripcioCalendari url={await urlCalendari(token.token)} />
          <BotoRegenerar />
        </Targeta>
      )}

      <Targeta className="flex flex-col gap-2">
        <Link href="/benvinguda" className="font-semibold text-cotorra-700">📲 Com instal·lar l&apos;app</Link>
        <Link href="/normes" className="font-semibold text-cotorra-700">📜 Normes del joc</Link>
        {perfil.is_admin && <Link href="/admin" className="font-semibold text-cotorra-700">👑 Panell d&apos;admin</Link>}
      </Targeta>

      <form action="/sortir" method="post" className="text-center">
        <button className="text-sm text-tinta/70 underline">Tancar la sessió</button>
      </form>
    </div>
  );
}
