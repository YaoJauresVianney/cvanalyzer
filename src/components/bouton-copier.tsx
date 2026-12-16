"use client";

import { useState } from "react";
import { Bouton } from "./bouton";

const LIBELLES = { repos: "Copier le texte", copie: "Texte copié", bloque: "Copie bloquée" };

export function BoutonCopier({ texte }: { texte: string }) {
  const [etat, setEtat] = useState<keyof typeof LIBELLES>("repos");

  async function copier() {
    try {
      await navigator.clipboard.writeText(texte); // absent hors HTTPS : lève aussi une erreur
      setEtat("copie");
    } catch {
      setEtat("bloque");
    }
    setTimeout(() => setEtat("repos"), 2200);
  }

  return (
    <>
      <Bouton variante="contour" className="min-w-[160px]" onClick={copier}>
        {LIBELLES[etat]}
      </Bouton>
      <span role="status" className="sr-only">
        {etat !== "repos" && LIBELLES[etat]}
      </span>
    </>
  );
}
