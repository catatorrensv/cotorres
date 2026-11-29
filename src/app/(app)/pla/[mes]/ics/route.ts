import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generaIcs } from "@/lib/ics";
import type { PlaVista } from "@/lib/tipus";

/** GET /pla/[mes]/ics → fitxer .ics d'un sol pla (per a Apple Calendar). */
export async function GET(request: NextRequest, ctx: RouteContext<"/pla/[mes]/ics">) {
  const { mes } = await ctx.params;
  const supabase = await createClient();
  const { data: pla } = await supabase
    .from("v_plans")
    .select("*")
    .eq("mes", Number(mes))
    .maybeSingle<PlaVista>();

  if (!pla?.anunciat_at || !pla.inici || !pla.titol) {
    return NextResponse.json({ error: "Aquest pla encara no s'ha anunciat" }, { status: 404 });
  }
  const ics = generaIcs(
    [{
      uid: `pla-${pla.plan_id}@cotorrades`,
      titol: `🦜 ${pla.titol}`,
      descripcio: pla.descripcio,
      lloc: pla.lloc_nom,
      url: new URL(`/pla/${mes}`, request.url).toString(),
      inici: new Date(pla.inici),
      final: pla.final_aprox ? new Date(pla.final_aprox) : null,
      actualitzat: pla.updated_at ? new Date(pla.updated_at) : null,
    }],
  );
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="cotorrada-${mes}.ics"`,
    },
  });
}
