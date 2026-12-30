import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { init, parse } from "es-module-lexer";

const root = new URL("../dist/", import.meta.url);
const file = path => new URL(path.replace(/^\//, ""), root);
const text = path => readFileSync(file(path), "utf8");
const config = JSON.parse(text("../wrangler.jsonc"));
assert.equal(config.assets.directory, "./dist");
assert.equal(config.assets.html_handling, "drop-trailing-slash");
assert.equal(config.assets.not_found_handling, "404-page");
assert(existsSync(file("404.html")), "Missing custom 404 page");
const redirects = new Set(text("_redirects").trim().split(/\r?\n/).map(line => {
  const [source, target, status] = line.split(" ");
  assert(!source.includes("*") && target.startsWith("/") && !target.startsWith("//") && status === "301", line);
  return source;
}));
for (const path of ["/.docker/config.json", "/config.yml", "/test/wp-includes/wlwmanifest.xml", "/.vite/manifest.json"]) {
  assert(!existsSync(file(path)) && !redirects.has(path), "Review Cloudflare rule before serving " + path);
}

const icon = readFileSync(file("/favicon.ico"));
assert.deepEqual(icon, readFileSync(file("/images/favicon.ico")));
assert.equal(icon.readUInt32LE(0), 65536, "Invalid ICO header");
assert(icon.readUInt16LE(4) > 0);
for (let i = 0; i < icon.readUInt16LE(4); i++) {
  const entry = 6 + i * 16;
  const start = icon.readUInt32LE(entry + 12);
  assert(start + icon.readUInt32LE(entry + 8) <= icon.length);
  assert.equal(icon.toString("ascii", start + 1, start + 4), "PNG");
}
for (const path of ["/favicon.ico", "/images/favicon.ico", "/encrypted-image-worker.js", "/firebase-messaging-sw.js"]) {
  assert(!redirects.has(path), "Static file masked by routing " + path);
  assert.deepEqual(readFileSync(file(path)), readFileSync(file("../public" + path)), path);
}
assert(text("/encrypted-image-worker.js").includes("registration.unregister()"));

// Resolve actual module imports relative to their importing chunk. Vite's
// preload manifest also contains root-relative asset names without a slash.
await init;
const scripts = readdirSync(file("assets/")).filter(name => name.endsWith(".js"));
assert(scripts.length > 0);
for (const name of scripts) {
  const source = text("assets/" + name);
  assert(!source.includes("encrypted-image-worker.js"), "Retired worker still referenced in " + name);
  assert(!/^\s*</.test(source), "HTML served as JavaScript in " + name);
  const [imports] = parse(source, name);
  for (const { n: specifier } of imports) {
    if (!specifier || !/^[./]/.test(specifier)) continue;
    const target = specifier.startsWith("/") ? file(specifier) : new URL(specifier, file("assets/" + name));
    assert(target.href.startsWith(root.href) && existsSync(target), name + " missing " + specifier);
  }
}
for (const match of text("index.html").matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
  assert(existsSync(file(match[1])), "Missing entry asset " + match[1]);
}
console.log(`[hosting] Both icons, both workers and imports across ${scripts.length} JS chunks passed.`);
