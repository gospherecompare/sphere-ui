// Run manually from the project root. No credentials are passed to Vite.
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { pathToFileURL } from "node:url";

const domain = "mobilesx.in";
const phase = "http_request_firewall_custom";
const host = '(http.host in {"mobilesx.in" "www.mobilesx.in"})';
const privateFiles = [
  "/.env", "/.env.old", "/.env.bak", "/.env.gz", "/.env.local",
  "/.aws/credentials", "/.git/config", "/secrets.json", "/config.yml",
  "/backup.sql.gz", "/wp-config.php.bak",
];
const scanners = ["sqlmap/", "nikto/", "gobuster/", "dirbuster/"];
const set = (items) => "{" + items.map((s) => JSON.stringify(s)).join(" ") + "}";

// Include new page routes automatically. Match reserved paths at segment
// boundaries so e.g. /api is excluded but /appliances is still a page.
const reservedPaths = [
  "/api", "/graphql", "/cdn-cgi", "/.well-known", "/asset", "/assets", "/static", "/home",
];
const path = "lower(http.request.uri.path)";
const pageScope = [
  '(http.request.uri.path.extension in {"" "html" "htm"})',
  "(not (" + path + " in " + set([...reservedPaths, "/_redirects", "/.htaccess"]) + "))",
  ...reservedPaths.map((p) => '(not starts_with(' + path + ', "' + p + '/"))'),
].join(" and ");

export const rules = [
  {
    ref: "mobilesx_private_file_probes",
    description: "MobilesX - Block private file probes",
    action: "block",
    expression: host + " and (lower(http.request.uri.path) in " + set(privateFiles) + ")",
    enabled: true,
  },
  {
    ref: "mobilesx_page_scanners",
    description: "MobilesX - Challenge unverified page scanners",
    action: "managed_challenge",
    expression: [
      host,
      '(http.request.method in {"GET" "HEAD"})',
      "(not cf.client.bot)",
      pageScope,
      "(" + scanners.map((ua) => 'lower(http.user_agent) contains "' + ua + '"').join(" or ") + ")",
    ].join(" and "),
    enabled: true,
  },
];

function api(token) {
  return async (path, body) => {
    const response = await fetch("https://api.cloudflare.com/client/v4" + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 404 && !body && path.endsWith("/entrypoint") &&
        data?.errors?.some((e) => e.code === 10003 || /entry.?point.*not found/i.test(e.message))) {
      return null;
    }
    if (!response.ok || !data?.success) {
      const codes = data?.errors?.map((e) => e.code).join(", ") || "unknown";
      throw new Error("Cloudflare API HTTP " + response.status + ", error codes " + codes);
    }
    return data.result;
  };
}

// Only append. Avoid overwriting manual edits, other rules, or another zone.
export async function configure(request, apply = false) {
  const zones = await request("/zones?name=" + domain);
  if (zones.length !== 1 || zones[0].name !== domain || zones[0].status !== "active" ||
      !/^[a-f0-9]{32}$/.test(zones[0].id)) {
    throw new Error("Expected exactly one active mobilesx.in zone");
  }
  const base = "/zones/" + zones[0].id + "/rulesets";
  const entry = base + "/phases/" + phase + "/entrypoint";
  const current = await request(entry);
  const existing = current?.rules || [];
  const same = (r, expected) => r.expression === expected.expression &&
    r.action === expected.action && r.enabled === true;
  const missing = rules.filter((expected) => {
    const found = existing.find((r) => r.ref === expected.ref || r.description === expected.description);
    if (found && !same(found, expected)) throw new Error("Manual changes to " + expected.ref);
    return !existing.some((r) => same(r, expected));
  });
  if (missing.length && existing.some((r) => !rules.some((expected) => same(r, expected)))) {
    throw new Error("Unexpected existing rules. Review their ordering before applying.");
  }
  if (!apply || !missing.length) return { existing: existing.length, missing: missing.length };
  if (!current) {
    await request(base, { name: "MobilesX custom rules", kind: "zone", phase, rules: missing });
  } else {
    for (const rule of missing) await request(base + "/" + current.id + "/rules", rule);
  }
  const updated = await request(entry);
  for (const expected of rules) {
    if (!updated?.rules?.some((r) => same(r, expected))) {
      throw new Error("Could not confirm " + expected.ref + " after applying");
    }
  }
  return { existing: updated.rules.length, added: missing.length, missing: 0 };
}

async function main() {
  const mode = process.argv[2] || "--plan";
  if (mode === "--plan") return console.log(JSON.stringify(rules, null, 2));
  if (!["--check", "--apply"].includes(mode)) throw new Error("Use --plan, --check or --apply");
  const token = process.env.CLOUDFLARE_API_TOKEN ||
    (existsSync(".env.local") && parseEnv(readFileSync(".env.local", "utf8")).CLOUDFLARE_API_TOKEN);
  if (!token || !/^[A-Za-z0-9_-]{30,}$/.test(token)) {
    throw new Error("CLOUDFLARE_API_TOKEN missing or malformed. No API request sent.");
  }
  console.log(domain, await configure(api(token), mode === "--apply"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
