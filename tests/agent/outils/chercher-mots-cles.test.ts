import { expect, test } from "vitest";
import { chercherMotsCles } from "@/lib/agent/outils/chercher-mots-cles";
import { CV_FICTIF } from "../rapport-fictif";

function present(mot: string, cv: string): boolean {
  return chercherMotsCles({ motsCles: [mot] }, cv)[0].present;
}

test("ignore la casse et les accents, dans les deux sens", () => {
  expect(present("PREPARATION DES DEVIS", CV_FICTIF)).toBe(true);
  expect(present("gestion de projet numérique", "Gestion de projet numerique")).toBe(true);
  expect(present("préparation", "Préparation")).toBe(true); // accent décomposé, fréquent en PDF
});

test("trouve une expression coupée par un retour à la ligne et le pluriel simple", () => {
  expect(present("gestion de projet", "Gestion\n  de projet")).toBe(true);
  expect(present("facture", CV_FICTIF)).toBe(true);
});

test.each([
  ["Java", "JavaScript"],
  ["C", "C++ et C#"],
  ["C", "Certifié CS"],
  ["Excel", "Excellent relationnel"],
])("ne confond pas %s avec %s", (mot, cv) => {
  expect(present(mot, cv)).toBe(false);
});

test.each(["C++", "C#", "Node.js", ".NET"])("trouve %s malgré sa ponctuation", (mot) => {
  expect(present(mot, `Langages : ${mot}, SQL`)).toBe(true);
});

test("renvoie un extrait d'origine, sans mot coupé", () => {
  const [sage, python] = chercherMotsCles({ motsCles: ["sage", "Python"] }, CV_FICTIF);
  expect(sage.extrait).toContain("Préparation des devis et des factures sous Sage.");
  expect(CV_FICTIF.replace(/\s+/g, " ")).toContain(sage.extrait);
  expect(CV_FICTIF.split(/\s+/)).toEqual(expect.arrayContaining(sage.extrait!.split(" ")));
  expect(python).toEqual({ mot: "Python", present: false, extrait: null });
});
