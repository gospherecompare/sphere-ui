import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(projectRoot, "amplify.jsonc");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

config.spa_fallback = "/index.html";
delete config.routes;

fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
console.log("[amplify-config] Configured /index.html as the only SPA fallback.");
