"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type EstatEntrar = {
  pas: "correu" | "codi";
  email?: string;
  error?: string;
};

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Pas 1: comprova que el correu pot entrar i envia el codi de 6 xifres.
 * - Si el correu ja és a la llista → s'envia el codi.
 * - Si no, cal un codi d'invitació vàlid (ve de l'enllaç de WhatsApp).
 */
export async function enviarCodi(_prev: EstatEntrar, form: FormData): Promise<EstatEntrar> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const invitacio = String(form.get("invitacio") ?? "").trim();

  if (!RE_EMAIL.test(email)) {
    return { pas: "correu", email, error: "Aquest correu no sembla vàlid 🤔" };
  }

  const admin = createAdminClient();
  const { data: convidada, error: errConv } = await admin.rpc("correu_convidat", { p_email: email });
  if (errConv) return { pas: "correu", email, error: "Ups! No hem pogut connectar. Torna-ho a provar." };

  if (!convidada) {
    if (!invitacio) {
      return {
        pas: "correu",
        email,
        error: "Aquest correu encara no és a la gàbia. Obre l'enllaç d'invitació que t'ha passat la Cata per WhatsApp 🦜",
      };
    }
    const { data: ok } = await admin.rpc("acceptar_invitacio", { p_email: email, p_codi: invitacio });
    if (!ok) {
      return { pas: "correu", email, error: "L'enllaç d'invitació no és vàlid. Demana-li'n un de nou a la Cata." };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    const massa = error.status === 429 || /rate|seconds/i.test(error.message);
    return {
      pas: "correu",
      email,
      error: massa
        ? "Massa intents seguits. Espera un minutet i torna-ho a provar ⏳"
        : "No hem pogut enviar el codi. Torna-ho a provar d'aquí a una estona.",
    };
  }
  return { pas: "codi", email };
}

/** Pas 2: verifica el codi i inicia la sessió (dins de la mateixa app). */
export async function verificarCodi(_prev: EstatEntrar, form: FormData): Promise<EstatEntrar> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const codi = String(form.get("codi") ?? "").replace(/\D/g, "");

  if (codi.length < 6) {
    return { pas: "codi", email, error: "El codi té 6 xifres." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token: codi, type: "email" });
  if (error) {
    return { pas: "codi", email, error: "Aquest codi no és correcte o ha caducat. Revisa'l o demana'n un de nou." };
  }
  redirect("/");
}
