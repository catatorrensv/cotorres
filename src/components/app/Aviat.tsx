import { Mascota } from "@/components/Mascota";

/** Estat buit per a pantalles que encara s'estan construint. */
export function Aviat({ titol, text }: { titol: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Mascota className="size-20" />
      <h1 className="text-2xl font-medium">{titol}</h1>
      <p className="max-w-xs text-stone-500">{text}</p>
    </div>
  );
}
