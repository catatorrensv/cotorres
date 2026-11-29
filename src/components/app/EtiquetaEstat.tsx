import type { EstatPla } from "@/lib/tipus";

/* Estat discret: punt de color + text, sense emojis. */
const ESTATS: Record<EstatPla, { text: string; punt: string; text_c: string }> = {
  pendent: { text: "Pendent", punt: "bg-stone-300", text_c: "text-stone-500" },
  pista: { text: "Pista", punt: "bg-groc-400", text_c: "text-groc-700" },
  anunciat: { text: "Anunciat", punt: "bg-cotorra-500", text_c: "text-cotorra-700" },
  fet: { text: "Fet", punt: "bg-tinta", text_c: "text-stone-700" },
};

export function EtiquetaEstat({ estat }: { estat: EstatPla }) {
  const e = ESTATS[estat];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${e.text_c}`}>
      <span className={`size-1.5 rounded-full ${e.punt}`} aria-hidden />
      {e.text}
    </span>
  );
}
