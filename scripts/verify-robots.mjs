import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "https://mobilesx.in";
const expected = [origin + "/sitemap.xml", origin + "/news-sitemap.xml"];
const source = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");
// Snapshot of the crawler preferences from before the hosting migration.
const fullPolicy = readFileSync(new URL("./robots-origin-only.txt", import.meta.url), "utf8");
const directives = s => s.split(/\r?\n/).map(x => x.trim())
  .filter(x => x && !x.startsWith("#"));

function checkPolicy(body) {
  const groups = body.replace(/#[^\n]*/g, "").trim().split(/\r?\n\s*\r?\n/);
  const wildcard = groups.filter(group => /^User-agent:\s*\*\s*$/im.test(group));
  assert(wildcard.some(group => /^Allow:\s*\/\s*$/im.test(group)), "Missing public crawl permission");
  assert(!groups.some(group => /^User-agent:\s*(?:\*|Googlebot\S*|Bingbot|AhrefsBot)\s*$/im.test(group)
    && /^Disallow:\s*\//im.test(group)), "Unexpected search crawler restriction");
  assert.deepEqual([...body.matchAll(/^Sitemap:\s*(\S+)/gmi)].map(m => m[1]), expected);
}

checkPolicy(source);
assert.deepEqual(directives(source), directives(fullPolicy), "Review changes to crawler preferences");
console.log("Local crawler policy and both sitemap declarations passed.");
if (process.argv.includes("--live")) {
  const request = url => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  for (const host of ["http://mobilesx.in", "http://www.mobilesx.in", "https://www.mobilesx.in"]) {
    const response = await request(host + "/robots.txt");
    const target = response.headers.get("location");
    console.log(host + "/robots.txt", response.status, target);
    assert([301, 308].includes(response.status), host + "/robots.txt must return a permanent redirect");
    assert.equal(target, origin + "/robots.txt");
  }
  for (const suffix of ["", "?check=" + Date.now()]) {
    const secure = await request(origin + "/robots.txt" + suffix);
    assert.equal(secure.status, 200);
    assert.match(secure.headers.get("content-type") || "", /^text\/plain/i);
    const body = await secure.text();
    checkPolicy(body);
    assert.deepEqual(directives(body), directives(source), "Check for stale or duplicate crawler policies");
    console.log("HTTPS robots.txt passed", secure.headers.get("cf-cache-status") || "origin");
  }
}
