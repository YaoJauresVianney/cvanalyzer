// Les trois formes de l'identité, dans un carré de 24 : une par catégorie.
const FORMES = {
  competences: <path className="fill-bleu" d="M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22z" />,
  faiblesses: <path className="fill-rouge" d="M2 2h20v20H2z" />,
  ameliorations: <path className="fill-jaune" d="M12 1l11 21H1z" />,
  document: <path className="fill-encre" d="M4 1h16v22H4z" />,
};

export type Categorie = Exclude<keyof typeof FORMES, "document">;

/** Décorative : le nom de la catégorie doit toujours être écrit à côté. */
export function Forme({
  categorie,
  className,
}: {
  categorie: Categorie | "document";
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      {FORMES[categorie]}
    </svg>
  );
}
