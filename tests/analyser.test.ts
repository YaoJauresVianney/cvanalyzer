import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ErreurAnalyse, lancerAnalyse } from "@/lib/analyser";
import { rapportFictif } from "./agent/rapport-fictif";

const reseau = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal("fetch", reseau);
  reseau.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

const RAPPORT = { type: "rapport", rapport: rapportFictif(), score: 61, correspondance: null, periodes: null };
const ligne = (evenement: object) => `${JSON.stringify(evenement)}\n`;

/** Flux découpé tous les `taille` octets, sans égard pour les lignes ni les accents. */
function flux(texte: string, taille = 7): Response {
  const octets = new TextEncoder().encode(texte);
  return new Response(
    new ReadableStream({
      start(sortie) {
        for (let i = 0; i < octets.length; i += taille) sortie.enqueue(octets.slice(i, i + taille));
        sortie.close();
      },
    }),
  );
}

function lancer({ code = "sesame", signal = new AbortController().signal } = {}) {
  const etapes: string[] = [];
  const surEtape = (etape: string) => etapes.push(etape);
  const resultat = lancerAnalyse({ texteCv: "CV", texteOffre: null, code, signal, surEtape });
  return { etapes, resultat };
}

async function echec(resultat: Promise<unknown>): Promise<ErreurAnalyse> {
  const erreur = await resultat.then(
    () => null,
    (e: unknown) => e,
  );
  expect(erreur).toBeInstanceOf(ErreurAnalyse);
  return erreur as ErreurAnalyse;
}

describe("flux", () => {
  test.each([1, 7, 100_000])("lit les étapes et le rapport par morceaux de %i octets", async (taille) => {
    reseau.mockResolvedValue(
      flux(ligne({ type: "etape", message: "Vérification des périodes" }) + ligne(RAPPORT), taille),
    );
    const { etapes, resultat } = lancer();
    expect(await resultat).toMatchObject({ score: 61, rapport: rapportFictif() });
    expect(etapes).toEqual(["Vérification des périodes"]);
  });

  test("transmet l'erreur de l'agent", async () => {
    reseau.mockResolvedValue(flux(ligne({ type: "erreur", code: "quota", message: "Plus tard." })));
    expect(await echec(lancer().resultat)).toMatchObject({ code: "quota", message: "Plus tard." });
  });

  test.each(["", ligne({ type: "etape", message: "Lecture du CV" }), ligne(RAPPORT).slice(0, 80)])(
    "refuse un flux coupé avant la fin du rapport (%#)",
    async (texte) => {
      reseau.mockResolvedValue(flux(texte));
      expect((await echec(lancer().resultat)).code).toBe("connexion");
    },
  );
});

describe("refus", () => {
  test("reprend le code et le message du serveur", async () => {
    reseau.mockResolvedValue(Response.json({ code: "acces", message: "Faux." }, { status: 401 }));
    expect(await echec(lancer().resultat)).toMatchObject({ code: "acces", message: "Faux." });
  });

  test("ne montre pas la page d'erreur de l'hébergeur", async () => {
    reseau.mockResolvedValue(new Response("<h1>504</h1>", { status: 504 }));
    const erreur = await echec(lancer().resultat);
    expect(erreur.code).toBe("interne");
    expect(erreur.message).not.toContain("504");
  });

  test("un code impossible à envoyer est refusé sans appel", async () => {
    expect((await echec(lancer({ code: "cœur’" }).resultat)).code).toBe("acces");
    expect(reseau).not.toHaveBeenCalled();
  });

  test("réseau coupé", async () => {
    reseau.mockRejectedValue(new TypeError("Failed to fetch"));
    expect((await echec(lancer().resultat)).code).toBe("connexion");
  });
});

test("une annulation n'est pas présentée comme une erreur", async () => {
  const controle = new AbortController();
  reseau.mockImplementation(async () => {
    controle.abort();
    throw controle.signal.reason;
  });
  await expect(lancer({ signal: controle.signal }).resultat).rejects.toHaveProperty("name", "AbortError");
});
