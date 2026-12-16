// Appel de POST /api/analyze depuis le navigateur.
import type { Analyse } from "./agent/boucle";
import type { ChampDemande, ErreurHttp, Evenement } from "./protocole";

export type CodeEchec =
  | ErreurHttp["code"]
  | Extract<Evenement, { type: "erreur" }>["code"]
  | "connexion";

/** Analyse qui n'a pas abouti. Le message est destiné à l'utilisateur. */
export class ErreurAnalyse extends Error {
  constructor(
    readonly code: CodeEchec,
    message: string,
  ) {
    super(message);
  }
}

interface Demande extends Record<ChampDemande, string | null> {
  code: string;
  signal: AbortSignal;
  surEtape: (message: string) => void;
}

/** Lève ErreurAnalyse, ou l'erreur d'annulation de `signal`. */
export async function lancerAnalyse({
  texteCv,
  texteOffre,
  code,
  signal,
  surEtape,
}: Demande): Promise<Analyse> {
  // Un en-tête HTTP n'accepte pas ces caractères : le code ne peut pas être le bon.
  if (/[^\x20-\xFF]/.test(code)) {
    throw new ErreurAnalyse("acces", "Le code d'accès est incorrect.");
  }
  try {
    const reponse = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json", "x-access-code": code },
      body: JSON.stringify({ texteCv, texteOffre }),
      signal,
    });
    if (!reponse.ok || !reponse.body) throw await lireRefus(reponse);

    for await (const evenement of lireFlux(reponse.body)) {
      if (evenement.type === "etape") surEtape(evenement.message);
      if (evenement.type === "erreur") throw new ErreurAnalyse(evenement.code, evenement.message);
      if (evenement.type === "rapport") return evenement;
    }
    // Flux terminé sans rapport : jamais de rapport incomplet.
    throw new Error("flux interrompu");
  } catch (erreur) {
    signal.throwIfAborted();
    if (erreur instanceof ErreurAnalyse) throw erreur;
    throw new ErreurAnalyse(
      "connexion",
      "La connexion a été interrompue. Vérifiez votre accès à Internet, puis réessayez.",
    );
  }
}

async function lireRefus(reponse: Response): Promise<ErreurAnalyse> {
  // L'hébergeur peut répondre lui-même, avec une page HTML.
  const refus: ErreurHttp | null = await reponse.json().catch(() => null);
  return refus?.message
    ? new ErreurAnalyse(refus.code, refus.message)
    : new ErreurAnalyse("interne", "Le service ne répond pas correctement. Réessayez dans un instant.");
}

/** Une ligne peut arriver en plusieurs morceaux, et un morceau contenir plusieurs lignes. */
async function* lireFlux(corps: ReadableStream<Uint8Array>): AsyncGenerator<Evenement> {
  const lecteur = corps.getReader();
  const decodeur = new TextDecoder();
  let reste = "";
  while (true) {
    const { done, value } = await lecteur.read();
    if (done) return;
    const lignes = (reste + decodeur.decode(value, { stream: true })).split("\n");
    reste = lignes.pop()!;
    for (const ligne of lignes) yield JSON.parse(ligne);
  }
}
