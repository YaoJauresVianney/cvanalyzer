// Recherche dans un texte sans tenir compte des espaces, de la casse, des
// accents ni de la forme des apostrophes et des tirets.

export interface TexteNormalise {
  original: string;
  texte: string;
  /** positions[i] : indice dans l'original du caractère i du texte normalisé. */
  positions: number[];
}

const REMPLACEMENTS: Record<string, string> = {
  "’": "'",
  "‘": "'",
  "–": "-",
  "—": "-",
  "‐": "-",
  œ: "oe",
  Œ: "oe",
  æ: "ae",
  Æ: "ae",
};

export function normaliserAvecPositions(original: string): TexteNormalise {
  let texte = "";
  const positions: number[] = [];
  let indice = 0;
  for (const caractere of original) {
    // NFKD sépare les accents et les ligatures d'un PDF (ﬁ) ; on retire ensuite
    // les accents et les caractères invisibles.
    const simple = (REMPLACEMENTS[caractere] ?? caractere)
      .normalize("NFKD")
      .replace(/[\p{M}\p{Cf}]/gu, "")
      .replace(/\s+/g, " ")
      .toLowerCase();
    if (simple !== " " || (texte !== "" && !texte.endsWith(" "))) {
      texte += simple;
      for (let i = 0; i < simple.length; i++) positions.push(indice);
    }
    indice += caractere.length;
  }
  return { original, texte, positions };
}

export function normaliser(texte: string): string {
  return normaliserAvecPositions(texte).texte.trim();
}

export interface Place {
  debut: number;
  fin: number;
}

/**
 * Cherche une expression en mots entiers : « Excel » n'est pas dans
 * « excellent », ni « C » dans « C++ ». Renvoie ses places dans l'original.
 */
export function trouverTout(
  source: TexteNormalise,
  expression: string,
  { pluriel = false } = {},
): Place[] {
  const cherche = normaliser(expression);
  if (!cherche) return [];

  const echappe = cherche.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const avant = /^[\p{L}\p{N}]/u.test(cherche) ? "(?<![\\p{L}\\p{N}])" : "";
  const apres = /[\p{L}\p{N}]$/u.test(cherche) ? "(?![\\p{L}\\p{N}#]|\\+\\+)" : "";
  // Pas de pluriel sur les mots très courts : « C » trouverait « CS ».
  const s = pluriel && /\p{L}{3}$/u.test(cherche) ? "[sx]?" : "";

  const motif = new RegExp(avant + echappe + s + apres, "gu");
  return [...source.texte.matchAll(motif)].map((trouve) => ({
    debut: source.positions[trouve.index],
    fin: source.positions[trouve.index + trouve[0].length] ?? source.original.length,
  }));
}

export function trouver(
  source: TexteNormalise,
  expression: string,
  options?: { pluriel?: boolean },
): Place | null {
  return trouverTout(source, expression, options)[0] ?? null;
}
