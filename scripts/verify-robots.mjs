import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "https://mobilesx.in";
const expected = [origin + "/sitemap.xml", origin + "/news-sitemap.xml"];
const source = readFileSync(new URL("../public/robots.txt", import.meta.url), "utf8");

function checkPolicy(body) {
  const groups = body.replace(/#[^\n]*/g, "").trim().split(/\r?\n\s*\r?\n/);
  const wildcard = groups.filter(group => /^User-agent:\s*\*\s*$/im.test(group));
  assert(wildcard.some(group => /^Allow:\s*\/\s*$/im.test(group)), "Missing public crawl permission");
  assert(!groups.some(group => /^User-agent:\s*(?:\*|Googlebot\S*|Bingbot|AhrefsBot)\s*$/im.test(group)
    && /^Disallow:\s*\//im.test(group)), "Unexpected search crawler restriction");
  assert.deepEqual([...body.matchAll(/^Sitemap:\s*(\S+)/gmi)].map(m => m[1]), expected);
}

checkPolicy(source);
console.log("Local crawler policy and both sitemap declarations passed.");
if (process.argv.includes("--live")) {
  const request = url => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const secure = await request(origin + "/robots.txt");
  assert.equal(secure.status, 200);
  assert.match(secure.headers.get("content-type") || "", /^text\/plain/i);
  const body = await secure.text();
  checkPolicy(body);
  const directives = s => [...new Set(s.split(/\r?\n/).map(x => x.trim())
    .filter(x => x && !x.startsWith("#")))].sort();
  assert.deepEqual(directives(body), directives(source), "Review changes to crawler preferences before switching delivery");
  console.log("HTTPS robots.txt is readable and has the expected directives.");
  const http = await request("http://mobilesx.in/robots.txt");
  const target = http.headers.get("location");
  console.log("HTTP robots.txt", http.status, target);
  assert([301, 308].includes(http.status), "HTTP robots.txt must return a permanent redirect");
  assert.equal(target, origin + "/robots.txt");
}
