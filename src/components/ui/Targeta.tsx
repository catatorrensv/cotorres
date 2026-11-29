import type { HTMLAttributes } from "react";

export function Targeta({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 ${className}`} />;
}
