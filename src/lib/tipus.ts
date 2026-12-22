/** Tipus de les files que llegim de Supabase (a mà, perquè són poques). */

export type Perfil = {
  id: string;
  nom: string;
  nom_complet: string;
  ordre: number;
  is_admin: boolean;
  user_id: string | null;
  email: string | null;
  avatar_path: string | null;
  onboarded_at: string | null;
  comodi_usat: boolean;
};

export type EstatPla = "pendent" | "pista" | "anunciat" | "fet";

/** Fila de la vista v_plans (un per mes). Els camps secrets poden ser null. */
export type PlaVista = {
  slot_id: number;
  year: number;
  mes: number;
  bloc: number;
  tipus: "sola" | "parella";
  organitzadores: string[];
  es_meva: boolean;
  plan_id: string | null;
  pista: string | null;
  pista_at: string | null;
  anunciat_at: string | null;
  visible: boolean;
  titol: string | null;
  descripcio: string | null;
  inici: string | null;
  final_aprox: string | null;
  lloc_nom: string | null;
  lloc_url: string | null;
  cost_previst: number | null;
  cost_real: number | null;
  hores_juntes: number | null;
  inici_anunciat: string | null;
  estat: EstatPla;
  updated_at: string | null;
  /** Data límit per confirmar l'assistència (la posa l'organitzadora). */
  limit_confirmacio: string | null;
  /** Pla extra opcional, fora del pressupost. */
  extra_titol: string | null;
  extra_descripcio: string | null;
  extra_cost: number | null;
};

export type Assistencia = {
  profile_id: string;
  ve: boolean;
  extra: boolean | null;
  updated_at: string;
};
