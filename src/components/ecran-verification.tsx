interface Props {
  nom: string;
  texte: string;
}

/** Provisoire : le masquage, la correction et le lancement de l'analyse arrivent à l'étape 12. */
export function EcranVerification({ nom, texte }: Props) {
  return (
    <main className="flex flex-1 animate-monter flex-col gap-6 pt-4 pb-14">
      <div>
        <h1 className="text-[clamp(36px,4vw,56px)] leading-[1.08] font-medium tracking-[-0.025em]">
          Texte de votre CV
        </h1>
        <p className="mt-2.5 wrap-anywhere text-discret">{nom}</p>
      </div>
      <div className="max-w-[820px] bg-papier p-6 text-[17px] leading-[1.45] wrap-anywhere whitespace-pre-wrap">
        {texte}
      </div>
    </main>
  );
}
