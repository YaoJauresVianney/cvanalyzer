import type { Analyse } from "@/lib/agent/boucle";
import { useFocusInitial } from "./use-focus-initial";

/** Provisoire : les onglets, l'aperçu et les corrections arrivent à l'étape 14. */
export function EcranResultats({ analyse }: { analyse: Analyse }) {
  const titre = useFocusInitial<HTMLHeadingElement>();
  const { rapport, score, correspondance } = analyse;
  return (
    <main className="flex flex-1 animate-monter flex-col gap-6 pt-4 pb-14">
      <h1
        ref={titre}
        tabIndex={-1}
        className="text-[clamp(36px,4vw,56px)] leading-[1.08] font-medium tracking-[-0.025em] outline-none"
      >
        Score : {score} sur 100
      </h1>
      <p className="max-w-[40em] text-[20px] text-encre-douce">{rapport.resume}</p>
      {correspondance !== null && <p>Correspondance avec l’offre : {correspondance} %</p>}
      <ul className="list-disc pl-6">
        {rapport.faiblesses.map(({ id, titre }) => (
          <li key={id}>{titre}</li>
        ))}
      </ul>
    </main>
  );
}
