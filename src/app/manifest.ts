import type { MetadataRoute } from "next";

/** Manifest de la PWA (permet "Afegir a la pantalla d'inici"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cotorrades",
    short_name: "Cotorrades",
    description: "Un pla cada mes, ses 8 cotorres juntes",
    lang: "ca",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f4ef",
    theme_color: "#f6f4ef",
    icons: [
      { src: "/icones/icona-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icona-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/icona-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
