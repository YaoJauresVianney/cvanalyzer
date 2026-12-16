import { readdirSync, readFileSync } from "node:fs";
import { Document, Packer, Paragraph, Table, TableCell, TableRow } from "docx";
// @ts-expect-error pdfkit est livré sans types
import PDFDocument from "pdfkit";
import { describe, expect, test, vi } from "vitest";
import { extraireTexte, RefusFichier } from "@/lib/cv/extraire";

// La version du navigateur, celle que l'application charge.
vi.mock("mammoth", () => import("mammoth/mammoth.browser.js" as string));

// Le premier chargement de pdfjs est lent quand la machine est occupée.
vi.setConfig({ testTimeout: 30_000 });

const DOSSIER = "tests/cv";
const LONG = "Assistante commerciale à Abidjan, devis et factures sous Sage. ".repeat(8);

const lire = (nom: string) => new File([readFileSync(`${DOSSIER}/${nom}`)], nom);
const sansEspaces = (texte: string) => texte.replace(/\s+/g, " ").trim();

async function creerPdf(pages: string[], options = {}): Promise<File> {
  const pdf = new PDFDocument({ ...options, autoFirstPage: false });
  const morceaux: Buffer[] = [];
  pdf.on("data", (morceau: Buffer) => morceaux.push(morceau));
  const fini = new Promise((resolve) => pdf.on("end", resolve));
  for (const page of pages) pdf.addPage().text(page);
  pdf.end();
  await fini;
  return new File([Buffer.concat(morceaux)], "cv.pdf");
}

async function creerDocx(children: (Paragraph | Table)[]): Promise<File> {
  const octets = await Packer.toBuffer(new Document({ sections: [{ children }] }));
  return new File([new Uint8Array(octets)], "cv.docx");
}

async function refus(fichier: File): Promise<string> {
  const erreur = await extraireTexte(fichier).then(
    () => null,
    (e: unknown) => e,
  );
  expect(erreur).toBeInstanceOf(RefusFichier);
  return (erreur as RefusFichier).message;
}

describe("les CV fictifs", () => {
  const noms = readdirSync(DOSSIER)
    .filter((nom) => nom.endsWith(".pdf"))
    .map((nom) => nom.replace(".pdf", ""));

  test.each(noms)("%s : le PDF et le DOCX rendent le texte d'origine", async (nom) => {
    const original = readFileSync(`${DOSSIER}/${nom}.txt`, "utf8");
    expect(sansEspaces(await extraireTexte(lire(`${nom}.pdf`)))).toBe(sansEspaces(original));
    expect(sansEspaces(await extraireTexte(lire(`${nom}.docx`)))).toBe(sansEspaces(original));
  });
});

test("chaque puce garde sa ligne", async () => {
  for (const nom of ["01-confirme.pdf", "01-confirme.docx"]) {
    const lignes = (await extraireTexte(lire(nom))).split("\n");
    expect(lignes[0]).toBe("Mariam Coulibaly");
    expect(lignes.filter((ligne) => ligne.startsWith("• "))).toHaveLength(7);
  }
});

test("un DOCX mis en page dans un tableau est lu cellule par cellule", async () => {
  const cellule = (texte: string) => new TableCell({ children: [new Paragraph(texte)] });
  const tableau = new Table({
    rows: [new TableRow({ children: [cellule("2020 à 2022"), cellule("Caissière")] })],
  });
  const texte = await extraireTexte(await creerDocx([tableau, new Paragraph(LONG)]));
  expect(texte).toContain("2020 à 2022\nCaissière\n");
});

test("les puces d'une police spéciale deviennent de vraies puces", async () => {
  const texte = await extraireTexte(await creerDocx([new Paragraph(" Devis"), new Paragraph(LONG)]));
  expect(texte).toMatch(/^• Devis\n/);
});

describe("les refus", () => {
  test("format", async () => {
    for (const nom of ["cv.doc", "cv.jpg", "cv"]) {
      expect(await refus(new File([LONG], nom))).toContain("PDF ou DOCX");
    }
  });

  test("taille : 4 Mo acceptés, pas un octet de plus", async () => {
    const quatreMo = 4 * 1024 * 1024;
    expect(await refus(new File([new Uint8Array(quatreMo + 1)], "cv.pdf"))).toContain("dépasse 4 Mo");
    expect(await refus(new File([new Uint8Array(quatreMo)], "cv.pdf"))).toContain("illisible");
  });

  test("pages : cinq acceptées, pas six", async () => {
    expect(await extraireTexte(await creerPdf(Array(5).fill(LONG)))).toContain("Abidjan");
    expect(await refus(await creerPdf(Array(6).fill(LONG)))).toContain("6 pages");
  });

  test("CV scanné ou presque vide", async () => {
    expect(await refus(await creerPdf([""]))).toContain("scan");
    expect(await refus(await creerDocx([new Paragraph("Awa Koné")]))).toContain("scan");
  });

  test("texte trop long", async () => {
    expect(await refus(await creerDocx([new Paragraph("a".repeat(20_001))]))).toMatch(/20\s001 car/);
  });

  test("PDF protégé par un mot de passe", async () => {
    expect(await refus(await creerPdf([LONG], { userPassword: "secret" }))).toContain("mot de passe");
  });

  test("fichier abîmé, vide ou mal nommé", async () => {
    const pdf = readFileSync(`${DOSSIER}/01-confirme.pdf`);
    expect(await refus(new File(["abîmé"], "cv.pdf"))).toContain("illisible");
    expect(await refus(new File(["abîmé"], "cv.docx"))).toContain("illisible");
    expect(await refus(new File([], "cv.pdf"))).toContain("illisible");
    expect(await refus(new File([pdf], "cv.docx"))).toContain("illisible");
  });
});
