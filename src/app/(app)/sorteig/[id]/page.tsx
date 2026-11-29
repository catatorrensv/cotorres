import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAny } from "@/lib/dades";
import { getCotorra } from "@/lib/sessio";
import { Revelacio, type Entrada } from "./Revelacio";

export const metadata: Metadata = { title: "Sorteig" };

type Draw = { id: string; tipus: "ordre_individual" | "parelles"; resultat: { mes: number; profile_ids: string[] }[] };

export default async function SorteigPage({ params }: PageProps<"/sorteig/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await getCotorra();
  const [{ data: draw }, { perfils, perfil }] = await Promise.all([
    supabase.from("draws").select("id, tipus, resultat").eq("id", id).maybeSingle<Draw>(),
    getAny(),
  ]);
  if (!draw) notFound();

  const entrades: Entrada[] = draw.resultat.map((r) => ({
    mes: r.mes,
    persones: r.profile_ids.map((pid) => {
      const p = perfil(pid);
      return { nom: p?.nom ?? "?", avatar_path: p?.avatar_path ?? null, ordre: p?.ordre ?? 1 };
    }),
  }));

  return (
    <Revelacio drawId={draw.id} tipus={draw.tipus} entrades={entrades} totsElsNoms={perfils.map((p) => p.nom)} />
  );
}
