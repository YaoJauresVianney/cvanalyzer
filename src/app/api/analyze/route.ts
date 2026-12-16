import { createHash, timingSafeEqual } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { analyserCv, ErreurAgent } from "@/lib/agent/boucle";
import { masquerEmailsEtTelephones } from "@/lib/cv/masquer";
import {
  DemandeAnalyse,
  type ChampDemande,
  type ErreurHttp,
  type Evenement,
} from "@/lib/protocole";
import { TAILLES } from "@/lib/tailles";

export const maxDuration = 120; // la boucle s'arrête à 90 s

// Les deux textes les plus longs tiennent largement, même avec des accents échappés.
const CORPS_MAX = 250_000;

const MESSAGES = {
  quota: "Le quota d'analyses est atteint. Réessayez plus tard.",
  indisponible: "Le service d'analyse est indisponible pour le moment. Réessayez.",
  limite: "L'analyse a pris trop de temps. Relancez-la.",
  interne: "Une erreur inattendue est survenue. Réessayez.",
};

export async function POST(requete: Request): Promise<Response> {
  const { GEMINI_API_KEY, GEMINI_MODEL, ACCESS_CODE } = process.env;
  // Sans code configuré, on refuse tout : la clé ne doit jamais être ouverte à tous.
  if (!GEMINI_API_KEY || !ACCESS_CODE) {
    console.error("GEMINI_API_KEY ou ACCESS_CODE manque dans les variables d'environnement.");
    return refuser(500, { code: "configuration", message: "Le service n'est pas configuré." });
  }
  if (!memeCode(requete.headers.get("x-access-code") ?? "", ACCESS_CODE)) {
    return refuser(401, { code: "acces", message: "Le code d'accès est incorrect." });
  }
  if (Number(requete.headers.get("content-length")) > CORPS_MAX) {
    return refuser(413, { code: "trop_long", message: "Le texte envoyé est trop long." });
  }

  const lecture = DemandeAnalyse.safeParse(await requete.json().catch(() => null));
  if (!lecture.success) return refuserDonnees(lecture.error);

  const { texteCv, texteOffre } = lecture.data;
  return diffuser(requete.signal, (signal, envoyer, mesures) =>
    analyserCv({
      client: new GoogleGenAI({ apiKey: GEMINI_API_KEY }),
      modele: GEMINI_MODEL || "gemini-3.8-flash",
      texteCv: masquerEmailsEtTelephones(texteCv),
      texteOffre: texteOffre && masquerEmailsEtTelephones(texteOffre),
      signal,
      surEtape: (message) => envoyer({ type: "etape", message }),
      mesures,
    }),
  );
}

type Travail = (
  signal: AbortSignal,
  envoyer: (evenement: Evenement) => void,
  mesures: { appels: number; tokens: number },
) => ReturnType<typeof analyserCv>;

/** Lance l'analyse et envoie chaque événement sur une ligne JSON. */
function diffuser(signalRequete: AbortSignal, travail: Travail): Response {
  const annulation = new AbortController();
  const annuler = () => annulation.abort();
  signalRequete.addEventListener("abort", annuler, { once: true });

  const encodeur = new TextEncoder();
  const flux = new ReadableStream<Uint8Array>({
    async start(sortie) {
      const debut = Date.now();
      const mesures = { appels: 0, tokens: 0 };
      const envoyer = (evenement: Evenement) => {
        if (annulation.signal.aborted) return; // plus personne n'écoute
        sortie.enqueue(encodeur.encode(`${JSON.stringify(evenement)}\n`));
      };

      let code = "ok";
      try {
        const analyse = await travail(annulation.signal, envoyer, mesures);
        envoyer({ type: "rapport", ...analyse });
      } catch (erreur) {
        if (annulation.signal.aborted) {
          code = "annulee";
        } else {
          const connu = erreur instanceof ErreurAgent ? erreur.code : "interne";
          const detail = erreur instanceof ErreurAgent ? erreur.statut : (erreur as Error)?.name;
          code = detail ? `${connu} (${detail})` : connu;
          envoyer({ type: "erreur", code: connu, message: MESSAGES[connu] });
        }
      }
      // Jamais de texte du CV, de l'offre ou du rapport ici, ni de message d'erreur brut.
      console.info(JSON.stringify({ analyse: code, dureeMs: Date.now() - debut, ...mesures }));
      signalRequete.removeEventListener("abort", annuler);
      if (!annulation.signal.aborted) sortie.close();
    },
    cancel: annuler,
  });

  return new Response(flux, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
    },
  });
}

/** Compare sans que la durée renseigne sur le code attendu. */
function memeCode(recu: string, attendu: string): boolean {
  const empreinte = (texte: string) => createHash("sha256").update(texte).digest();
  return timingSafeEqual(empreinte(recu), empreinte(attendu));
}

function refuserDonnees(erreur: z.ZodError): Response {
  const [{ code, path }] = erreur.issues;
  const champ = path[0] as ChampDemande | undefined;
  const nom = champ === "texteOffre" ? "L'offre" : "Le CV";
  if (code === "too_big") {
    const max = champ === "texteOffre" ? TAILLES.offreMax : TAILLES.cvMax;
    const message = `${nom} dépasse ${max.toLocaleString("fr-FR")} caractères.`;
    return refuser(413, { code: "trop_long", message, champ });
  }
  const message =
    code === "too_small"
      ? `Le CV doit contenir au moins ${TAILLES.cvMin} caractères.`
      : champ
        ? `${nom} est manquant ou invalide.`
        : "La demande est illisible.";
  return refuser(400, { code: "donnees", message, champ });
}

function refuser(statut: number, erreur: ErreurHttp): Response {
  return Response.json(erreur, { status: statut, headers: { "cache-control": "no-store" } });
}
