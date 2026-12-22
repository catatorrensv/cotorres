import { describe, expect, it } from "vitest";
import { blocDeMes, errorAnunci, errorDataDinsMes, errorMoure, mesosDelBloc, tipusDeMes } from "../regles/normes";
import { dateAMadrid, deMes, diesEntre, madridADate } from "../regles/temps";
import { ambArticle, iNoms } from "../text";

describe("temps (Europe/Madrid)", () => {
  it("converteix hora local de Madrid a UTC a l'hivern i a l'estiu", () => {
    expect(madridADate("2027-01-23T18:00").toISOString()).toBe("2027-01-23T17:00:00.000Z");
    expect(madridADate("2027-07-10T18:00").toISOString()).toBe("2027-07-10T16:00:00.000Z");
  });
  it("fa el camí d'anada i tornada", () => {
    expect(dateAMadrid(madridADate("2027-03-28T03:30"))).toBe("2027-03-28T03:30");
    expect(dateAMadrid(madridADate("2027-10-31T12:00"))).toBe("2027-10-31T12:00");
  });
  it("compta dies naturals a Madrid", () => {
    // 23:30 de Madrid del dia 1 i 00:30 del dia 2 → 1 dia de diferència
    expect(diesEntre(madridADate("2027-02-01T23:30"), madridADate("2027-02-02T00:30"))).toBe(1);
    expect(diesEntre(madridADate("2027-06-28T18:00"), madridADate("2027-07-05T10:00"))).toBe(7);
  });
  it("escriu 'de' o 'd'' davant del mes", () => {
    expect(deMes(1)).toBe("de gener");
    expect(deMes(4)).toBe("d'abril");
    expect(deMes(8)).toBe("d'agost");
    expect(deMes(10)).toBe("d'octubre");
  });
});

describe("estructura de l'any", () => {
  it("blocs de 3 mesos", () => {
    expect([1, 3, 4, 6, 7, 9, 10, 12].map(blocDeMes)).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
    expect(mesosDelBloc(3)).toEqual([7, 8, 9]);
  });
  it("gen–ago sola, set–des parella", () => {
    expect(tipusDeMes(8)).toBe("sola");
    expect(tipusDeMes(9)).toBe("parella");
  });
});

describe("normes de dates", () => {
  const ara = madridADate("2027-01-01T12:00");
  it("la data ha de ser dins del mes", () => {
    expect(errorDataDinsMes(madridADate("2027-01-31T23:00"), 2027, 1)).toBeNull();
    expect(errorDataDinsMes(madridADate("2027-02-01T00:30"), 2027, 1)).not.toBeNull();
  });
  it("cal anunciar 7 dies abans", () => {
    expect(errorAnunci(madridADate("2027-01-08T12:00"), ara)).toBeNull();
    expect(errorAnunci(madridADate("2027-01-08T11:59"), ara)).not.toBeNull();
  });
  it("només es pot moure ±7 dies de la data anunciada", () => {
    const anunciada = madridADate("2027-01-20T18:00");
    expect(errorMoure(madridADate("2027-01-27T21:00"), anunciada, ara)).toBeNull();
    expect(errorMoure(madridADate("2027-01-13T10:00"), anunciada, ara)).toBeNull();
    expect(errorMoure(madridADate("2027-01-28T10:00"), anunciada, ara)).not.toBeNull();
    expect(errorMoure(madridADate("2026-12-31T10:00"), anunciada, ara)).toMatch(/passat/);
  });
});

describe("català de Mallorca", () => {
  it("article personal balear (na / n')", () => {
    expect(ambArticle("Marta")).toBe("na Marta");
    expect(ambArticle("Antònia")).toBe("n'Antònia");
    expect(ambArticle("Espe")).toBe("n'Espe");
    expect(ambArticle("Irene")).toBe("na Irene");
    expect(ambArticle("Cataina")).toBe("na Cataina");
    expect(ambArticle("Catalina Arbona")).toBe("na Catalina Arbona");
  });
  it("llistes de noms", () => {
    expect(iNoms(["Marta", "Espe"])).toBe("na Marta i n'Espe");
    expect(iNoms(["Laura", "Antònia", "Irene"])).toBe("na Laura, n'Antònia i na Irene");
  });
});

import { guardiola, restantSensePla } from "../regles/normes";
describe("guardiola", () => {
  const plans = [
    { mes: 1, estat: "fet", cost_real: 35, cost_previst: 30 },
    { mes: 2, estat: "anunciat", cost_real: null, cost_previst: "20.00" },
    { mes: 3, estat: "pendent", cost_real: null, cost_previst: null },
    { mes: 4, estat: "pendent", cost_real: null, cost_previst: null },
  ];
  it("suma el cost real (o el previst) i suggereix per als plans pendents", () => {
    const [b1] = guardiola(plans);
    expect(b1).toMatchObject({ pressupost: 100, gastat: 55, restant: 45, pendents: 1, perPla: 45 });
    expect(b1.plans.map((p) => p.tipus)).toEqual(["real", "previst", null]);
  });
  it("el sobrant passa al bloc següent quan el bloc està tancat", () => {
    const tot = [
      { mes: 1, estat: "fet", cost_real: 35, cost_previst: null },
      { mes: 2, estat: "fet", cost_real: 20, cost_previst: null },
      { mes: 3, estat: "fet", cost_real: 25, cost_previst: null },
    ];
    const [b1, b2] = guardiola(tot);
    expect(b1).toMatchObject({ restant: 20, tancat: true });
    expect(b2).toMatchObject({ arrossegat: 20, pressupost: 120, perPla: 40, esperaSobrant: false });
  });
  it("si el bloc anterior no s'ha tancat, encara no arrossega res", () => {
    const [, b2] = guardiola(plans);
    expect(b2).toMatchObject({ arrossegat: 0, pressupost: 100, esperaSobrant: true });
  });
  it("si un bloc es passa, no es descompta del següent", () => {
    const car = [1, 2, 3].map((mes) => ({ mes, estat: "fet", cost_real: mes === 1 ? 130 : 0, cost_previst: null }));
    const [b1, b2] = guardiola(car);
    expect(b1.restant).toBe(-30);
    expect(b2).toMatchObject({ arrossegat: 0, pressupost: 100 });
  });
  it("calcula el que queda sense el pla que s'edita", () => {
    expect(restantSensePla(plans, 2)).toBe(65);
  });
});
