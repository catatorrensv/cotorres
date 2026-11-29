import { SUPABASE_URL } from "@/lib/supabase/env";

// Tons apagats i coherents amb la paleta (inicial en el to fosc corresponent).
const COLORS = [
  "bg-cotorra-100 text-cotorra-800", "bg-groc-100 text-groc-700", "bg-coral-100 text-coral-700",
  "bg-stone-200 text-stone-700", "bg-cotorra-200 text-cotorra-900", "bg-groc-50 text-groc-700",
  "bg-coral-50 text-coral-700", "bg-cotorra-50 text-cotorra-700",
];

export function urlAvatar(path: string | null | undefined) {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : null;
}

/** Foto de perfil o, si no n'hi ha, la inicial sobre un color fix per persona. */
export function Avatar({
  nom,
  path,
  ordre = 1,
  className = "size-10 text-base",
  anell = "ring-white",
}: {
  nom: string;
  path?: string | null;
  ordre?: number;
  className?: string;
  /** Color de l'anell (el del fons on es posa l'avatar). */
  anell?: string;
}) {
  const url = urlAvatar(path);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- imatges petites i ja comprimides
    return <img src={url} alt={nom} className={`${className} shrink-0 rounded-full object-cover ring-2 ${anell}`} />;
  }
  return (
    <span
      aria-label={nom}
      className={`${className} ${COLORS[(ordre - 1) % COLORS.length]} grid shrink-0 place-items-center rounded-full font-display font-medium ring-2 ${anell}`}
    >
      {nom.charAt(0)}
    </span>
  );
}

/** Avatars superposats (per a parelles). */
export function Avatars({
  persones,
  className,
  anell,
}: {
  persones: { nom: string; avatar_path: string | null; ordre: number }[];
  className?: string;
  anell?: string;
}) {
  return (
    <span className="flex -space-x-2">
      {persones.map((p) => (
        <Avatar key={p.nom} nom={p.nom} path={p.avatar_path} ordre={p.ordre} className={className} anell={anell} />
      ))}
    </span>
  );
}
