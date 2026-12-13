import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const roots = ["assets/js", "scripts"];
const files = [];

function collect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(fullPath);
    else if (/\.(?:js|mjs)$/i.test(entry.name)) files.push(fullPath);
  }
}

for (const root of roots) collect(root);

let failed = 0;
for (const file of files.sort()) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (result.error) {
    console.error(`Impossible de vérifier ${file} : ${result.error.message}`);
    failed += 1;
  } else if (result.status !== 0) {
    failed += 1;
  }
}

if (failed > 0) {
  console.error(`OMNI-APP : ${failed} fichier(s) JavaScript invalide(s) sur ${files.length}.`);
  process.exitCode = 1;
} else {
  console.log(`OMNI-APP : syntaxe vérifiée pour ${files.length} scripts.`);
}
