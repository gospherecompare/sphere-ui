// src/App.jsx
import React from "react";
import Header from "./components/Home/Header";
import ScrollToTop from "./components/ScrollToTop";
import Footer from "./components/Home/Footer";
import Breadcrumbs from "./components/Breadcrumbs";
// BannerSlot disabled until completed.
import {
  Route,
  Routes,
  BrowserRouter as Router,
  useLocation,
} from "react-router-dom";
import MobileBottomNavigation from "./components/ui/MobileBottomNavigation";
import AiChat from "./components/AiChat";
import RouteExperience from "./components/ui/RouteExperience";
import AppPushOptInPrompt from "./components/ui/AppPushOptInPrompt";
import {
  parseSmartphoneDetailPath,
  parseSmartphoneListingPath,
} from "./utils/smartphoneListingRoutes";
import { parseLaptopListingPath } from "./utils/laptopListingRoutes";
import { isCanonicalComparePath } from "./utils/compareRoutes";

const RouteBreadcrumbs = () => {
  const { pathname } = useLocation();
  const isSmartphoneDetailRoute = Boolean(parseSmartphoneDetailPath(pathname));
  const isTvDetailRoute = /^\/tvs\/[^/]+\/?$/i.test(pathname);
  const isSmartphonesCatalogRoute = Boolean(
    parseSmartphoneListingPath(pathname),
  );
  const isNewsRoute = /^\/news(?:\/|$)/i.test(pathname);

  if (
    isSmartphoneDetailRoute ||
    isTvDetailRoute ||
    isSmartphonesCatalogRoute ||
    isNewsRoute
  ) {
    return null;
  }

  return <Breadcrumbs />;
};

const RoutePageFallback = () => (
  <main
    className="mx-auto min-h-[60vh] w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8"
    role="status"
    aria-label="Loading page"
  >
    <span className="sr-only">Loading page</span>
    <div className="animate-pulse space-y-5" aria-hidden="true">
      <div className="h-8 w-56 rounded-lg bg-slate-100" />
      <div className="h-5 max-w-2xl rounded-lg bg-slate-100" />
      <div className="grid grid-cols-1 gap-4 pt-3 md:grid-cols-3">
        <div className="h-52 rounded-2xl bg-slate-100 md:col-span-2" />
        <div className="h-52 rounded-2xl bg-slate-100" />
      </div>
    </div>
  </main>
);

const Home = React.lazy(() => import("./components/Home/Home"));
const Smartphones = React.lazy(
  () => import("./components/Product/Smartphones"),
);
const Laptops = React.lazy(() => import("./components/Product/Laptops"));
const LaptopDetailCard = React.lazy(
  () => import("./components/Device detail/Laptop"),
);
const UpcomingSmartphonesList = React.lazy(
  () => import("./components/Product/UpcomingSmartphonesList"),
);
const Networking = React.lazy(() => import("./components/Product/Networking"));
const TVs = React.lazy(() => import("./components/Product/TVs"));
const PhoneFinderPage = React.lazy(
  () => import("./components/Product/PhoneFinderPage"),
);
const SpeedTestPage = React.lazy(
  () => import("./components/SpeedTest/SpeedTestPage"),
);
const TrendingProductsHub = React.lazy(
  () => import("./components/Product/TrendingProductsHub"),
);
const PopularComparisonsPage = React.lazy(
  () => import("./components/PopularComparisonsPage"),
);
const DeviceComparison = React.lazy(() => import("./components/compare"));
const About = React.lazy(() => import("./components/Static/About"));
const Careers = React.lazy(() => import("./components/Static/Careers"));
const Contact = React.lazy(() => import("./components/Static/Contact"));
const NewsArticlesPage = React.lazy(
  () => import("./components/Static/NewsArticlesPage"),
);
const PrivacyPolicy = React.lazy(
  () => import("./components/Static/PrivacyPolicy.jsx"),
);
const Terms = React.lazy(() => import("./components/Static/Terms.jsx"));
const NotFound = React.lazy(() => import("./components/Static/NotFound"));
const MobileDetailCard = React.lazy(
  () => import("./components/Device detail/Smartphone"),
);
const SmartphonePriceHistory = React.lazy(
  () => import("./components/Device detail/SmartphonePriceHistory"),
);
const TVDetailCard = React.lazy(() => import("./components/Device detail/TV"));
const NetworkingDetailCard = React.lazy(
  () => import("./components/Device detail/Network"),
);

const ComparisonDetailRoute = () => {
  const { pathname } = useLocation();
  return isCanonicalComparePath(pathname) ? <DeviceComparison /> : <NotFound />;
};

