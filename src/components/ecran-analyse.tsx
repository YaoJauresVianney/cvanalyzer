import { ETAPES } from "@/lib/etapes";
import { Bouton } from "./bouton";
import { Forme } from "./formes";
import { Scene } from "./scene";
import { useFocusInitial } from "./use-focus-initial";

// `avancement` colore l'illustration : 1 le disque, 2 le cube, 3 la pyramide.
const LIGNES = [
  { etape: ETAPES.lecture, forme: "document", avancement: 0 },
  { etape: ETAPES.periodes, forme: "competences", avancement: 1 },
  { etape: ETAPES.redaction, forme: "faiblesses", avancement: 2 },
  { etape: ETAPES.motsCles, forme: "document", avancement: 2 },
  { etape: ETAPES.rapport, forme: "ameliorations", avancement: 3 },
  { etape: ETAPES.controle, forme: "document", avancement: 3 },
] as const;

interface Props {
  nom: string;
  avecOffre: boolean;
  /** Étapes déjà reçues du serveur. */
  recues: string[];
  surAnnuler: () => void;
}

export function EcranAnalyse({ nom, avecOffre, recues, surAnnuler }: Props) {
  const titre = useFocusInitial<HTMLHeadingElement>();
  const lignes = LIGNES.filter(({ etape }) => avecOffre || etape !== ETAPES.motsCles);
  // L'agent peut revenir à un outil : l'avancement affiché, lui, ne recule pas.
  const enCours = Math.max(
    0,
    lignes.findLastIndex(({ etape }) => recues.includes(etape)),
  );

  return (
    <main className="grid flex-1 items-center gap-10 pt-4 pb-14 duo:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] duo:gap-16">
      <div className="flex animate-monter flex-col items-start gap-8">
        <div>
          <h1
            ref={titre}
            tabIndex={-1}
            className="text-[clamp(36px,4vw,56px)] leading-[1.08] font-medium tracking-[-0.025em] outline-none"
          >
            Analyse en cours
          </h1>
          <p className="mt-2.5 wrap-anywhere text-discret">{nom}</p>
        </div>
        <p role="status" className="sr-only">
          {lignes[enCours].etape}
        </p>
        <ol className="w-full max-w-[520px]">
          {lignes.map(({ etape, forme }, i) => {
            const commencee = i === enCours || recues.includes(etape);
            return (
              <li
                key={etape}
                className="relative flex min-h-[60px] items-center gap-4.5 border-b-[1.5px] border-trait"
              >
                <Forme
                  categorie={forme}
                  className={`size-[22px] flex-none transition-opacity duration-800 ${commencee ? "" : "opacity-28"}`}
                />
                <span
                  className={`flex-1 text-[20px] transition-colors duration-600 ${i === enCours ? "font-semibold" : commencee ? "" : "text-discret"}`}
                >
                  {etape}
                </span>
                <span className="text-[16px] text-discret">
                  {i === enCours ? "En cours" : commencee ? "Terminée" : ""}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[1.5px] h-[1.5px] origin-left bg-encre transition-transform duration-1600 ease-[cubic-bezier(.45,.05,.35,1)] ${commencee ? "" : "scale-x-0"}`}
                />
              </li>
            );
          })}
        </ol>
        <p className="max-w-[34em] text-[16px] text-discret">
          Gardez cette page ouverte. L’agent s’arrête au bout de 90 secondes au plus.
        </p>
        <Bouton variante="contour" onClick={surAnnuler}>
          Annuler
        </Bouton>
      </div>
      <Scene avancement={lignes[enCours].avancement} />
    </main>
  );
}
