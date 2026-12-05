# MobilesX frontend deployment

## Target: AWS Amplify Gen 3

The project target is the new AWS Amplify Gen 3 platform. Its build settings are in `amplify.jsonc`: run `npm ci`, run `npm run build`, and publish `dist/`.

The config intentionally has no `spa_fallback`. Every indexable route is generated as a prerendered HTML file by the build. Gen 3's fallback serves `index.html` with HTTP 200 for an unmatched extensionless path; leaving it out allows unmatched paths to return 404. Confirm the result on the deployed app after each hosting change. See [AWS's SPA fallback reference](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html#single-page-app-fallback).

Gen 3 builds and server-side code run on Node.js 24. The repository's `.nvmrc` does not select the Gen 3 runtime. See [AWS's Gen 3 migration guide](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html).

## Classic Amplify Hosting configuration

`amplify.yml` and `.nvmrc` are retained for the classic Amplify Hosting workflow. That build spec selects Node.js 22 and publishes `dist/`. These settings apply to classic Amplify Hosting only; they do not configure Gen 3. Do not treat the two configs as interchangeable, and do not remove either until AWS confirms which app and workflow are serving production.

## Production status and release checks

The repository cannot establish the active AWS product, deployed configuration, deployment commit, or Domain Management associations. Confirm those in the AWS account before calling a release complete. The frontend repository is nested in the surrounding workspace; deploy the committed frontend repository revision that was tested.

After deployment, check the production commit SHA and run HTTP checks for the homepage, `/news`, `/about`, a product, a category, a comparison, a news article, and nonexistent product, news, and category paths. Confirm the valid routes serve their own prerendered HTML and the nonexistent routes return 404. Check `https://www.mobilesx.in/` separately in AWS Domain Management and with an HTTP/DNS probe. Do not add a hostname association or redirect as part of these checks.

The canonical host remains `https://mobilesx.in`. This document does not authorize domain, canonical, or redirect changes.

## Build environment variables

Firebase browser configuration is compiled into the frontend. Configure the existing `VITE_FIREBASE_*` browser values in the hosting environment; never put server credentials in `VITE_` variables. The production API defaults to `https://api.mobilesx.in/api`.

Keep `.env` out of source handover ZIPs. It is ignored by Git, but an archive created from the full working directory can still include it.
