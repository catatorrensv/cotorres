import type { ButtonHTMLAttributes } from "react";

type Variant = "principal" | "secundari" | "perill";

const ESTILS: Record<Variant, string> = {
  principal: "bg-cotorra-500 text-white shadow-[0_4px_0_var(--color-cotorra-700)] active:shadow-none active:translate-y-1",
  secundari: "bg-white text-cotorra-700 ring-2 ring-cotorra-200 active:bg-cotorra-50",
  perill: "bg-coral-400 text-white shadow-[0_4px_0_var(--color-coral-600)] active:shadow-none active:translate-y-1",
};

/** Botó gran i "tocable" (mínim 48 px d'alçada). */
export function Boto({
  variant = "principal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`min-h-12 w-full rounded-2xl px-5 font-display text-lg font-semibold transition
        disabled:opacity-50 disabled:pointer-events-none ${ESTILS[variant]} ${className}`}
    />
  );
}

/** Classes per a <Link> amb aspecte de botó. */
export const classesBotoEnllac =
  "flex min-h-12 w-full items-center justify-center rounded-2xl bg-cotorra-500 px-5 font-display text-lg font-semibold text-white shadow-[0_4px_0_var(--color-cotorra-700)] active:translate-y-1 active:shadow-none";
