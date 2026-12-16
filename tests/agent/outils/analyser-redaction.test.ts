import { expect, test } from "vitest";
import { analyserRedaction } from "@/lib/agent/outils/analyser-redaction";

function analyser(puce: string) {
  return analyserRedaction({ puces: [puce] })[0];
}

test("compte les mots sans la puce ni la ponctuation isolée", () => {
  expect(analyser("• Gestion des clients - et des commandes.").mots).toBe(6);
  expect(analyser("").mots).toBe(0);
});

test("repère un chiffre", () => {
  expect(analyser("Suivi de 40 clients").contientChiffre).toBe(true);
  expect(analyser("Suivi des clients").contientChiffre).toBe(false);
});

test.each([
  "Responsable de la caisse",
  "• RESPONSABLE D’une équipe",
  "Participation à la refonte du site",
  "Participé au lancement",
  "- Chargée des achats",
  "Responsible for customer support",
])("début faible : %s", (puce) => {
  expect(analyser(puce).debutFaible).toBe(true);
});

test.each(["Piloté le budget", "Aidé 30 clients", "Formation du responsable de caisse"])(
  "début correct : %s",
  (puce) => {
    expect(analyser(puce).debutFaible).toBe(false);
  },
);
