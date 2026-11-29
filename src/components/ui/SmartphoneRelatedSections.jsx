import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { FaMobileAlt } from "react-icons/fa";
import useDevice from "../../hooks/useDevice";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { toCloudinaryResponsiveImage } from "../../utils/cloudinaryImage";
import { resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";
import MobilesXSpecScore from "./MobileXSpecScore";

const PRICE_SEGMENTS = [
  { max: 10_000, label: "Under \u20B910,000" },
  { max: 20_000, label: "\u20B910,000\u2013\u20B920,000" },
  { max: 30_000, label: "\u20B920,000\u2013\u20B930,000" },
  { max: 40_000, label: "\u20B930,000\u2013\u20B940,000" },
  { max: 60_000, label: "\u20B940,000\u2013\u20B960,000" },
  { max: 100_000, label: "\u20B960,000\u2013\u20B91,00,000" },
  { max: Infinity, label: "Above \u20B91,00,000" },
];

const toPriceNumber = (value) => {
  if (value == null || value === "") return null;
  const normalized =
    typeof value === "string" ? value.replace(/[^\d.]/g, "") : value;
  const price = Number(normalized);
  return Number.isFinite(price) && price > 0 ? price : null;
};

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getPrice = (device) => {
  const prices = [
    device?.base_price,
    device?.basePrice,
    device?.numericPrice,
    device?.starting_price,
    device?.startingPrice,
    device?.price,
  ]
    .map(toPriceNumber)
    .filter(Boolean);

  for (const variant of toArray(device?.variants ?? device?.variants_json)) {
    [
      variant?.base_price,
      variant?.basePrice,
      variant?.numericPrice,
      variant?.price,
    ]
      .map(toPriceNumber)
      .filter(Boolean)
      .forEach((price) => prices.push(price));
    toArray(variant?.store_prices ?? variant?.storePrices).forEach((store) => {
      const price = toPriceNumber(store?.price);
      if (price) prices.push(price);
    });
  }

  return prices.length ? Math.min(...prices) : null;
};

const normalizeBrand = (brand) =>
  String(brand || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();

const getSegmentIndex = (price) => {
  if (!(price > 0)) return -1;
  return PRICE_SEGMENTS.findIndex((segment) => price <= segment.max);
};

const formatPrice = (price) =>
  `\u20B9 ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(price)}`;

const normalizeDevice = (device) => {
  if (!device || typeof device !== "object") return null;
  const id = device.product_id ?? device.productId ?? device.id ?? device._id;
  const name = String(
    device.name ||
      device.product_name ||
      device.productName ||
      device.model ||
      "",
  ).trim();
  const price = getPrice(device);
  const brand = String(
    device.brand_name || device.brand || device.manufacturer || "",
  ).trim();
  if (!name || !price) return null;

  return {
    id: id == null ? name.toLowerCase() : String(id),
    name,
    brand,
    price,
    image:
      device.image_url ||
      device.image ||
      device.images?.[0] ||
      device.photos?.[0] ||
      device.images_urls?.[0] ||
      "",
    allowSpecScore:
      device.allow_spec_score !== false && device.allowSpecScore !== false,
    specScore:
      device.allow_spec_score === false || device.allowSpecScore === false
        ? null
        : resolveSmartphoneBadgeScore(device),
  };
};

const RelatedPhoneCard = ({ phone }) => (
  <Link
    to={createSmartphoneDetailPath(phone.name)}
    aria-label={`View ${phone.name} price and specifications`}
    className="grid w-[230px] shrink-0 snap-start grid-cols-[72px_minmax(0,1fr)] items-center gap-2.5 rounded-xl border-2 border-slate-200 bg-white p-3 !shadow-none transition-colors hover:border-blue-200 hover:!shadow-none"
  >
    <div className="flex h-[104px] w-[72px] items-center justify-center overflow-hidden bg-white p-1">
      {phone.image ? (
        <img
          src={toCloudinaryResponsiveImage(phone.image, 160)}
          alt={phone.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      ) : (
        <FaMobileAlt className="text-xl text-slate-300" aria-hidden="true" />
      )}
    </div>
    <div className="min-w-0">
      <p className="truncate text-sm font-bold text-slate-900">{phone.name}</p>
      <p className="mt-1.5 text-sm font-bold text-slate-900">
        {formatPrice(phone.price)}
      </p>
      {phone.allowSpecScore && phone.specScore != null ? (
        <MobilesXSpecScore
          score={phone.specScore}
          dense
          showLabel={false}
          className="mt-2 !max-w-full"
        />
      ) : null}
    </div>
  </Link>
);

const SmartphoneRelatedSections = ({
  currentDevice = null,
  currentPrice = null,
  productId = null,
}) => {
  const { smartphone, smartphoneAll, loading } = useDevice({
    resources: ["smartphones"],
    smartphoneLimit: 100,
  });
  const catalog = smartphoneAll?.length ? smartphoneAll : smartphone;

  const { sameBrandPhones, sameSegmentPhones, segmentLabel } = useMemo(() => {
    const currentId = String(
      productId ?? currentDevice?.product_id ?? currentDevice?.id ?? "",
    );
    const currentName = String(
      currentDevice?.name || currentDevice?.model || "",
    )
      .trim()
      .toLowerCase();
    const currentBrandKey = normalizeBrand(
      currentDevice?.brand || currentDevice?.brand_name,
    );
    const price = toPriceNumber(currentPrice) || getPrice(currentDevice);
    const currentScore =
      currentDevice?.allow_spec_score === false ||
      currentDevice?.allowSpecScore === false
        ? null
        : resolveSmartphoneBadgeScore(currentDevice);
    const segmentIndex = getSegmentIndex(price);
    const candidates = Array.isArray(catalog) ? catalog : [];
    const seen = new Set();
    const sameBrand = [];
    const sameSegment = [];

    candidates.forEach((candidate) => {
      const phone = normalizeDevice(candidate);
      if (!phone || phone.id === currentId) return;
      if (phone.name.trim().toLowerCase() === currentName) return;
      if (seen.has(phone.id)) return;
      seen.add(phone.id);

      const candidateBrandKey = normalizeBrand(phone.brand);
      const candidateSegment = getSegmentIndex(phone.price);
      const isSameBrand = Boolean(
        currentBrandKey && candidateBrandKey === currentBrandKey,
      );
      if (isSameBrand) {
        sameBrand.push({
          ...phone,
          sameSegment: candidateSegment === segmentIndex,
        });
      } else if (segmentIndex >= 0 && candidateSegment === segmentIndex) {
        sameSegment.push(phone);
      }
    });

    const byRelevance = (left, right) => {
      const leftDifference = price ? Math.abs(left.price - price) / price : 1;
      const rightDifference = price ? Math.abs(right.price - price) / price : 1;
      const leftScoreDifference =
        currentScore == null || left.specScore == null
          ? 0
          : Math.abs(left.specScore - currentScore) / 100;
      const rightScoreDifference =
        currentScore == null || right.specScore == null
          ? 0
          : Math.abs(right.specScore - currentScore) / 100;
      const leftRelevance = leftDifference + leftScoreDifference * 0.25;
      const rightRelevance = rightDifference + rightScoreDifference * 0.25;
      return leftRelevance - rightRelevance;
    };

    sameBrand.sort((left, right) => {
      if (left.sameSegment !== right.sameSegment) {
        return left.sameSegment ? -1 : 1;
      }
      return byRelevance(left, right);
    });
    sameSegment.sort(byRelevance);

    return {
      sameBrandPhones: sameBrand.slice(0, 6),
      sameSegmentPhones: sameSegment.slice(0, 6),
      segmentLabel: segmentIndex >= 0 ? PRICE_SEGMENTS[segmentIndex].label : "",
    };
  }, [catalog, currentDevice, currentPrice, productId]);

  if (!sameBrandPhones.length && !sameSegmentPhones.length) {
    if (loading && !catalog?.length) {
      return (
        <section
          className="w-full py-3 text-sm text-slate-500"
          aria-live="polite"
        >
          Finding smartphones in the same brand and price range\u2026
        </section>
      );
    }
    return null;
  }

  const sections = [
    {
      key: "same-brand",
      title: `More from ${currentDevice?.brand || currentDevice?.brand_name || "this brand"}`,
      description:
        "Same-brand phones, ranked by price and specification similarity.",
      items: sameBrandPhones,
    },
    {
      key: "same-segment",
      title: segmentLabel
        ? `More phones in ${segmentLabel}`
        : "More phones in this price range",
      description:
        "Other brands in the same budget segment, ordered by closest price and spec score.",
      items: sameSegmentPhones,
    },
  ];

  return (
    <div className="space-y-7 py-2 sm:py-3">
      {sections
        .filter((section) => section.items.length > 0)
        .map((section) => (
          <section key={section.key} className="min-w-0">
            <div className="mb-3">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                {section.title}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {section.description}
              </p>
            </div>
            <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 pr-4">
              {section.items.map((phone) => (
                <RelatedPhoneCard key={phone.id} phone={phone} />
              ))}
            </div>
          </section>
        ))}
    </div>
  );
};

export default SmartphoneRelatedSections;
