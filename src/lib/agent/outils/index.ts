import type { Interactions } from "@google/genai";
import { z } from "zod";
import { decrireErreurs, Rapport } from "../schema";
import { analyserPeriodes, EntreePeriodes, type Periodes } from "./analyser-periodes";
import { analyserRedaction, EntreeRedaction } from "./analyser-redaction";
import { chercherMotsCles, EntreeMotsCles } from "./chercher-mots-cles";
import { soumettreRapport, type ResultatRapport } from "./soumettre-rapport";

export interface Contexte {
  texteCv: string;
  texteOffre: string | null;
}

/** Ce que les outils ont produit d'utile pour la réponse finale. */
export interface Bilan {
  periodes: Periodes | null;
  rapport: Extract<ResultatRapport, { accepte: true }> | null;
}

/** Outils décrits à Gemini. Les schémas Zod restent la seule définition des entrées. */
export const OUTILS: Interactions.Tool[] = [
  decrire(
    "analyser_periodes",
    "Calcule la durée totale d'expérience, les trous de plus de 6 mois et les dates incohérentes.",
    EntreePeriodes,
  ),
  decrire(
    "analyser_redaction",
    "Pour chaque puce du CV : nombre de mots, présence d'un chiffre, début faible.",
    EntreeRedaction,
  ),
  decrire(
    "chercher_mots_cles",
    "Indique si des mots ou expressions figurent dans le CV, avec un extrait exact.",
    EntreeMotsCles,
  ),
  decrire(
    "soumettre_rapport",
    "Contrôle le rapport final. Renvoie les erreurs à corriger s'il est refusé.",
    Rapport,
  ),
];

function decrire(name: string, description: string, entree: z.ZodType): Interactions.Tool {
  const parameters = z.toJSONSchema(entree);
  delete parameters.$schema;
  return { type: "function", name, description, parameters };
}

/** Exécute un outil et renvoie ce que le modèle doit lire. Ne lève pas d'erreur sur une entrée invalide. */
export function executerOutil(
  nom: string,
  entree: unknown,
  contexte: Contexte,
  bilan: Bilan,
): unknown {
  switch (nom) {
    case "analyser_periodes":
      return avec(EntreePeriodes, entree, (e) => (bilan.periodes = analyserPeriodes(e)));
    case "analyser_redaction":
      return avec(EntreeRedaction, entree, analyserRedaction);
    case "chercher_mots_cles":
      return avec(EntreeMotsCles, entree, (e) => chercherMotsCles(e, contexte.texteCv));
    case "soumettre_rapport": {
      const resultat = soumettreRapport(entree, contexte);
      if (resultat.accepte) bilan.rapport = resultat;
      return resultat;
    }
    default:
      return { erreurs: [`L'outil « ${nom} » n'existe pas.`] };
  }
}

function avec<T>(schema: z.ZodType<T>, entree: unknown, executer: (entree: T) => unknown): unknown {
  const lecture = schema.safeParse(entree);
  return lecture.success ? executer(lecture.data) : { erreurs: decrireErreurs(lecture.error) };
}
