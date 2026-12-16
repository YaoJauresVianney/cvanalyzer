"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { Analyse } from "@/lib/agent/boucle";
import { seChevauchent, type Marque } from "@/lib/apercu";
import {
  applicable,
  FAMILLES,
  LIBELLES_GRAVITE,
  preparer,
  type Amelioration,
  type Gravite,
} from "@/lib/rapport";
import type { Place } from "@/lib/texte";
import { ApercuCv } from "./apercu-cv";
import { Bilan } from "./bilan";
import { Bouton } from "./bouton";
import { BoutonCopier } from "./bouton-copier";
import { Depliant } from "./depliant";
import { Solide, type Categorie } from "./formes";
import { RapportImprime } from "./rapport-imprime";
import { TexteACompleter } from "./texte-a-completer";

const ONGLETS = [
  { categorie: "competences", nom: "Compétences", couleur: "bg-bleu", place: "" },
  { categorie: "faiblesses", nom: "Faiblesses", couleur: "bg-rouge", place: "translate-x-full" },
  {
    categorie: "ameliorations",
    nom: "Améliorations",
    couleur: "bg-jaune",
    place: "translate-x-[200%]",
  },
] as const;

interface Props {
  analyse: Analyse;
  texteCv: string;
  /** Rapport fictif enregistré dans le projet. */
  exemple: boolean;
}

