import { describe, expect, test } from "vitest";
import { analyserPeriodes, EntreePeriodes } from "@/lib/agent/outils/analyser-periodes";

const AUJOURDHUI = new Date("2026-12-16T12:00:00Z");

function analyser(...dates: [debut: string, fin: string | null][]) {
  const experiences = dates.map(([debut, fin], i) => ({ intitule: `Poste ${i + 1}`, debut, fin }));
  return analyserPeriodes({ experiences }, AUJOURDHUI);
}

describe("durée totale", () => {
  test("compte les mois de début et de fin", () => {
    expect(analyser(["2020-01", "2020-12"]).dureeTotaleMois).toBe(12);
    expect(analyser(["2020-05", "2020-05"]).dureeTotaleMois).toBe(1);
  });

  test("ne compte pas deux fois un chevauchement", () => {
    expect(analyser(["2020-01", "2020-12"], ["2020-07", "2021-06"]).dureeTotaleMois).toBe(18);
  });

  test("gère un poste entièrement compris dans un autre", () => {
    const resultat = analyser(["2020-01", "2022-12"], ["2021-01", "2021-03"], ["2023-01", "2023-12"]);
    expect(resultat).toEqual({ dureeTotaleMois: 48, trous: [], incoherences: [] });
  });

  test("compte un poste en cours jusqu'à ce mois-ci, fin vide ou null", () => {
    expect(analyser(["2026-01", null]).dureeTotaleMois).toBe(12);
    expect(analyser(["2026-01", ""]).dureeTotaleMois).toBe(12);
  });

  test("vaut 0 sans expérience", () => {
    expect(analyser()).toEqual({ dureeTotaleMois: 0, trous: [], incoherences: [] });
  });
});

describe("trous", () => {
  test("trouve un trou de 14 mois malgré un chevauchement et un ordre quelconque", () => {
    const resultat = analyser(["2022-03", "2022-12"], ["2019-01", "2020-12"], ["2020-06", "2020-10"]);
    expect(resultat.trous).toEqual([{ debut: "2021-01", fin: "2022-02", mois: 14 }]);
    expect(resultat.dureeTotaleMois).toBe(34);
  });

  test("signale 7 mois, mais pas 6", () => {
    expect(analyser(["2020-01", "2020-06"], ["2021-01", "2021-06"]).trous).toEqual([]);
    expect(analyser(["2020-01", "2020-06"], ["2021-02", "2021-06"]).trous).toEqual([
      { debut: "2020-07", fin: "2021-01", mois: 7 },
    ]);
  });
});

describe("dates incohérentes", () => {
  test("ignore des dates inversées et les signale", () => {
    const resultat = analyser(["2021-05", "2020-01"], ["2022-01", "2022-12"]);
    expect(resultat.dureeTotaleMois).toBe(12);
    expect(resultat.incoherences).toEqual([
      { intitule: "Poste 1", message: expect.stringContaining("La fin précède le début") },
    ]);
  });

  test("ignore un début futur et borne une fin future", () => {
    const resultat = analyser(["2027-01", null], ["2026-01", "2027-06"]);
    expect(resultat.dureeTotaleMois).toBe(12);
    expect(resultat.incoherences.map((i) => i.intitule)).toEqual(["Poste 1", "Poste 2"]);
  });

  test.each(["2020", "2020-13", "01/2020"])("refuse le format %s", (debut) => {
    const entree = { experiences: [{ intitule: "Poste", debut, fin: null }] };
    expect(EntreePeriodes.safeParse(entree).success).toBe(false);
  });
});
