/**
 * Variables d'entorn de Supabase. Vegeu `.env.example` i el README.
 * La clau "publishable" (o l'antiga "anon") és pública: la seguretat la
 * garanteix RLS a la base de dades.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
