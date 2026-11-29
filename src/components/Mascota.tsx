/**
 * La cotorra de Cotorrades: il·lustració original en SVG.
 * Mateix dibuix que public/icones/mascota.svg (si en canvies un, canvia l'altre
 * i torna a generar les icones amb `node scripts/generar-icones.mjs`).
 */
type Props = {
  className?: string;
  /** Balanceig suau (estats buits, pantalles d'espera). */
  balanceja?: boolean;
  /** Text alternatiu; buit = decorativa. */
  titol?: string;
};

export function Mascota({ className = "size-24", balanceja = false, titol }: Props) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={`${className} ${balanceja ? "animate-balanceig origin-bottom" : ""}`}
      role={titol ? "img" : undefined}
      aria-hidden={titol ? undefined : true}
      aria-label={titol}
    >
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M118 150 L150 190 L132 192 L110 160 Z" fill="#1C5A3C" />
        <path d="M108 154 L128 194 L112 194 L100 160 Z" fill="#E9B949" />
        <path d="M86 40 C80 18 92 8 104 14 C98 22 98 30 102 38 Z" fill="#E9B949" />
        <path d="M98 38 C98 14 116 8 124 18 C114 22 110 30 110 40 Z" fill="#2E8A57" />
        <path d="M100 36 C140 36 158 70 152 108 C146 146 122 166 96 166 C66 166 48 144 50 110 C52 80 58 36 100 36 Z" fill="#2E8A57" />
        <path d="M78 112 C80 96 120 96 124 112 C128 136 112 156 98 156 C84 156 74 136 78 112 Z" fill="#A9CDB5" />
        <path d="M128 92 C150 98 156 128 140 148 C130 158 118 150 118 136 C118 118 116 100 128 92 Z" fill="#1C5A3C" />
        <path d="M128 112 C138 116 142 128 136 138" fill="none" stroke="#2E8A57" strokeWidth="4" />
        <circle cx="84" cy="97" r="8" fill="#F0A190" opacity="0.75" />
        <circle cx="96" cy="68" r="15" fill="#fff" />
        <circle cx="92" cy="70" r="8.5" fill="#1C1917" />
        <circle cx="89" cy="66.5" r="3" fill="#fff" />
        <path d="M70 70 C56 70 46 80 48 94 C50 104 58 106 62 100 C60 94 62 88 70 86 Z" fill="#E07A63" />
        <path d="M70 86 C64 88 62 94 64 98 C70 98 74 92 74 86 Z" fill="#B9533D" />
        <path d="M86 164 v10 M80 176 h12 M108 164 v10 M102 176 h12" stroke="#E07A63" strokeWidth="5" fill="none" />
      </g>
    </svg>
  );
}
