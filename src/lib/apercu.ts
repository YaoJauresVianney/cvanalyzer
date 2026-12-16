import type { Place } from "./texte";

/** Passage du CV cité par un élément du rapport. */
export interface Marque extends Place {
  id: string;
}

/** Passage remplacé par le texte proposé. Deux remplacements ne se chevauchent jamais. */
export interface Remplacement extends Marque {
  texte: string;
}

export interface Morceau {
  texte: string;
  /** Éléments du rapport qui citent ce morceau. */
  ids: string[];
  remplace: boolean;
}

export const seChevauchent = (a: Place, b: Place) => a.debut < b.fin && b.debut < a.fin;

/** Découpe le CV en lignes, et chaque ligne en morceaux cités ou non. */
export function decouper(
  texte: string,
  marques: Marque[],
  remplacements: Remplacement[],
): Morceau[][] {
  const places = [...marques, ...remplacements];
  const bornes = [...new Set([0, texte.length, ...places.flatMap((p) => [p.debut, p.fin])])];
  bornes.sort((a, b) => a - b);

  const lignes: Morceau[][] = [[]];
  function ajouter(morceau: Morceau) {
    morceau.texte.split("\n").forEach((partie, i) => {
      if (i > 0) lignes.push([]);
      if (partie) lignes.at(-1)!.push({ ...morceau, texte: partie });
    });
  }

  for (let i = 0; i < bornes.length - 1; i++) {
    const [debut, fin] = [bornes[i], bornes[i + 1]];
    const contient = (p: Place) => p.debut <= debut && debut < p.fin;
    const remplacement = remplacements.find(contient);
    if (!remplacement) {
      const ids = marques.filter(contient).map(({ id }) => id);
      ajouter({ texte: texte.slice(debut, fin), ids, remplace: false });
    } else if (remplacement.debut === debut) {
      ajouter({ texte: remplacement.texte, ids: [remplacement.id], remplace: true });
    }
  }
  return lignes;
}
