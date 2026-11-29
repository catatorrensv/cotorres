/**
 * Utilitats de temps. Tota l'app treballa en hora de Madrid, sigui quina
 * sigui la zona del dispositiu.
 */
export const ZONA = "Europe/Madrid";
const DIA_MS = 24 * 60 * 60 * 1000;

/** Parts (any, mes 1-12, dia, hora, minut) d'una data en hora de Madrid. */
export function partsMadrid(d: Date) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    any: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour),
    minut: Number(p.minute),
  };
}

/** Desfasament (minuts) de Madrid respecte d'UTC en un instant donat. */
function desfasMadrid(d: Date): number {
  const p = partsMadrid(d);
  const comUtc = Date.UTC(p.any, p.mes - 1, p.dia, p.hora, p.minut);
  return Math.round((comUtc - Math.floor(d.getTime() / 60000) * 60000) / 60000);
}

/**
 * Converteix "2027-01-23T18:00" (valor d'un <input type="datetime-local">),
 * interpretat com a hora de Madrid, a un Date.
 */
export function madridADate(local: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) throw new Error(`Data no vàlida: ${local}`);
  const [, y, mo, d, h, mi] = m.map(Number);
  const aprox = Date.UTC(y, mo - 1, d, h, mi);
  let res = new Date(aprox - desfasMadrid(new Date(aprox)) * 60000);
  // Segona passada per als canvis d'hora (DST).
  res = new Date(aprox - desfasMadrid(res) * 60000);
  return res;
}

/** Date → "2027-01-23T18:00" en hora de Madrid (per omplir inputs). */
export function dateAMadrid(d: Date): string {
  const p = partsMadrid(d);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${p.any}-${z(p.mes)}-${z(p.dia)}T${z(p.hora)}:${z(p.minut)}`;
}

/** Diferència en dies naturals (a Madrid) entre dues dates, en valor absolut. */
export function diesEntre(a: Date, b: Date): number {
  const pa = partsMadrid(a);
  const pb = partsMadrid(b);
  return Math.abs(
    Math.round((Date.UTC(pa.any, pa.mes - 1, pa.dia) - Date.UTC(pb.any, pb.mes - 1, pb.dia)) / DIA_MS),
  );
}

export const MESOS = [
  "gener", "febrer", "març", "abril", "maig", "juny",
  "juliol", "agost", "setembre", "octubre", "novembre", "desembre",
] as const;

/** "de gener", "d'abril", "d'agost", "d'octubre". */
export function deMes(mes: number): string {
  const nom = MESOS[mes - 1];
  return /^[aeiou]/.test(nom) ? `d'${nom}` : `de ${nom}`;
}

const fmtData = new Intl.DateTimeFormat("ca-ES", {
  timeZone: ZONA, weekday: "long", day: "numeric", month: "long",
});
const fmtHora = new Intl.DateTimeFormat("ca-ES", {
  timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** "dissabte, 23 de gener" */
export function formatData(d: Date): string {
  return fmtData.format(d);
}
/** "18:00" */
export function formatHora(d: Date): string {
  return fmtHora.format(d);
}
