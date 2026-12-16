import { normaliser, normaliserAvecPositions, trouverTout } from "@/lib/texte";

// ---------- Masquage automatique ----------

// Longueurs bornées : une suite de 20 000 lettres sans « @ » reste rapide à lire.
const EMAIL = /[\p{L}\p{N}._%+-]{1,64} ?@ ?[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63})+/gu;

const LIENS = [
  /(?:https?:\/\/|www\.)[^\s<>"«»()]*[^\s<>"«»().,;:]/giu,
  // Sans « https » : seulement des domaines courants, pour laisser « Node.js » ou « ASP.NET ».
  /(?<![\p{L}\p{N}.-])(?!(?:asp|ado|vb)\.net)(?:[a-z0-9-]{1,63}\.)+(?:com|org|net|fr|ci|dev|eu)(?![\p{L}\p{N}-])(?:\/(?:[^\s<>"«»()]*[^\s<>"«»().,;:])?)?/giu,
  /(?<![\p{L}\p{N}.-])(?:[a-z0-9-]{1,63}\.)+(?:io|me|app|co|info|sn|ma|be|ch|ca|uk)\/[^\s<>"«»()]*[^\s<>"«»().,;:]/giu,
];

const SEP = "[ \\u00a0\\u202f.\\-]";

const TELEPHONES = [
  // Numéros nationaux qui commencent par 0, avec ou sans indicatif : 07 07 12 34 56,
  // 0707123456, +225 0707 123 456, et l'ancien format ivoirien à 8 chiffres.
  new RegExp(
    `(?<!\\d)(?:\\(?(?:(?:\\+|00)\\d{1,3}|225)\\)?${SEP}?)?` +
      `(?:0\\d(${SEP}|/)?\\d\\d(?:\\1\\d\\d){2,3}|0(?:${SEP}?\\d){9})(?!\\d)`,
    "gu",
  ),
  // Numéros internationaux : +33 6 12 34 56 78, +1 (555) 123-4567, 0044…
  new RegExp(
    `(?:\\(?\\+|(?<!\\d[ .,\\u00a0\\u202f]?)00)[1-9]\\d{0,2}\\)?` +
      `(?:(?:${SEP}?\\(|\\)${SEP}?|${SEP})?\\d){5,12}(?!\\d)`,
    "gu",
  ),
  // Format nord-américain sans indicatif.
  /(?<!\d)(?:\(\d{3}\) ?|\d{3}[.-])\d{3}[ .-]\d{4}(?!\d)/gu,
  // Tout autre numéro annoncé par « Tél », « Mobile »…
  new RegExp(
    `(?<=(?<!\\p{L})(?:t[ée]l(?:[ée]phone)?|phone|mobile|cell(?:ulaire)?|portable|whatsapp|contacts?)\\.? ?:? ?)` +
      `\\(?\\d(?:${SEP}?\\d){7,14}(?!\\d)`,
    "giu",
  ),
];

function estTelephone(passage: string): boolean {
  // « 01 2020 2021 » : des dates, pas un numéro.
  if (/(?<!\d)(?:19|20)\d\d(?!\d)/.test(passage)) return false;
  // « +15 000 000 » : un montant.
  if (/^\+\d{1,3}(?:[ .  ]\d{3}){2}$/.test(passage)) return false;
  return passage.replace(/\D/g, "").length >= 8;
}

/** E-mails et téléphones. Le serveur l'applique une seconde fois sur le texte reçu. */
export function masquerEmailsEtTelephones(texte: string): string {
  return TELEPHONES.reduce(
    (t, motif) => t.replace(motif, (p) => (estTelephone(p) ? "[TÉLÉPHONE]" : p)),
    texte.replace(EMAIL, "[EMAIL]"),
  );
}

/** Tout ce qui est masqué sans demander : e-mails, téléphones et liens. */
export function masquerAutomatiquement(texte: string): string {
  return LIENS.reduce((t, motif) => t.replace(motif, "[LIEN]"), masquerEmailsEtTelephones(texte));
}

// ---------- Masquage proposé ou choisi ----------

export interface Proposition {
  repere: "NOM" | "ADRESSE" | "DATE DE NAISSANCE";
  passage: string;
}

