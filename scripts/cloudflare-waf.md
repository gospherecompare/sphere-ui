# MobilesX Cloudflare custom rules

These two zone rules apply to `mobilesx.in` and `www.mobilesx.in`. They run separately from Amplify and require no frontend deployment.

| Rule | Effect |
| --- | --- |
| MobilesX - Block private file probes | Blocks requests to a fixed list of private filenames at the site root, regardless of the user agent. |
| MobilesX - Challenge unverified page scanners | Challenges GET or HEAD requests matching four scanner signatures across all page routes. Excludes Cloudflare-verified bots. |

The challenge covers extensionless URLs and HTML pages, including new routes, legacy links and unmatched page paths. It excludes API and service paths, static asset directories, robots.txt and sitemaps. Query strings do not affect the path check. Neither rule skips managed security checks. A user-agent string by itself grants no access. The rules cannot change an HTTP 403 returned by AWS.

## Install and check

Run the following commands from the repository root with Node 22.12 or later. The first command prints the exact expressions for review or manual entry into **Security → Security rules → Create rule**.

```powershell
node scripts/cloudflare-waf.mjs --plan
node scripts/cloudflare-waf.mjs --check
node scripts/cloudflare-waf.mjs --apply
node scripts/cloudflare-waf.mjs --check
```

The last three commands read `CLOUDFLARE_API_TOKEN` from the environment or the ignored root `.env.local` file. Use a token limited to the MobilesX zone with Zone Read and Zone WAF Edit. Keep it out of client code, chat, version control and command-line arguments.

The installer appends rules or creates the custom phase if absent. It stops on conflicting rules. A final check should report zero missing rules. If the second write fails, use `--check` to review the partial result before retrying. To roll back, disable only these two named rules in Cloudflare.

After applying, check normal requests to the homepage, product and comparison pages, robots.txt and all sitemap files. In Cloudflare Security Events, inspect any matches for the two rules before changing their scope. Use Search Console URL Inspection for a genuine Google fetch.

[Cloudflare custom rules API](https://developers.cloudflare.com/waf/custom-rules/create-api/) · [Verified bot field](https://developers.cloudflare.com/ruleset-engine/rules-language/fields/reference/cf.client.bot/)
