import type { Rapport } from "@/lib/agent/schema";

/** Rapport fictif valide. Chaque appel renvoie une copie neuve, modifiable par le test. */
export function rapportFictif(): Rapport {
  return {
    resume: "Parcours commercial cohérent. Les missions restent trop vagues.",
    metier: "Assistante commerciale",
    competences: [
      {
        nom: "Sage",
        categorie: "outil",
        preuve: "demontree",
        citation: "Préparation des devis et des factures sous Sage.",
      },
      { nom: "Excel", categorie: "outil", preuve: "citee", citation: "Word, Internet, Excel." },
    ],
    notes: {
      structure: { note: 4, justification: "Rubriques présentes, langues absentes." },
      experiences: { note: 3, justification: "Dates claires, missions peu précises." },
      competences: { note: 3, justification: "Certaines compétences ne sont pas prouvées." },
      resultats: { note: 1, justification: "Aucun résultat chiffré." },
      langue: { note: 4, justification: "Phrases courtes, sans faute gênante." },
    },
    faiblesses: [
      {
        id: "f1",
        titre: "Aucun résultat chiffré",
        gravite: "haute",
        explication: "Une tâche ne montre pas ce que vous accomplissez.",
        citation: "Gestion des clients et des commandes.",
      },
      {
        id: "f2",
        titre: "Aucune langue indiquée",
        gravite: "basse",
        explication: "La rubrique est absente.",
        citation: null,
      },
    ],
    ameliorations: [
      {
        faiblesseId: "f1",
        action: "Chiffrer le suivi client",
        avant: "Gestion des clients et des commandes.",
        apres: "Suivi de [à compléter : nombre] clients par semaine.",
      },
    ],
    offre: null,
  };
}