export function EcranResultats({ analyse, texteCv, exemple }: Props) {
  const elements = useMemo(() => preparer(analyse, texteCv), [analyse, texteCv]);
  const { competences, faiblesses, ameliorations } = elements;
  const [onglet, setOnglet] = useState<Categorie>(
    faiblesses.length > 0 ? "faiblesses" : "competences",
  );
  const [actif, setActif] = useState<string | null>(elements[onglet][0]?.id ?? null);
  const [appliquees, setAppliquees] = useState<string[]>([]);
  const [annonce, setAnnonce] = useState("");

  const estAppliquee = ({ id }: { id: string }) => appliquees.includes(id);
  const corrections = (cle: string) => ameliorations.filter((a) => a.faiblesseId === cle);
  const estCorrigee = (cle: string) => {
    const liees = corrections(cle).filter(applicable);
    return liees.length > 0 && liees.every(estAppliquee);
  };

  function changerOnglet(categorie: Categorie) {
    setOnglet(categorie);
    setActif(elements[categorie][0]?.id ?? null);
  }

  function voirAmelioration(id: string) {
    setOnglet("ameliorations");
    setActif(id);
    // Le bouton cliqué peut disparaître : le focus suit l'amélioration affichée.
    requestAnimationFrame(() => document.getElementById(`titre-${id}`)?.focus());
  }

  function appliquer(amelioration: Amelioration) {
    if (estAppliquee(amelioration)) {
      setAppliquees(appliquees.filter((id) => id !== amelioration.id));
      setAnnonce(`Retiré de l’aperçu : ${amelioration.action}`);
      return;
    }
    // Deux textes ne peuvent pas remplacer le même passage : le dernier choisi l'emporte.
    const genants = ameliorations.filter(
      ({ place }) => place && amelioration.place && seChevauchent(place, amelioration.place),
    );
    setAppliquees([
      ...appliquees.filter((id) => !genants.some((g) => g.id === id)),
      amelioration.id,
    ]);
    setAnnonce(`Appliqué à l’aperçu : ${amelioration.action}`);
  }

  /** Sur téléphone, l'aperçu est sous la liste. */
  function montrerApercu() {
    const passage = document.querySelector<HTMLElement>("[data-actif]");
    passage?.closest("section")?.focus({ preventScroll: true });
    passage?.scrollIntoView({ block: "center" });
  }

  const marques = (elements[onglet] as { id: string; place: Place | null }[]).flatMap(
    ({ id, place }): Marque[] => (place ? [{ id, ...place }] : []),
  );
  const choisies = ameliorations.filter(estAppliquee);
  const remplacements = choisies.flatMap(({ id, place, apres }) =>
    place && apres ? [{ id, ...place, texte: apres }] : [],
  );
  const ajouts = choisies.flatMap(({ id, place, apres }) =>
    !place && apres ? [{ id, texte: apres }] : [],
  );

  const ligne = (id: string, titre: string, statut: ReactNode, contenu: ReactNode) => (
    <Depliant
      key={id}
      id={`titre-${id}`}
      titre={titre}
      statut={statut}
      ouvert={actif === id}
      surBascule={() => setActif(actif === id ? null : id)}
    >
      {contenu}
    </Depliant>
  );

  return (
    <>
      <RapportImprime analyse={analyse} elements={elements} exemple={exemple} />
      <main className="flex flex-1 flex-col gap-14 pt-4 pb-20 print:hidden">
        <Bilan
          analyse={analyse}
          exemple={exemple}
          priorites={ameliorations.slice(0, 3)}
          surPriorite={voirAmelioration}
        />

        <div className="grid items-start gap-10 duo:grid-cols-[minmax(0,500px)_minmax(0,1fr)] duo:gap-18">
          <section aria-labelledby="titre-rapport" className="min-w-0 duo:order-2">
            <h2 id="titre-rapport" className="sr-only">
              Rapport détaillé
            </h2>
            <p role="status" className="sr-only">
              {annonce}
            </p>
            <div
              role="group"
              aria-label="Partie du rapport"
              className="relative grid grid-cols-3 border-b-[1.5px] border-encre"
            >
              {ONGLETS.map(({ categorie, nom }) => {
                const choisi = categorie === onglet;
                return (
                  <button
                    key={categorie}
                    type="button"
                    aria-pressed={choisi}
                    onClick={() => changerOnglet(categorie)}
                    className="flex min-h-24 flex-col items-start gap-2 pt-2 pr-1 pb-4 text-left sm:flex-row sm:items-center sm:gap-3.5"
                  >
                    <Solide
                      categorie={categorie}
                      className={`size-10 flex-none transition duration-600 ease-sortie ${choisi ? "-translate-y-1 scale-106" : "opacity-50"}`}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[32px] leading-[1.1] font-medium">
                        {elements[categorie].length}
                      </span>
                      <span
                        className={`text-[15px] leading-[1.35] sm:text-[16px] ${choisi ? "font-semibold" : "text-discret"}`}
                      >
                        {nom}
                      </span>
                    </span>
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className={`absolute -bottom-[3px] left-0 h-1.5 w-1/3 transition duration-700 ease-sortie ${ONGLETS.map((o) => (o.categorie === onglet ? `${o.couleur} ${o.place}` : "")).join(" ")}`}
              />
            </div>

            {elements[onglet].length === 0 && (
              <p className="py-6 text-discret">Rien à signaler dans cette partie.</p>
            )}
            <ul>
              {onglet === "competences" &&
                competences.map(({ id, nom, categorie, preuve, citation }) =>
                  ligne(
                    id,
                    nom,
                    preuve === "demontree" ? "Prouvée" : "Seulement citée",
                    <>
                      <p className="text-encre-douce">
                        {FAMILLES[categorie]}.{" "}
                        {preuve === "demontree"
                          ? "Ce passage de votre CV la prouve."
                          : "Votre CV la mentionne sans la prouver : ajoutez un exemple d’utilisation."}
                      </p>
                      <Citation texte={citation} />
                    </>,
                  ),
                )}

              {onglet === "faiblesses" &&
                faiblesses.map(({ id, cle, titre, gravite, explication, citation }) =>
                  ligne(
                    id,
                    titre,
                    estCorrigee(cle) ? "Corrigée" : <NomGravite gravite={gravite} />,
                    <>
                      <p className="max-w-[38em] text-encre-douce">{explication}</p>
                      {citation && <Citation texte={citation} />}
                      {corrections(cle).length > 0 && (
                        <Bouton onClick={() => voirAmelioration(corrections(cle)[0].id)}>
                          Voir la correction
                        </Bouton>
                      )}
                    </>,
                  ),
                )}

              {onglet === "ameliorations" &&
                ameliorations.map((amelioration) => {
                  const { id, action, gravite, avant, apres } = amelioration;
                  const appliquee = estAppliquee(amelioration);
                  return ligne(
                    id,
                    action,
                    appliquee ? "Appliquée" : <NomGravite gravite={gravite} />,
                    <>
                      <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] gap-4">
                        {avant && (
                          <Extrait titre="Actuel" fond="bg-voile text-encre-douce">
                            {avant}
                          </Extrait>
                        )}
                        {apres && (
                          <Extrait titre={avant ? "Proposé" : "À ajouter"} fond="bg-jaune-clair">
                            <TexteACompleter texte={apres} />
                          </Extrait>
                        )}
                      </div>
                      {apres && /\[à compléter/i.test(apres) && (
                        <p className="text-[16px] text-discret">
                          Complétez les passages entre crochets : l’agent n’invente aucune information.
                        </p>
                      )}
                      {apres && (
                        <div className="flex flex-wrap gap-3">
                          {applicable(amelioration) && (
                            <Bouton onClick={() => appliquer(amelioration)}>
                              {appliquee ? "Retirer de l’aperçu" : "Appliquer à l’aperçu"}
                            </Bouton>
                          )}
                          <BoutonCopier texte={apres} />
                          {appliquee && (
                            <Bouton
                              variante="lien"
                              className="max-sm:px-0 duo:hidden"
                              onClick={montrerApercu}
                            >
                              Voir dans l’aperçu
                            </Bouton>
                          )}
                        </div>
                      )}
                    </>,
                  );
                })}
            </ul>
          </section>

          <ApercuCv
            texte={texteCv}
            onglet={onglet}
            marques={marques}
            remplacements={remplacements}
            ajouts={ajouts}
            actif={actif}
          />
        </div>
      </main>
    </>
  );
}

function NomGravite({ gravite }: { gravite: Gravite }) {
  return (
    <span className={gravite === "haute" ? "text-rouge-texte" : ""}>
      {LIBELLES_GRAVITE[gravite]}
    </span>
  );
}

function Citation({ texte }: { texte: string }) {
  return <blockquote className="text-[17px] wrap-anywhere">« {texte} »</blockquote>;
}

function Extrait({ titre, fond, children }: { titre: string; fond: string; children: ReactNode }) {
  return (
    <div className={`px-4.5 py-4 ${fond}`}>
      <p className="mb-1.5 text-[15px] font-semibold text-encre">{titre}</p>
      <p className="text-[17px] leading-[1.45] wrap-anywhere whitespace-pre-wrap">{children}</p>
    </div>
  );
}
