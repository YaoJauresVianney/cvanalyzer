import { z } from "zod";

// Schéma unique du rapport : il décrit l'outil au modèle, valide sa réponse et
// type l'interface. Les descriptions sont lues par le modèle.

// Jamais vide : une citation vide passerait le contrôle « existe dans le CV ».
const Texte = z.string().trim().min(1);

const Note = z.object({
  note: z.number().int().min(0).max(5),
  justification: Texte,
});

export const Rapport = z.object({
  resume: Texte.describe("Résumé du CV en 2 à 3 phrases"),
  metier: Texte,
  competences: z.array(
    z.object({
      nom: Texte,
      categorie: z.enum(["technique", "outil", "langue", "comportementale"]),
      preuve: z
        .enum(["demontree", "citee"])
        .describe("demontree : prouvée par une expérience ; citee : seulement listée"),
      citation: Texte.describe("Passage exact du CV"),
    }),
  ),
  notes: z.object({
    structure: Note.describe("5 = rubriques attendues présentes et dans un ordre logique"),
    experiences: Note.describe("5 = missions précises, dates claires, rôle compréhensible"),
    competences: Note.describe("5 = compétences pertinentes et prouvées par les expériences"),
    resultats: Note.describe("5 = la plupart des expériences montrent un résultat concret"),
    langue: Note.describe("5 = aucune faute gênante, phrases courtes et actives"),
  }),
  faiblesses: z
    .array(
      z.object({
        id: Texte,
        titre: Texte,
        gravite: z.enum(["haute", "moyenne", "basse"]),
        explication: Texte,
        citation: Texte.nullable().describe(
          "Passage exact du CV, ou null si le problème est une absence",
        ),
      }),
    )
    .max(8),
  ameliorations: z.array(
    z.object({
      faiblesseId: Texte.describe("id d'une faiblesse de ce rapport"),
      action: Texte,
      avant: Texte.nullable().describe("Passage exact du CV à remplacer"),
      apres: Texte.nullable().describe("Texte prêt à copier, dans la langue du CV"),
    }),
  ),
  offre: z
    .object({
      exigences: z
        .array(
          z.object({
            libelle: Texte,
            statut: z.enum(["presente", "partielle", "absente"]),
            citation: Texte.nullable().describe("Passage exact du CV, ou null"),
          }),
        )
        .min(1),
    })
    .nullable()
    .describe("null si aucune offre n'est fournie"),
});

export type Rapport = z.infer<typeof Rapport>;

/** Erreurs de format lisibles par le modèle : « notes.langue.note : … ». */
export function decrireErreurs(erreur: z.ZodError): string[] {
  return erreur.issues.map((i) => `${i.path.join(".") || "entrée"} : ${i.message}`);
}
