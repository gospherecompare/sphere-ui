# MobilesX frontend deployment

## Target: AWS Amplify Gen 3

The project target is the new AWS Amplify Gen 3 platform. Its build settings are in `amplify.jsonc`: run `npm ci`, run `npm run build`, and publish `dist/`.

The config sets `spa_fallback` to `/index.html` so React Router deep links load on direct visits and browser refresh. Amplify serves matching built files first, then uses the fallback for unmatched extensionless paths without changing the URL. React Router renders the requested route or the NotFound page. The fallback takes effect on the next deployment. See [AWS's SPA fallback reference](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html#single-page-app-fallback).

Gen 3 builds and server-side code run on Node.js 24. The repository's `.nvmrc` does not select the Gen 3 runtime. See [AWS's Gen 3 migration guide](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html).

## Classic Amplify Hosting configuration

`amplify.yml` and `.nvmrc` are retained for the classic Amplify Hosting workflow. That build spec selects Node.js 22 and publishes `dist/`. These settings apply to classic Amplify Hosting only; they do not configure Gen 3. Do not treat the two configs as interchangeable, and do not remove either until AWS confirms which app and workflow are serving production.

## Production status and release checks

The repository cannot establish the active AWS product, deployed configuration, deployment commit, or Domain Management associations. Confirm those in the AWS account before calling a release complete. The frontend repository is nested in the surrounding workspace; deploy the committed frontend repository revision that was tested.

After deployment, check the production commit SHA and directly open and refresh the homepage, `/news`, `/about`, a product, a category, a comparison, and a news article. Confirm valid routes load their own content, preserve the requested URL, and show canonical metadata. Test a nonexistent path and confirm React Router displays NotFound with `noindex`. With `spa_fallback`, unmatched extensionless routes are served the SPA shell with HTTP 200; this is expected. Check `https://www.mobilesx.in/` separately in AWS Domain Management and with an HTTP/DNS probe.

The canonical host remains `https://mobilesx.in`. This document does not authorize domain, canonical, or redirect changes.

## Build environment variables

Firebase browser configuration is compiled into the frontend. Configure the existing `VITE_FIREBASE_*` browser values in the hosting environment; never put server credentials in `VITE_` variables. The production API defaults to `https://api.mobilesx.in/api`.

Keep `.env` out of source handover ZIPs. It is ignored by Git, but an archive created from the full working directory can still include it.
