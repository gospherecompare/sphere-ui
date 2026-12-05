# MobilesX frontend route cleanup

## Scope

This change removes client-side compatibility redirects and duplicate path aliases from the frontend. It does not change the API service, Search Console, hosting configuration, or published deployment. React Router now leaves discontinued and unknown paths in the address bar and renders the shared `NotFound` page.

## Current route families

- Home and informational pages: `/`, `/about`, `/contact`, `/careers`, `/privacy-policy`, `/terms`.
- Technology: `/tech/phonefinder`, `/speed-test`, `/tech/compare`, `/tech/compare/:devices-comparison`, `/popular-comparisons`.
- News: `/news` and `/news/:articleSlug`.
- Smartphones: `/smartphones/directory/all-models/list`, `/smartphones/discover/latest/launches`, `/smartphones/discover/upcoming/launches`, `/tech/trending/smartphones`, price-range pages, feature pages, brand pages, brand-feature pages, `/smartphones/brands/:brandSlug/:modelSlug`, and `/smartphones/brands/:brandSlug/:modelSlug/price-history`.
- Laptops: `/laptops`, `/laptops/latest`, recognized brand, feature and price pages, plus `/laptops/:productSlug` details.
- TVs and networking: `/tech/tvs` is the primary TV listing URL; `/tvs` remains directly accessible without a redirect and uses `/tech/tvs` as its canonical URL. TV latest/features remain `/tvs/latest` and `/tvs/features/:feature`; product details remain `/tvs/:productSlug`. Networking uses `/networking` and `/networking/:productSlug`.
- Trending: `/trending/tvs` and `/trending/networking`.

The route parsers and `App.jsx` define the accepted listing and detail shapes. Unknown nested listing paths now reach `NotFound`; `/laptops/:productSlug` is routed to the existing laptop detail page instead of being rendered as the laptop listing.

## Removed compatibility paths

The frontend no longer redirects or renders the old route families below:

| Retired paths | Current destination formerly used | Current behavior |
| --- | --- | --- |
| `/phone-finder`, `/technews/*`, `/compare/*`, `/speedtest`, `/career` | `/tech/phonefinder`, `/news`, `/tech/compare`, `/speed-test`, `/careers` | `NotFound` |
| `/search`, `/brands`, `/brand/:slug`, `/mobiles` | Smartphone listing or category pages | `NotFound` |
| `/india/smartphones/*`, `/smartphone/:slug`, `/devices/smartphones/*`, `/devices/mobiles/*` | Canonical smartphone routes | `NotFound` |
| `/smartphones`, `/smartphone`, `/smartphones/filter/*`, `/smartphones/brand/*`, `/smartphones/feature/*`, `/smartphones/latest`, `/smartphones/top`, `/smartphones/upcoming`, `/trending/smartphones` | Canonical smartphone listing pages | `NotFound` |
| `/smartphones/:singleSlug`, `/smartphones/:singleSlug/price-history` | Canonical product or price-history pages | `NotFound`; no product detail lookup |
| `/appliances/*`, `/devices/appliances/*`, `/devices/tvs/*`, `/devices/networking`, `/products/*` | TV, networking, or smartphone pages | `NotFound` |
| `/tvs/filter/new` | `/tvs/latest` | `NotFound`; internal links and canonical metadata use `/tvs/latest` |
| `/laptops/brand/*`, `/laptops/feature/*`, `/laptops/filter/*` | Canonical laptop listing pages | `NotFound` |
| `/trending`, `/trending/smartphone(s)`, `/trending/laptop(s)`, `/trending/tv` | Current category-specific trending pages | `NotFound` |

Canonical detail pages no longer call `navigate(..., { replace: true })` to rewrite their URL. The detail component accepts only the brand/model route. API results must exactly match both route values; mismatches are rejected, stale selected-device state is cleared, and out-of-order responses cannot replace the active product. Retired frontend paths make no product detail request. The API slug fallback can run only after a canonical brand/model lookup fails, and its response is checked against both route values.

## Internal links and sitemap

