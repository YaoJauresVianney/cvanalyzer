import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { analyserPeriodes } from "@/lib/agent/outils/analyser-periodes";
import { masquerAutomatiquement, masquerPassage, proposerMasquages } from "@/lib/cv/masquer";

const lire = (fichier: string) => readFileSync(`tests/cv/${fichier}`, "utf8");
const CV = readdirSync("tests/cv").filter((fichier) => /^\d\d-[^.]+\.txt$/.test(fichier));

test("il y a huit CV, chacun en texte, PDF et DOCX", () => {
  expect(CV).toHaveLength(8);
  for (const cv of CV) {
    expect(existsSync(`tests/cv/${cv.replace(".txt", ".pdf")}`)).toBe(true);
    expect(existsSync(`tests/cv/${cv.replace(".txt", ".docx")}`)).toBe(true);
  }
});

describe.each(CV)("%s", (cv) => {
  const texte = lire(cv);

  test("respecte les limites de longueur", () => {
    expect(texte.length).toBeGreaterThanOrEqual(300);
    expect(texte.length).toBeLessThanOrEqual(20_000);
  });

  test("le masquage couvre l'en-tête et rien d'autre", () => {
    const [nom, metier, , ...corps] = texte.split(/\r?\n/);
    const masque = proposerMasquages(texte).reduce(
      (t, p) => masquerPassage(t, p.passage, p.repere),
      masquerAutomatiquement(texte),
    );
    const [nomMasque, metierMasque, contactMasque, ...corpsMasque] = masque.split(/\r?\n/);
    expect(nomMasque).toBe("[NOM]");
    expect(masque).not.toContain(nom);
    expect(metierMasque).toBe(metier);
    expect(contactMasque).toMatch(/^(\[ADRESSE\]|Abidjan|Accra, Ghana) \| \[EMAIL\] \| \[TÉLÉPHONE\]$/);
    expect(corpsMasque).toEqual(corps);
  });
});

test("le CV 04 contient un seul trou, de 14 mois, et 117 mois d'expérience", () => {
  const cv = lire("04-trou-chevauchement.txt");
  const experiences = [...cv.matchAll(/^(.+), (\d\d)\/(\d{4}) à (\d\d)\/(\d{4})\r?$/gm)].map(
    ([, intitule, moisDebut, anneeDebut, moisFin, anneeFin]) => ({
      intitule,
      debut: `${anneeDebut}-${moisDebut}`,
      fin: `${anneeFin}-${moisFin}`,
    }),
  );
  expect(experiences).toHaveLength(4);
  // 01/2016 à 06/2019 = 42 mois ; 09/2020 à 11/2026 = 75 mois.
  expect(analyserPeriodes({ experiences }, new Date("2026-12-16"))).toEqual({
    dureeTotaleMois: 117,
    trous: [{ debut: "2019-07", fin: "2020-08", mois: 14 }],
    incoherences: [],
  });
});
