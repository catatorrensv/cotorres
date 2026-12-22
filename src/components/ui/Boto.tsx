import type { ButtonHTMLAttributes } from "react";

type Variant = "principal" | "secundari" | "perill" | "alerta" | "subtil" | "neutre" | "clar";

/*
 * Botons: sòlids i sobris. Alçada mínima de 48 px (zona tàctil còmoda),
 * radi moderat i transicions curtes; sense ombres "de joguina".
 */
const ESTILS: Record<Variant, string> = {
  principal: "bg-cotorra-800 text-white hover:bg-cotorra-900 active:bg-cotorra-950",
  secundari: "bg-white text-tinta ring-1 ring-inset ring-stone-300 hover:bg-stone-50 active:bg-stone-100",
  perill: "bg-white text-coral-700 ring-1 ring-inset ring-coral-300 hover:bg-coral-50",
  /** Confirmació d'una acció destructiva. */
  alerta: "bg-coral-600 text-white hover:bg-coral-700 active:bg-coral-700",
  subtil: "bg-transparent text-cotorra-800 hover:bg-cotorra-50",
  neutre: "bg-transparent text-stone-600 hover:bg-stone-100",
  /** Sobre fons fosc. */
  clar: "bg-white text-cotorra-950 hover:bg-crema active:bg-stone-200",
};

const BASE =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold " +
  "transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cotorra-600 " +
  "disabled:pointer-events-none disabled:opacity-40";

export function Boto({
  variant = "principal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...props} className={`${BASE} ${ESTILS[variant]} ${className}`} />;
}

/** Classes per a <Link>/<a> amb aspecte de botó. */
export function classesBoto(variant: Variant = "principal") {
  return `${BASE} ${ESTILS[variant]}`;
}
export const classesBotoEnllac = classesBoto("principal");
