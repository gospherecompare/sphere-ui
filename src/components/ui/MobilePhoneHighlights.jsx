import React, { useEffect, useId, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FiArrowRight, FiBattery, FiCamera, FiChevronRight, FiColumns, FiCpu, FiBarChart, FiSmartphone, FiTarget, FiZap } from "react-icons/fi";
import { CATALOG_API_BASE_URL, buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { TRENDING_PHONES_ENDPOINT } from "../../utils/smartphoneDiscovery";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import { phoneHighlights } from "../../utils/phoneHighlights";
import {
  buildPublicSmartphoneFeaturePath,
  SMARTPHONE_CANONICAL_LISTING_PATHS as paths,
} from "../../utils/smartphoneListingRoutes";
import { formatPrice, productRowsFromPayload } from "../Home/homeData";
import PhoneCarousel from "./PhoneCarousel";
import ProductImage from "./ProductImage";
import SmartphoneScore from "./SmartphoneScore";

const labels = { latest: "Latest", trending: "Trending", upcoming: "Upcoming" };
const features = [
  ["5g", "5G phones", FiBarChart],
  ["high-ram", "12 GB+ RAM", FiCpu],
  ["high-camera", "50 MP+ rear camera", FiCamera],
  ["long-battery", "6,000 mAh+ battery", FiBattery],
  ["gaming", "Gaming phones", FiTarget],
  ["amoled", "AMOLED display", FiSmartphone],
  ["fast-charging", "65W+ charging", FiZap],
].map(([slug, title, Icon]) => ({ path: buildPublicSmartphoneFeaturePath(slug), title, Icon }));

const normalizeText = (value) => String(value || "").trim();
const catalogOrigin = CATALOG_API_BASE_URL.replace(/\/api$/i, "");

const normalizeAssetUrl = (value) => {
  const raw = normalizeText(value);
  if (!raw) return "";
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return `${catalogOrigin}${raw}`;
  if (/^(uploads|assets|images)\//i.test(raw)) {
    return `${catalogOrigin}/${raw.replace(/^\/+/, "")}`;
  }
  return raw;
};

const resolveImageValue = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    return (
      value.url ||
      value.src ||
      value.path ||
      value.image_url ||
      value.imageUrl ||
      ""
    );
  }
  return "";
};

