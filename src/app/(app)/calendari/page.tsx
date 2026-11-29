import type { Metadata } from "next";
import { Aviat } from "@/components/app/Aviat";

export const metadata: Metadata = { title: "Calendari" };

export default function CalendariPage() {
  return <Aviat titol="Calendari de l'any" text="Aquí hi haurà els 12 mesos amb qui organitza cada pla. Arriba a la Fase 1!" />;
}
