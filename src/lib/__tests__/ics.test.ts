import { describe, expect, it } from "vitest";
import { enllacGoogle, enllacosSubscripcio, generaIcs } from "../ics";

const e = {
  uid: "pla-1@cotorrades",
  titol: "Tast de vins, amb sopar; i molt més",
  descripcio: "Línia 1\nLínia 2 amb una descripció prou llarga per obligar a plegar la línia del fitxer ics perquè passa de 75 octets",
  lloc: "Binissalem",
  inici: new Date("2027-01-23T17:00:00Z"),
};

describe("ics", () => {
  const ics = generaIcs([e]);
  it("té l'estructura bàsica amb CRLF", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20270123T170000Z");
    expect(ics).toContain("DTEND:20270123T200000Z"); // 3 h per defecte
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });
  it("escapa comes, punts i comes i salts de línia", () => {
    expect(ics).toContain("SUMMARY:Tast de vins\\, amb sopar\; i molt més");
    expect(ics).toContain("Línia 1\\nLínia 2");
  });
  it("cap línia passa de 75 octets", () => {
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });
  it("enllaços de Google i subscripció", () => {
    expect(enllacGoogle(e)).toContain("dates=20270123T170000Z%2F20270123T200000Z");
    const s = enllacosSubscripcio("https://cotorrades.vercel.app/api/cal/abc.ics");
    expect(s.webcal).toBe("webcal://cotorrades.vercel.app/api/cal/abc.ics");
    expect(s.google).toContain("cid=webcal%3A%2F%2Fcotorrades");
  });
});