const getPhoneImageSafe = (phone) => {
  const variantImages = (Array.isArray(phone?.variants) ? phone.variants : [])
    .flatMap((variant) => [
      ...(Array.isArray(variant?.images) ? variant.images : []),
      variant?.image,
      variant?.image_url,
      variant?.imageUrl,
    ])
    .filter(Boolean);

  const candidates = [
    ...(Array.isArray(phone?.images) ? phone.images : []),
    ...(Array.isArray(phone?.image_urls) ? phone.image_urls : []),
    ...(Array.isArray(phone?.imageUrls) ? phone.imageUrls : []),
    ...variantImages,
    phone?.image,
    phone?.image_url,
    phone?.imageUrl,
    phone?.product_image,
    phone?.productImage,
    phone?.thumbnail,
    phone?.brand_logo_url,
    phone?.brand_logo,
  ];

  for (const candidate of candidates) {
    const resolved = normalizeAssetUrl(resolveImageValue(candidate));
    if (resolved) return resolved;
  }
  return "";
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

function HighlightCard({ item, index, mode }) {
  const date = item.date && new Date(item.date);
  return (
    <Link to={item.id} className="mx-phone-highlights__card">
      <span className="mx-phone-art mx-phone-highlights__photo">
        <ProductImage item={{ image: getPhoneImageSafe(item.phone) }} size={300} />
        {mode === "trending"
          ? <span className="mx-phone-highlights__rank">#{index + 1}</span>
          : <SmartphoneScore device={item.phone} />}
      </span>
      <h3>{item.name}</h3>
      {item.expected ? (
        <span className="mx-phone-highlights__detail">{item.price ? "Expected price" : "Upcoming"}</span>
      ) : date && Number.isFinite(date.getTime()) ? (
        <time className="mx-phone-highlights__detail" dateTime={item.date}>Launched {dateFormat.format(date)}</time>
      ) : null}
      <strong>{formatPrice(item.price)}</strong>
      <span className="mx-phone-highlights__specs">View specs <FiArrowRight aria-hidden="true" /></span>
    </Link>
  );
}

const feeds = {
  highlights: "/public/smartphones/highlights",
  catalog: "/smartphones",
  ranked: TRENDING_PHONES_ENDPOINT,
};

export default function MobilePhoneHighlights({ devices = [], className = "", context = "default", initialHighlights }) {
  const heading = useId();
  const { pathname } = useLocation();
  const isFinder = pathname === PHONE_FINDER_PATH;
  const [data, setData] = useState({});
  const [selection, setSelection] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    for (const [key, endpoint] of Object.entries(feeds)) {
      fetchPublicJson(buildApiUrl(endpoint, CATALOG_API_BASE_URL), { signal: controller.signal })
        .then(payload => {
          if (controller.signal.aborted) return;
          const value = key === "highlights" ? payload : productRowsFromPayload(payload);
          if (key === "highlights" ? value?.highlights?.length : value.length) {
            setData(previous => ({ ...previous, [key]: value }));
          }
        })
        .catch(() => {
          // Each collection can render independently from the available feeds.
        });
    }
    return () => controller.abort();
  }, []);

  const groups = useMemo(() => phoneHighlights({
    devices, context, highlights: initialHighlights, ...data,
  }), [devices, context, initialHighlights, data]);
  const available = Object.keys(labels).filter(key => groups[key].length);
  const preferred = isFinder ? "latest" : context === "default" ? "trending" : context;
  const active = selection?.path === pathname && available.includes(selection.key)
    ? selection.key
    : available.includes(preferred) ? preferred : available[0];
  if (!active) return null;

  const allPhones = paths[active] === pathname;
  return (
    <section className={`mx-phone-highlights mx-auto w-full max-w-7xl ${className}`} aria-labelledby={heading}>
      <header className="mx-phone-highlights__heading">
        <h2 id={heading}>{isFinder ? "Mobile Phone Highlights in India" : "Phone highlights"}</h2>
        <Link to="/compare"><FiColumns aria-hidden="true" /> Compare phones</Link>
      </header>
      <div className="mx-phone-highlights__body">
        <div className="mx-phone-highlights__products">
          <div className="mx-phone-highlights__controls">
            <div role="group" aria-label="Phone collections">
              {available.map(key => (
                <button type="button" key={key} aria-pressed={key === active}
                  aria-controls={heading + "-" + key}
                  onClick={() => setSelection({ key, path: pathname })}>
                  {labels[key]}
                </button>
              ))}
            </div>
            <Link to={allPhones ? paths.all : paths[active]}
              aria-label={allPhones ? "Browse all smartphones" : "View all " + labels[active].toLowerCase() + " phones"}>
              {allPhones ? "All phones" : "View all"} <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {available.map(key => (
            <div key={key} id={heading + "-" + key} hidden={key !== active}>
              <h3 id={heading + "-" + key + "-title"} className="sr-only">{labels[key]} phones</h3>
              <PhoneCarousel items={groups[key]} headingId={heading + "-" + key + "-title"} className="mx-phone-highlights__track">
                {groups[key].map((item, index) => (
                  <HighlightCard key={item.id} item={item} index={index} mode={key} />
                ))}
              </PhoneCarousel>
            </div>
          ))}
        </div>
        <nav className="mx-phone-highlights__features" aria-label="Shop by feature">
          <div className="mx-phone-highlights__feature-head">
            <h3>Shop by feature</h3>
            <Link to={isFinder ? paths.all : PHONE_FINDER_PATH}>
              {isFinder ? "All phones" : "Phone Finder"} <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {features.filter(feature => feature.path !== pathname).slice(0, 6).map(({ path, title, Icon }) => (
            <Link key={path} to={path}>
              {React.createElement(Icon, { "aria-hidden": true })}
              {title}
              <FiChevronRight aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
