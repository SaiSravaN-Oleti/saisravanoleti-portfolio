// Production build: minifies the sources in src/ into css/main.min.css and js/app.min.js.
// Usage: npm install && npm run build
import { build, transform } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

mkdirSync("css", { recursive: true });
mkdirSync("js", { recursive: true });

const css = await transform(readFileSync("src/css/main.css", "utf8"), { loader: "css", minify: true, target: ["chrome90", "safari14", "firefox90"] });
writeFileSync("css/main.min.css", css.code);

const js = readFileSync("src/js/world.js", "utf8") + "\n" + readFileSync("src/js/main.js", "utf8") + "\n" + readFileSync("src/js/glass.js", "utf8");
const out = await transform(js, { minify: true, target: "es2018", legalComments: "none" });
writeFileSync("js/app.min.js", out.code);
console.log(`css ${(css.code.length / 1024).toFixed(1)} KB, js ${(out.code.length / 1024).toFixed(1)} KB`);
