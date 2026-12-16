// Analyse un CV fictif avec la vraie API : npm run analyser -- tests/cv/03-missions-vagues.txt
// Le résultat complet est écrit dans le dossier resultats/ (ignoré par Git).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { GoogleGenAI } from "@google/genai";
import { analyserCv, ErreurAgent, type ClientGemini } from "@/lib/agent/boucle";
import { masquerAutomatiquement, masquerPassage, proposerMasquages } from "@/lib/cv/masquer";

const [cheminCv] = process.argv.slice(2);
const { GEMINI_API_KEY: apiKey, GEMINI_MODEL: modele = "gemini-3.8-flash" } = process.env;
if (!cheminCv || !apiKey) {
  console.error("Usage : npm run analyser -- tests/cv/<cv>.txt (clé dans .env.local)");
  process.exit(1);
}

const cheminOffre = cheminCv.replace(/\.txt$/, ".offre.txt");
const cv = readFileSync(cheminCv, "utf8");
const texteCv = proposerMasquages(cv).reduce(
  (texte, p) => masquerPassage(texte, p.passage, p.repere),
  masquerAutomatiquement(cv),
);

const debut = Date.now();
const secondes = () => `${((Date.now() - debut) / 1000).toFixed(1)} s`;
const mesures = { appels: 0, tokens: 0 };

const gemini: ClientGemini = new GoogleGenAI({ apiKey });
/** Affiche les erreurs renvoyées au modèle. Réservé aux CV fictifs : elles citent le CV. */
const client: ClientGemini = {
  interactions: {
    create(demande, options) {
      const derniere = Array.isArray(demande.input) ? demande.input.at(-1) : undefined;
      if (derniere?.type === "function_result" && JSON.stringify(derniere.result).includes("erreurs")) {
        const [{ text }] = derniere.result as [{ text: string }];
        for (const erreur of JSON.parse(text).erreurs) console.log(`    refus : ${erreur}`);
      }
      return gemini.interactions.create(demande, options);
    },
  },
};

try {
  const analyse = await analyserCv({
    client,
    modele,
    texteCv,
    texteOffre: existsSync(cheminOffre) ? readFileSync(cheminOffre, "utf8") : null,
    surEtape: (message) => console.log(`[${secondes()}] ${message}`),
    mesures,
  });
  mkdirSync("resultats", { recursive: true });
  const sortie = `resultats/${basename(cheminCv, ".txt")}.json`;
  writeFileSync(sortie, JSON.stringify(analyse, null, 2));
  console.log(`Score ${analyse.score}, correspondance ${analyse.correspondance}. Rapport : ${sortie}`);
} catch (erreur) {
  if (!(erreur instanceof ErreurAgent)) throw erreur;
  const detail = erreur.cause instanceof Error ? erreur.cause.message : "";
  console.error(`Erreur ${erreur.code} (HTTP ${erreur.statut ?? "aucun"}) ${detail}`);
  process.exitCode = 1;
}
console.log(`${modele}, ${secondes()}, ${mesures.appels} appels, ${mesures.tokens} tokens`);
