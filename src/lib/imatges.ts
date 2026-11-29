/**
 * Compressió d'imatges al navegador abans de pujar-les (per no omplir
 * l'emmagatzematge gratuït de Supabase).
 */
export async function comprimirImatge(
  fitxer: File,
  { maxCostat = 1600, quadrat = false, qualitat = 0.82 }: { maxCostat?: number; quadrat?: boolean; qualitat?: number } = {},
): Promise<{ blob: Blob; amplada: number; alcada: number }> {
  const bmp = await createImageBitmap(fitxer, { imageOrientation: "from-image" });
  let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (quadrat) {
    const c = Math.min(sw, sh);
    sx = (sw - c) / 2;
    sy = (sh - c) / 2;
    sw = sh = c;
  }
  const escala = Math.min(1, maxCostat / Math.max(sw, sh));
  const amplada = Math.round(sw * escala);
  const alcada = Math.round(sh * escala);
  const canvas = document.createElement("canvas");
  canvas.width = amplada;
  canvas.height = alcada;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, amplada, alcada);
  bmp.close();
  const blob = await new Promise<Blob>((ok, ko) =>
    canvas.toBlob((b) => (b ? ok(b) : ko(new Error("No s'ha pogut comprimir la imatge"))), "image/jpeg", qualitat),
  );
  return { blob, amplada, alcada };
}
