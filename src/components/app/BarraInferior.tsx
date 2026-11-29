"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, ScrollText, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/", text: "Inici", Icona: House },
  { href: "/calendari", text: "Calendari", Icona: CalendarDays },
  { href: "/normes", text: "Normes", Icona: ScrollText },
  { href: "/perfil", text: "Perfil", Icona: UserRound },
] as const;

/** Barra de navegació fixa a baix (amb marge per a la barra de l'iPhone). */
export function BarraInferior() {
  const path = usePathname();
  // Pantalles a pantalla completa (sorteig i onboarding): sense barra.
  if (/^\/(sorteig|benvinguda)/.test(path)) return null;
  return (
    <nav
      aria-label="Navegació principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200/80 bg-crema/90 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ href, text, Icona }) => {
          const actiu = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actiu ? "page" : undefined}
                className={`flex min-h-15 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  actiu ? "text-cotorra-800" : "text-stone-400 hover:text-stone-600"
                }`}
              >
                <Icona className="size-[22px]" strokeWidth={actiu ? 2.1 : 1.7} aria-hidden />
                {text}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
