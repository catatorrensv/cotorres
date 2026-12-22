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
        De gener a agost organitza una cotorra sola (ordre per sorteig es 31 de desembre). De setembre a
        desembre organitza una parella (parelles i mesos per sorteig a finals d&apos;agost). Així, totes
        organitzam exactament 2 plans.
      </>
    ),
  },
  {
    titol: "Pressupost",
    text: (
      <>
        100 € per persona per cada bloc de 3 plans: gen–mar, abr–jun, jul–set i oct–des (400 € s&apos;any).
        Si un pla és car, es següents des bloc s&apos;han d&apos;ajustar a allò que queda. Es cost ho inclou tot.
        Si en un bloc sobren doblers, passen al bloc següent; si se&apos;n gasten més, no es descompten del següent.
      </>
    ),
    app: "S'app t'avisa si un pla supera allò que queda al bloc, i sa guardiola mostra es desglossament per pla.",
  },
  {
    titol: "Temps juntes",
    text: (
      <>
        Encara que s&apos;activitat duri una hora, es pla s&apos;ha de poder allargar per passar una estona
        juntes: un sopar, un berenar, una copa…
      </>
    ),
  },
  {
    titol: "Confirmar assistència i pla extra",
    text: (
      <>
        Cada cotorra diu si hi va o no abans de sa data límit que posa s&apos;organitzadora. Es pla pot tenir un{" "}
        <strong>pla extra</strong> opcional (un sopar, una copa…) que va <strong>fora de pressupost</strong>: cadascuna
        tria si s&apos;hi queda.
      </>
    ),
    app: "S'app no deixa respondre un cop passada sa data límit.",
  },
  {
    titol: "Anunci amb antelació",
    text: (
      <>
        S&apos;organitzadora tria qualsevol dia des seu mes i ha d&apos;anunciar es pla com a mínim{" "}
        <strong>7 dies abans</strong>. Abans pot publicar una pista misteriosa per fer-nos patir.
      </>
    ),
    app: "S'app no deixa anunciar un pla amb menys de 7 dies.",
  },
  {
    titol: "Flexibilitat de data",
    text: (
      <>
        Un cop anunciat, es pla només es pot moure com a màxim <strong>7 dies endavant o enrere</strong>{" "}
        respecte de sa data anunciada.
      </>
    ),
    app: "S'app no deixa moure'l més enllà.",
  },
  {
    titol: "Comodí",
    text: (
      <>
        Cada cotorra té 1 comodí a s&apos;any per intercanviar es seu mes individual (gener–agost) amb es
        d&apos;una altra. S&apos;altra l&apos;ha d&apos;acceptar a s&apos;app.
      </>
    ),
  },
  {
    titol: "Puntuació",
    text: (
      <>
        Després de cada pla, ses que hi han anat el puntuen d&apos;1 a 10 en 5 criteris: originalitat,
        temps de qualitat juntes, organització, relació qualitat-preu i factor record. Ningú puntua es seus
        propis plans, i qui no hi ha pogut anar no vota. Es vots són secrets fins que han votat totes (o
        passen 7 dies).
      </>
    ),
  },
  {
    titol: "Premis",
    text: (
      <>
        Sa nota anual de cada una és sa mitjana des seus 2 plans (es de parella compta igual per a ses
        dues). En cas d&apos;empat guanya qui tingui més nota en &quot;temps de qualitat juntes&quot;.
        <br />
        Sa <strong>Cotorra d&apos;Or</strong> per a sa guanyadora, sa <strong>Cotorra de Plata</strong> per a sa
        millor parella i, de <strong>penyora</strong>, sa darrera convida a berenar sa guanyadora.
      </>
    ),
  },
];

export default function NormesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="pt-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">Ses regles de sa gàbia</p>
        <h1 className="mt-1.5 text-[34px] leading-tight font-normal">Normes des joc</h1>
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
