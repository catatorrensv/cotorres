/**
 * Petites ajudes de català.
 */

/**
 * Article personal davant d'un nom femení: "la Marta", "l'Antònia",
 * "l'Espe", però "la Irene" (i/u àtones no s'apostrofen davant de "la").
 */
export function ambArticle(nom: string): string {
  const n = nom.trim();
  if (/^h?[aeoàèéòóíú]/i.test(n)) return `l'${n}`;
  return `la ${n}`;
}

/** "de la Marta", "de l'Antònia" */
export function deNom(nom: string): string {
  return `de ${ambArticle(nom)}`;
}

/** Uneix noms: "la Marta i l'Espe". */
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
