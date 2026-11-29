import type { Metadata } from "next";
import { Mascota } from "@/components/Mascota";
import { Targeta } from "@/components/ui/Targeta";

export const metadata: Metadata = { title: "Normes" };

/**
 * Les normes del joc. Les marcades amb ✅ les fa complir l'app automàticament.
 * Si canvies alguna norma, revisa també src/lib/regles/normes.ts i les
 * funcions SQL de supabase/migrations.
 */
const NORMES: { emoji: string; titol: string; text: React.ReactNode; app?: string }[] = [
  {
    emoji: "🗓️",
    titol: "Un pla cada mes",
    text: (
      <>
        De gener a agost organitza una cotorra sola (ordre per sorteig el 31 de desembre). De setembre a
        desembre organitza una parella (parelles i mesos per sorteig a finals d&apos;agost). Així, totes
        organitzem exactament 2 plans.
      </>
    ),
  },
  {
    emoji: "💶",
    titol: "Pressupost",
    text: (
      <>
        100 € per persona per cada bloc de 3 plans: gen–mar, abr–jun, jul–set i oct–des (400 € l&apos;any).
        Si un pla és car, els següents del bloc s&apos;han d&apos;ajustar al que queda. El cost ho inclou tot.
      </>
    ),
    app: "L'app t'avisa si un pla supera el que queda al bloc.",
  },
  {
    emoji: "🥂",
    titol: "Temps juntes",
    text: (
      <>
        Encara que l&apos;activitat duri una hora, el pla s&apos;ha de poder allargar per passar una estona
        juntes: un sopar, un berenar, una copa…
      </>
    ),
  },
  {
    emoji: "📣",
    titol: "Anunci amb antelació",
    text: (
      <>
        L&apos;organitzadora tria qualsevol dia del seu mes i ha d&apos;anunciar el pla com a mínim{" "}
        <strong>7 dies abans</strong>. Abans pot publicar una pista misteriosa per fer-nos patir.
      </>
    ),
    app: "L'app no deixa anunciar un pla amb menys de 7 dies.",
  },
  {
    emoji: "↔️",
    titol: "Flexibilitat de data",
    text: (
      <>
        Un cop anunciat, el pla només es pot moure com a màxim <strong>7 dies endavant o enrere</strong>{" "}
        respecte de la data anunciada.
      </>
    ),
    app: "L'app no deixa moure'l més enllà.",
  },
  {
    emoji: "🃏",
    titol: "Comodí",
    text: (
      <>
        Cada cotorra té 1 comodí a l&apos;any per intercanviar el seu mes individual (gener–agost) amb el
        d&apos;una altra. L&apos;altra l&apos;ha d&apos;acceptar a l&apos;app.
      </>
    ),
  },
  {
    emoji: "⭐",
    titol: "Puntuació",
    text: (
      <>
        Després de cada pla, les que hi han anat el puntuen de l&apos;1 al 10 en 5 criteris: originalitat,
        temps de qualitat juntes, organització, relació qualitat-preu i factor record. Ningú puntua els seus
        propis plans, i qui no hi ha pogut anar no vota. Els vots són secrets fins que han votat totes (o
        passen 7 dies).
      </>
    ),
  },
  {
    emoji: "🏆",
    titol: "Premis",
    text: (
      <>
        La nota anual de cada una és la mitjana dels seus 2 plans (el de parella compta igual per a les
        dues). En cas d&apos;empat guanya qui tingui més nota en &quot;temps de qualitat juntes&quot;.
        <br />
        🥇 <strong>Cotorra d&apos;Or</strong> per a la guanyadora · 🥈 <strong>Cotorra de Plata</strong> per a
        la millor parella · 🍰 <strong>Penyora</strong>: la darrera convida a berenar la guanyadora.
      </>
    ),
  },
];

export default function NormesPage() {
  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Mascota className="size-14" />
        <h1 className="text-3xl font-semibold text-cotorra-700">Normes del joc</h1>
      </header>
      <ol className="flex flex-col gap-3">
        {NORMES.map((n, i) => (
          <li key={n.titol}>
            <Targeta className="animate-apareix" style={{ animationDelay: `${i * 40}ms` }}>
              <h2 className="flex items-center gap-2 text-xl font-semibold">
                <span aria-hidden>{n.emoji}</span> {n.titol}
              </h2>
              <p className="mt-2 leading-relaxed">{n.text}</p>
              {n.app && (
                <p className="mt-3 rounded-xl bg-cotorra-50 px-3 py-2 text-sm text-cotorra-800">✅ {n.app}</p>
              )}
            </Targeta>
          </li>
        ))}
      </ol>
    </div>
  );
}
