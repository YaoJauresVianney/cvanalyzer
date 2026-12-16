import { z } from "zod";
import { normaliser } from "@/lib/texte";

export const EntreeRedaction = z.object({
  puces: z.array(z.string()).describe("Puces du CV, recopiées telles quelles"),
});

export interface AnalysePuce {
  puce: string;
  mots: number;
  contientChiffre: boolean;
  debutFaible: boolean;
}

// Appliqués au texte normalisé : minuscules, sans accents.
const DEBUTS_FAIBLES = [
  /^(responsable|en charge|chargee?) (de |du |des |d')/,
  /^(j'ai )?(participation|participe|contribution|contribue|aide|assistance) (a|au|aux) /,
  /^(responsible for|in charge of|participated in|involved in|worked on|helped|assisted) /,
];

export function analyserRedaction({ puces }: z.infer<typeof EntreeRedaction>): AnalysePuce[] {
  return puces.map((puce) => {
    const debut = normaliser(puce).replace(/^[^\p{L}\p{N}]+/u, ""); // sans « • » ni tiret
    return {
      puce,
      mots: puce.split(/\s+/).filter((mot) => /[\p{L}\p{N}]/u.test(mot)).length,
      contientChiffre: /\d/.test(puce),
      debutFaible: DEBUTS_FAIBLES.some((motif) => motif.test(debut)),
    };
  });
}
