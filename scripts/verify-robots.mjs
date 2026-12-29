import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "https://mobilesx.in";
const expected = [origin + "/sitemap.xml", origin + "/news-sitemap.xml"];
const source = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
// Cloudflare currently prepends the bot preferences. Keep the full policy
// outside dist for use if the site switches to origin-only delivery.
const fullPolicy = readFileSync(new URL("./robots-origin-only.txt", import.meta.url), "utf8");

function checkPolicy(body) {
  const groups = body.replace(/#[^\n]*/g, "").trim().split(/\r?\n\s*\r?\n/);
  const wildcard = groups.filter(group => /^User-agent:\s*\*\s*$/im.test(group));
  assert(wildcard.some(group => /^Allow:\s*\/\s*$/im.test(group)), "Missing public crawl permission");
  assert(!groups.some(group => /^User-agent:\s*(?:\*|Googlebot\S*|Bingbot|AhrefsBot)\s*$/im.test(group)
    && /^Disallow:\s*\//im.test(group)), "Unexpected search crawler restriction");
  assert.deepEqual([...body.matchAll(/^Sitemap:\s*(\S+)/gmi)].map(m => m[1]), expected);
}

checkPolicy(source);
checkPolicy(fullPolicy);
console.log("Local crawler policy and both sitemap declarations passed.");
if (process.argv.includes("--live")) {
  const request = url => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const directives = s => s.split(/\r?\n/).map(x => x.trim())
    .filter(x => x && !x.startsWith("#")).sort();
  for (const suffix of ["", "?check=" + Date.now()]) {
    const secure = await request(origin + "/robots.txt" + suffix);
    assert.equal(secure.status, 200);
    assert.match(secure.headers.get("content-type") || "", /^text\/plain/i);
    const body = await secure.text();
    checkPolicy(body);
    const parts = body.split(/^# END Cloudflare Managed Content\s*$/im);
    // Compare counts too. A Set would hide duplicate policy injection.
    if (parts.length === 2) {
      assert.deepEqual(directives(parts[1]), directives(source), "Unexpected origin directives");
      assert.deepEqual(directives(parts[0]), directives(fullPolicy).filter(x => !/^Sitemap:/i.test(x)),
        "Review Cloudflare's managed crawler policy");
    } else {
      assert.deepEqual(directives(body), directives(fullPolicy), "Check origin-only bot preferences");
    }
    console.log("HTTPS robots.txt passed", secure.headers.get("cf-cache-status") || "origin");
  }
  const http = await request("http://mobilesx.in/robots.txt");
  const target = http.headers.get("location");
  console.log("HTTP robots.txt", http.status, target);
  assert([301, 308].includes(http.status), "HTTP robots.txt must return a permanent redirect");
  assert.equal(target, origin + "/robots.txt");
}
