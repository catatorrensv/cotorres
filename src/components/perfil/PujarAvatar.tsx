"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { createClient } from "@/lib/supabase/client";
import { comprimirImatge } from "@/lib/imatges";
import { desarAvatar } from "@/app/(app)/perfil/actions";

/** Foto de perfil: es retalla en quadrat, es redueix a 512 px i es puja. */
export function PujarAvatar({ perfil }: { perfil: { id: string; nom: string; avatar_path: string | null; ordre: number } }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [estat, setEstat] = useState<string | null>(null);
  const [pujant, setPujant] = useState(false);

  async function onFitxer(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPujant(true);
    setEstat("Pujant…");
    try {
      const { blob } = await comprimirImatge(f, { maxCostat: 512, quadrat: true });
      const path = `${perfil.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await createClient().storage.from("avatars").upload(path, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      });
      if (error) throw error;
      const r = await desarAvatar(path);
      setEstat(r?.error ?? r?.ok ?? null);
      router.refresh();
    } catch {
      setEstat("No s'ha pogut pujar la foto. Prova amb una altra.");
    } finally {
      setPujant(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pujant}
        className="relative rounded-full transition active:scale-95"
        aria-label="Canviar la foto de perfil"
      >
        <Avatar nom={perfil.nom} path={perfil.avatar_path} ordre={perfil.ordre} className="size-24 text-4xl" anell="ring-crema" />
        <span className="absolute right-0.5 bottom-0.5 grid size-8 place-items-center rounded-full bg-tinta text-white ring-3 ring-crema" aria-hidden>
          <Camera className="size-4" />
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={onFitxer} />
      {estat && <p role="status" className="text-sm text-stone-500">{estat}</p>}
    </div>
  );
}
