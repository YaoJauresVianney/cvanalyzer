import { setTimeout as attendre } from "node:timers/promises";
import type { Interactions } from "@google/genai";
import { CONSIGNES, RAPPEL, redigerDemande } from "./consignes";
import { executerOutil, OUTILS, type Bilan, type Contexte } from "./outils";
import type { Periodes } from "./outils/analyser-periodes";
import type { Rapport } from "./schema";

export const LIMITES = {
  appels: 8,
  appelsLibres: 6, // ensuite, seul soumettre_rapport est autorisé
  dureeMs: 90_000,
  relanceMs: 2_000,
};

/** La partie du SDK utilisée ici : les tests la remplacent par un faux client. */
export interface ClientGemini {
  interactions: {
    create(
      demande: Interactions.CreateModelInteractionParamsNonStreaming,
      options: { signal: AbortSignal; maxRetries: number },
    ): Promise<Pick<Interactions.Interaction, "status" | "steps" | "usage">>;
  };
}

export interface Analyse {
  rapport: Rapport;
  score: number;
  correspondance: number | null;
  /** null si le modèle n'a pas utilisé analyser_periodes. */
  periodes: Periodes | null;
}

/** Les seules données d'une analyse qu'on a le droit de journaliser. */
export interface Mesures {
  appels: number;
  tokens: number;
}

export type CodeErreur = "quota" | "indisponible" | "limite";

export class ErreurAgent extends Error {
  constructor(
    readonly code: CodeErreur,
    options?: ErrorOptions & { statut?: number },
  ) {
    super(code, options);
    this.name = "ErreurAgent";
    this.statut = options?.statut;
  }
  /** Code HTTP de Gemini, s'il a répondu. */
  readonly statut?: number;
}

interface Options extends Contexte {
  client: ClientGemini;
  modele: string;
  /** Se déclenche quand l'utilisateur annule ou ferme la page. */
  signal?: AbortSignal;
  surEtape?: (message: string) => void;
  /** Rempli au fil des appels, donc lisible même après une erreur. */
  mesures?: Mesures;
  limites?: typeof LIMITES;
}

const ETAPES: Record<string, string> = {
  analyser_periodes: "Vérification des périodes",
  analyser_redaction: "Analyse de la rédaction",
  chercher_mots_cles: "Recherche de mots-clés",
  soumettre_rapport: "Contrôle du rapport",
};

/**
 * Fait travailler Gemini avec les outils jusqu'à un rapport accepté.
 * Lève ErreurAgent, ou la raison de `signal` si l'utilisateur annule.
 */
export async function analyserCv({
  client,
  modele,
  texteCv,
  texteOffre,
  signal,
  surEtape = () => {},
  mesures = { appels: 0, tokens: 0 },
  limites = LIMITES,
}: Options): Promise<Analyse> {
  const finDuTemps = AbortSignal.timeout(limites.dureeMs);
  const arret = signal ? AbortSignal.any([signal, finDuTemps]) : finDuTemps;
  const bilan: Bilan = { periodes: null, rapport: null };
  const historique: Interactions.Step[] = [message(redigerDemande(texteCv, texteOffre))];
  let relanceFaite = false;

  async function appeler(finObligatoire: boolean) {
    try {
      const reponse = await client.interactions.create(
        {
          model: modele,
          store: false,
          system_instruction: CONSIGNES,
          tools: OUTILS,
          input: historique,
          generation_config: {
            tool_choice: finObligatoire
              ? { allowed_tools: { mode: "any", tools: ["soumettre_rapport"] } }
              : "auto",
          },
        },
        // Le SDK relance 4 fois par défaut, même quand le quota est atteint.
        { signal: arret, maxRetries: 0 },
      );
      if (reponse.status === "failed") throw new ErreurAgent("indisponible");
      return reponse;
    } catch (cause) {
      arret.throwIfAborted();
      const erreur = traduire(cause);
      // 4xx : clé ou modèle mal configuré, une relance n'y changerait rien.
      const passagere = erreur.code === "indisponible" && !(erreur.statut && erreur.statut < 500);
      if (!passagere || relanceFaite) throw erreur;
      relanceFaite = true;
      await attendre(limites.relanceMs, undefined, { signal: arret });
      return appeler(finObligatoire);
    }
  }

  try {
    surEtape("Lecture du CV");
    while (mesures.appels < limites.appels) {
      mesures.appels++;
      const { steps = [], usage } = await appeler(mesures.appels > limites.appelsLibres);
      mesures.tokens += usage?.total_tokens ?? 0;
      historique.push(...steps); // telles que reçues, « thought » compris

      const demandes = steps.filter((etape) => etape.type === "function_call");
      for (const { id, name, arguments: entree } of demandes) {
        if (ETAPES[name]) surEtape(ETAPES[name]);
        const resultat = executerOutil(name, entree, { texteCv, texteOffre }, bilan);
        historique.push({
          type: "function_result",
          call_id: id,
          name,
          result: [{ type: "text", text: JSON.stringify(resultat) }],
        });
      }
      if (bilan.rapport) {
        const { rapport, score, correspondance } = bilan.rapport;
        return { rapport, score, correspondance, periodes: bilan.periodes };
      }
      if (demandes.length === 0) historique.push(message(RAPPEL));
    }
  } catch (erreur) {
    signal?.throwIfAborted();
    if (finDuTemps.aborted) throw new ErreurAgent("limite");
    throw erreur;
  }
  throw new ErreurAgent("limite");
}

function message(text: string): Interactions.Step {
  return { type: "user_input", content: [{ type: "text", text }] };
}

/** Les erreurs du SDK ont un champ `status`, vide si Gemini n'a pas répondu. */
function traduire(cause: unknown): ErreurAgent {
  if (cause instanceof ErreurAgent) return cause;
  if (!(cause instanceof Error && "status" in cause)) throw cause; // erreur de notre code
  const statut = typeof cause.status === "number" ? cause.status : undefined;
  return new ErreurAgent(statut === 429 ? "quota" : "indisponible", { cause, statut });
}
