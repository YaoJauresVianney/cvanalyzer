import { describe, expect, test } from "vitest";
import {
  masquerAutomatiquement,
  masquerEmailsEtTelephones,
  masquerPassage,
  masquerSelection,
  proposerMasquages,
} from "@/lib/cv/masquer";

describe("téléphones", () => {
  test.each([
    // Côte d'Ivoire
    "07 07 12 34 56",
    "0707123456",
    "07.07.12.34.56",
    "07-07-12-34-56",
    "07/07/12/34/56",
    "0707 12 34 56",
    "07 07 123 456",
    "+225 07 07 12 34 56",
    "+2250707123456",
    "(+225) 07 07 12 34 56",
    "00225 07 07 12 34 56",
    "225 07 07 12 34 56",
    "+225 27 20 12 34 56",
    "07 12 34 56", // ancien format à 8 chiffres
    // Autres pays
    "06 12 34 56 78",
    "+33 6 12 34 56 78",
    "+33 (0)6 12 34 56 78",
    "+33612345678",
    "+1 (555) 123-4567",
    "(555) 123-4567",
    "+44 20 7946 0958",
    "+221 77 123 45 67",
    "07 07 12 34 56",
  ])("masque %s en entier", (numero) => {
    expect(masquerEmailsEtTelephones(`Contact ${numero}, Abidjan`)).toBe(
      "Contact [TÉLÉPHONE], Abidjan",
    );
    expect(masquerEmailsEtTelephones(numero)).toBe("[TÉLÉPHONE]");
  });

  test("masque plusieurs numéros sur une ligne", () => {
    const attendu = "[TÉLÉPHONE] / [TÉLÉPHONE]";
    expect(masquerEmailsEtTelephones("+225 07 07 12 34 56 / 05 05 12 34 56")).toBe(attendu);
    expect(masquerEmailsEtTelephones("0707123456 0505123456")).toBe("[TÉLÉPHONE] [TÉLÉPHONE]");
    expect(masquerEmailsEtTelephones("+33 6 12 34 56 78 06 12 34 56 78")).toBe(
      "[TÉLÉPHONE] [TÉLÉPHONE]",
    );
  });

  test("masque un numéro annoncé par une étiquette, même sans indicatif", () => {
    expect(masquerEmailsEtTelephones("Tél : 77 123 45 67")).toBe("Tél : [TÉLÉPHONE]");
  });

  test.each([
    "01/2020 - 12/2022",
    "01.2020-12.2022",
    "01/2020-2021",
    "01 2020 - 12 2022",
    "01 2020 2021",
    "2018-2020, 2020-2022",
    "Développeur mobile 2019-2021",
    "du 01/02/2020 au 03/04/2021",
    "2020-01-15",
    "Budget de 1 200 000 FCFA",
    "Budget de 10 000 000 000 FCFA",
    "+15 000 000 FCFA de ventes",
    "C++ 2019-2021",
    "ISO 9001, ISO 27001",
    "35 heures, 1 200 factures",
  ])("laisse %s", (texte) => {
    expect(masquerAutomatiquement(texte)).toBe(texte);
  });
});

describe("e-mails et liens", () => {
  test.each([
    ["awa.kone@exemple.com", "[EMAIL]"],
    ["Awa_Kone+cv@mail.exemple.ci.", "[EMAIL]."],
    ["awa.kone @ exemple.com", "[EMAIL]"],
    ["https://www.linkedin.com/in/awa-kone-123/", "[LIEN]"],
    ["Profil : linkedin.com/in/awa-kone.", "Profil : [LIEN]."],
    ["(github.com/awakone)", "([LIEN])"],
    ["awakone.dev", "[LIEN]"],
    ["t.me/awakone", "[LIEN]"],
    ["https://wa.me/2250707123456", "[LIEN]"],
  ])("masque %s", (texte, attendu) => {
    expect(masquerAutomatiquement(texte)).toBe(attendu);
  });

  test.each(["Node.js, Vue.js/React.js", "ASP.NET/C#", "Socket.io", "M.Sc. en gestion", "etc.Il"])(
    "laisse %s",
    (texte) => {
      expect(masquerAutomatiquement(texte)).toBe(texte);
    },
  );

  test("ne change rien au second passage", () => {
    const masque = masquerAutomatiquement(
      "awa@exemple.com | +225 07 07 12 34 56 | linkedin.com/in/awa",
    );
    expect(masque).toBe("[EMAIL] | [TÉLÉPHONE] | [LIEN]");
    expect(masquerAutomatiquement(masque)).toBe(masque);
  });

  test("reste rapide sur 20 000 caractères hostiles", () => {
    const debut = performance.now();
    for (const motif of ["a", "a.", "0 ", "07 ", "+1", "www."]) {
      masquerAutomatiquement(motif.repeat(20_000 / motif.length));
    }
    expect(performance.now() - debut).toBeLessThan(1000);
  });
});

