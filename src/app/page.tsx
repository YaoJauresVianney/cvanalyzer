import { EnTete } from "@/components/en-tete";
import { Forme, type Categorie } from "@/components/formes";
import { Scene } from "@/components/scene";

export default function Page() {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1328px] flex-col px-6">
      <EnTete />
      <main className="grid flex-1 items-center gap-10 pt-4 pb-14 duo:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)] duo:gap-16">
        <div className="flex animate-monter flex-col items-start gap-7">
          <h1 className="text-[clamp(40px,5vw,72px)] leading-[1.04] font-medium tracking-[-0.025em] text-balance">
            Faites relire votre CV avant de l’envoyer.
          </h1>
          <p className="max-w-[30em] text-[clamp(18px,1.55vw,22px)] text-encre-douce">
            L’agent relève vos <Mot categorie="competences">compétences</Mot>, repère les{" "}
            <Mot categorie="faiblesses">faiblesses</Mot> et rédige des{" "}
            <Mot categorie="ameliorations">améliorations</Mot>.
          </p>
        </div>
        <Scene />
      </main>
    </div>
  );
}

function Mot({ categorie, children }: { categorie: Categorie; children: string }) {
  return (
    <span className="font-medium whitespace-nowrap text-encre">
      <Forme categorie={categorie} className="inline size-[15px] align-baseline" /> {children}
    </span>
  );
}
