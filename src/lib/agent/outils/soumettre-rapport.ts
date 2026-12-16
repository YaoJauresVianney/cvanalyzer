import { Rapport } from "../schema";
import { calculerCorrespondance, calculerScore } from "../score";
import { normaliser, normaliserAvecPositions, trouver } from "@/lib/texte";

export type ResultatRapport =
  | { accepte: true; rapport: Rapport; score: number; correspondance: number | null }
  | { accepte: false; erreurs: string[] };

/** Contrôle le rapport du modèle. Les erreurs lui sont renvoyées pour qu'il corrige. */
export function soumettreRapport(
  entree: unknown,
  { texteCv, texteOffre }: { texteCv: string; texteOffre: string | null },
): ResultatRapport {
  const lecture = Rapport.safeParse(entree);
  if (!lecture.success) {
    return {
      accepte: false,
      erreurs: lecture.error.issues.map((i) => `${i.path.join(".") || "rapport"} : ${i.message}`),
    };
  }

  const rapport = lecture.data;
  const erreurs = [
    ...controlerCitations(rapport, texteCv),
    ...controlerLiens(rapport),
    ...controlerNombres(rapport, texteCv),
    ...controlerOffre(rapport, texteOffre !== null),
  ];
  if (erreurs.length > 0) return { accepte: false, erreurs };

  return {
    accepte: true,
    rapport,
    score: calculerScore(rapport.notes),
    correspondance: calculerCorrespondance(rapport.offre),
  };
}

function controlerCitations(rapport: Rapport, texteCv: string): string[] {
  const cv = normaliserAvecPositions(texteCv);
  const citations: [string, string | null][] = [
    ...rapport.competences.map((c, i): [string, string] => [`competences.${i}.citation`, c.citation]),
    ...rapport.faiblesses.map((f, i): [string, string | null] => [`faiblesses.${i}.citation`, f.citation]),
    ...rapport.ameliorations.map((a, i): [string, string | null] => [`ameliorations.${i}.avant`, a.avant]),
    ...(rapport.offre?.exigences ?? []).map((e, i): [string, string | null] => [
      `offre.exigences.${i}.citation`,
      e.citation,
    ]),
  ];
  return citations.flatMap(([champ, citation]) =>
    citation !== null && !trouver(cv, citation)
      ? [`${champ} : « ${citation} » n'est pas dans le CV. Recopie un passage exact et continu.`]
      : [],
  );
}

function controlerLiens({ faiblesses, ameliorations }: Rapport): string[] {
  const ids = faiblesses.map((f) => f.id);
  return [
    ...ids.flatMap((id, i) =>
      ids.indexOf(id) !== i ? [`faiblesses.${i}.id : « ${id} » est déjà utilisé.`] : [],
    ),
    ...ameliorations.flatMap((a, i) =>
      ids.includes(a.faiblesseId)
        ? []
        : [`ameliorations.${i}.faiblesseId : « ${a.faiblesseId} » ne correspond à aucune faiblesse.`],
    ),
  ];
}

function controlerNombres({ ameliorations }: Rapport, texteCv: string): string[] {
  const connus = new Set(lireNombres(texteCv).map((n) => n.valeur));
  return ameliorations.flatMap((a, i) =>
    lireNombres(sansReperes(a.apres ?? ""))
      .filter((n) => !connus.has(n.valeur))
      .map(
        (n) =>
          `ameliorations.${i}.apres : le nombre « ${n.ecrit} » n'est pas dans le CV. Remplace-le par [à compléter : ce qu'il faut préciser].`,
      ),
  );
}

function sansReperes(texte: string): string {
  return normaliser(texte).replace(/\[a completer\b[^\]]*\]/g, " ");
}

/** « 1 200 », « 1.200 » et « 1200 » ont la même valeur ; « 3,5 » et « 3.5 » aussi. */
function lireNombres(texte: string): { ecrit: string; valeur: number }[] {
  const motif = /\d{1,3}(?:[ .,]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/g;
  return [...normaliser(texte).matchAll(motif)].map(([ecrit]) => {
    const milliers = /^\d{1,3}(?:[ .,]\d{3})+$/.test(ecrit);
    return {
      ecrit,
      valeur: Number(milliers ? ecrit.replace(/[ .,]/g, "") : ecrit.replace(",", ".")),
    };
  });
}

function controlerOffre({ offre }: Rapport, offreFournie: boolean): string[] {
  if (offreFournie && !offre) return ["offre : une offre est fournie, liste ses exigences."];
  if (!offreFournie && offre) return ["offre : aucune offre n'est fournie, mets null."];
  return (offre?.exigences ?? []).flatMap((e, i) =>
    e.statut !== "absente" && e.citation === null
      ? [`offre.exigences.${i}.citation : une exigence « ${e.statut} » demande une citation du CV.`]
      : [],
  );
}
