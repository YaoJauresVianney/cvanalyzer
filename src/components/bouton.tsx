import type { ComponentProps } from "react";

const VARIANTES = {
  /** Action principale, en relief. */
  plein:
    "bg-encre text-papier shadow-[0_4px_0_var(--color-relief)] duration-350 " +
    "not-disabled:hover:-translate-y-0.5 not-disabled:hover:shadow-[0_6px_0_var(--color-relief)] " +
    "not-disabled:active:translate-y-[3px] not-disabled:active:shadow-[0_1px_0_var(--color-relief)]",
  contour: "border-[1.5px] border-encre duration-350 not-disabled:hover:bg-voile",
  lien: "underline decoration-[1.5px] underline-offset-[5px] duration-350 not-disabled:hover:bg-voile",
};

const TAILLES = {
  grand: "min-h-14 px-7 text-[18px]",
  moyen: "min-h-[46px] px-5 text-[17px]",
};

interface Apparence {
  variante?: keyof typeof VARIANTES;
  taille?: keyof typeof TAILLES;
}

/** Pour donner l'apparence d'un bouton à un autre élément, comme le `label` d'un champ de fichier. */
export function classesBouton({ variante = "plein", taille = "moyen" }: Apparence = {}): string {
  return (
    "inline-flex items-center justify-center gap-3 font-medium ease-sortie " +
    "transition-[translate,box-shadow,background-color] disabled:cursor-not-allowed disabled:opacity-50 " +
    `${VARIANTES[variante]} ${TAILLES[taille]}`
  );
}

export function Bouton({
  variante,
  taille,
  type = "button",
  className = "",
  ...props
}: ComponentProps<"button"> & Apparence) {
  return (
    <button
      type={type}
      className={`${classesBouton({ variante, taille })} ${className}`}
      {...props}
    />
  );
}
