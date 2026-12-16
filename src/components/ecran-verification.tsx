"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import type { CodeEchec, ErreurAnalyse } from "@/lib/analyser";
import { masquerPassage, masquerSelection, type Proposition } from "@/lib/cv/masquer";
import { MODE_REEL } from "@/lib/mode";
import { TAILLES } from "@/lib/tailles";
import { normaliserAvecPositions, trouver } from "@/lib/texte";
import { Bouton } from "./bouton";
import { ChampOffre } from "./champ-offre";
import { useFocusInitial } from "./use-focus-initial";

/** Ce que l'utilisateur vérifie avant l'envoi. Conservé après une erreur. */
export interface Saisie {
  nom: string;
  /** Texte masqué, tel qu'il partira. */
  texte: string;
  propositions: Proposition[];
  accord: boolean;
}

interface Props {
  saisie: Saisie;
  offre: string;
  code: string;
  /** Échec de l'analyse précédente. */
  erreur: ErreurAnalyse | null;
  surSaisie: (saisie: Saisie) => void;
  surOffre: (texte: string) => void;
  surCode: (code: string) => void;
  surAnalyse: () => void;
}

const LIBELLES: Record<Proposition["repere"], string> = {
  NOM: "Nom",
  ADRESSE: "Adresse",
  "DATE DE NAISSANCE": "Date de naissance",
};

/** Échecs passagers. Pour un quota atteint, il faut attendre. */
const REESSAYER: CodeEchec[] = ["indisponible", "limite", "interne", "connexion"];

const nombre = (n: number) => n.toLocaleString("fr-FR");

