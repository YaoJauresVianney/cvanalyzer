/** 15 → « 1 an et 3 mois ». */
export function ecrireDuree(mois: number): string {
  const ans = Math.floor(mois / 12);
  const reste = mois % 12;
  const morceaux = [];
  if (ans > 0) morceaux.push(`${ans} an${ans > 1 ? "s" : ""}`);
  if (reste > 0 || ans === 0) morceaux.push(`${reste} mois`);
  return morceaux.join(" et ");
}

/** « 2020-03 » → « mars 2020 ». */
export function ecrireMois(mois: string): string {
  return new Date(`${mois}-01T00:00:00Z`).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
