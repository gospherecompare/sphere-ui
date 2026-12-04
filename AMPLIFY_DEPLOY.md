# Deploying MobilesX with Amplify Hosting

## Connect the frontend repository

The `frontend` directory is its own Git repository and is a submodule in the surrounding workspace. Connect the frontend repository directly in Amplify and use `/` as the app root. If you connect the surrounding workspace repository, Amplify may not check out the submodule contents.

Amplify reads [`amplify.yml`](./amplify.yml), installs Node.js 22 from [`.nvmrc`](./.nvmrc), runs `npm ci` and `npm run build`, then deploys `dist/`. Prerendered routes are emitted as `.html` files so Amplify serves clean, slashless URLs directly without redirecting them to directory URLs with trailing slashes.

## Build environment variables

Add the existing Firebase web configuration as Amplify build environment variables so Firebase Authentication and messaging can initialize:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`
- `VITE_FIREBASE_VAPID_KEY`

The production API defaults to `https://api.apisphere.in/api`. Set `VITE_API_BASE_URL` only if the production API base changes. These values are compiled into the browser bundle, so do not put server credentials in `VITE_` variables.

Add `mobilesx.in` and `www.mobilesx.in` to Firebase Authentication's authorized domains.

## Apply Amplify URL rules

In Amplify Hosting, open **Hosting > Rewrites and redirects** and paste the contents of [`amplify-redirects.json`](./amplify-redirects.json) into the JSON editor. This file has 28 rules, under Amplify Hosting's 50-rule limit. It redirects `www.mobilesx.in` to the canonical `mobilesx.in` host, preserves the current legacy route aliases, and leaves a 404 SPA fallback last so generated static pages are served first.

There are more generated product aliases than Amplify's 50-rule limit allows, so the build creates lightweight, noindex redirect pages for those legacy product URLs. These page redirects preserve the destination URL for visitors but do not return an HTTP 301. The remaining canonical URLs use Amplify rules from `amplify-redirects.json`.

## Attach the production domain

In Amplify Hosting, add `mobilesx.in` and `www.mobilesx.in` under **Domain management**, and associate both with the production branch. Complete the DNS records Amplify shows and wait for the managed certificate to become active. The app's canonical links, Open Graph URLs, robots file, and sitemaps already use `https://mobilesx.in/`, so keep the apex domain as the primary domain.
