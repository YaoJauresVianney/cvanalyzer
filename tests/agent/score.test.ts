import { describe, expect, test } from "vitest";
import type { Rapport } from "@/lib/agent/schema";
import { calculerCorrespondance, calculerScore, POIDS } from "@/lib/agent/score";
import { rapportFictif } from "./rapport-fictif";

function notes(valeurs: Record<keyof Rapport["notes"], number>): Rapport["notes"] {
  const note = (n: number) => ({ note: n, justification: "Test" });
  return {
    structure: note(valeurs.structure),
    experiences: note(valeurs.experiences),
    competences: note(valeurs.competences),
    resultats: note(valeurs.resultats),
    langue: note(valeurs.langue),
  };
}

function offre(presentes: number, partielles: number, absentes: number): Rapport["offre"] {
  const exigences = (n: number, statut: "presente" | "partielle" | "absente") =>
    Array.from({ length: n }, () => ({ libelle: "Test", statut, citation: null }));
  return {
    exigences: [
      ...exigences(presentes, "presente"),
      ...exigences(partielles, "partielle"),
      ...exigences(absentes, "absente"),
    ],
  };
}

const ZERO = { structure: 0, experiences: 0, competences: 0, resultats: 0, langue: 0 };

describe("score", () => {
  test("va de 0 à 100", () => {
    expect(calculerScore(notes(ZERO))).toBe(0);
    const max = { structure: 5, experiences: 5, competences: 5, resultats: 5, langue: 5 };
    expect(calculerScore(notes(max))).toBe(100);
  });

  test.each([
    ["experiences", 30],
    ["structure", 20],
    ["competences", 20],
    ["resultats", 15],
    ["langue", 15],
  ] as const)("le critère %s pèse %i points", (critere, poids) => {
    expect(calculerScore(notes({ ...ZERO, [critere]: 5 }))).toBe(poids);
    expect(POIDS[critere]).toBe(poids);
  });

  test("additionne les notes pondérées", () => {
    // 4/5×20 + 3/5×30 + 3/5×20 + 1/5×15 + 4/5×15 = 16 + 18 + 12 + 3 + 12
    expect(calculerScore(rapportFictif().notes)).toBe(61);
  });
});

describe("correspondance avec l'offre", () => {
  test("6 présentes, 2 partielles et 2 absentes donnent 70 %", () => {
    expect(calculerCorrespondance(offre(6, 2, 2))).toBe(70);
  });

  test("va de 0 à 100 et arrondit à l'entier", () => {
    expect(calculerCorrespondance(offre(0, 0, 3))).toBe(0);
    expect(calculerCorrespondance(offre(3, 0, 0))).toBe(100);
    expect(calculerCorrespondance(offre(2, 0, 1))).toBe(67);
  });

  test("vaut null sans offre", () => {
    expect(calculerCorrespondance(null)).toBeNull();
  });
});
