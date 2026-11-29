/**
 * Generació de calendaris iCalendar (.ics, RFC 5545) i enllaços a Google
 * Calendar. Sense dependències.
 */
export type EsdevenimentCal = {
  uid: string;
  titol: string;
  descripcio?: string | null;
  lloc?: string | null;
  url?: string | null;
  inici: Date;
  final?: Date | null;
  actualitzat?: Date | null;
};

const HORES_PER_DEFECTE = 3;

function finalDe(e: EsdevenimentCal): Date {
  return e.final ?? new Date(e.inici.getTime() + HORES_PER_DEFECTE * 3600 * 1000);
}

/** 20270123T170000Z */
function dataUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapa(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Les línies .ics no poden passar de 75 octets: es pleguen amb CRLF + espai. */
function plega(linia: string): string {
  const bytes = new TextEncoder().encode(linia);
  if (bytes.length <= 75) return linia;
  const trossos: string[] = [];
  let actual = "";
  let mida = 0;
  for (const ch of linia) {
    const m = new TextEncoder().encode(ch).length;
    if (mida + m > (trossos.length ? 74 : 75)) {
      trossos.push(actual);
      actual = "";
      mida = 0;
    }
    actual += ch;
    mida += m;
  }
  trossos.push(actual);
  return trossos.join("\r\n ");
}

export function generaIcs(esdeveniments: EsdevenimentCal[], nomCalendari = "Cotorrades 🦜"): string {
  const ara = dataUtc(new Date());
  const linies = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cotorrades//CA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapa(nomCalendari)}`,
    "X-WR-TIMEZONE:Europe/Madrid",
    // Demana als calendaris que refresquin sovint (Apple ho respecta;
    // Google fa el que vol: entre 12 i 24 h).
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of esdeveniments) {
    linies.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${ara}`,
      `LAST-MODIFIED:${dataUtc(e.actualitzat ?? new Date())}`,
      `DTSTART:${dataUtc(e.inici)}`,
      `DTEND:${dataUtc(finalDe(e))}`,
      `SUMMARY:${escapa(e.titol)}`,
    );
    if (e.descripcio) linies.push(`DESCRIPTION:${escapa(e.descripcio)}`);
    if (e.lloc) linies.push(`LOCATION:${escapa(e.lloc)}`);
    if (e.url) linies.push(`URL:${e.url}`);
    linies.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapa(e.titol)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  linies.push("END:VCALENDAR");
  return linies.map(plega).join("\r\n") + "\r\n";
}

/** Enllaç "Afegir a Google Calendar" per a un esdeveniment. */
export function enllacGoogle(e: EsdevenimentCal): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.titol,
    dates: `${dataUtc(e.inici)}/${dataUtc(finalDe(e))}`,
    ctz: "Europe/Madrid",
  });
  const detalls = [e.descripcio, e.url].filter(Boolean).join("\n\n");
  if (detalls) p.set("details", detalls);
  if (e.lloc) p.set("location", e.lloc);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Enllaços de subscripció a partir de la URL https del calendari. */
export function enllacosSubscripcio(urlHttps: string) {
  const webcal = urlHttps.replace(/^https?:\/\//, "webcal://");
  return {
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    https: urlHttps,
  };
}