/** Masque toutes les occurrences d'un passage en mots entiers, sans tenir compte de la casse ni des accents. */
export function masquerPassage(
  texte: string,
  passage: string,
  repere: Proposition["repere"] | "MASQUÉ" = "MASQUÉ",
): string {
  let resultat = "";
  let suite = 0;
  for (const { debut, fin } of trouverTout(normaliserAvecPositions(texte), passage)) {
    resultat += `${texte.slice(suite, debut)}[${repere}]`;
    suite = fin;
  }
  return resultat + texte.slice(suite);
}

/** Masque l'endroit sélectionné, même au milieu d'un mot, puis le même passage ailleurs. */
export function masquerSelection(texte: string, debut: number, fin: number): string {
  const selection = texte.slice(debut, fin);
  const passage = selection.trim();
  if (!passage) return texte;
  // Les espaces et les sauts de ligne pris avec la sélection restent en place.
  const depart = debut + selection.indexOf(passage);
  const masque = `${texte.slice(0, depart)}[MASQUÉ]${texte.slice(depart + passage.length)}`;
  return masquerPassage(masque, passage);
}

/** Nom, adresse et date de naissance probables : l'utilisateur accepte ou refuse chacun. */
export function proposerMasquages(texteOriginal: string): Proposition[] {
  const original = texteOriginal.normalize("NFC");
  const lignes = masquerAutomatiquement(original)
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter(Boolean);

  const propositions: Proposition[] = [
    ...chercherNoms(lignes, original).map((passage) => ({ repere: "NOM" as const, passage })),
    ...chercherAdresses(lignes).map((passage) => ({ repere: "ADRESSE" as const, passage })),
    ...chercherNaissance(lignes).map((passage) => ({
      repere: "DATE DE NAISSANCE" as const,
      passage,
    })),
  ];
  return propositions.filter(
    (p, i) => propositions.findIndex((autre) => autre.passage === p.passage) === i,
  );
}

const LIGNES_EN_TETE = 10;

/** Découpe une ligne autour des repères déjà posés et des séparateurs d'en-tête. */
function segments(ligne: string, separateurs: RegExp): string[] {
  return ligne
    .split(/\[[^\]]*\]/)
    .flatMap((morceau) => morceau.split(separateurs))
    .map((morceau) => morceau.replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, ""))
    .filter(Boolean);
}

// --- Nom

const ETIQUETTE_NOM =
  /^(?:noms?(?: (?:et|&) pr[ée]noms?)?|pr[ée]noms?(?: (?:et|&) noms?)?|(?:full |first |last )?name) ?: ?(.+)$/iu;

const PARTICULES = /^(?:de|du|des|la|le|el|al|ben|bin|van|von|da|dos)$/;

// Débuts de mots normalisés qui annoncent une rubrique ou un métier, pas un nom.
const PAS_UN_NOM =
  /^(?:cv$|curriculum|vitae|resume|profil|propos|about|contact|coordonnee|experience|formation|education|competence|skill|langue|language|centre|interet|projet|project|objectif|parcours|certification|reference|loisir|assistant|developp|developer|engineer|ingenieur|technicien|technician|manager|responsable|charge|chef|directeur|directrice|director|comptable|accountant|commercial|consultant|designer|analyst|etudiant|student|stagiaire|intern$|secretaire|vendeu|caissier|conseill|professeur|enseignant|teacher|infirmi|nurse|chauffeur|agent|web|data|full|front|back|senior|junior|marketing|informatique|gestion)/;

