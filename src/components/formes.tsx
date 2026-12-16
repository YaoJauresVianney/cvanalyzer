import type { ComponentProps } from "react";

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

// Les mêmes formes en volume, dans un carré de 100.
const SOLIDES = {
  competences: (
    <>
      <circle className="fill-bleu" cx="50" cy="50" r="48" />
      <path className="fill-bleu-fonce" d="M84 16A48.1 48.1 0 0 1 16 84A56 56 0 0 0 84 16z" />
    </>
  ),
  faiblesses: (
    <>
      <path className="fill-rouge-clair" d="M50 3l42 23.5L50 50 8 26.5z" />
      <path className="fill-rouge" d="M8 26.5L50 50v48L8 74.5z" />
      <path className="fill-rouge-fonce" d="M92 26.5L50 50v48l42-23.5z" />
    </>
  ),
  ameliorations: (
    <>
      <path className="fill-jaune" d="M50 5L5 78l54 18z" />
      <path className="fill-jaune-fonce" d="M50 5l9 91 36-23z" />
    </>
  ),
};

export function Solide({ categorie, ...props }: ComponentProps<"svg"> & { categorie: Categorie }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" {...props}>
      {SOLIDES[categorie]}
    </svg>
  );
}
