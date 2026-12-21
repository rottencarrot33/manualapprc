import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const www = join(root, "www");
const tmp = join(root, ".build");
rmSync(www, { recursive: true, force: true });
rmSync(tmp, { recursive: true, force: true });
mkdirSync(join(www, "css"), { recursive: true });
mkdirSync(join(www, "fonts"), { recursive: true });
mkdirSync(tmp, { recursive: true });

for (const dir of ["js", "img", "files"]) cpSync(join(root, dir), join(www, dir), { recursive: true });

let html = readFileSync(join(root, "index.html"), "utf8");
const styleMatch = html.match(/\s*<style type="text\/tailwindcss">([\s\S]*?)<\/style>/);
if (!styleMatch) throw new Error("tailwind style block not found");

writeFileSync(
  join(tmp, "input.css"),
  `@import "tailwindcss" source(none);\n@source "../index.html";\n@source "../js";\n${styleMatch[1]}`
);
execFileSync(join(root, "node_modules/.bin/tailwindcss"), ["-i", join(tmp, "input.css"), "-o", join(www, "css/app.css"), "--minify"], { stdio: "inherit" });

const fonts = [
  ["poppins", ["400", "500", "600", "700", "800", "400-italic"]],
  ["manrope", ["400", "500", "600", "700", "800"]]
];
const keep = /-(greek|greek-ext|latin|latin-ext)-/;
let fontCss = "";
for (const [family, weights] of fonts) {
  for (const w of weights) {
    const css = readFileSync(join(root, "node_modules/@fontsource", family, `${w}.css`), "utf8");
    for (const block of css.split(/(?=\/\*)/)) {
      const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/);
      if (!file || !keep.test(file[1])) continue;
      copyFileSync(join(root, "node_modules/@fontsource", family, "files", file[1]), join(www, "fonts", file[1]));
      fontCss += block
        .replace(/src:[^;]+;/, `src: url(../fonts/${file[1]}) format('woff2');`)
        .trim() + "\n";
    }
  }
}
writeFileSync(join(www, "css/fonts.css"), fontCss);

html = html
  .replace(/\s*<link rel="preconnect"[^>]*>/g, "")
  .replace(/\s*<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, "")
  .replace(/\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@tailwindcss\/browser[^>]*><\/script>/, "")
  .replace(styleMatch[0], '\n    <link rel="stylesheet" href="css/fonts.css">\n    <link rel="stylesheet" href="css/app.css">');
writeFileSync(join(www, "index.html"), html);
rmSync(tmp, { recursive: true, force: true });
console.log("www ready");
