import { describe, expect, test } from "vitest";
import { decouper, type Marque } from "@/lib/apercu";
import { ecrireDuree, ecrireMois } from "@/lib/duree";
import { normaliserAvecPositions, trouver } from "@/lib/texte";

const CV = "PROFIL\nDynamique et\nmotivée.\n• Gestion des clients.";
const marque = (id: string, passage: string): Marque => ({
  id,
  ...trouver(normaliserAvecPositions(CV), passage)!,
});
/** « [a:texte] » pour un morceau cité par a, « {a:texte} » s'il a été remplacé. */
const dessiner = (...args: Parameters<typeof decouper>) =>
  decouper(...args).map((ligne) =>
    ligne
      .map(({ texte, ids, remplace }) => {
        if (remplace) return `{${ids}:${texte}}`;
        return ids.length ? `[${ids.join("+")}:${texte}]` : texte;
      })
      .join(""),
  );

describe("découpage de l'aperçu", () => {
  test("sans marque, garde le texte ligne par ligne", () => {
    expect(dessiner(CV, [], [])).toEqual(CV.split("\n"));
  });

  test("une citation peut tenir sur deux lignes", () => {
    expect(dessiner(CV, [marque("a", "dynamique et motivée")], [])).toEqual([
      "PROFIL",
      "[a:Dynamique et]",
      "[a:motivée].",
      "• Gestion des clients.",
    ]);
  });

  test("deux citations peuvent se chevaucher", () => {
    const marques = [marque("a", "Gestion des"), marque("b", "des clients")];
    expect(dessiner(CV, marques, []).at(-1)).toBe("• [a:Gestion ][a+b:des][b: clients].");
  });

  test("un remplacement efface le passage et ses marques, une seule fois", () => {
    const passage = marque("a", "Dynamique et motivée.");
    const lignes = dessiner(CV, [marque("b", "motivée"), passage], [
      { ...passage, texte: "Assistante\ncommerciale" },
    ]);
    expect(lignes).toEqual([
      "PROFIL",
      "{a:Assistante}",
      "{a:commerciale}",
      "• Gestion des clients.",
    ]);
  });
});

test("durées et mois en toutes lettres", () => {
  expect([0, 8, 12, 15, 111].map(ecrireDuree)).toEqual([
    "0 mois",
    "8 mois",
    "1 an",
    "1 an et 3 mois",
    "9 ans et 3 mois",
  ]);
  expect(ecrireMois("2020-03")).toBe("mars 2020");
});
