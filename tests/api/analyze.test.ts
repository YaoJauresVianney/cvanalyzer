import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import type { Evenement } from "@/lib/protocole";
import { CV_FICTIF, rapportFictif } from "../agent/rapport-fictif";

const reseau = vi.fn<typeof fetch>();
const journal = vi.spyOn(console, "info").mockImplementation(() => {});
vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "fausse-cle");
  vi.stubEnv("ACCESS_CODE", "sesame");
  vi.stubGlobal("fetch", reseau);
  reseau.mockReset().mockImplementation(async () => reponseGemini());
  journal.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function reponseGemini(): Response {
  const appel = { type: "function_call", id: "1", name: "soumettre_rapport", arguments: rapportFictif() };
  return Response.json({ id: "1", status: "requires_action", steps: [appel], usage: { total_tokens: 100 } });
}

function demander(
  corps: unknown = { texteCv: CV_FICTIF, texteOffre: null },
  { code = "sesame", signal }: { code?: string; signal?: AbortSignal } = {},
): Promise<Response> {
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "x-access-code": code },
      body: typeof corps === "string" ? corps : JSON.stringify(corps),
      signal,
    }),
  );
}

async function evenements(reponse: Response): Promise<Evenement[]> {
  const texte = await reponse.text();
  expect(texte.endsWith("\n")).toBe(true);
  return texte.trimEnd().split("\n").map((ligne) => JSON.parse(ligne));
}

const journalise = () => journal.mock.calls.map(([ligne]) => JSON.parse(ligne));

describe("flux", () => {
  test("envoie les étapes, puis le rapport, une ligne JSON chacun", async () => {
    const reponse = await demander();
    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("content-type")).toContain("application/x-ndjson");
    expect(await evenements(reponse)).toEqual([
      { type: "etape", message: "Lecture du CV" },
      { type: "etape", message: "Contrôle du rapport" },
      { type: "rapport", rapport: rapportFictif(), score: 61, correspondance: null, periodes: null },
    ]);
  });

  test("ne journalise que la durée, les appels, les tokens et le code", async () => {
    await (await demander()).text();
    expect(journalise()).toEqual([
      { analyse: "ok", dureeMs: expect.any(Number), appels: 1, tokens: 100 },
    ]);
  });

  test("masque une seconde fois e-mails et téléphones, dans le CV et l'offre", async () => {
    const contact = "awa.kone@example.com, 07 07 12 34 56";
    await (await demander({ texteCv: CV_FICTIF + contact, texteOffre: `Poste. ${contact}` })).text();
    const envoye = await new Request(...reseau.mock.calls[0]).text();
    expect(envoye).not.toContain("awa.kone");
    expect(envoye).not.toContain("07 07 12");
    expect(envoye.split("[EMAIL], [TÉLÉPHONE]")).toHaveLength(3);
  });

  test("signale une erreur survenue pendant le flux", async () => {
    reseau.mockImplementation(async () => Response.json({ error: { code: 429 } }, { status: 429 }));
    expect((await evenements(await demander())).at(-1)).toEqual({
      type: "erreur",
      code: "quota",
      message: expect.stringContaining("plus tard"),
    });
    expect(journalise()).toMatchObject([{ analyse: "quota (429)" }]);
  });

  test("arrête l'analyse quand le navigateur ferme la connexion", async () => {
    reseau.mockImplementation(() => new Promise(() => {}));
    const lecteur = (await demander()).body!.getReader();
    await lecteur.read();
    await lecteur.cancel();
    await vi.waitFor(() => expect(journalise()).toMatchObject([{ analyse: "annulee" }]));
  });

  test("arrête l'analyse quand la requête est annulée", async () => {
    reseau.mockImplementation(() => new Promise(() => {}));
    const annulation = new AbortController();
    await demander(undefined, { signal: annulation.signal });
    annulation.abort();
    await vi.waitFor(() => expect(journalise()).toMatchObject([{ analyse: "annulee" }]));
  });
});

describe("refus avant tout appel à Gemini", () => {
  afterEach(() => expect(reseau).not.toHaveBeenCalled());

  test.each(["", "sesam", "SESAME"])("code d'accès faux : %j", async (code) => {
    const reponse = await demander(undefined, { code });
    expect(reponse.status).toBe(401);
    expect(await reponse.json()).toMatchObject({ code: "acces" });
  });

  test("vérifie le code avant les données", async () => {
    expect((await demander("illisible", { code: "faux" })).status).toBe(401);
  });

  test.each([
    ["JSON illisible", "{", undefined],
    ["CV absent", { texteOffre: null }, "texteCv"],
    ["CV trop court", { texteCv: "court", texteOffre: null }, "texteCv"],
    ["CV d'espaces", { texteCv: " ".repeat(400), texteOffre: null }, "texteCv"],
    ["offre invalide", { texteCv: CV_FICTIF, texteOffre: 3 }, "texteOffre"],
  ])("400 : %s", async (_, corps, champ) => {
    const reponse = await demander(corps);
    expect(reponse.status).toBe(400);
    const erreur = await reponse.json();
    expect(erreur.code).toBe("donnees");
    expect(erreur.champ).toBe(champ);
  });

  test.each([
    ["CV", { texteCv: "a".repeat(20_001), texteOffre: null }, "texteCv"],
    ["offre", { texteCv: CV_FICTIF, texteOffre: "a".repeat(10_001) }, "texteOffre"],
  ])("413 : %s trop longue", async (_, corps, champ) => {
    const reponse = await demander(corps);
    expect(reponse.status).toBe(413);
    expect(await reponse.json()).toMatchObject({ code: "trop_long", champ });
  });

  test.each(["GEMINI_API_KEY", "ACCESS_CODE"])("500 si %s manque, même sans code", async (nom) => {
    vi.stubEnv(nom, "");
    const reponse = await demander(undefined, { code: "" });
    expect(reponse.status).toBe(500);
    expect(await reponse.json()).toMatchObject({ code: "configuration" });
  });
});

test("une offre vide équivaut à une absence d'offre", async () => {
  const fin = (await evenements(await demander({ texteCv: CV_FICTIF, texteOffre: "  " }))).at(-1);
  expect(fin?.type).toBe("rapport");
});
