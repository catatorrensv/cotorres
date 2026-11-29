import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Client de Supabase per a Server Components, Server Actions i Route
 * Handlers. Actua com la usuària que ha iniciat sessió (RLS aplicat).
 * Cal crear-ne un de nou a cada petició.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Des d'un Server Component no es poden escriure cookies; el
          // proxy (src/proxy.ts) ja refresca la sessió a cada petició.
        }
      },
    },
  });
}
