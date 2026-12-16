import { expect, test } from "vitest";
import exemple from "@/data/exemple.json";
import { analyserPeriodes } from "@/lib/agent/outils/analyser-periodes";
import { soumettreRapport } from "@/lib/agent/outils/soumettre-rapport";

test("l'exemple passe les mêmes contrôles qu'un vrai rapport", () => {
  const { texteCv, analyse } = exemple;
  expect(soumettreRapport(analyse.rapport, { texteCv, texteOffre: "offre" })).toEqual({
    accepte: true,
    rapport: analyse.rapport,
    score: analyse.score,
    correspondance: analyse.correspondance,
  });
  expect(
    analyserPeriodes({
      experiences: [
        { intitule: "Assistante commerciale", debut: "2022-01", fin: "2026-06" },
        { intitule: "Caissière", debut: "2020-01", fin: "2021-03" },
      ],
    }, new Date("2026-12-16")),
  ).toEqual(analyse.periodes);
});
