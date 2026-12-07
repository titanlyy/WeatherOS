// TanStack Start's SSR pass names its stylesheet after the server-side build
// (`styles-<hash>.css`) while only the client build writes a CSS file, under a
// different hash. The `<link>` in the SSR HTML therefore 404s and the first
// paint is unstyled until hydration pulls the real file in. Point the server
// bundle at the stylesheet that was actually emitted.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? ".output";
const publicDir = [join(root, "public"), join(root, "static")].find((dir) => existsSync(join(dir, "assets")));
if (!publicDir) process.exit(0);

const assets = join(publicDir, "assets");
const emitted = readdirSync(assets)
  .filter((name) => name.endsWith(".css"))
  .map((name) => join(assets, name))
  .sort((a, b) => statSync(b).size - statSync(a).size);
if (emitted.length === 0) process.exit(0);
const real = emitted[0].split("/").pop();

const serverDir = join(root, "server");
const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".mjs") || entry.name.endsWith(".js")) files.push(path);
  }
};
if (existsSync(serverDir)) walk(serverDir);

let patched = 0;
for (const file of files) {
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const match of before.matchAll(/styles-[A-Za-z0-9_-]+\.css/g)) {
    if (match[0] === real || existsSync(join(assets, match[0]))) continue;
    after = after.split(match[0]).join(real);
  }
  if (after !== before) {
    writeFileSync(file, after);
    patched += 1;
    console.log(`[styles] ${file.split("/").pop()}: linked to ${real}`);
  }
}
if (patched === 0) console.log(`[styles] ${real} already referenced`);
