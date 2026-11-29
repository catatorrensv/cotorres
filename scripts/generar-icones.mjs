/**
 * Genera les icones PNG de la PWA a partir de public/icones/mascota.svg.
 * Ús: node scripts/generar-icones.mjs   (fa servir Playwright/Chromium)
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Cal Playwright: npx playwright install chromium");
  process.exit(1);
}

const svg = readFileSync(new URL("../public/icones/mascota.svg", import.meta.url), "utf8");
const dir = new URL("../public/icones/", import.meta.url).pathname;

// mida, fitxer, mida de la mascota respecte del total, cantonades arrodonides
const ICONES = [
  [192, "icona-192.png", 0.78, true],
  [512, "icona-512.png", 0.78, true],
  [512, "icona-maskable-512.png", 0.62, false], // zona segura per a Android
  [180, "apple-touch-icon.png", 0.74, false], // iOS ja arrodoneix
  [32, "favicon-32.png", 0.9, true],
];

const browser = await chromium.launch();
for (const [mida, nom, escala, arrodonida] of ICONES) {
  const page = await browser.newPage({ viewport: { width: mida, height: mida } });
  await page.setContent(`
    <html><body style="margin:0;background:transparent">
      <div style="width:${mida}px;height:${mida}px;display:grid;place-items:center;
                  border-radius:${arrodonida ? mida * 0.22 : 0}px;
                  background:radial-gradient(circle at 50% 35%, #FFE27A, #FFC93C 70%)">
        <div style="width:${mida * escala}px;height:${mida * escala}px">${svg.replace("<svg ", '<svg width="100%" height="100%" ')}</div>
      </div>
    </body></html>`);
  await page.screenshot({ path: dir + nom, omitBackground: true });
  await page.close();
  console.log("✔", nom);
}
await browser.close();
