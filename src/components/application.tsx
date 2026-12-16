"use client";

import { useRef, useState, type DragEvent } from "react";
import { extraireTexte, RefusFichier } from "@/lib/cv/extraire";
import { masquerAutomatiquement, proposerMasquages } from "@/lib/cv/masquer";
import { MODE_REEL } from "@/lib/mode";
import { Bouton } from "./bouton";
import { EcranAnalyse } from "./ecran-analyse";
import { EcranImport } from "./ecran-import";
import { EcranVerification, type Saisie } from "./ecran-verification";
import { EnTete } from "./en-tete";
import { Scene } from "./scene";

const contientFichier = (e: DragEvent) => e.dataTransfer.types.includes("Files");

export function Application() {
  const [saisie, setSaisie] = useState<Saisie | null>(null);
  const [offre, setOffre] = useState("");
  const [code, setCode] = useState("");
  const [analyse, setAnalyse] = useState(false);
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

  function recommencer() {
    setSaisie(null);
    setAnalyse(false);
  }

  return (
    <div
      className="flex min-h-screen flex-col"
      onDragOver={survoler}
      onDragLeave={quitter}
      onDrop={deposer}
    >
      {!MODE_REEL && (
        <p className="bg-encre px-6 py-2.5 text-center text-[16px] leading-snug text-papier">
          <strong className="font-semibold">Démonstration.</strong> N’importez que des CV fictifs :
          Google peut lire et réutiliser les textes envoyés.
        </p>
      )}
      <div className="mx-auto flex w-full max-w-[1328px] flex-1 flex-col px-6">
        <EnTete>
          {saisie && (
            <Bouton variante="contour" onClick={recommencer}>
              Autre CV
            </Bouton>
          )}
        </EnTete>
        {saisie && analyse && <EcranAnalyse surRetour={() => setAnalyse(false)} />}
        {saisie && !analyse && (
          <EcranVerification
            saisie={saisie}
            offre={offre}
            code={code}
            surSaisie={setSaisie}
            surOffre={setOffre}
            surCode={setCode}
            surAnalyse={() => setAnalyse(true)}
          />
        )}
        {!saisie && (
          <main className="grid flex-1 items-center gap-10 pt-4 pb-14 duo:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] duo:gap-16">
            <EcranImport
              lecture={lecture}
              erreur={erreur}
              depot={depot}
              offre={offre}
              surFichier={importer}
              surOffre={setOffre}
            />
            <Scene depot={depot} />
          </main>
        )}
      </div>
    </div>
  );
}
