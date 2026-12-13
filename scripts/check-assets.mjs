import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const output = path.resolve("dist");
assert.ok(existsSync(output), "Le dossier dist/ doit être généré avant la vérification des ressources.");

function walk(directory) {
  const result = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...walk(fullPath));
    else result.push(fullPath);
  }
  return result;
}

const files = walk(output);
const htmlFiles = files.filter(file => file.endsWith(".html"));
const cssFiles = files.filter(file => file.endsWith(".css"));
const problems = [];

function isExternal(reference) {
  const value = String(reference || "").trim();
  return !value || value.startsWith("#") || /^(?:https?:|data:|blob:|mailto:|tel:|javascript:|\/\/)/i.test(value);
}

function checkReference(ownerFile, reference, label) {
  if (isExternal(reference)) return;
  const clean = decodeURIComponent(String(reference).split(/[?#]/, 1)[0]);
  if (!clean) return;
  const target = clean.startsWith("/")
    ? path.resolve(output, "." + clean)
    : path.resolve(path.dirname(ownerFile), clean);
  if (target !== output && !target.startsWith(output + path.sep)) {
    problems.push(label + " sort du dossier publié : " + reference + " dans " + path.relative(output, ownerFile));
    return;
  }
  if (!existsSync(target)) {
    problems.push(label + " introuvable : " + reference + " dans " + path.relative(output, ownerFile));
  }
}

for (const file of htmlFiles) {
  const markup = readFileSync(file, "utf8");
  const refs = [...markup.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/gi)];
  for (const match of refs) checkReference(file, match[1], "Ressource HTML");
}

for (const file of cssFiles) {
  const stylesheet = readFileSync(file, "utf8");
  const refs = [...stylesheet.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)];
  for (const match of refs) checkReference(file, match[1], "Ressource CSS");
}

const manifestPath = path.join(output, "manifest.json");
assert.ok(existsSync(manifestPath), "Le manifeste PWA doit être publié.");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
for (const icon of manifest.icons || []) checkReference(manifestPath, icon.src, "Icône du manifeste");

assert.ok(htmlFiles.length >= 34, "Toutes les pages autonomes doivent être présentes.");
assert.ok(files.some(file => file.endsWith(path.join("assets", "images", "omni-app-icon-transparent.png"))), "L’icône principale locale est absente.");
if (problems.length) {
  console.error(problems.join("\n"));
  throw new Error(problems.length + " ressource(s) locale(s) manquante(s).");
}
console.log("OMNI-APP : " + htmlFiles.length + " pages HTML et " + (cssFiles.length) + " feuilles CSS vérifiées ; aucune ressource locale manquante.");
