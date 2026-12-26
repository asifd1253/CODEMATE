import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { publicPages } from "../src/utils/publicPages.js";

// Nginx serves directories directly. Give reviewers real HTML even without JS.
const shell = await readFile("dist/index.html", "utf8");
const business = JSON.parse(
  await readFile("../backend/src/config/publicBusiness.json", "utf8"),
);
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});

async function writeEntry(path, html) {
  await mkdir("dist/" + path, { recursive: true });
  await writeFile("dist/" + path + "/index.html", html);
}

try {
  const { default: Page } = await vite.ssrLoadModule(
    "/src/pages/PublicPage.jsx",
  );
  const initialPlan = { business, amount: 9900, cycles: 12, enabled: false };
  for (const [page, title] of Object.entries(publicPages)) {
    const body = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        { initialEntries: ["/" + page] },
        createElement(Page, { page, initialPlan }),
      ),
    );
    const html = shell
      .replace(
        /<title>.*?<\/title>/,
        () => "<title>" + title + " | CodeMate</title>",
      )
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + body + "</div>",
      );
    await writeEntry(page, html);
    if (page === "about") await writeFile("dist/index.html", html);
  }
  for (const path of [
    "login",
    "signup",
    "premium",
    "settings",
    "feed",
    "network",
    "requests",
    "profile",
    "profile/edit",
    "reset-password",
    "delete-account",
    "chat",
  ]) {
    await writeEntry(path, shell);
  }
} finally {
  await vite.close();
}
