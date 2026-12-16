import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Page from "@/app/page";

test("la page d'accueil affiche le nom de l'application", () => {
  expect(renderToStaticMarkup(<Page />)).toContain("CV Analyzer");
});
