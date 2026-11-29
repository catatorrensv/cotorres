import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { AlertTriangle, Check } from "lucide-react";

export const classesInput =
  "w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-base text-tinta placeholder:text-stone-400 " +
  "transition-colors focus:border-cotorra-600 focus:outline-none focus:ring-3 focus:ring-cotorra-600/15 disabled:bg-stone-50";

/** Etiqueta + input amb ajuda opcional. */
export function Camp({
  etiqueta,
  ajuda,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ajuda?: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-stone-700">{etiqueta}</span>
      <input {...props} className={`${classesInput} min-h-12 ${props.className ?? ""}`} />
      {ajuda && <span className="text-[13px] leading-snug text-stone-500">{ajuda}</span>}
    </label>
  );
}

export function CampText({
  etiqueta,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { etiqueta: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-stone-700">{etiqueta}</span>
      <textarea rows={4} {...props} className={`${classesInput} leading-relaxed`} />
    </label>
  );
}

/** Missatge d'èxit o error d'una acció. */
export function Missatge({ r }: { r: { ok?: string; error?: string } | null }) {
  if (!r) return null;
  if (r.error)
    return (
      <p role="alert" className="flex gap-2 rounded-xl bg-coral-50 px-3.5 py-2.5 text-sm text-coral-700">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {r.error}
      </p>
    );
  return (
    <p role="status" className="flex gap-2 rounded-xl bg-cotorra-50 px-3.5 py-2.5 text-sm text-cotorra-800">
      <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> {r.ok}
    </p>
  );
}

/** Avís (no bloqueja). */
export function Avis({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 rounded-xl bg-groc-50 px-3.5 py-2.5 text-sm text-groc-700 ring-1 ring-inset ring-groc-300/50">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{children}</span>
    </p>
  );
}
