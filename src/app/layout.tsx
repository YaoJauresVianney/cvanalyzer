import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

// Téléchargée au build et servie par l'application : le navigateur n'appelle pas Google.
const jost = Jost({ subsets: ["latin"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: "CV Analyzer",
  description:
    "Importez votre CV : un agent IA relève vos compétences, repère les faiblesses et propose des améliorations prêtes à copier.",
};

export const viewport: Viewport = { themeColor: "#f4f5f3", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={jost.variable}>
      <body>{children}</body>
    </html>
  );
}
