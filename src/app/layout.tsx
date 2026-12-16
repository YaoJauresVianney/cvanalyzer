import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Analyzer",
  description:
    "Importez votre CV : un agent IA relève vos compétences, repère les faiblesses et propose des améliorations prêtes à copier.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
