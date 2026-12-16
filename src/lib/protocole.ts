// Ce que le navigateur et POST /api/analyze s'échangent.
import { z } from "zod";
import type { Analyse, CodeErreur } from "./agent/boucle";

export const TAILLES = { cvMin: 300, cvMax: 20_000, offreMax: 10_000 };

export const DemandeAnalyse = z.object({
  texteCv: z.string().trim().min(TAILLES.cvMin).max(TAILLES.cvMax),
  texteOffre: z
    .string()
    .trim()
    .max(TAILLES.offreMax)
    .nullable()
    .transform((texte) => texte || null),
});

export type ChampDemande = keyof z.infer<typeof DemandeAnalyse>;

/** Corps d'une réponse 4xx ou 5xx, avant le début du flux. */
export interface ErreurHttp {
  code: "donnees" | "acces" | "trop_long" | "configuration";
  message: string;
  champ?: ChampDemande;
}

/** Une ligne du flux NDJSON. */
export type Evenement =
  | { type: "etape"; message: string }
  | ({ type: "rapport" } & Analyse)
  | { type: "erreur"; code: CodeErreur | "interne"; message: string };
