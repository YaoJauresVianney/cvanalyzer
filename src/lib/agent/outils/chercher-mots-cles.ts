import { z } from "zod";
import { normaliserAvecPositions, trouver } from "@/lib/texte";

const MARGE = 40; // caractères gardés de chaque côté du mot trouvé

export const EntreeMotsCles = z.object({
  motsCles: z.array(z.string().trim().min(1)).min(1).describe("Mots ou expressions à chercher"),
});

export interface MotCle {
  mot: string;
  present: boolean;
  /** Passage du CV, avec ses accents et sa casse d'origine. */
  extrait: string | null;
}

export function chercherMotsCles(
  { motsCles }: z.infer<typeof EntreeMotsCles>,
  texteCv: string,
): MotCle[] {
  const cv = normaliserAvecPositions(texteCv);
  return motsCles.map((mot) => {
    const place = trouver(cv, mot, { pluriel: true });
    return {
      mot,
      present: place !== null,
      extrait: place && extraire(texteCv, place.debut, place.fin),
    };
  });
}

function extraire(texte: string, debut: number, fin: number): string {
  let d = Math.max(0, debut - MARGE);
  let f = Math.min(texte.length, fin + MARGE);
  // Ne coupe pas un mot en deux : l'extrait doit pouvoir servir de citation.
  while (d > 0 && /\S/.test(texte[d - 1])) d--;
  while (f < texte.length && /\S/.test(texte[f])) f++;
  return texte.slice(d, f).replace(/\s+/g, " ").trim();
}