describe("propositions", () => {
  const proposer = (cv: string, repere: string) =>
    proposerMasquages(cv)
      .filter((p) => p.repere === repere)
      .map((p) => p.passage);

  test.each([
    ["Awa Koné\nAssistante commerciale\nawa.kone@exemple.com", "Awa Koné"],
    ["CURRICULUM VITAE\nKOUASSI Jean-Marc\nComptable", "KOUASSI Jean-Marc"],
    ["Développeur Web\nBeauté Divine\nYao N'Guessan\nnguessan.yao@exemple.com", "Yao N'Guessan"],
    ["Assistante Commerciale\nAwa Koné | 07 07 12 34 56", "Awa Koné"],
    ["Nom et prénoms : Koné Awa\nProfil", "Koné Awa"],
  ])("trouve le nom dans %j", (cv, nom) => {
    expect(proposer(cv, "NOM")).toEqual([nom]);
  });

  test("trouve un nom et un prénom sur deux lignes grâce à l'e-mail", () => {
    const cv = "PROFIL\nKouamé\nAya Marie-Laure\naya.kouame@exemple.com";
    expect(proposer(cv, "NOM")).toEqual(["Kouamé", "Aya Marie-Laure"]);
  });

  test("ne propose pas de nom quand aucune ligne n'y ressemble", () => {
    expect(proposer("CURRICULUM VITAE\nAssistante Commerciale\nExpérience", "NOM")).toEqual([]);
  });

  test.each([
    ["Adresse : Cocody Angré 8e tranche | awa@exemple.com", "Cocody Angré 8e tranche"],
    ["Awa Koné\nYopougon Maroc, Abidjan", "Yopougon Maroc, Abidjan"],
    ["12 bis rue des Lilas, 75011 Paris - 06 12 34 56 78", "12 bis rue des Lilas, 75011 Paris"],
    ["221 Baker Street, London", "221 Baker Street, London"],
    ["01 BP 1234 Abidjan 01", "01 BP 1234 Abidjan 01"],
  ])("trouve l'adresse dans %j", (cv, adresse) => {
    expect(proposer(cv, "ADRESSE")).toEqual([adresse]);
  });

  test("ne prend pas un employeur du corps du CV pour une adresse", () => {
    const cv = "Ligne\n".repeat(10) + "Assistante, Comptoir du Plateau\nBudget : 15000 FCFA";
    expect(proposer(cv, "ADRESSE")).toEqual([]);
    const court = "Awa Koné\nEXPÉRIENCE\nAssistante commerciale, Comptoir du Plateau, depuis 2022";
    expect(proposer(court, "ADRESSE")).toEqual([]);
  });

  test.each([
    ["Née le 12/03/1995 à Bouaké", "12/03/1995"],
    ["Né(e) le 1er août 1995", "1er août 1995"],
    ["Date de naissance : 12 mars 1995", "12 mars 1995"],
    ["Date of birth: March 12, 1995", "March 12, 1995"],
    ["Née le 03 - 04 - 1998", "03 - 04 - 1998"],
  ])("trouve la date de naissance dans %j", (cv, date) => {
    expect(proposer(cv, "DATE DE NAISSANCE")).toEqual([date]);
  });

  test("ne propose pas les dates des expériences", () => {
    expect(proposer("Assistante, du 12/03/2020 au 15/06/2022", "DATE DE NAISSANCE")).toEqual([]);
  });
});

describe("masquage d'un passage", () => {
  test("masque toutes les occurrences, sans tenir compte de la casse ni des accents", () => {
    expect(masquerPassage("Awa Koné\nCertificat de AWA KONE.", "Awa Koné", "NOM")).toBe(
      "[NOM]\nCertificat de [NOM].",
    );
  });

  test("laisse les mots qui contiennent le passage", () => {
    expect(masquerPassage("Ali, alignement", "Ali", "NOM")).toBe("[NOM], alignement");
  });

  test("ignore un passage vide ou absent", () => {
    expect(masquerPassage("Awa", "  ")).toBe("Awa");
    expect(masquerPassage("Awa", "Koné")).toBe("Awa");
  });

  test("appliquer toutes les propositions masque l'en-tête", () => {
    const cv =
      "Awa Koné\nNée le 12 mars 1995\nCocody Angré | awa.kone@exemple.com | 0707123456\nExpérience";
    const masque = proposerMasquages(cv).reduce(
      (texte, p) => masquerPassage(texte, p.passage, p.repere),
      masquerAutomatiquement(cv),
    );
    expect(masque).toBe(
      "[NOM]\nNée le [DATE DE NAISSANCE]\n[ADRESSE] | [EMAIL] | [TÉLÉPHONE]\nExpérience",
    );
  });
});

describe("masquage de la sélection", () => {
  const masquer = (texte: string, selection: string) => {
    const debut = texte.indexOf(selection);
    return masquerSelection(texte, debut, debut + selection.length);
  };

  test("masque aussi le même passage ailleurs", () => {
    expect(masquer("Sage SARL\nStage chez SAGE SARL", "Sage SARL")).toBe(
      "[MASQUÉ]\nStage chez [MASQUÉ]",
    );
  });

  test("masque un morceau de mot sans toucher aux autres mots", () => {
    expect(masquer("Réf. AB1234", "1234")).toBe("Réf. AB[MASQUÉ]");
    expect(masquer("Yann, Abidjan", "an")).toBe("Y[MASQUÉ]n, Abidjan");
  });

  test("masque l'endroit choisi même si le passage existe ailleurs en mot entier", () => {
    expect(masquerSelection("Alison et Ali", 0, 3)).toBe("[MASQUÉ]son et [MASQUÉ]");
  });

  test("garde les sauts de ligne sélectionnés et ignore une sélection vide", () => {
    expect(masquer("Awa\nKoné\nCV", "Awa\nKoné\n")).toBe("[MASQUÉ]\nCV");
    expect(masquerSelection("Awa Koné", 3, 4)).toBe("Awa Koné");
    expect(masquerSelection("Awa", 1, 1)).toBe("Awa");
  });
});
