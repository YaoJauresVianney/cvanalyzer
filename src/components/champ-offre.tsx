"use client";

import { useState, type Ref } from "react";
import { TAILLES } from "@/lib/tailles";

interface Props {
  texte: string;
  surChangement: (texte: string) => void;
  ref?: Ref<HTMLTextAreaElement>;
}

/** Offre d'emploi facultative, repliée tant que l'utilisateur n'en veut pas. */
export function ChampOffre({ texte, surChangement, ref }: Props) {
  // Valeur de départ seulement : ensuite, c'est l'utilisateur qui ouvre et ferme.
  const [ouvert] = useState(texte !== "");
  const longueur = texte.trim().length;
  const tropLong = longueur > TAILLES.offreMax;

  return (
    <details open={ouvert} className="group w-full max-w-[560px] border-y-[1.5px] border-trait">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
        Ajouter une offre d’emploi
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 flex-none fill-none stroke-encre stroke-2 transition-transform duration-600 ease-sortie group-open:rotate-45"
        >
          <path d="M8 1v14M1 8h14" />
        </svg>
      </summary>
      <div className="flex flex-col gap-2 pb-5">
        <label htmlFor="offre" className="text-[16px] text-discret">
          Facultatif. Collez le texte de l’offre pour mesurer la correspondance avec votre CV.
        </label>
        <textarea
          ref={ref}
          id="offre"
          rows={7}
          value={texte}
          onChange={(e) => surChangement(e.target.value)}
          spellCheck={false}
          aria-invalid={tropLong}
          aria-describedby="offre-longueur"
          className="w-full resize-y border-[1.5px] border-encre bg-papier px-4 py-3 text-[17px] leading-[1.45] aria-invalid:border-rouge"
        />
        <p
          id="offre-longueur"
          className={`min-h-6 text-[16px] ${tropLong ? "font-medium text-rouge-texte" : "text-discret"}`}
        >
          {longueur > 0 &&
            `${longueur.toLocaleString("fr-FR")} caractères sur ${TAILLES.offreMax.toLocaleString("fr-FR")} maximum.`}
          {tropLong && " Raccourcissez l’offre : gardez les missions et les exigences."}
        </p>
      </div>
    </details>
  );
}