- The header sends the TV and laptop Latest links to `/tvs/latest` and `/laptops/latest`.
- TV discovery links use `/tech/tvs` for the main listing, `/tvs/latest` for new releases, and `/tvs/features/:feature` for feature pages. The `/tvs` root stays available without navigation, points its canonical metadata to `/tech/tvs`, and is marked `noindex, follow`; the sitemap includes `/tech/tvs` and omits the duplicate `/tvs` root. The duplicate `/tvs/filter/new` prerender route was removed.
- Comparison suggestions accept only `/tech/compare/...-comparison` paths; old `/compare` and `-vs-` URL forms are rejected.
- The comparison API still returns records named `/compare/:slug`. Vite converts those API values to `/tech/compare/:slug` only while generating the canonical sitemap and prerendered pages; it does not make `/compare/*` browser routes valid. Comparison product cards and schema use canonical product paths.
- The laptop detail links emitted by the listing now reach the existing laptop detail component.
- The sitemap/prerender route filter rejects retired smartphone paths and no longer emits `/tvs/filter/new`.
- API endpoint compatibility mappings under `/api/*` are unchanged; they are not browser page routes.

## Search Console and deployment limits

The available prior Search Console inspection for `/smartphones/filter/under-10000` reported that the URL was crawled but not indexed, with no clicks or impressions in the inspected view. No per-path Search Console export or backlink report is available here for the other retired routes. The user explicitly requested removing the old URL compatibility logic.

The local Playwright preview uses Vite's SPA fallback and returns HTTP 200 while rendering the shared NotFound screen. The checked-in Amplify Gen 3 config now sets `spa_fallback` to `/index.html`, so deep links can load the React app on direct visits and refresh while the address bar stays on the requested path. The latest direct production HTTP check returned 404 for `/smartphones/discover/latest/launches`, `/smartphones/brands/infinix/gt-50-pro`, and `/tech/compare`; this matches the screenshot where client navigation displays a page but a refresh requests the path from the host and fails. The fallback change is local and will take effect after the next Amplify Gen 3 deployment. An earlier production browser check observed the old Vivo single-slug navigation and `/tvs` self-canonical metadata before the current frontend changes.

The apex domain serves HTTPS directly. `http://mobilesx.in/` returns 301 to `https://mobilesx.in/`, and the canonical host is non-WWW. Both `www.mobilesx.in` HTTP and HTTPS currently fail DNS resolution, so a WWW redirect cannot be verified or configured in this frontend. Under the configured SPA fallback, unknown extensionless routes return the app shell with HTTP 200 and React Router displays NotFound with `noindex`.

The build's indexability validator also checks API-provided news article bodies. The frontend removes `href` values on the retired TryHook host while preserving source link text. The focused sanitizer tests pass.

## Verification

- Playwright SEO route suite: 15 passed. Coverage verifies canonical metadata, representative internal links, sitemap/robots origins, generated route responses, route-specific JSON-LD URLs, Amplify Gen 3 SPA fallback, retired smartphone paths, and `/tvs` alias metadata.
- Vitest source suite: 10 files and 34 tests passed. The Playwright specs are separate and should be run with `npm run test:seo:e2e`.
- `npm run build` passed, generated 475 route HTML files, and passed both indexability and news-indexing validators. They checked 100 canonical comparison detail pages, 121 smartphone product routes, 48 TV product routes, 474 sitemap pages, and 61 news articles.
- The TryHook sanitization tests pass (4/4). The sitemap validator now distinguishes approved `/trending/tvs` from retired `/trending/tv`, and API comparison identifiers are normalized only for canonical prerender output.
- The current production browser still redirects the retired Vivo URL to `/smartphones/brands/vivo/t5-pro-5g`. An earlier captured request called `GET https://api.mobilesx.in/api/public/smartphones/by-brand-and-slug/vivo/t5-pro-5g` (404), then `GET https://api.mobilesx.in/api/public/smartphones/by-slug/vivo-t5-pro-5g` (200), returning `{"id":186,"name":"Vivo T5 Pro 5G","slug":"vivo-t5-pro-5g","brand":"Vivo","brand_id":4,"product_id":220}`. The reported Infinix result was not reproduced from that API response.
- Local Vite browser tests pass for the updated route behavior. No production deployment or commit was made. Production still needs the updated frontend deployed; a true HTTP 404 requires a hosting-level fallback/status change.
