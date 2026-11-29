import { SUPABASE_URL } from "@/lib/supabase/env";

const COLORS = ["bg-cotorra-400", "bg-groc-400", "bg-coral-300", "bg-cotorra-600", "bg-coral-400", "bg-groc-600", "bg-cotorra-300", "bg-coral-600"];

export function urlAvatar(path: string | null | undefined) {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : null;
}

/** Foto de perfil o, si no n'hi ha, la inicial sobre un color fix per persona. */
export function Avatar({
  nom,
  path,
  ordre = 1,
  className = "size-10 text-base",
}: {
  nom: string;
  path?: string | null;
  ordre?: number;
  className?: string;
}) {
  const url = urlAvatar(path);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- imatges petites i ja comprimides
    return <img src={url} alt={nom} className={`${className} shrink-0 rounded-full object-cover ring-2 ring-white`} />;
  }
  return (
    <span
      aria-label={nom}
      className={`${className} ${COLORS[(ordre - 1) % COLORS.length]} grid shrink-0 place-items-center rounded-full font-display font-semibold text-white ring-2 ring-white`}
    >
      {nom.charAt(0)}
    </span>
  );
}

/** Avatars superposats (per a parelles). */
export function Avatars({ persones, className }: { persones: { nom: string; avatar_path: string | null; ordre: number }[]; className?: string }) {
  return (
    <span className="flex -space-x-2">
      {persones.map((p) => (
        <Avatar key={p.nom} nom={p.nom} path={p.avatar_path} ordre={p.ordre} className={className} />
      ))}
    </span>
  );
}
