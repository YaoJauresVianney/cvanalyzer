"use client";

import { useRef, useState, type DragEvent } from "react";
import donneesExemple from "@/data/exemple.json";
import type { Analyse } from "@/lib/agent/boucle";
import { ErreurAnalyse, lancerAnalyse } from "@/lib/analyser";
import { extraireTexte, RefusFichier } from "@/lib/cv/extraire";
import { masquerAutomatiquement, proposerMasquages } from "@/lib/cv/masquer";
import { MODE_REEL } from "@/lib/mode";
import { Bouton } from "./bouton";
import { EcranAnalyse } from "./ecran-analyse";
import { EcranImport } from "./ecran-import";
import { EcranResultats } from "./ecran-resultats";
import { EcranVerification, type Saisie } from "./ecran-verification";
import { EnTete } from "./en-tete";
import { Scene } from "./scene";

const contientFichier = (e: DragEvent) => e.dataTransfer.types.includes("Files");

export function Application() {
  const [saisie, setSaisie] = useState<Saisie | null>(null);
  const [offre, setOffre] = useState("");
  const [code, setCode] = useState("");
  /** Étapes reçues de l'agent, ou null si aucune analyse n'est en cours. */
  const [etapes, setEtapes] = useState<string[] | null>(null);
  const [echec, setEchec] = useState<ErreurAnalyse | null>(null);
  const [analyse, setAnalyse] = useState<Analyse | null>(null);
  const [exemple, setExemple] = useState(false);
  const [retour, setRetour] = useState(false);
  const annulation = useRef<AbortController>(null);
  const [lecture, setLecture] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");
  const [depot, setDepot] = useState(false);
  const occupe = useRef(false);

  async function importer(fichier: File | undefined) {
    if (!fichier || occupe.current) return;
    occupe.current = true;
    setErreur("");
    setLecture(fichier.name);
    try {
      const texte = await extraireTexte(fichier);
      setSaisie({
        nom: fichier.name,
        texte: masquerAutomatiquement(texte),
        propositions: proposerMasquages(texte),
        accord: false,
      });
    } catch (e) {
      setErreur(
        e instanceof RefusFichier
          ? e.message
          : "La lecture du fichier a échoué. Vérifiez votre connexion, puis réessayez.",
      );
    } finally {
      occupe.current = false;
      setLecture(null);
    }
  }

  // Sur tous les écrans : sans cela, un fichier lâché remplacerait la page et ferait perdre le texte.
  function survoler(e: DragEvent) {
    if (!contientFichier(e)) return;
    e.preventDefault();
    if (saisie) {
      e.dataTransfer.dropEffect = "none";
    } else {
      setDepot(true);
      setErreur("");
    }
  }

  function quitter(e: DragEvent) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDepot(false);
  }

  function deposer(e: DragEvent) {
    if (!contientFichier(e)) return;
    e.preventDefault();
    setDepot(false);
    if (!saisie) void importer(e.dataTransfer.files[0]);
  }

  async function analyser() {
    if (!saisie || etapes) return;
    const controle = new AbortController();
    annulation.current = controle;
    setEchec(null);
    setEtapes([]);
    try {
      setAnalyse(
        await lancerAnalyse({
          texteCv: saisie.texte,
          texteOffre: offre.trim() || null,
          code,
          signal: controle.signal,
          surEtape: (etape) => setEtapes((recues) => recues && [...recues, etape]),
        }),
      );
    } catch (e) {
      if (e instanceof ErreurAnalyse) setEchec(e);
      else if (!controle.signal.aborted) throw e;
    } finally {
      setEtapes(null);
    }
  }

  function voirExemple() {
    if (occupe.current) return; // un fichier est en cours de lecture
    const { texteCv, analyse: analyseExemple } = donneesExemple;
    setSaisie({ nom: "Exemple", texte: texteCv, propositions: [], accord: false });
    setAnalyse(analyseExemple as Analyse);
    setExemple(true);
  }

  function recommencer() {
    setRetour(true);
    setExemple(false);
    setSaisie(null);
    setAnalyse(null);
    setEchec(null);
  }

  return (
    <div
      className="flex min-h-screen flex-col print:block print:min-h-0"
      onDragOver={survoler}
      onDragLeave={quitter}
      onDrop={deposer}
    >
      {!MODE_REEL && (
        <aside
          aria-label="Mode démonstration"
          className="bg-encre px-6 py-2.5 text-center text-[16px] leading-snug text-papier print:hidden"
        >
          <strong className="font-semibold">Démonstration.</strong> N’importez que des CV fictifs :
          Google peut lire et réutiliser les textes envoyés.
        </aside>
      )}
      <div className="mx-auto flex w-full max-w-[1328px] flex-1 flex-col px-6 print:block print:p-0">
        <EnTete>
          {saisie && !etapes && (
            <Bouton variante="contour" onClick={recommencer}>
              {exemple ? "Importer mon CV" : "Autre CV"}
            </Bouton>
          )}
        </EnTete>
        {saisie && etapes && (
          <EcranAnalyse
            nom={saisie.nom}
            avecOffre={offre.trim() !== ""}
            recues={etapes}
            surAnnuler={() => annulation.current?.abort()}
          />
        )}
        {saisie && analyse && <EcranResultats analyse={analyse} texteCv={saisie.texte} exemple={exemple} />}
        {saisie && !etapes && !analyse && (
          <EcranVerification
            saisie={saisie}
            offre={offre}
            code={code}
            erreur={echec}
            surSaisie={setSaisie}
            surOffre={setOffre}
            surCode={(nouveau) => {
              setCode(nouveau);
              setEchec(null);
            }}
            surAnalyse={analyser}
          />
        )}
        {!saisie && (
          <main className="grid flex-1 items-center gap-10 pt-4 pb-14 duo:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] duo:gap-16">
            <EcranImport
              retour={retour}
              lecture={lecture}
              erreur={erreur}
              depot={depot}
              offre={offre}
              surFichier={importer}
              surOffre={setOffre}
              surExemple={voirExemple}
            />
            <Scene depot={depot} />
          </main>
        )}
      </div>
    </div>
  );
}
