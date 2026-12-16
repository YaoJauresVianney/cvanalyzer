import { describe, expect, test } from "vitest";
import { z } from "zod";
import { Rapport } from "@/lib/agent/schema";
import { rapportFictif } from "./rapport-fictif";

const exigence = { libelle: "Maîtrise de Sage", statut: "presente", citation: "sous Sage" };

/** Chemins des champs refusés, par exemple ["notes.langue.note"]. */
function erreurs(rapport: unknown): string[] {
  const resultat = Rapport.safeParse(rapport);
  return resultat.success ? [] : resultat.error.issues.map((i) => i.path.join("."));
}

describe("schéma du rapport", () => {
  test("accepte un rapport valide, avec ou sans offre", () => {
    expect(erreurs(rapportFictif())).toEqual([]);
    expect(erreurs({ ...rapportFictif(), offre: { exigences: [exigence] } })).toEqual([]);
  });

  test.each([-1, 6, 2.5, "4"])("refuse la note %j", (note) => {
    const rapport = rapportFictif();
    const notes = { ...rapport.notes, langue: { note, justification: "Test" } };
    expect(erreurs({ ...rapport, notes })).toEqual(["notes.langue.note"]);
  });

  test("accepte 8 faiblesses et en refuse 9", () => {
    const rapport = rapportFictif();
    const faiblesses = (n: number) => Array.from({ length: n }, () => rapport.faiblesses[0]);
    expect(erreurs({ ...rapport, faiblesses: faiblesses(8) })).toEqual([]);
    expect(erreurs({ ...rapport, faiblesses: faiblesses(9) })).toEqual(["faiblesses"]);
  });

  test("refuse une offre sans exigence et une offre oubliée", () => {
    const rapport: Partial<Rapport> = rapportFictif();
    expect(erreurs({ ...rapport, offre: { exigences: [] } })).toEqual(["offre.exigences"]);
    delete rapport.offre;
    expect(erreurs(rapport)).toEqual(["offre"]);
  });

  test("refuse une citation vide", () => {
    const rapport = rapportFictif();
    rapport.competences[0].citation = "  ";
    expect(erreurs(rapport)).toEqual(["competences.0.citation"]);
  });

  test("refuse une valeur hors liste", () => {
    const rapport = rapportFictif();
    const faiblesses = [{ ...rapport.faiblesses[0], gravite: "critique" }];
    expect(erreurs({ ...rapport, faiblesses })).toEqual(["faiblesses.0.gravite"]);
  });

  test("se convertit en JSON Schema pour décrire l'outil au modèle", () => {
    const json = z.toJSONSchema(Rapport);
    expect(json.required).toEqual(Object.keys(Rapport.shape));
    expect(JSON.stringify(json)).toContain("Passage exact du CV");
  });
});
