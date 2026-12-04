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

The production API defaults to `https://api.mobilesx.in/api`. If Amplify has a `VITE_API_BASE_URL` environment variable, set it to `https://api.mobilesx.in/api` as well so it does not override the code default. These values are compiled into the browser bundle, so do not put server credentials in `VITE_` variables.

Add `mobilesx.in` to Firebase Authentication's authorized domains.

## Keep Amplify redirects disabled

This deployment does not use Amplify redirect or rewrite rules and does not generate legacy redirect pages. The canonical routes are built as `.html` files and served directly at their slashless URLs. Old URL aliases that are not canonical build routes can return 404.

Do not add a `www.mobilesx.in` to `mobilesx.in` redirect. Associate only `mobilesx.in` in Amplify Domain management if the site should have no redirects.

## Attach the production domain

In Amplify Hosting, add `mobilesx.in` under **Domain management** and associate it with the production branch. Complete the DNS records Amplify shows and wait for the managed certificate to become active. The app's canonical links, Open Graph URLs, robots file, and sitemaps already use `https://mobilesx.in/`.
