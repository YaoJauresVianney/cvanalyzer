import { z } from "zod";

const MOIS = /^(19|20)\d{2}-(0[1-9]|1[0-2])$/;
const TROU_MINIMUM = 6;

export const EntreePeriodes = z.object({
  experiences: z.array(
    z.object({
      intitule: z.string(),
      debut: z
        .string()
        .regex(MOIS, "format attendu : AAAA-MM")
        .describe("AAAA-MM. Si le CV ne donne que l'année, utiliser janvier."),
      fin: z
        .union([z.string().regex(MOIS, "format attendu : AAAA-MM"), z.literal("")])
        .nullable()
        .describe(
          "AAAA-MM, vide ou null si le poste est en cours. Si le CV ne donne que l'année, utiliser décembre.",
        ),
    }),
  ),
});

export interface Periodes {
  dureeTotaleMois: number;
  /** Premier et dernier mois sans expérience, entre deux expériences. */
  trous: { debut: string; fin: string; mois: number }[];
  incoherences: { intitule: string; message: string }[];
}

// Les mois sont comptés depuis l'an 0, pour calculer avec des entiers.
function versIndice(mois: string): number {
  const [annee, m] = mois.split("-").map(Number);
  return annee * 12 + m - 1;
}

function versMois(indice: number): string {
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, "0")}`;
}

/** Les mois de début et de fin comptent en entier : de janvier à décembre, 12 mois. */
export function analyserPeriodes(
  { experiences }: z.infer<typeof EntreePeriodes>,
  aujourdhui = new Date(),
): Periodes {
  const moisActuel = aujourdhui.getUTCFullYear() * 12 + aujourdhui.getUTCMonth();
  const incoherences: Periodes["incoherences"] = [];
  const periodes: { debut: number; fin: number }[] = [];

  for (const { intitule, ...dates } of experiences) {
    const debut = versIndice(dates.debut);
    const fin = dates.fin ? versIndice(dates.fin) : moisActuel;
    const ignoree = "Expérience ignorée dans le calcul : les trous sont à vérifier.";
    if (debut > moisActuel) {
      incoherences.push({ intitule, message: `Le début est dans le futur. ${ignoree}` });
    } else if (fin < debut) {
      incoherences.push({ intitule, message: `La fin précède le début. ${ignoree}` });
    } else {
      if (fin > moisActuel) {
        incoherences.push({
          intitule,
          message: "La fin est dans le futur. Durée comptée jusqu'à ce mois-ci.",
        });
      }
      periodes.push({ debut, fin: Math.min(fin, moisActuel) });
    }
  }

  periodes.sort((a, b) => a.debut - b.debut);

  let dureeTotaleMois = 0;
  const trous: Periodes["trous"] = [];
  let derniereFin: number | null = null; // dernier mois déjà couvert
  for (const { debut, fin } of periodes) {
    if (derniereFin !== null && debut - derniereFin - 1 > TROU_MINIMUM) {
      trous.push({
        debut: versMois(derniereFin + 1),
        fin: versMois(debut - 1),
        mois: debut - derniereFin - 1,
      });
    }
    const debutNonCompte = derniereFin === null ? debut : Math.max(debut, derniereFin + 1);
    dureeTotaleMois += Math.max(0, fin - debutNonCompte + 1);
    derniereFin = Math.max(derniereFin ?? fin, fin);
  }

  return { dureeTotaleMois, trous, incoherences };
}
