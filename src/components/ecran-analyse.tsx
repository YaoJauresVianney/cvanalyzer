import { Bouton } from "./bouton";

/** Provisoire : l'envoi à l'agent et son avancement arrivent à l'étape 13. */
export function EcranAnalyse({ surRetour }: { surRetour: () => void }) {
  return (
    <main className="flex flex-1 animate-monter flex-col items-start gap-7 pt-4 pb-14">
      <h1 className="text-[clamp(36px,4vw,56px)] leading-[1.08] font-medium tracking-[-0.025em]">
        Texte prêt
      </h1>
      <p className="max-w-[30em] text-encre-douce">
        L’analyse n’est pas encore branchée : rien n’a été envoyé.
      </p>
      <Bouton variante="contour" onClick={surRetour}>
        Revenir au texte
      </Bouton>
    </main>
  );
}
