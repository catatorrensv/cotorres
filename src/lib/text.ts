/**
 * Petites ajudes de català, en la varietat de Mallorca (som de Mallorca i
 * salam): article personal "na", article salat "sa/es", etc.
 */

/**
 * Article personal balear davant d'un nom femení: "na Marta", "na Cataina",
 * però "n'Antònia" i "n'Espe" (s'apostrofa davant vocal o h + vocal).
 * Com amb l'article "la", no s'apostrofa davant d'i/u àtones: "na Irene".
 * Si cal, es poden fixar formes concretes a EXCEPCIONS.
 */
const EXCEPCIONS: Record<string, string> = {};

export function ambArticle(nom: string): string {
  const n = nom.trim();
  if (EXCEPCIONS[n]) return EXCEPCIONS[n];
  if (/^h?[aeoàèéòóíú]/i.test(n)) return `n'${n}`;
  return `na ${n}`;
}

/** "de na Marta", "de n'Antònia" */
export function deNom(nom: string): string {
  return `de ${ambArticle(nom)}`;
}

/** Uneix noms: "na Marta i n'Espe". */
export function iNoms(noms: string[]): string {
  const amb = noms.map(ambArticle);
  if (amb.length <= 1) return amb.join("");
  return `${amb.slice(0, -1).join(", ")} i ${amb.at(-1)}`;
}

/** "35 €" en format català. */
export function euros(n: number): string {
  return new Intl.NumberFormat("ca-ES", {
    style: "currency", currency: "EUR", maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

/** Primera lletra en majúscula ("dissabte, 23 de gener" → "Dissabte, 23 de gener"). */
export function majuscula(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
