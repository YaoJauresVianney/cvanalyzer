"use client";

import { useRef, useState, type DragEvent } from "react";
import { extraireTexte, RefusFichier } from "@/lib/cv/extraire";
import { Bouton } from "./bouton";
import { EcranImport } from "./ecran-import";
import { EcranVerification } from "./ecran-verification";
import { EnTete } from "./en-tete";
import { Scene } from "./scene";

const contientFichier = (e: DragEvent) => e.dataTransfer.types.includes("Files");

export function Application() {
  const [cv, setCv] = useState<{ nom: string; texte: string } | null>(null);
  const [offre, setOffre] = useState("");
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
      setCv({ nom: fichier.name, texte: await extraireTexte(fichier) });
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
    if (cv) {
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
    if (!cv) void importer(e.dataTransfer.files[0]);
  }

  return (
    <div onDragOver={survoler} onDragLeave={quitter} onDrop={deposer}>
      <div className="mx-auto flex min-h-screen max-w-[1328px] flex-col px-6">
        <EnTete>
          {cv && (
            <Bouton variante="contour" onClick={() => setCv(null)}>
              Autre CV
            </Bouton>
          )}
        </EnTete>
        {cv ? (
          <EcranVerification nom={cv.nom} texte={cv.texte} />
        ) : (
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
