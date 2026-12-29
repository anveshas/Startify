// GitHub Pages has no server-side routing. When someone refreshes /Startify/explore
// it serves 404.html, so we make that file a copy of index.html: the React app loads
// and its router shows the right page.
import { copyFileSync } from "node:fs";

copyFileSync(new URL("../dist/index.html", import.meta.url), new URL("../dist/404.html", import.meta.url));
console.log("dist/404.html created (SPA fallback for GitHub Pages)");
