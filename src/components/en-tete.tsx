import type { ReactNode } from "react";
import { Forme } from "./formes";

/** Bandeau du haut. `children` reçoit l'action de l'écran, par exemple « Autre CV ». */
export function EnTete({ children }: { children?: ReactNode }) {
  return (
    <header className="flex min-h-22 flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 print:hidden">
      <div className="flex items-center gap-3">
        <span className="flex gap-0.5">
          <Forme categorie="competences" className="size-[18px]" />
          <Forme categorie="faiblesses" className="size-[18px]" />
          <Forme categorie="ameliorations" className="size-[18px]" />
        </span>
        <span className="text-[20px] font-semibold whitespace-nowrap">CV Analyzer</span>
      </div>
      {children}
    </header>
  );
}
