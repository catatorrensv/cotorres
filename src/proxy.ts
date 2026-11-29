import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (abans "middleware"): refresca la sessió de Supabase a cada petició
 * i envia a /entrar qui no ha iniciat sessió. La comprovació "de veritat"
 * (ser una de les 8) es fa al layout de l'app i, sobretot, a RLS.
 */
const RUTES_PUBLIQUES = ["/entrar", "/api/cal", "/api/cron", "/offline"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const publica = RUTES_PUBLIQUES.some((r) => path === r || path.startsWith(`${r}/`));

  if (!data?.claims && !publica) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Tot excepte fitxers estàtics, icones, manifest i service worker.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icones/|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
