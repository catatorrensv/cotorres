import type { Metadata } from "next";
import { urlCalendari } from "@/lib/origen";
import { getCotorra } from "@/lib/sessio";
import { Onboarding } from "./Onboarding";

export const metadata: Metadata = { title: "Benvinguda" };

/** Onboarding: instal·lar la PWA, notificacions i subscripció al calendari. */
export default async function BenvingudaPage() {
  const { supabase, perfil } = await getCotorra();
  const { data: token } = await supabase.from("calendar_tokens").select("token").maybeSingle();
  return <Onboarding nom={perfil.nom} urlCalendari={token ? await urlCalendari(token.token) : null} />;
}
