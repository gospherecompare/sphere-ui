# MobilesX frontend releases

Cloudflare Workers Builds tracks `gospherecompare/sphere-ui` on `main`.
Build with `npm run build` at the repository root, then deploy with
`npx wrangler deploy`. The public directory is `dist`. The Worker serves
static assets and does not run the API.

The Cloudflare dashboard manages the `mobilesx.in/*` Worker route and
the separate `www` permanent redirect. Keep both DNS records proxied.
The placeholder address cannot serve traffic if the route is detached.
Leave the API hostname and email records separate.

## Crawler policy

Serve the complete policy from `public/robots.txt`. Keep the zone's HTTP
robots redirect and www redirect pointed at `https://mobilesx.in/robots.txt`.
Cloudflare Bot Preference Sync can prepend a second policy and replace the
redirect status with 200. Check crawler enforcement separately before changing
sync. The migration snapshot in `scripts/robots-origin-only.txt` records the
previous directives for review. Run `node scripts/verify-robots.mjs` before
release and `npm run verify:robots:live` after the zone and app changes.

## Release checks

1. Run `npm ci` and `npm run build` with the Node version in `.node-version`.
2. Start `npm run preview:cloudflare`. In a second terminal run
   `npm run verify:cloudflare` to check generated documents, static files,
   permanent redirects, query strings and genuine 404s.
3. After a push, match the commit and branch in Workers & Pages → sphere-ui
   → Deployments. Check that the release is active before testing production.
4. Run `npm run verify:cloudflare -- https://mobilesx.in` after deployment.
   Also check a www URL with query parameters and run `npm run verify:robots:live`.
   The workers.dev preview must carry an X-Robots-Tag of noindex.
5. If a deployment breaks page delivery, roll back to the last verified
   Worker version in Deployments. Do not unproxy the DNS records.
