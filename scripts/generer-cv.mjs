// Tire un PDF et un DOCX de chaque CV fictif : npm run cv
import { createWriteStream, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { finished } from "node:stream/promises";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import PDFDocument from "pdfkit";

const DOSSIER = "tests/cv";

/** Le style de chaque ligne se déduit du texte : rien d'autre à maintenir. */
function lireCv(texte) {
  const lignes = texte.split(/\r?\n/).filter((ligne) => ligne.trim());
  return lignes.map((ligne, i) => {
    if (i === 0) return { style: "nom", texte: ligne };
    if (i < 3) return { style: "texte", texte: ligne };
    if (ligne.startsWith("• ")) return { style: "puce", texte: ligne.slice(2) };
    if (!/\p{Ll}|\d/u.test(ligne)) return { style: "rubrique", texte: ligne };
    return { style: lignes[i + 1]?.startsWith("• ") ? "poste" : "texte", texte: ligne };
  });
}

async function ecrirePdf(lignes, chemin) {
  const pdf = new PDFDocument({ size: "A4", margin: 56, info: { Title: "CV fictif" } });
  const sortie = pdf.pipe(createWriteStream(chemin));
  const styles = {
    nom: () => pdf.font("Helvetica-Bold").fontSize(22),
    rubrique: () => pdf.moveDown(0.8).font("Helvetica-Bold").fontSize(12),
    poste: () => pdf.moveDown(0.3).font("Helvetica-Bold").fontSize(10.5),
    puce: () => pdf.font("Helvetica").fontSize(10.5),
    texte: () => pdf.font("Helvetica").fontSize(10.5),
  };
  for (const { style, texte } of lignes) {
    styles[style]();
    pdf.text(style === "puce" ? `• ${texte}` : texte, { lineGap: 3 });
  }
  pdf.end();
  await finished(sortie);
}

async function ecrireDocx(lignes, chemin) {
  const styles = {
    nom: (texte) => ({ text: texte, heading: HeadingLevel.TITLE }),
    rubrique: (texte) => ({ text: texte, heading: HeadingLevel.HEADING_1 }),
    poste: (texte) => ({ children: [new TextRun({ text: texte, bold: true })] }),
    puce: (texte) => ({ text: texte, bullet: { level: 0 } }), // vraie liste Word
    texte: (texte) => ({ text: texte }),
  };
  const children = lignes.map(({ style, texte }) => new Paragraph(styles[style](texte)));
  const document = new Document({ title: "CV fictif", creator: "CV Analyzer", sections: [{ children }] });
  writeFileSync(chemin, await Packer.toBuffer(document));
}

for (const fichier of readdirSync(DOSSIER)) {
  if (!/^\d\d-[^.]+\.txt$/.test(fichier)) continue; // ni les offres, ni les tests
  const base = `${DOSSIER}/${fichier.replace(/\.txt$/, "")}`;
  const lignes = lireCv(readFileSync(`${base}.txt`, "utf8"));
  await ecrirePdf(lignes, `${base}.pdf`);
  await ecrireDocx(lignes, `${base}.docx`);
  console.log(`${base} : PDF et DOCX`);
}
