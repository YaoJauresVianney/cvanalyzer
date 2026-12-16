import { describe, expect, test } from "vitest";
import { soumettreRapport } from "@/lib/agent/outils/soumettre-rapport";
import type { Rapport } from "@/lib/agent/schema";
import { CV_FICTIF, rapportFictif } from "../rapport-fictif";

function erreurs(modifier: (rapport: Rapport) => void, texteOffre: string | null = null): string[] {
  const rapport = rapportFictif();
  modifier(rapport);
  const resultat = soumettreRapport(rapport, { texteCv: CV_FICTIF, texteOffre });
  return resultat.accepte ? [] : resultat.erreurs;
}

const proposer = (apres: string) => erreurs((r) => void (r.ameliorations[0].apres = apres));

test("accepte un rapport valide et calcule le score", () => {
  const resultat = soumettreRapport(rapportFictif(), { texteCv: CV_FICTIF, texteOffre: null });
  expect(resultat).toEqual({
    accepte: true,
    rapport: rapportFictif(),
    score: 61,
    correspondance: null,
  });
});

test("refuse un format invalide en nommant le champ", () => {
  const entree = { ...rapportFictif(), metier: 3 };
  const resultat = soumettreRapport(entree, { texteCv: CV_FICTIF, texteOffre: null });
  expect(resultat).toEqual({ accepte: false, erreurs: [expect.stringMatching(/^metier : /)] });
  expect(soumettreRapport(null, { texteCv: CV_FICTIF, texteOffre: null }).accepte).toBe(false);
});

describe("citations", () => {
  test("tolère les espaces, la casse, les accents et les apostrophes", () => {
    expect(
      erreurs((r) => void (r.competences[0].citation = "preparation  DES devis\net des factures")),
    ).toEqual([]);
  });

  test("refuse une citation inventée, dans chaque partie du rapport", () => {
    const offre = { exigences: [{ libelle: "SAP", statut: "presente" as const, citation: "SAP" }] };
    const resultat = erreurs((r) => {
      r.competences[0].citation = "Développement Python";
      r.faiblesses[0].citation = "Ventes en hausse";
      r.ameliorations[0].avant = "Chef de projet";
      r.offre = offre;
    }, "Offre");
    expect(resultat.map((e) => e.split(" : ")[0])).toEqual([
      "competences.0.citation",
      "faiblesses.0.citation",
      "ameliorations.0.avant",
      "offre.exigences.0.citation",
    ]);
  });

  test("refuse un morceau de mot", () => {
    expect(erreurs((r) => void (r.competences[1].citation = "Excelle"))).toHaveLength(1);
  });
});

describe("liens entre améliorations et faiblesses", () => {
  test("refuse une faiblesse inconnue", () => {
    expect(erreurs((r) => void (r.ameliorations[0].faiblesseId = "f9"))).toEqual([
      expect.stringContaining("« f9 » ne correspond à aucune faiblesse"),
    ]);
  });

  test("refuse un identifiant en double", () => {
    expect(erreurs((r) => void (r.faiblesses[1].id = "f1"))).toEqual([
      expect.stringContaining("« f1 » est déjà utilisé"),
    ]);
  });
});

describe("nombres des textes proposés", () => {
  test("refuse un nombre inventé et le nomme", () => {
    expect(proposer("Suivi de 50 clients, en hausse de 12,5 %.")).toEqual([
      expect.stringContaining("« 50 »"),
      expect.stringContaining("« 12,5 »"),
    ]);
  });

  test("accepte un nombre du CV, même écrit autrement", () => {
    expect(proposer("Relance de 1200 factures depuis 2022.")).toEqual([]);
    expect(proposer("Relance de 1 200 factures, 35 h par semaine.")).toEqual([]);
  });

  test("refuse un morceau d'un nombre du CV", () => {
    expect(proposer("Relance de 200 factures.")).toHaveLength(1);
  });

  test("accepte un nombre dans un repère à compléter, pas dans d'autres crochets", () => {
    expect(proposer("Suivi de [à compléter : nombre de clients, par exemple 50].")).toEqual([]);
    expect(proposer("Suivi de [50] clients.")).toHaveLength(1);
    expect(proposer("Suivi de [à compléter : 50 clients")).toHaveLength(1);
  });
});

describe("offre", () => {
  test("doit être remplie si, et seulement si, une offre est fournie", () => {
    expect(erreurs(() => {}, "Offre")).toEqual([expect.stringMatching(/^offre : /)]);
    const exigences = [{ libelle: "SAP", statut: "absente" as const, citation: null }];
    expect(erreurs((r) => void (r.offre = { exigences }))).toHaveLength(1);
    expect(erreurs((r) => void (r.offre = { exigences }), "Offre")).toEqual([]);
  });

  test("refuse une exigence présente ou partielle sans citation", () => {
    const exigences = [
      { libelle: "Sage", statut: "presente" as const, citation: null },
      { libelle: "Excel", statut: "partielle" as const, citation: null },
    ];
    expect(erreurs((r) => void (r.offre = { exigences }), "Offre")).toHaveLength(2);
  });
});
