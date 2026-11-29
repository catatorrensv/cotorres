import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Crown, ScrollText, Smartphone, type LucideIcon } from "lucide-react";
import { PujarAvatar } from "@/components/perfil/PujarAvatar";
import { SubscripcioCalendari } from "@/components/perfil/SubscripcioCalendari";
import { Seccio, Targeta } from "@/components/ui/Targeta";
import { urlCalendari } from "@/lib/origen";
import { getCotorra } from "@/lib/sessio";
import { BotoRegenerar } from "./BotoRegenerar";
import { FormNom } from "./FormNom";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const { supabase, perfil } = await getCotorra();
  const { data: token } = await supabase.from("calendar_tokens").select("token").maybeSingle();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 pt-4 text-center">
        <PujarAvatar perfil={perfil} />
        <div>
          <h1 className="text-[30px] leading-tight font-normal">{perfil.nom}</h1>
          {perfil.is_admin && (
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-groc-700">
              <Crown className="size-3.5" aria-hidden /> Administradora
            </p>
          )}
        </div>
      </div>

      <Targeta>
        <FormNom nom={perfil.nom} />
      </Targeta>

      {token && (
        <Targeta className="flex flex-col gap-4">
          <Seccio etiqueta="Calendari">Es plans an es teu calendari</Seccio>
          <SubscripcioCalendari url={await urlCalendari(token.token)} />
          <BotoRegenerar />
        </Targeta>
      )}

      <nav className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200/80 bg-white">
        <Fila href="/benvinguda" Icona={Smartphone} text="Com instal·lar s'app" />
        <Fila href="/normes" Icona={ScrollText} text="Normes des joc" />
        {perfil.is_admin && <Fila href="/admin" Icona={Crown} text="Panell d'administració" />}
      </nav>

      <form action="/sortir" method="post" className="text-center">
        <button className="min-h-11 text-sm text-stone-500 underline-offset-4 hover:underline">Tancar sa sessió</button>
      </form>
    </div>
  );
}

function Fila({ href, Icona, text }: { href: string; Icona: LucideIcon; text: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3.5 px-5 transition-colors hover:bg-stone-50">
      <Icona className="size-[18px] text-stone-400" strokeWidth={1.8} aria-hidden />
      <span className="flex-1 text-[15px] font-medium">{text}</span>
      <ChevronRight className="size-4 text-stone-300" aria-hidden />
    </Link>
  );
}
