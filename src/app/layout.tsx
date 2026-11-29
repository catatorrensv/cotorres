import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

// Tipografies arrodonides i amables.
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Cotorrades", template: "%s · Cotorrades" },
  description: "Un pla cada mes, les 8 cotorres juntes 🦜",
  applicationName: "Cotorrades",
  appleWebApp: { capable: true, title: "Cotorrades", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icones/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icones/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#2db55d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ca" className={`${nunito.variable} ${fredoka.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
