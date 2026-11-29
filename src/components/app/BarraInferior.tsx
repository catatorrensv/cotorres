"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", text: "Inici", icona: "🏠" },
  { href: "/calendari", text: "Calendari", icona: "📅" },
  { href: "/normes", text: "Normes", icona: "📜" },
  { href: "/perfil", text: "Perfil", icona: "🦜" },
] as const;

/** Barra de navegació fixa a baix (amb marge per a la barra de l'iPhone). */
export function BarraInferior() {
  const path = usePathname();
  return (
    <nav
      aria-label="Navegació principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((it) => {
          const actiu = it.href === "/" ? path === "/" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={actiu ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                  actiu ? "text-cotorra-600" : "text-tinta/60"
                }`}
              >
                <span aria-hidden className={`text-2xl transition ${actiu ? "scale-110" : "grayscale-[0.4]"}`}>
                  {it.icona}
                </span>
                {it.text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
