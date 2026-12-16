import type { ReactNode } from "react";
import type { Analyse } from "@/lib/agent/boucle";
import { ecrireDuree, ecrireMois } from "@/lib/duree";
import {
  CRITERES,
  FAMILLES,
  LIBELLES_GRAVITE,
  STATUTS,
  type ElementsRapport,
} from "@/lib/rapport";
import { TexteACompleter } from "./texte-a-completer";

interface Props {
  analyse: Analyse;
  elements: ElementsRapport;
  exemple: boolean;
}

/** Rapport complet, visible seulement à l'impression : à l'écran, il est réparti en onglets. */
export function RapportImprime({ analyse, elements, exemple }: Props) {
  const { rapport, score, correspondance, periodes } = analyse;
  const { competences, faiblesses, ameliorations } = elements;

  return (
    <article className="hidden text-[10.5pt] leading-[1.4] print:block">
      <p className="font-semibold">CV Analyzer{exemple && " · Exemple fictif"}</p>
      <h1 className="mt-1 text-[26pt] leading-tight font-medium">Score : {score} sur 100</h1>
      <p className="mt-2 text-[12pt]">{rapport.resume}</p>
      <p className="mt-2 text-discret">
        Ce score est un repère pour progresser. Il ne prédit pas l’avis d’un recruteur.
      </p>
      {rapport.offre && (
        <p className="mt-2 font-semibold">Correspondance avec l’offre : {correspondance} %</p>
      )}
      {periodes && periodes.dureeTotaleMois > 0 && (
        <div className="mt-2">
          <p className="font-semibold">
            Durée d’expérience : {ecrireDuree(periodes.dureeTotaleMois)}
          </p>
          {periodes.trous.map(({ debut, fin, mois }) => (
            <p key={debut}>
              Sans expérience : {ecrireMois(debut)} à {ecrireMois(fin)} ({ecrireDuree(mois)}).
            </p>
          ))}
          {periodes.incoherences.map(({ intitule, message }, i) => (
            <p key={i}>
              {intitule} : {message}
            </p>
          ))}
        </div>
      )}

      {ameliorations.length > 0 && (
        <Partie titre="À faire en premier">
          <ol className="list-decimal pl-5">
            {ameliorations.slice(0, 3).map(({ id, action }) => (
              <li key={id}>{action}</li>
            ))}
          </ol>
        </Partie>
      )}

      {faiblesses.length > 0 && (
        <Partie titre="Faiblesses et corrections">
          {faiblesses.map(({ id, cle, titre, gravite, explication, citation }) => (
            <div key={id} className="mb-4">
              <h3 className="break-after-avoid text-[12pt] font-semibold">
                {titre} ({LIBELLES_GRAVITE[gravite].toLowerCase()})
              </h3>
              <p>{explication}</p>
              {citation && <p className="text-discret">« {citation} »</p>}
              {ameliorations
                .filter((a) => a.faiblesseId === cle)
                .map(({ id, action, avant, apres }) => (
                  <div key={id} className="mt-2 break-inside-avoid border border-relief p-2.5">
                    <p className="font-semibold">{action}</p>
                    {avant && (
                      <p className="whitespace-pre-wrap">
                        <span className="font-semibold">Actuel :</span> {avant}
                      </p>
                    )}
                    {apres && (
                      <p className="whitespace-pre-wrap">
                        <span className="font-semibold">{avant ? "Proposé" : "À ajouter"} :</span>{" "}
                        <TexteACompleter texte={apres} />
                      </p>
                    )}
                  </div>
                ))}
            </div>
          ))}
        </Partie>
      )}

      {competences.length > 0 && (
        <Partie titre="Compétences">
          <ul>
            {competences.map(({ id, nom, categorie, preuve, citation }) => (
              <li key={id} className="mb-1.5 break-inside-avoid">
                <span className="font-semibold">{nom}</span> ({FAMILLES[categorie].toLowerCase()},{" "}
                {preuve === "demontree" ? "prouvée" : "seulement citée"}) : « {citation} »
              </li>
            ))}
          </ul>
        </Partie>
      )}

      <Partie titre="Notes par critère">
        <ul>
          {CRITERES.map(([critere, nom]) => (
            <li key={critere} className="mb-1.5 break-inside-avoid">
              <span className="font-semibold">
                {nom}, {rapport.notes[critere].note} sur 5 :
              </span>{" "}
              {rapport.notes[critere].justification}
            </li>
          ))}
        </ul>
      </Partie>

      {rapport.offre && (
        <Partie titre="Exigences de l’offre">
          <ul>
            {rapport.offre.exigences.map(({ libelle, statut, citation }, i) => (
              <li key={i} className="mb-1.5 break-inside-avoid">
                <span className="font-semibold">{STATUTS[statut]} :</span> {libelle}
                {citation && ` (« ${citation} »)`}
              </li>
            ))}
          </ul>
        </Partie>
      )}
    </article>
  );
}

function Partie({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 break-after-avoid border-b-2 border-encre pb-1 text-[15pt] font-medium">
        {titre}
      </h2>
      {children}
    </section>
  );
}
