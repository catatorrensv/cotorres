"use client";

import { useActionState } from "react";
import { Boto } from "@/components/ui/Boto";
import { Missatge, classesInput } from "@/components/ui/Camp";
import { enviarCodi, verificarCodi, type EstatEntrar } from "./actions";

const INICIAL: EstatEntrar = { pas: "correu" };

export function FormulariEntrar({ invitacio }: { invitacio?: string }) {
  const [estatCorreu, accioCorreu, enviant] = useActionState(enviarCodi, INICIAL);
  const [estatCodi, accioCodi, verificant] = useActionState(verificarCodi, INICIAL);

  if (estatCorreu.pas === "codi") {
    return (
      <form action={accioCodi} className="flex flex-col gap-4 animate-apareix">
        <div className="text-center">
          <p>T&apos;hem enviat un codi de 6 xifres a</p>
          <p className="font-medium">{estatCorreu.email}</p>
          <p className="mt-2 text-sm text-stone-500">Si no el veus, mira la carpeta de correu brossa.</p>
        </div>
        <input type="hidden" name="email" value={estatCorreu.email} />
        <label className="sr-only" htmlFor="codi">Codi</label>
        <input
          id="codi"
          name="codi"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          required
          autoFocus
          placeholder="123456"
          className="h-16 rounded-xl border border-stone-300 bg-white text-center font-display text-[32px] font-light tracking-[0.35em] tabular-nums placeholder:text-stone-300 focus:border-cotorra-600 focus:outline-none focus:ring-3 focus:ring-cotorra-600/15"
        />
        <Missatge r={estatCodi.error ? { error: estatCodi.error } : null} />
        <Boto type="submit" disabled={verificant}>{verificant ? "Comprovant…" : "Entrar"}</Boto>
      </form>
    );
  }

  return (
    <form action={accioCorreu} className="flex flex-col gap-3">
      {invitacio && <input type="hidden" name="invitacio" value={invitacio} />}
      <label htmlFor="email" className="text-sm font-medium text-stone-700">Correu electrònic</label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        defaultValue={estatCorreu.email}
        placeholder="nom@exemple.com"
        className={`${classesInput} h-12`}
      />
      <Missatge r={estatCorreu.error ? { error: estatCorreu.error } : null} />
      <Boto type="submit" disabled={enviant}>{enviant ? "Enviant…" : "Envia'm el codi"}</Boto>
      <p className="text-center text-[13px] text-stone-500">Sense contrasenyes: t&apos;enviarem un codi per correu.</p>
    </form>
  );
}
