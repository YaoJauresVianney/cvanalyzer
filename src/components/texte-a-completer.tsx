/** Met en évidence les repères « [à compléter : …] », pour que personne ne les laisse dans son CV. */
export function TexteACompleter({ texte }: { texte: string }) {
  return texte.split(/(\[à compléter[^\]]*\])/i).map((partie, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="box-decoration-clone bg-papier px-1 font-semibold text-rouge-texte print:px-0 print:underline">
        {partie}
      </strong>
    ) : (
      partie
    ),
  );
}
