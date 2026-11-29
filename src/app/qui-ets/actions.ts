"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function agafarPerfil(_prev: string | null, form: FormData): Promise<string | null> {
  const id = String(form.get("profile_id") ?? "");
  if (!id) return "Tria el teu nom 🦜";
  const supabase = await createClient();
  const { error } = await supabase.rpc("agafar_perfil", { p_profile_id: id });
  if (error) return error.message;
  redirect("/benvinguda");
}
