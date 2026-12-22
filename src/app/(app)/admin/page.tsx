import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Seccio, Targeta } from "@/components/ui/Targeta";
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
    <div className="flex flex-col gap-6">
      <header className="pt-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Administració</p>
        <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Panell d&apos;admin</h1>
      </header>

      <Targeta className="flex flex-col gap-3">
        <Seccio etiqueta="Invitació">Enllaç per a sa gàbia</Seccio>
        <EnllacInvitacio url={`${await origen()}/entrar?invitacio=${encodeURIComponent(String(codi ?? ""))}`} />
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <Seccio etiqueta={`${(perfils ?? []).filter((p) => p.user_id).length} de 8 han entrat`}>Ses cotorres</Seccio>
        <ul className="flex flex-col gap-3">
          {(perfils ?? []).map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              <Avatar nom={p.nom} path={p.avatar_path} ordre={p.ordre} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.nom_complet}</p>
                <p className="truncate text-sm text-stone-500">{p.email ?? "Encara no ha entrat"}</p>
              </div>
              {p.user_id && p.id !== jo.id && (
                <BotoAccio
                  petit
                  text="Alliberar"
                  confirmacio={{ titol: `Alliberar es perfil de ${p.nom_complet}?`, text: "Haurà de tornar a entrar i triar es seu nom. Ses seves dades no es perden.", boto: "Alliberar" }}
                  accio={accions.alliberarPerfil.bind(null, p.id)}
                />
              )}
            </li>
          ))}
        </ul>
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <Seccio etiqueta="Gener – agost">Sorteig des mesos</Seccio>
        {ordre ? (
          <>
            <p className="text-sm text-stone-600">Fet el {formatData(new Date(ordre.llancat_at))} a les {formatHora(new Date(ordre.llancat_at))}.</p>
            <Link href={`/sorteig/${ordre.id}`} className="text-sm font-medium text-cotorra-700 underline underline-offset-4">Tornar a veure s&apos;animació</Link>
            <BotoAccio variant="perill" text="Anul·lar es sorteig"
              confirmacio={{ titol: "Anul·lar es sorteig des mesos?", text: "S'esborraran ses organitzadores de gener a agost i el podràs tornar a llançar.", boto: "Anul·lar es sorteig", perill: true }}
              accio={accions.resetSorteig.bind(null, "ordre_individual")} />
          </>
        ) : (
          <BotoAccio variant="principal" text="Llançar es sorteig"
            confirmacio={{ titol: "Llançar es sorteig des mesos?", text: "Es decidirà quin mes de gener a agost organitza cadascuna. Totes veuran es resultat i només es podrà repetir anul·lant-lo.", boto: "Llançar es sorteig" }}
            accio={accions.llancarSorteig.bind(null, "ordre_individual")} />
        )}
      </Targeta>

      <Targeta className="flex flex-col gap-3">
        <Seccio etiqueta="Setembre – desembre">Sorteig de parelles</Seccio>
        {parelles ? (
          <>
            <p className="text-sm text-stone-600">Fet el {formatData(new Date(parelles.llancat_at))} a les {formatHora(new Date(parelles.llancat_at))}.</p>
            <Link href={`/sorteig/${parelles.id}`} className="text-sm font-medium text-cotorra-700 underline underline-offset-4">Tornar a veure s&apos;animació</Link>
            <BotoAccio variant="perill" text="Anul·lar es sorteig de parelles"
              confirmacio={{ titol: "Anul·lar es sorteig de parelles?", text: "S'esborraran ses parelles i es mesos de setembre a desembre, i el podràs tornar a llançar.", boto: "Anul·lar es sorteig", perill: true }}
              accio={accions.resetSorteig.bind(null, "parelles")} />
          </>
        ) : (
          <BotoAccio text="Llançar es sorteig de parelles"
            confirmacio={{ titol: "Llançar es sorteig de parelles?", text: "Toca a finals d'agost. Es formaran 4 parelles i se'ls assignarà un mes de setembre a desembre. Totes veuran es resultat.", boto: "Llançar es sorteig" }}
            accio={accions.llancarSorteig.bind(null, "parelles")} />
        )}
      </Targeta>

      {anunciats.length > 0 && (
        <Targeta className="flex flex-col gap-3">
          <Seccio etiqueta="Correccions">Plans anunciats</Seccio>
          <p className="text-sm text-stone-500">
            Des de sa fitxa de cada pla pots editar-ho tot (dates, costos…) sense ses restriccions de ses normes.
          </p>
          {anunciats.map((p) => (
            <div key={p.slot_id} className="flex items-center gap-3">
              <Link href={`/pla/${p.mes}`} className="flex-1 text-[15px] font-medium text-tinta">
                {majuscula(MESOS[p.mes - 1])}: {p.titol}
              </Link>
              <BotoAccio petit text="Desanunciar" confirmacio={{ titol: "Tornar aquest pla a esborrany?", text: "Ses altres deixaran de veure'l fins que s'anunciï de nou.", boto: "Desanunciar" }}
                accio={accions.desanunciarPla.bind(null, p.slot_id)} />
            </div>
          ))}
        </Targeta>
      )}
    </div>
  );
}
