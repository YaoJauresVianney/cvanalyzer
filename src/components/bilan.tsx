import type { Analyse } from "@/lib/agent/boucle";
import { ecrireDuree, ecrireMois } from "@/lib/duree";
import { CRITERES, STATUTS } from "@/lib/rapport";
import { Bouton } from "./bouton";
import { Depliant } from "./depliant";
import { useFocusInitial } from "./use-focus-initial";

interface Props {
  analyse: Analyse;
  exemple: boolean;
  /** Les trois améliorations à faire en premier. */
  priorites: { id: string; action: string }[];
  surPriorite: (id: string) => void;
}

export function Bilan({ analyse, exemple, priorites, surPriorite }: Props) {
  const { rapport, score, correspondance, periodes } = analyse;
  const titre = useFocusInitial<HTMLHeadingElement>();

  return (
    <div className="grid animate-monter items-start gap-10 duo:grid-cols-[minmax(0,1fr)_minmax(0,480px)] duo:gap-18">
      <div className="flex flex-col gap-5">
        {exemple && (
          <p className="bg-voile px-4.5 py-3 text-[16px]">
            <strong className="font-semibold">Exemple.</strong> Ce CV est fictif et son rapport est
            enregistré dans l’application : aucune IA n’a été appelée.
          </p>
        )}
        <h1 ref={titre} tabIndex={-1} className="font-medium tracking-[-0.025em] outline-none">
          <span className="sr-only">Score : </span>
          <span className="text-[clamp(84px,10vw,136px)] leading-[0.9]">{score}</span>{" "}
          <span className="text-[clamp(24px,2.4vw,32px)]">sur 100</span>
        </h1>
        <p className="max-w-[36em] text-[20px] text-encre-douce">{rapport.resume}</p>
        <p className="max-w-[36em] text-[16px] text-discret">
          Ce score est un repère pour progresser. Il ne prédit pas l’avis d’un recruteur.
        </p>
        {priorites.length > 0 && (
          <div className="mt-3">
            <h2 className="text-[22px] leading-tight font-medium">À faire en premier</h2>
            <ol className="mt-3 flex list-decimal flex-col gap-4.5 pl-6 marker:font-medium">
              {priorites.map(({ id, action }) => (
                <li key={id} className="pl-1">
                  {/* `before` agrandit la zone à toucher sans écarter le texte. */}
                  <button
                    type="button"
                    onClick={() => surPriorite(id)}
                    className="relative text-left before:absolute before:inset-x-0 before:-inset-y-[9px] align-top underline decoration-[1.5px] underline-offset-[5px] duration-350 wrap-anywhere hover:bg-voile"
                  >
                    {action}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
        <Bouton variante="contour" className="mt-3 self-start" onClick={() => print()}>
          Imprimer le rapport
        </Bouton>
      </div>

      <section aria-labelledby="titre-notes">
        <h2 id="titre-notes" className="text-[22px] leading-tight font-medium">
          En détail
        </h2>
        <ul className="mt-3 border-t-[1.5px] border-encre">
          {CRITERES.map(([critere, nom]) => {
            const { note, justification } = rapport.notes[critere];
            return (
              <Depliant key={critere} compact titre={nom} statut={<NoteSurCinq note={note} />}>
                <p className="text-[17px] text-encre-douce">{justification}</p>
              </Depliant>
            );
          })}
          {rapport.offre && (
            <Depliant
              compact
              titre="Correspondance avec l’offre"
              statut={<span className="font-medium text-encre">{correspondance} %</span>}
            >
              <p className="text-[16px] text-discret">Ce taux ne modifie pas le score.</p>
              <ul className="flex w-full flex-col gap-3">
                {rapport.offre.exigences.map(({ libelle, statut, citation }, i) => (
                  <li key={i} className="flex justify-between gap-4 text-[17px]">
                    <span className="wrap-anywhere">
                      {libelle}
                      {citation && (
                        <span className="block text-[16px] text-discret">« {citation} »</span>
                      )}
                    </span>
                    <span
                      className={`flex-none text-[16px] ${statut === "absente" ? "text-rouge-texte" : "text-discret"}`}
                    >
                      {STATUTS[statut]}
                    </span>
                  </li>
                ))}
              </ul>
            </Depliant>
          )}
          {periodes && periodes.dureeTotaleMois > 0 && (
            <Depliant
              compact
              titre="Durée d’expérience"
              statut={ecrireDuree(periodes.dureeTotaleMois)}
            >
              <p className="text-[17px] text-encre-douce">
                Calculée à partir des dates du CV. Les postes simultanés ne comptent qu’une fois.
              </p>
              {periodes.trous.map(({ debut, fin, mois }) => (
                <p key={debut} className="text-[17px]">
                  Sans expérience : {ecrireMois(debut)} à {ecrireMois(fin)} ({ecrireDuree(mois)}).
                </p>
              ))}
              {periodes.incoherences.map(({ intitule, message }, i) => (
                <p key={i} className="text-[17px] wrap-anywhere">
                  <strong className="font-medium">{intitule}.</strong> {message}
                </p>
              ))}
            </Depliant>
          )}
        </ul>
      </section>
    </div>
  );
}

function NoteSurCinq({ note }: { note: number }) {
  return (
    <span className="flex items-center gap-3 tabular-nums">
      <span aria-hidden="true" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((rang) => (
          <span key={rang} className={`size-3 ${rang <= note ? "bg-encre" : "bg-gris"}`} />
        ))}
      </span>
      {note} sur 5
    </span>
  );
}
