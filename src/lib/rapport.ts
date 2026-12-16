// Mise en forme du rapport, commune à l'écran et à l'impression.
import type { Analyse } from "./agent/boucle";
import { normaliserAvecPositions, trouver } from "./texte";

// Dans l'ordre des poids du score.
export const CRITERES = [
  ["experiences", "Expériences"],
  ["structure", "Structure"],
  ["competences", "Compétences"],
  ["resultats", "Résultats"],
  ["langue", "Langue"],
] as const;

export const STATUTS = { presente: "Présente", partielle: "Partielle", absente: "Absente" };

const GRAVITES = ["haute", "moyenne", "basse"] as const;
export type Gravite = (typeof GRAVITES)[number];
export const LIBELLES_GRAVITE = { haute: "Prioritaire", moyenne: "Importante", basse: "Mineure" };
export const FAMILLES = {
  technique: "Compétence technique",
  outil: "Outil",
  langue: "Langue",
  comportementale: "Compétence comportementale",
};

/** Ajoute à chaque élément du rapport un identifiant et sa place dans le CV, et les trie. */
export function preparer({ rapport }: Analyse, texteCv: string) {
  const source = normaliserAvecPositions(texteCv);
  const situer = (citation: string | null) => citation && trouver(source, citation);
  const rang = ({ gravite }: { gravite: Gravite }) => GRAVITES.indexOf(gravite);

  return {
    competences: rapport.competences
      .map((c, i) => ({ ...c, id: `c${i}`, place: situer(c.citation) }))
      .sort((a, b) => Number(a.preuve === "citee") - Number(b.preuve === "citee")),
    faiblesses: rapport.faiblesses
      .map((f, i) => ({ ...f, cle: f.id, id: `f${i}`, place: situer(f.citation) }))
      .sort((a, b) => rang(a) - rang(b)),
    ameliorations: rapport.ameliorations
      .map((a, i) => ({
        ...a,
        id: `a${i}`,
        gravite: rapport.faiblesses.find((f) => f.id === a.faiblesseId)?.gravite ?? "basse",
        place: situer(a.avant),
      }))
      .sort((a, b) => rang(a) - rang(b)),
  };
}

export type ElementsRapport = ReturnType<typeof preparer>;
export type Amelioration = ElementsRapport["ameliorations"][number];

/** Sans passage à remplacer, le texte s'ajoute à la fin de l'aperçu. */
export const applicable = (a: Amelioration) => a.apres !== null && (a.avant === null || a.place);
