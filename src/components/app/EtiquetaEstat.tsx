import type { EstatPla } from "@/lib/tipus";

const ESTATS: Record<EstatPla, { text: string; classes: string }> = {
  pendent: { text: "Pendent", classes: "bg-black/5 text-tinta/70" },
  pista: { text: "🔮 Pista", classes: "bg-groc-100 text-groc-600" },
  anunciat: { text: "📣 Anunciat", classes: "bg-cotorra-100 text-cotorra-700" },
  fet: { text: "✅ Fet", classes: "bg-cotorra-500 text-white" },
};

export function EtiquetaEstat({ estat }: { estat: EstatPla }) {
  const e = ESTATS[estat];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${e.classes}`}>{e.text}</span>;
}
