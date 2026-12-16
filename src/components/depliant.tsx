"use client";

import { useId, useState, type ReactNode } from "react";

interface Props {
  titre: ReactNode;
  statut?: ReactNode;
  children: ReactNode;
  /** Pour viser le bouton depuis un autre endroit de l'écran. */
  id?: string;
  compact?: boolean;
  /** Sans ces deux propriétés, le dépliant gère lui-même son ouverture. */
  ouvert?: boolean;
  surBascule?: () => void;
}

/** Ligne à déplier. À placer dans une liste `ul`. */
export function Depliant({ titre, statut, children, id, compact, ouvert, surBascule }: Props) {
  const [ouvertSeul, setOuvertSeul] = useState(false);
  const estOuvert = ouvert ?? ouvertSeul;
  const idContenu = useId();

  return (
    <li className="border-b-[1.5px] border-trait">
      <h3>
        <button
          id={id}
          type="button"
          aria-expanded={estOuvert}
          aria-controls={idContenu}
          onClick={surBascule ?? (() => setOuvertSeul(!ouvertSeul))}
          className={`flex w-full items-center gap-4 text-left ${compact ? "min-h-[52px] py-2" : "min-h-[66px] py-3"}`}
        >
          <span
            className={`flex-1 leading-[1.3] font-medium wrap-anywhere ${compact ? "" : "text-[20px]"}`}
          >
            {titre}
          </span>
          <span className="flex-none text-[16px] text-discret">{statut}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className={`size-4 flex-none fill-none stroke-encre stroke-2 transition-transform duration-600 ease-sortie ${estOuvert ? "rotate-45" : ""}`}
          >
            <path d="M8 1v14M1 8h14" />
          </svg>
        </button>
      </h3>
      {/* Marge latérale : sans elle, le contour de focus des boutons serait coupé. */}
      <div
        id={idContenu}
        className={`-mx-2 grid transition-[grid-template-rows] duration-600 ease-sortie ${estOuvert ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div
          className={`overflow-hidden transition-[opacity,visibility] duration-450 ${estOuvert ? "visible" : "invisible opacity-0"}`}
        >
          <div className="flex flex-col items-start gap-4.5 px-2 pt-1 pb-6.5">{children}</div>
        </div>
      </div>
    </li>
  );
}
