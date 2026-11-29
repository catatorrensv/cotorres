import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Normes" };

/**
 * Les normes del joc. Les que tenen la marca «L'app ho controla» les fa complir l'app automàticament.
 * Si canvies alguna norma, revisa també src/lib/regles/normes.ts i les
 * funcions SQL de supabase/migrations.
 */
const NORMES: { titol: string; text: React.ReactNode; app?: string }[] = [
  {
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
    titol: "Temps juntes",
    text: (
      <>
        Encara que l&apos;activitat duri una hora, el pla s&apos;ha de poder allargar per passar una estona
        juntes: un sopar, un berenar, una copa…
      </>
    ),
  },
  {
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
    titol: "Comodí",
    text: (
      <>
        Cada cotorra té 1 comodí a l&apos;any per intercanviar el seu mes individual (gener–agost) amb el
        d&apos;una altra. L&apos;altra l&apos;ha d&apos;acceptar a l&apos;app.
      </>
    ),
  },
  {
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
    titol: "Premis",
    text: (
      <>
        La nota anual de cada una és la mitjana dels seus 2 plans (el de parella compta igual per a les
        dues). En cas d&apos;empat guanya qui tingui més nota en &quot;temps de qualitat juntes&quot;.
        <br />
        La <strong>Cotorra d&apos;Or</strong> per a la guanyadora, la <strong>Cotorra de Plata</strong> per a la
        millor parella i, de <strong>penyora</strong>, la darrera convida a berenar la guanyadora.
      </>
    ),
  },
];

export default function NormesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="pt-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Les regles de la gàbia</p>
        <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Normes del joc</h1>
      </header>
      <ol className="divide-y divide-stone-100 rounded-2xl border border-stone-200/80 bg-white">
        {NORMES.map((n, i) => (
          <li key={n.titol} className="flex gap-4 p-5">
            <span className="font-display text-2xl leading-none font-light text-cotorra-600 tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg leading-snug font-normal">{n.titol}</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-stone-600">{n.text}</p>
              {n.app && (
                <p className="mt-3 flex items-start gap-1.5 text-[13px] text-cotorra-700">
                  <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden /> {n.app}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
