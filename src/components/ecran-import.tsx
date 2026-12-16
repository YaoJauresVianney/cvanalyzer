import type { ChangeEvent } from "react";
import { FICHIER_MAX_MO, FORMATS_ACCEPTES, PAGES_MAX } from "@/lib/cv/extraire";
import { Bouton, classesBouton } from "./bouton";
import { ChampOffre } from "./champ-offre";
import { Forme, type Categorie } from "./formes";
import { useFocusInitial } from "./use-focus-initial";

interface Props {
  /** L'utilisateur revient d'un autre écran : au premier affichage, on ne déplace pas le focus. */
  retour: boolean;
  /** Nom du fichier en cours de lecture. */
  lecture: string | null;
  erreur: string;
  depot: boolean;
  offre: string;
  surFichier: (fichier: File | undefined) => void;
  surOffre: (texte: string) => void;
  surExemple: () => void;
}

export function EcranImport({
  retour,
  lecture,
  erreur,
  depot,
  offre,
  surFichier,
  surOffre,
  surExemple,
}: Props) {
  const titre = useFocusInitial<HTMLHeadingElement>(retour);

  function choisir({ currentTarget }: ChangeEvent<HTMLInputElement>) {
    surFichier(currentTarget.files?.[0]);
    currentTarget.value = ""; // permet de reprendre le même fichier après une erreur
  }

  let aide = `PDF ou DOCX, ${FICHIER_MAX_MO} Mo et ${PAGES_MAX} pages maximum. Vous pouvez aussi déposer le fichier sur la page.`;
  if (depot) aide = "Relâchez pour importer le fichier.";
  if (lecture) aide = `Lecture de ${lecture}…`;

  return (
    <div className="flex animate-monter flex-col items-start gap-7">
      <h1
        ref={titre}
        tabIndex={-1}
        className="text-[clamp(40px,5vw,72px)] leading-[1.04] font-medium tracking-[-0.025em] text-balance outline-none"
      >
        Faites relire votre CV avant de l’envoyer.
      </h1>
      <p className="max-w-[30em] text-[clamp(18px,1.55vw,22px)] text-encre-douce">
        L’agent relève vos <Mot categorie="competences">compétences</Mot>, repère les{" "}
        <Mot categorie="faiblesses">faiblesses</Mot> et rédige des{" "}
        <Mot categorie="ameliorations">améliorations</Mot>.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <label className={`relative ${classesBouton({ taille: "grand" })}`}>
          <svg
            aria-hidden="true"
            viewBox="0 0 18 18"
            className="size-[18px] fill-none stroke-current stroke-2"
          >
            <path d="M9 13V2M4 7l5-5 5 5M1 17h16" />
          </svg>
          Importer mon CV
          <input
            type="file"
            accept={FORMATS_ACCEPTES}
            onChange={choisir}
            aria-describedby="import-aide"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <Bouton variante="lien" taille="grand" className="max-sm:px-0" onClick={surExemple}>
          Voir un exemple
        </Bouton>
      </div>
      <p
        id="import-aide"
        aria-live="polite"
        className={`min-h-12 max-w-[34em] text-[16px] wrap-anywhere ${erreur ? "font-medium text-rouge-texte" : "text-discret"}`}
      >
        {erreur || aide}
      </p>
      <ChampOffre texte={offre} surChangement={surOffre} />
    </div>
  );
}

function Mot({ categorie, children }: { categorie: Categorie; children: string }) {
  return (
    <span className="font-medium whitespace-nowrap text-encre">
      <Forme categorie={categorie} className="inline size-[15px] align-baseline" /> {children}
    </span>
  );
}
