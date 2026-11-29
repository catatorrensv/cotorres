"use client";

import { useActionState } from "react";
import { Boto } from "@/components/ui/Boto";
import { enviarCodi, verificarCodi, type EstatEntrar } from "./actions";

const INICIAL: EstatEntrar = { pas: "correu" };

export function FormulariEntrar({ invitacio }: { invitacio?: string }) {
  const [estatCorreu, accioCorreu, enviant] = useActionState(enviarCodi, INICIAL);
  const [estatCodi, accioCodi, verificant] = useActionState(verificarCodi, INICIAL);

  if (estatCorreu.pas === "codi") {
    return (
      <form action={accioCodi} className="flex flex-col gap-4 animate-apareix">
        <p className="text-center">
          T&apos;hem enviat un codi de 6 xifres a <strong>{estatCorreu.email}</strong>.
          <br />
          <span className="text-sm text-tinta/70">Mira també la carpeta de correu brossa.</span>
        </p>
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
          className="h-16 rounded-2xl bg-white text-center font-display text-3xl tracking-[0.4em] ring-2 ring-cotorra-200 focus:outline-none focus:ring-cotorra-500"
        />
        {estatCodi.error && <p role="alert" className="text-center text-coral-600">{estatCodi.error}</p>}
        <Boto type="submit" disabled={verificant}>{verificant ? "Comprovant…" : "Entrar"}</Boto>
      </form>
    );
  }

  return (
    <form action={accioCorreu} className="flex flex-col gap-4">
      {invitacio && <input type="hidden" name="invitacio" value={invitacio} />}
      <label htmlFor="email" className="font-semibold">El teu correu</label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        defaultValue={estatCorreu.email}
        placeholder="nom@exemple.com"
        className="h-14 rounded-2xl bg-white px-4 text-lg ring-2 ring-cotorra-200 focus:outline-none focus:ring-cotorra-500"
      />
      {estatCorreu.error && <p role="alert" className="text-coral-600">{estatCorreu.error}</p>}
      <Boto type="submit" disabled={enviant}>{enviant ? "Enviant…" : "Envia'm el codi"}</Boto>
      <p className="text-center text-sm text-tinta/70">
        Sense contrasenyes: et farem arribar un codi per correu.
      </p>
    </form>
  );
}
