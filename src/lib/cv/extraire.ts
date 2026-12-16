import { TAILLES } from "@/lib/tailles";

/** Types et extensions pour l'attribut `accept` : certains téléphones ignorent les extensions. */
export const FORMATS_ACCEPTES =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const FICHIER_MAX_MO = 4;
export const PAGES_MAX = 5;

/** Fichier refusé. Le message dit à l'utilisateur quoi faire. */
export class RefusFichier extends Error {}

const ILLISIBLE =
  "Ce fichier est illisible. Vérifiez qu’il s’ouvre sur votre appareil, enregistrez-le de nouveau en PDF ou en DOCX, puis réessayez.";

/** Lit le texte d'un PDF ou d'un DOCX dans le navigateur : le fichier ne quitte pas l'appareil. */
export async function extraireTexte(fichier: File): Promise<string> {
  const format = /\.(pdf|docx)$/i.exec(fichier.name)?.[1].toLowerCase();
  if (!format) {
    throw new RefusFichier("Ce format n’est pas pris en charge. Importez un fichier PDF ou DOCX.");
  }
  if (fichier.size > FICHIER_MAX_MO * 1024 * 1024) {
    throw new RefusFichier(
      `Ce fichier dépasse ${FICHIER_MAX_MO} Mo. Réduisez sa taille, puis réessayez.`,
    );
  }

  const octets = await fichier.arrayBuffer();
  const texte = nettoyer(await (format === "pdf" ? lirePdf(octets) : lireDocx(octets)));

  if (texte.length < TAILLES.cvMin) {
    throw new RefusFichier(
      "Ce CV contient trop peu de texte. Si c’est un scan ou une image, importez plutôt un PDF contenant du texte ou un DOCX.",
    );
  }
  if (texte.length > TAILLES.cvMax) {
    throw new RefusFichier(
      `Ce CV contient ${texte.length.toLocaleString("fr-FR")} caractères, pour ${TAILLES.cvMax.toLocaleString("fr-FR")} maximum. Raccourcissez-le, puis réessayez.`,
    );
  }
  return texte;
}

async function lirePdf(octets: ArrayBuffer): Promise<string> {
  // La version « legacy » fonctionne aussi sur les navigateurs moins récents.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc ||= new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const chargement = pdfjs.getDocument({ data: octets, verbosity: pdfjs.VerbosityLevel.ERRORS });
  try {
    const pdf = await chargement.promise;
    if (pdf.numPages > PAGES_MAX) {
      throw new RefusFichier(
        `Ce CV compte ${pdf.numPages} pages. Importez un fichier de ${PAGES_MAX} pages maximum.`,
      );
    }
    let texte = "";
    for (let numero = 1; numero <= pdf.numPages; numero++) {
      const { items } = await (await pdf.getPage(numero)).getTextContent();
      for (const item of items) {
        if ("str" in item) texte += item.str + (item.hasEOL ? "\n" : "");
      }
      texte += "\n";
    }
    return texte;
  } catch (erreur) {
    const nom = erreur instanceof Error ? erreur.name : "";
    if (nom === "PasswordException") {
      throw new RefusFichier(
        "Ce PDF est protégé par un mot de passe. Enregistrez-en une copie sans protection, puis réessayez.",
      );
    }
    if (nom === "InvalidPDFException" || nom === "FormatError") throw new RefusFichier(ILLISIBLE);
    throw erreur;
  } finally {
    await chargement.destroy();
  }
}

/** Élément du document Word tel que mammoth le décrit (non typé par la bibliothèque). */
interface ElementWord {
  type: string;
  value?: string;
  numbering?: unknown;
  children?: ElementWord[];
}

async function lireDocx(octets: ArrayBuffer): Promise<string> {
  const { default: mammoth } = await import("mammoth");
  let texte = "";
  try {
    // `extractRawText` perd les puces, dont l'agent a besoin : on lit le document lui-même.
    await mammoth.convertToHtml(
      { arrayBuffer: octets },
      {
        transformDocument: (document: ElementWord) => {
          texte = lireElement(document);
          return { ...document, children: [] };
        },
      },
    );
  } catch {
    throw new RefusFichier(ILLISIBLE);
  }
  return texte;
}

function lireElement(element: ElementWord): string {
  if (element.type === "text") return element.value ?? "";
  if (element.type === "tab") return "\t";
  if (element.type === "break") return "\n";
  const contenu = (element.children ?? []).map(lireElement).join("");
  if (element.type !== "paragraph") return contenu;
  return `${element.numbering && contenu.trim() ? "• " : ""}${contenu}\n`;
}

function nettoyer(texte: string): string {
  return (
    texte
      .normalize("NFC")
      .replace(/\r\n?/g, "\n")
      // Puces et icônes de polices spéciales (Wingdings, Font Awesome).
      .replace(/^[ \t]*[-]/gm, "•")
      .replace(/[-]/g, " ")
      // Caractères de contrôle et invisibles.
      .replace(/[\u0000-\u0008\u000B-\u001F\u007F­​﻿�]/g, "")
      .replace(/[ \t]+$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}
