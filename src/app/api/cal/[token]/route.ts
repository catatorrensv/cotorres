import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generaIcs, type EsdevenimentCal } from "@/lib/ics";
import { iNoms } from "@/lib/text";
import { deMes } from "@/lib/regles/temps";

/**
 * GET /api/cal/<token>.ics → calendari de subscripció amb tots els plans
 * anunciats. El token és personal (taula calendar_tokens) i es pot regenerar
 * des del perfil. Ruta pública (els calendaris no tenen sessió), per això
 * fa servir la clau secreta i NOMÉS retorna plans ja anunciats.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/cal/[token]">) {
  const token = (await ctx.params).token.replace(/\.ics$/i, "");
  if (!/^[a-f0-9]{32,128}$/.test(token)) return new NextResponse("No trobat", { status: 404 });

  const db = createAdminClient();
  const { data: t } = await db.from("calendar_tokens").select("profile_id").eq("token", token).maybeSingle();
  if (!t) return new NextResponse("No trobat", { status: 404 });

  const [{ data: plans }, { data: slots }, { data: pairs }, { data: perfils }] = await Promise.all([
    db.from("plans")
      .select("id, slot_id, titol, descripcio, lloc_nom, inici, final_aprox, updated_at")
      .not("anunciat_at", "is", null)
      .not("inici", "is", null),
    db.from("slots").select("id, mes, organizer_id, pair_id"),
    db.from("pairs").select("id, member_a, member_b"),
    db.from("profiles").select("id, nom"),
  ]);

  const nom = new Map((perfils ?? []).map((p) => [p.id, p.nom as string]));
  const parella = new Map((pairs ?? []).map((p) => [p.id, [p.member_a, p.member_b] as string[]]));
  const slot = new Map((slots ?? []).map((s) => [s.id, s]));
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  const esdeveniments: EsdevenimentCal[] = (plans ?? []).map((p) => {
    const s = slot.get(p.slot_id);
    const ids: string[] = s?.organizer_id ? [s.organizer_id] : s?.pair_id ? parella.get(s.pair_id) ?? [] : [];
    const qui = iNoms(ids.map((id) => nom.get(id) ?? "?"));
    return {
      uid: `pla-${p.id}@cotorrades`,
      titol: `🦜 ${p.titol}`,
      descripcio: [`Cotorrada${s ? ` ${deMes(s.mes)}` : ""} · organitza ${qui}`, p.descripcio]
        .filter(Boolean)
        .join("\n\n"),
      lloc: p.lloc_nom,
      url: base && s ? `${base}/pla/${s.mes}` : null,
      inici: new Date(p.inici!),
      final: p.final_aprox ? new Date(p.final_aprox) : null,
      actualitzat: new Date(p.updated_at),
    };
  });

  return new NextResponse(generaIcs(esdeveniments), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