export function EcranVerification({
  saisie,
  offre,
  code,
  erreur,
  surSaisie,
  surOffre,
  surCode,
  surAnalyse,
}: Props) {
  const { nom, texte, propositions, accord } = saisie;
  // Le code refusé se corrige dans son champ ; les autres erreurs s'affichent en haut.
  const codeRefuse = erreur?.code === "acces";
  const titre = useFocusInitial<HTMLHeadingElement>();
  const champCode = useRef<HTMLInputElement>(null);
  const titreRepere = useRef<HTMLHeadingElement>(null);
  const champTexte = useRef<HTMLTextAreaElement>(null);
  const champOffre = useRef<HTMLTextAreaElement>(null);
  const [versions, setVersions] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (codeRefuse) champCode.current?.focus();
  }, [codeRefuse]);

  const source = normaliserAvecPositions(texte);
  const visibles = propositions.filter(({ passage }) => trouver(source, passage));

  const longueur = texte.trim().length;
  const longueurRefusee = longueur < TAILLES.cvMin || longueur > TAILLES.cvMax;

  function masquer(nouveau: string) {
    setVersions([...versions, texte]);
    setMessage("Passage masqué.");
    surSaisie({ ...saisie, texte: nouveau });
  }

  function masquerLaSelection() {
    const { selectionStart, selectionEnd } = champTexte.current!;
    const nouveau = masquerSelection(texte, selectionStart, selectionEnd);
    if (nouveau === texte) setMessage("Sélectionnez d’abord un passage dans le texte.");
    else masquer(nouveau);
  }

  function annuler() {
    surSaisie({ ...saisie, texte: versions.at(-1)! });
    setVersions(versions.slice(0, -1));
    setMessage("Masquage annulé.");
    champTexte.current?.focus();
  }

  function envoyer(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Le code et la case sont contrôlés par le navigateur (`required`).
    if (longueurRefusee) {
      champTexte.current?.focus();
    } else if (offre.trim().length > TAILLES.offreMax) {
      champOffre.current!.closest("details")!.open = true;
      champOffre.current!.focus();
    } else {
      surAnalyse();
    }
  }

  return (
    <main className="flex flex-1 animate-monter flex-col gap-8 pt-4 pb-14">
      <div>
        <h1
          ref={titre}
          tabIndex={-1}
          className="text-[clamp(36px,4vw,56px)] leading-[1.08] font-medium tracking-[-0.025em] text-balance outline-none"
        >
          Vérifiez le texte avant l’envoi
        </h1>
        <p className="mt-2.5 wrap-anywhere text-discret">{nom}</p>
      </div>

      {erreur && !codeRefuse && (
        <div role="alert" className="flex max-w-[776px] flex-col items-start gap-4 bg-rouge-pale p-5">
          <p>
            <strong className="block font-semibold text-rouge-texte">
              L’analyse n’a pas abouti
            </strong>
            {erreur.message} Votre texte est conservé.
          </p>
          {REESSAYER.includes(erreur.code) && (
            <Bouton type="submit" form="verification">
              Réessayer
            </Bouton>
          )}
        </div>
      )}

      <form
        id="verification"
        onSubmit={envoyer}
        className="grid items-start gap-10 duo:grid-cols-[minmax(0,1fr)_minmax(0,440px)] duo:gap-16"
      >
        <div className="flex flex-col gap-3">
          <label htmlFor="texte-cv" className="max-w-[40em] text-encre-douce">
            L’agent recevra uniquement ce texte. Les e-mails, téléphones et liens repérés sont déjà
            masqués. Relisez-le et corrigez-le si besoin.
          </label>
          {/* Sans correcteur : certains navigateurs envoient le texte à un service en ligne. */}
          <textarea
            ref={champTexte}
            id="texte-cv"
            value={texte}
            onChange={(e) => {
              setVersions([]);
              setMessage("");
              surSaisie({ ...saisie, texte: e.target.value });
            }}
            spellCheck={false}
            aria-invalid={longueurRefusee}
            aria-describedby="texte-cv-longueur"
            className="h-[min(70vh,720px)] w-full resize-y border-[1.5px] border-encre bg-papier px-5 py-4 text-[17px] leading-[1.45] aria-invalid:border-rouge"
          />
          <p
            id="texte-cv-longueur"
            className={`text-[16px] ${longueurRefusee ? "font-medium text-rouge-texte" : "text-discret"}`}
          >
            {nombre(longueur)} caractères sur {nombre(TAILLES.cvMax)} maximum.
            {longueur < TAILLES.cvMin && ` Il en faut au moins ${nombre(TAILLES.cvMin)}.`}
            {longueur > TAILLES.cvMax && " Raccourcissez le texte."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Bouton variante="contour" onClick={masquerLaSelection}>
              Masquer la sélection
            </Bouton>
            {versions.length > 0 && (
              <Bouton variante="lien" onClick={annuler}>
                Annuler le masquage
              </Bouton>
            )}
            <p role="status" className="text-[16px] text-discret">
              {message}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-9">
          <section aria-labelledby="titre-repere">
            <h2
              ref={titreRepere}
              id="titre-repere"
              tabIndex={-1}
              className="text-[22px] leading-tight font-medium outline-none"
            >
              Données personnelles
            </h2>
            <p className="mt-2 text-[16px] text-discret">
              {visibles.length > 0
                ? "Ces passages semblent vous identifier. Masquez ceux qui vous concernent."
                : "Aucun nom, adresse ou date de naissance repéré."}{" "}
              Le repérage peut en oublier : sélectionnez tout autre passage dans le texte, puis
              masquez-le.
            </p>
            {visibles.length > 0 && (
              <ul className="mt-4 border-t-[1.5px] border-trait">
                {visibles.map(({ repere, passage }) => (
                  <li
                    key={passage}
                    className="flex items-center justify-between gap-4 border-b-[1.5px] border-trait py-3"
                  >
                    <span className="min-w-0">
                      <span className="block text-[16px] text-discret">{LIBELLES[repere]}</span>
                      <span className="font-medium wrap-anywhere">{passage}</span>
                    </span>
                    <Bouton
                      variante="contour"
                      aria-label={`Masquer « ${passage} »`}
                      onClick={() => {
                        masquer(masquerPassage(texte, passage, repere));
                        titreRepere.current?.focus({ preventScroll: true }); // ce bouton disparaît
                      }}
                    >
                      Masquer
                    </Bouton>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <ChampOffre ref={champOffre} texte={offre} surChangement={surOffre} />

          <div className="flex flex-col gap-2">
            <label htmlFor="code" className="font-medium">
              Code d’accès
            </label>
            <input
              ref={champCode}
              id="code"
              value={code}
              onChange={(e) => surCode(e.target.value)}
              required
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={codeRefuse}
              aria-describedby="code-aide"
              className="min-h-[50px] w-full border-[1.5px] border-encre bg-papier px-4 text-[17px] aria-invalid:border-rouge"
            />
            <p
              id="code-aide"
              className={`text-[16px] ${codeRefuse ? "font-medium text-rouge-texte" : "text-discret"}`}
            >
              {codeRefuse
                ? "Ce code est incorrect. Corrigez-le, puis relancez l’analyse."
                : "Il vous a été donné par la personne qui gère l’application."}
            </p>
          </div>

          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={accord}
              onChange={(e) => surSaisie({ ...saisie, accord: e.target.checked })}
              required
              className="mt-0.5 size-6 flex-none accent-encre"
            />
            {MODE_REEL
              ? "J’ai 18 ans ou plus et j’accepte que ce texte soit envoyé à Google pour être analysé."
              : "J’ai 18 ans ou plus et ce CV est fictif : il ne décrit aucune personne réelle."}
          </label>

          <Bouton type="submit" taille="grand" className="self-start">
            Analyser
          </Bouton>
        </div>
      </form>
    </main>
  );
}