const LaptopRoute = () => {
  const { pathname } = useLocation();
  const routePath = pathname.replace(/\/+$/g, "") || "/laptops";
  if (parseLaptopListingPath(routePath)) return <Laptops />;

  const detailMatch = routePath.match(/^\/laptops\/([^/]+)$/i);
  const detailSlug = detailMatch?.[1] || "";
  if (
    detailSlug &&
    !/^(?:brands|features|latest)$/i.test(detailSlug) &&
    !/^under-/i.test(detailSlug)
  ) {
    return <LaptopDetailCard />;
  }

  return <NotFound />;
};

function App() {
  return (
    <Router>
      <AppPushOptInPrompt>
        <RouteExperience />
        <div className="hooks-app-shell min-h-screen w-full overflow-x-hidden pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
          <Header />

          <ScrollToTop />
          <aside className="hidden xl:block absolute right-45 top-20 h-40 z-30 w-[170px]">
            {/* BannerSlot disabled (incomplete). */}
          </aside>
          <React.Suspense fallback={<RoutePageFallback />}>
            <RouteBreadcrumbs />
            <Routes>
              {/* Home */}
              <Route path="/" element={<Home />} />

              {/* Approved technology routes */}
              <Route path="/tech/phonefinder" element={<PhoneFinderPage />} />
              <Route path="/speed-test" element={<SpeedTestPage />} />

              {/* Approved smartphone listing routes */}
              <Route
                path="/smartphones/directory/all-models/list"
                element={<Smartphones />}
              />
              <Route
                path="/smartphones/discover/latest/launches"
                element={<Smartphones />}
              />
              <Route
                path="/tech/trending/smartphones"
                element={<Smartphones />}
              />
              <Route
                path="/smartphones/discover/upcoming/launches"
                element={<UpcomingSmartphonesList />}
              />
              <Route
                path="/smartphones/price-range/:priceSlug/phones"
                element={<Smartphones />}
              />
              <Route
                path="/smartphones/features/:featureCategory/:featureSlug"
                element={<Smartphones />}
              />
              <Route
                path="/smartphones/brands/:brandSlug/models"
                element={<Smartphones />}
              />
              <Route
                path="/smartphones/brands/:brandSlug/features/:featureCategory/:featureSlug"
                element={<Smartphones />}
              />
              <Route path="/laptops/*" element={<LaptopRoute />} />

              {/* Retired listing aliases stay on the shared NotFound route. */}
              <Route path="/smartphones/latest" element={<NotFound />} />
              <Route path="/smartphones/top" element={<NotFound />} />
              <Route path="/smartphones/upcoming" element={<NotFound />} />

              <Route path="/tech/tvs" element={<TVs />} />
              <Route path="/tvs" element={<TVs />} />
              <Route path="/tvs/latest" element={<TVs />} />
              <Route path="/tvs/filter" element={<NotFound />} />
              <Route path="/tvs/features/:featureSlug" element={<TVs />} />
              <Route path="/networking" element={<Networking />} />

              {/* Unified Trending Product Explorer */}
              <Route path="/trending/smartphones" element={<NotFound />} />
              <Route
                path="/trending/:category"
                element={<TrendingProductsHub />}
              />

              {/* Product Detail Pages - SEO-friendly slug-based routes */}
              <Route
                path="/smartphones/brands/:brandSlug/:modelSlug"
                element={<MobileDetailCard />}
              />
              <Route
                path="/smartphones/brands/:brandSlug/:modelSlug/price-history"
                element={<SmartphonePriceHistory />}
              />
              <Route path="/tvs/:slug" element={<TVDetailCard />} />
              <Route
                path="/networking/:slug"
                element={<NetworkingDetailCard />}
              />

              {/* Comparison */}
              <Route
                path="/tech/compare/:compareSlug"
                element={<ComparisonDetailRoute />}
              />
              <Route path="/tech/compare" element={<DeviceComparison />} />
              <Route
                path="/popular-comparisons"
                element={<PopularComparisonsPage />}
              />

              <Route path="/careers" element={<Careers />} />

              {/* Placeholder routes for footer links (can be implemented later) */}
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/news" element={<NewsArticlesPage />} />
              <Route path="/news/:slug" element={<NewsArticlesPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<Terms />} />

              {/* 404 Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </React.Suspense>

          {/* BannerSlot disabled (incomplete). */}
          <Footer />
          <MobileBottomNavigation />
          {/* BannerSlot disabled (incomplete). */}
        </div>
        <AiChat />
      </AppPushOptInPrompt>
    </Router>
  );
}

export default App;
