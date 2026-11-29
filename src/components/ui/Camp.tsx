import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export const classesInput =
  "w-full rounded-2xl bg-white px-4 py-3 text-base ring-2 ring-cotorra-100 focus:outline-none focus:ring-cotorra-500 disabled:bg-black/5";

/** Etiqueta + input amb ajuda opcional. */
export function Camp({
  etiqueta,
  ajuda,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ajuda?: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-bold">{etiqueta}</span>
      <input {...props} className={`${classesInput} min-h-12 ${props.className ?? ""}`} />
      {ajuda && <span className="text-sm text-tinta/70">{ajuda}</span>}
    </label>
  );
}

export function CampText({
  etiqueta,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { etiqueta: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-bold">{etiqueta}</span>
      <textarea rows={4} {...props} className={classesInput} />
    </label>
  );
}

/** Missatge d'èxit o error d'una acció. */
export function Missatge({ r }: { r: { ok?: string; error?: string } | null }) {
  if (!r) return null;
  if (r.error) return <p role="alert" className="rounded-xl bg-coral-100 px-3 py-2 text-coral-600">{r.error}</p>;
  return <p role="status" className="rounded-xl bg-cotorra-50 px-3 py-2 text-cotorra-800">{r.ok}</p>;
}

/** Avís (no bloqueja). */
export function Avis({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-groc-100 px-3 py-2 text-sm text-tinta">⚠️ {children}</p>;
}
