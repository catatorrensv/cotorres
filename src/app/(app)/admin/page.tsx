import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Targeta } from "@/components/ui/Targeta";
import { getAny } from "@/lib/dades";
import { origen } from "@/lib/origen";
import { MESOS, formatData, formatHora } from "@/lib/regles/temps";
import { getCotorra } from "@/lib/sessio";
import { majuscula } from "@/lib/text";
import * as accions from "./actions";
import { BotoAccio, EnllacInvitacio } from "./Controls";

export const metadata: Metadata = { title: "Admin" };

type Draw = { id: string; tipus: string; llancat_at: string };

/** Panell de l'administradora: invitació, perfils, sortejos i correccions. */
export default async function AdminPage() {
  const { supabase, perfil: jo } = await getCotorra();
  if (!jo.is_admin) notFound();

  const [{ plans }, { data: codi }, { data: perfils }, { data: draws }] = await Promise.all([
    getAny(),
    supabase.rpc("admin_codi_invitacio"),
    supabase.from("profiles").select("id, nom, nom_complet, email, user_id, avatar_path, ordre").order("ordre"),
    supabase.from("draws").select("id, tipus, llancat_at").is("anulat_at", null).overrideTypes<Draw[], { merge: false }>(),
  ]);
  const sorteig = (t: string) => (draws ?? []).find((d) => d.tipus === t);
  const ordre = sorteig("ordre_individual");
  const parelles = sorteig("parelles");
  const anunciats = plans.filter((p) => p.anunciat_at);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold text-cotorra-700">👑 Panell d&apos;admin</h1>

      <Targeta className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">💌 Enllaç d&apos;invitació</h2>
        <EnllacInvitacio url={`${await origen()}/entrar?invitacio=${encodeURIComponent(String(codi ?? ""))}`} />
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">🦜 Les cotorres ({(perfils ?? []).filter((p) => p.user_id).length}/8)</h2>
        <ul className="flex flex-col gap-3">
          {(perfils ?? []).map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <Avatar nom={p.nom} path={p.avatar_path} ordre={p.ordre} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.nom_complet}</p>
                <p className="truncate text-sm text-tinta/60">{p.email ?? "Encara no ha entrat"}</p>
              </div>
              {p.user_id && p.id !== jo.id && (
                <BotoAccio
                  petit
                  text="Alliberar"
                  confirmacio={`Alliberar el perfil de ${p.nom_complet}? Haurà de tornar a triar el nom.`}
                  accio={accions.alliberarPerfil.bind(null, p.id)}
                />
              )}
            </li>
          ))}
        </ul>
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">🎲 Sorteig dels mesos (gener–agost)</h2>
        {ordre ? (
          <>
            <p>✅ Fet el {formatData(new Date(ordre.llancat_at))} a les {formatHora(new Date(ordre.llancat_at))}.</p>
            <Link href={`/sorteig/${ordre.id}`} className="font-semibold text-cotorra-700 underline">Tornar a veure l&apos;animació</Link>
            <BotoAccio variant="perill" text="Anul·lar el sorteig"
              confirmacio="Segur? S'esborraran les organitzadores de gener–agost i el podràs tornar a fer."
              accio={accions.resetSorteig.bind(null, "ordre_individual")} />
          </>
        ) : (
          <BotoAccio variant="principal" text="🎲 Llançar el sorteig!"
            confirmacio="Llançar el sorteig de l'ordre? Totes veuran el resultat."
            accio={accions.llancarSorteig.bind(null, "ordre_individual")} />
        )}
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">👯 Sorteig de parelles (setembre–desembre)</h2>
        {parelles ? (
          <>
            <p>✅ Fet el {formatData(new Date(parelles.llancat_at))} a les {formatHora(new Date(parelles.llancat_at))}.</p>
            <Link href={`/sorteig/${parelles.id}`} className="font-semibold text-cotorra-700 underline">Tornar a veure l&apos;animació</Link>
            <BotoAccio variant="perill" text="Anul·lar el sorteig de parelles"
              confirmacio="Segur? S'esborraran les parelles i el podràs tornar a fer."
              accio={accions.resetSorteig.bind(null, "parelles")} />
          </>
        ) : (
          <BotoAccio text="👯 Llançar el sorteig de parelles"
            confirmacio="Llançar el sorteig de parelles? (Toca a finals d'agost.)"
            accio={accions.llancarSorteig.bind(null, "parelles")} />
        )}
      </Targeta>

      {anunciats.length > 0 && (
        <Targeta className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">🛠️ Correccions de plans</h2>
          <p className="text-sm text-tinta/70">
            Des de la fitxa de cada pla pots editar-ho tot (dates, costos…) sense les restriccions de les normes.
          </p>
          {anunciats.map((p) => (
            <div key={p.slot_id} className="flex items-center gap-3">
              <Link href={`/pla/${p.mes}`} className="flex-1 font-semibold text-cotorra-700">
                {majuscula(MESOS[p.mes - 1])}: {p.titol}
              </Link>
              <BotoAccio petit text="Desanunciar" confirmacio="Tornar aquest pla a esborrany?"
                accio={accions.desanunciarPla.bind(null, p.slot_id)} />
            </div>
          ))}
        </Targeta>
      )}
    </div>
  );
}
