import type { Rapport } from "./schema";

// Total : 100.
export const POIDS: Record<keyof Rapport["notes"], number> = {
  experiences: 30,
  structure: 20,
  competences: 20,
  resultats: 15,
  langue: 15,
};

const CRITERES = Object.keys(POIDS) as (keyof Rapport["notes"])[];

/** Score sur 100 : somme de note ÷ 5 × poids. */
export function calculerScore(notes: Rapport["notes"]): number {
  const total = CRITERES.reduce((somme, c) => somme + notes[c].note * POIDS[c], 0);
  return Math.round(total / 5);
}

/** Taux en % : (présentes + partielles ÷ 2) ÷ total. null sans offre. */
export function calculerCorrespondance(offre: Rapport["offre"]): number | null {
  if (!offre) return null;
  const VALEUR = { presente: 1, partielle: 0.5, absente: 0 };
  const points = offre.exigences.reduce((somme, e) => somme + VALEUR[e.statut], 0);
  return Math.round((points / offre.exigences.length) * 100);
}
