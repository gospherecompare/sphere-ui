# MobilesX frontend URL architecture

## Canonical application routes

- Home and information: `/`, `/about`, `/contact`, `/careers`, `/privacy-policy`, `/terms`.
- Technology: `/tech/phonefinder`, `/speed-test`, `/tech/compare`, `/tech/compare/:comparisonSlug`, `/popular-comparisons`.
- News: `/news`, `/news/:articleSlug`.
- Smartphones: `/smartphones/directory/all-models/list`, `/smartphones/discover/latest/launches`, `/smartphones/discover/upcoming/launches`, `/tech/trending/smartphones`, price-range, feature and brand listings, `/smartphones/brands/:brandSlug/:modelSlug`, and `/smartphones/brands/:brandSlug/:modelSlug/price-history`.
- Laptops: `/laptops`, `/laptops/latest`, supported brand, feature and price listings, and `/laptops/:productSlug`.
- TVs: `/tech/tvs`, `/tvs/latest`, `/tvs/features/:featureSlug`, and product pages at `/tvs/:productSlug`.
- Networking: `/networking` and `/networking/:productSlug`.
- Trending hubs: `/trending/tvs` and `/trending/networking`.

## Retired URL behavior

Retired smartphone single-slug URLs such as `/smartphones/vivo-t5-pro-5g-price-in-india`, their `/price-history` suffix form, and unsupported aliases such as `/smartphones/latest`, `/trending/smartphones`, `/tvs`, `/speedtest`, `/phone-finder`, `/technews/*`, and `/compare/*` do not map to current pages. React Router renders `NotFound` and leaves the requested browser path unchanged. The retired smartphone URL does not mount the product detail component or trigger a product lookup.

The canonical smartphone detail loader calls only `/public/smartphones/by-brand-and-slug/:brandSlug/:modelSlug`. It rejects a response whose brand or model does not match the requested route. Existing product state is shown only when it matches the requested product. The old single-slug endpoint is not used by frontend detail loading or prerendering.

## Internal links, metadata, sitemap, and prerender

- Listing cards, breadcrumbs, navigation and JSON-LD use the canonical smartphone product pattern and `/tech/tvs` for the TV listing.
- TV detail URLs under `/tvs/:productSlug`, TV latest and feature URLs remain current routes.
- Comparison route parsing and API-derived prerender data accept `/tech/compare/...` paths only. Old `/compare/...` values are not rewritten into the current route tree.
- The Vite prerender route list comes from current sitemap URLs plus approved static routes. It does not add `/tvs` or legacy smartphone URLs.
- `public/sitemap.xml` and `public/news-sitemap.xml` use `https://mobilesx.in` and current page paths. `/tvs` and old smartphone URL forms are excluded.
- `amplify.jsonc` maps the sitemap's clean paths to prerendered `.html` files and keeps `spa_fallback: /index.html` for client routes without a generated HTML file, including the canonical price-history page. These are hosting rewrites; they do not redirect the browser to another URL.

## Hosting boundary

The frontend does not issue WWW/apex or HTTP/HTTPS host redirects. Host canonicalization belongs to the domain, CDN, or hosting configuration. The checked-in Amplify Gen 3 configuration can be reviewed locally; a production deployment is required before its rewrites and SPA fallback affect the live site. The SPA fallback lets React display `NotFound`, but an HTTP 200 app-shell response is not the same as an origin-level HTTP 404.

## Verification record

Update this section after running the route and build checks for the current change. Do not treat local test or configuration results as confirmation that production has been deployed.
