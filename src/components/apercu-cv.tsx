"use client";

import { useEffect, useRef } from "react";
import { decouper, type Marque, type Morceau, type Remplacement } from "@/lib/apercu";
import { normaliser } from "@/lib/texte";
import { Forme, type Categorie } from "./formes";
import { TexteACompleter } from "./texte-a-completer";

const FONDS: Record<Categorie, { actif: string; autre: string }> = {
  competences: { actif: "bg-bleu-moyen", autre: "bg-bleu-pale" },
  faiblesses: { actif: "bg-rouge-moyen", autre: "bg-rouge-pale" },
  ameliorations: { actif: "bg-jaune-moyen", autre: "bg-jaune-pale" },
};

interface Props {
  texte: string;
  onglet: Categorie;
  marques: Marque[];
  remplacements: Remplacement[];
  /** Textes proposés qui ne remplacent rien. */
  ajouts: { id: string; texte: string }[];
  /** Élément déplié dans la liste. */
  actif: string | null;
}

export function ApercuCv({ texte, onglet, marques, remplacements, ajouts, actif }: Props) {
  const cadre = useRef<HTMLDivElement>(null);

  // Sur grand écran, l'aperçu défile seul jusqu'au passage. Sur téléphone, la page ne bouge pas.
  useEffect(() => {
    const passage = cadre.current?.querySelector<HTMLElement>("[data-actif]");
    if (!passage) return;
    const { top } = passage.getBoundingClientRect();
    const { top: haut, height } = cadre.current!.getBoundingClientRect();
    cadre.current!.scrollBy({ top: top - haut - height / 3 });
  }, [actif, onglet]);

  const lignes = decouper(texte, marques, remplacements);
  // Un texte appliqué n'est plus une faiblesse ni une citation du CV d'origine.
  const marquee = ({ ids, remplace }: Morceau) =>
    ids.length > 0 && (!remplace || onglet === "ameliorations");
  const idsMarques = (ligne: Morceau[] = []) =>
    ligne.filter(marquee).flatMap((morceau) => morceau.ids);

  return (
    <section
      ref={cadre}
      aria-label="Aperçu du CV"
      tabIndex={0}
      className="w-full max-w-[520px] animate-deplier motion-safe:scroll-smooth bg-papier py-8 pr-7 pl-9 text-[15px] leading-[1.45] shadow-[0_2px_3px_rgb(21_24_27/.08),0_24px_48px_rgb(21_24_27/.12)] duo:sticky duo:top-6 duo:max-h-[calc(100vh-48px)] duo:overflow-y-auto duo:py-11 duo:pr-11 duo:pl-12"
    >
      {lignes.map((ligne, i) => {
        const brut = ligne.map((morceau) => morceau.texte).join("");
        // Le repère n'est pas répété quand une citation continue sur la ligne suivante.
        const precedents = idsMarques(lignes[i - 1]);
        const commence = idsMarques(ligne).some((id) => !precedents.includes(id));
        return (
          <div
            key={i}
            className={`relative min-h-[0.75em] wrap-anywhere whitespace-pre-wrap ${styleLigne(brut, i)}`}
          >
            {commence && (
              <Forme categorie={onglet} className="absolute top-[0.35em] -left-5 size-3" />
            )}
            {ligne.map((morceau, j) => {
              const contenu = morceau.remplace ? (
                <TexteACompleter texte={morceau.texte} />
              ) : (
                morceau.texte
              );
              if (!marquee(morceau)) return <span key={j}>{contenu}</span>;
              const estActif = actif !== null && morceau.ids.includes(actif);
              return (
                <mark
                  key={j}
                  data-actif={estActif || undefined}
                  className={`box-decoration-clone py-0.5 text-encre transition-colors duration-500 ${FONDS[onglet][estActif ? "actif" : "autre"]}`}
                >
                  {contenu}
                </mark>
              );
            })}
          </div>
        );
      })}
      {ajouts.length > 0 && (
        <>
          <div className={RUBRIQUE}>Ajouts proposés</div>
          {ajouts.map((ajout) => (
            <p
              key={ajout.id}
              data-actif={ajout.id === actif || undefined}
              className="mb-2 bg-jaune-pale px-1 wrap-anywhere whitespace-pre-wrap"
            >
              <TexteACompleter texte={ajout.texte} />
            </p>
          ))}
        </>
      )}
    </section>
  );
}

const RUBRIQUE = "mt-5 mb-2 border-b-2 border-encre pb-1 text-[17px] font-semibold";
const TITRES =
  /^(?:profil|profile|summary|objectif|(?:work |professional )?experiences?|(?:experiences? )professionnelles?|formations?|education|competences?|skills|langues?|languages|projets?|projects|centres? d'interet|interests|certifications?|references)$/;

/** Le CV n'est ici que du texte : on devine son titre et ses rubriques. */
function styleLigne(ligne: string, indice: number): string {
  if (indice === 0) return "mb-1 text-[24px] leading-tight font-semibold";
  return TITRES.test(normaliser(ligne).replace(/ ?:$/, "")) ? RUBRIQUE : "";
}
