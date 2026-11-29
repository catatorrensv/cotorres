import type { HTMLAttributes } from "react";

/** Superfície bàsica: blanc càlid, vora fina i ombra mínima. */
export function Targeta({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={`rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_1px_2px_rgb(28_25_23/0.04)] ${className}`}
    />
  );
}

/** Capçalera de secció: etiqueta petita en versaletes + títol opcional. */
export function Seccio({ etiqueta, children, accio }: { etiqueta: string; children?: React.ReactNode; accio?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">{etiqueta}</p>
        {children && <h2 className="mt-1 text-xl font-medium text-tinta">{children}</h2>}
      </div>
      {accio}
    </div>
  );
}