function ressembleANom(segment: string): boolean {
  const mots = segment.split(/\s+/);
  if (mots.length > 5) return false;
  return mots.every((mot) => {
    const simple = normaliser(mot);
    if (PARTICULES.test(simple)) return true;
    return /^\p{Lu}[\p{L}'’.-]*$/u.test(mot) && !PAS_UN_NOM.test(simple);
  });
}

function chercherNoms(lignes: string[], original: string): string[] {
  const etiquettes = lignes.flatMap((ligne) => {
    const nom = ETIQUETTE_NOM.exec(ligne);
    return nom ? segments(nom[1], /[|•·\t]/).slice(0, 1) : [];
  });
  if (etiquettes.length > 0) return etiquettes;

  const candidats = lignes
    .slice(0, LIGNES_EN_TETE)
    .flatMap((ligne) => segments(ligne, /[|•·,\t]| [-–—] /))
    .filter(ressembleANom);
  // « awa.kone@… » confirme que « Awa Koné » est bien le nom, même si le nom et
  // le prénom sont sur deux lignes.
  const emails = [...original.matchAll(EMAIL)].map(([email]) => normaliser(email.split("@")[0]));
  const confirmes = candidats.filter((candidat) =>
    normaliser(candidat)
      .split(/[ '-]/)
      .some((mot) => mot.length >= 3 && emails.some((email) => email.includes(mot))),
  );
  if (confirmes.length > 0) return confirmes;
  return candidats.filter((candidat) => candidat.includes(" ")).slice(0, 1);
}

// --- Adresse

const ETIQUETTE_ADRESSE =
  /(?<!\p{L})(?:adresse|address|domicile|r[ée]sidence)(?: postale)? ?: ?(.+)/iu;

const VOIES = [
  /(?<!\p{L}|\d)\d{1,4}(?: ?(?:bis|ter))?,? (?:rue|avenue|av\.|boulevard|bd|impasse|all[ée]e|chemin|place|route|quai|square) .+/iu,
  /(?<!\p{L}|\d)\d{1,5} (?:\p{Lu}[\p{L}'’-]* ){1,4}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Drive)(?!\p{L}).*/u,
  /(?<!\p{L}|\d)(?:\d{2} )?B\.?P\.? ?\d+.*/u,
];

// Dans l'en-tête seulement : ailleurs, ce sont souvent des lieux de travail ou des montants.
const CODE_POSTAL = /(?<!\d)\d{5} \p{Lu}[\p{L}'’ -]+/u;
const COMMUNES =
  /(?<!\p{L})(?:abobo|adjame|anyama|attecoube|bingerville|cocody|koumassi|marcory|plateau|port-bouet|songon|treichville|yopougon)(?!\p{L})/u;

const RUBRIQUE_EXPERIENCE =
  /^(?:(?:work|professional|employment) )?(?:experiences?|history|parcours|emplois?)(?!\p{L})/u;

function chercherAdresses(lignes: string[]): string[] {
  const experience = lignes.findIndex((ligne) => RUBRIQUE_EXPERIENCE.test(normaliser(ligne)));
  const finEnTete = experience < 0 ? LIGNES_EN_TETE : Math.min(experience, LIGNES_EN_TETE);
  return lignes.flatMap((ligne, i) => {
    const etiquette = ETIQUETTE_ADRESSE.exec(ligne);
    if (etiquette) return segments(etiquette[1], /[|•·\t]/).slice(0, 1);

    return segments(ligne, /[|•·\t]/).flatMap((segment) => {
      for (const voie of VOIES) {
        const trouve = voie.exec(segment);
        if (trouve) return [trouve[0]];
      }
      if (i >= finEnTete) return [];
      if (COMMUNES.test(normaliser(segment))) return [segment];
      return CODE_POSTAL.exec(segment)?.slice(0, 1) ?? [];
    });
  });
}

// --- Date de naissance

const MOIS =
  "(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre|" +
  "january|february|march|april|may|june|july|august|september|october|november|december)";

const NAISSANCE = new RegExp(
  "(?<!\\p{L})(?:n[ée]{1,2}(?:\\(e\\))? le|date de naissance|naissance|date of birth|birth ?date|dob|born(?: on)?) ?:? ?" +
    "(\\d{1,2} ?[/. -] ?\\d{1,2} ?[/. -] ?\\d{2,4}|\\d{4}-\\d{2}-\\d{2}|" +
    `\\d{1,2}(?:er|st|nd|rd|th)? ${MOIS} \\d{4}|${MOIS} \\d{1,2}(?:st|nd|rd|th)?,? \\d{4})`,
  "iu",
);

function chercherNaissance(lignes: string[]): string[] {
  return lignes.flatMap((ligne) => NAISSANCE.exec(ligne)?.slice(1, 2) ?? []);
}
