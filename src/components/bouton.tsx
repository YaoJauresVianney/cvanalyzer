import type { ComponentProps } from "react";

const VARIANTES = {
  /** Action principale, en relief. */
  plein:
    "bg-encre text-papier shadow-[0_4px_0_var(--color-relief)] duration-350 " +
    "enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_6px_0_var(--color-relief)] " +
    "enabled:active:translate-y-[3px] enabled:active:shadow-[0_1px_0_var(--color-relief)]",
  contour: "border-[1.5px] border-encre duration-350 enabled:hover:bg-voile",
  lien: "underline decoration-[1.5px] underline-offset-[5px] duration-350 enabled:hover:bg-voile",
};

const TAILLES = {
  grand: "min-h-14 px-7 text-[18px]",
  moyen: "min-h-[46px] px-5 text-[17px]",
};

interface Apparence {
  variante?: keyof typeof VARIANTES;
  taille?: keyof typeof TAILLES;
}

export function Bouton({
  variante = "plein",
  taille = "moyen",
  type = "button",
  className = "",
  ...props
}: ComponentProps<"button"> & Apparence) {
  return (
    <button
      type={type}
      className={
        "inline-flex items-center justify-center gap-3 font-medium ease-sortie " +
        "transition-[translate,box-shadow,background-color] disabled:cursor-not-allowed disabled:opacity-50 " +
        `${VARIANTES[variante]} ${TAILLES[taille]} ${className}`
      }
      {...props}
    />
  );
}
