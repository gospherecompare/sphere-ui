import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaMobile } from "react-icons/fa";
import { buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { toCloudinaryResponsiveImage } from "../../utils/cloudinaryImage";
import { resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";
import MobilesXSpecScore from "./MobileXSpecScore";
import "../../styles/hideScrollbar.css";

const RECENT_STORAGE_KEY = "hooks_recent_smartphones_v1";
const MAX_RECENT_ITEMS = 12;
const RUPEE_SYMBOL = "\u20B9";

const formatPrice = (value) => {
  if (value == null || value === "") return "";
  const text = String(value).replace(/\u00e2\u201a\u00b9/g, "").trim();
  const numeric = Number(text.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(numeric)) return text;
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(numeric);
  return `${RUPEE_SYMBOL} ${formatted}`;
};

const ContinueBrowsingSmartphones = ({
  currentProduct = null,
  transparentBackground = false,
}) => {
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [resolvedSpecScores, setResolvedSpecScores] = useState({});
  const [products, setProducts] = useState({ trending: [], mostSearched: [] });
  const [status, setStatus] = useState({
    trending: "idle",
    mostSearched: "idle",
  });
  const [retryCount, setRetryCount] = useState(0);
  const requestedRef = useRef({ trending: false, mostSearched: false });
  const requestedScoreIdsRef = useRef(new Set());
  const recordedProductRef = useRef("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      const parsed = JSON.parse(raw || "[]");
      const list = Array.isArray(parsed) ? parsed : [];

      if (currentProduct?.id) {
        const entryKey = String(currentProduct.id);
        if (recordedProductRef.current !== entryKey) {
          recordedProductRef.current = entryKey;
          const entry = { ...currentProduct, visitedAt: Date.now() };
          const next = [
            entry,
            ...list.filter((item) => String(item?.id) !== entryKey),
          ].slice(0, MAX_RECENT_ITEMS);
          window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
          setRecentlyViewed(
            next.filter((item) => String(item?.id) !== entryKey).slice(0, 6),
          );
          return;
        }
      }

      setRecentlyViewed(
        list
          .filter(
            (item) => String(item?.id) !== String(currentProduct?.id ?? ""),
          )
          .slice(0, 6),
      );
    } catch {
      setRecentlyViewed([]);
    }
  }, [currentProduct]);

  useEffect(() => {
    const scoreCandidates = [
      ...recentlyViewed.slice(0, 6),
      ...products.trending.slice(0, 6),
      ...products.mostSearched.slice(0, 6),
    ];
    const missingScores = scoreCandidates
      .filter(
        (item) =>
          resolveSmartphoneBadgeScore(item) == null &&
          item?.allow_spec_score !== false &&
          item?.allowSpecScore !== false,
      );

    missingScores.forEach((item) => {
      const productId = item?.product_id ?? item?.productId ?? item?.id;
      const scoreKey = String(productId || "");
      if (!scoreKey || requestedScoreIdsRef.current.has(scoreKey)) return;

      requestedScoreIdsRef.current.add(scoreKey);
      fetchPublicJson(
        buildApiUrl(`/public/product/${encodeURIComponent(scoreKey)}`),
        { cacheTtlMs: 60_000 },
      )
        .then((payload) => {
          if (!payload || typeof payload !== "object") return;
          const scoreSources = [
            payload,
            payload.smartphone,
            payload.product?.smartphone,
            payload.product,
            payload.device,
            payload.data?.smartphone,
            payload.data?.product,
            payload.data,
          ].filter((source) => source && typeof source === "object");
          if (
            scoreSources.some(
              (source) =>
                source.allow_spec_score === false ||
                source.allowSpecScore === false,
            )
          ) {
            return;
          }
          const score = scoreSources
            .map(resolveSmartphoneBadgeScore)
            .find((candidate) => candidate != null);
          if (score == null) return;
          setResolvedSpecScores((current) => ({ ...current, [scoreKey]: score }));
          setProducts((current) => ({
            trending: current.trending.map((entry) =>
              String(entry?.product_id ?? entry?.productId ?? entry?.id ?? "") ===
              scoreKey
                ? { ...entry, spec_score: score }
                : entry,
            ),
            mostSearched: current.mostSearched.map((entry) =>
              String(entry?.product_id ?? entry?.productId ?? entry?.id ?? "") ===
              scoreKey
                ? { ...entry, spec_score: score }
                : entry,
            ),
          }));
          setRecentlyViewed((current) => {
            let changed = false;
            const next = current.map((entry) => {
              if (
                String(
                  entry?.product_id ?? entry?.productId ?? entry?.id ?? "",
                ) === scoreKey
              ) {
                changed = true;
                return { ...entry, spec_score: score };
              }
              return entry;
            });
            if (!changed) return current;
            try {
              const stored = JSON.parse(
                window.localStorage.getItem(RECENT_STORAGE_KEY) || "[]",
              );
              const storedEntries = Array.isArray(stored) ? stored : [];
              const updatedStoredEntries = storedEntries.map((entry) =>
                String(
                  entry?.product_id ?? entry?.productId ?? entry?.id ?? "",
                ) === scoreKey
                  ? { ...entry, spec_score: score }
                  : entry,
              );
              window.localStorage.setItem(
                RECENT_STORAGE_KEY,
                JSON.stringify(updatedStoredEntries),
              );
            } catch {
              // Keep the current-page score even if local storage is unavailable.
            }
            return next;
          });
        })
        .catch(() => {});
    });
  }, [recentlyViewed, products]);

  useEffect(() => {
    ["trending", "mostSearched"].forEach((dataKey) => {
      if (requestedRef.current[dataKey]) return;

      requestedRef.current[dataKey] = true;
      setStatus((current) => ({ ...current, [dataKey]: "loading" }));
      const endpoint =
        dataKey === "trending"
          ? "/public/india/smartphones/discover/trending/weekly/views?limit=12"
          : "/public/most-searched/smartphones?limit=12&days=30";

      fetch(buildApiUrl(endpoint))
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(
              `Could not load ${dataKey} smartphones (${response.status})`,
            );
          }
          return response.json();
        })
        .then((payload) => {
          const rows =
            payload?.smartphones ||
            payload?.trending ||
            payload?.devices ||
            payload?.data ||
            [];
          setProducts((current) => ({
            ...current,
            [dataKey]: Array.isArray(rows) ? rows : [],
          }));
          setStatus((current) => ({ ...current, [dataKey]: "loaded" }));
        })
        .catch((error) => {
          console.error(`Continue browsing ${dataKey} load failed:`, error);
          requestedRef.current[dataKey] = false;
          setStatus((current) => ({ ...current, [dataKey]: "error" }));
        });
    });
  }, [retryCount]);

  const renderProductRow = (items, emptyText, showRank = false) =>
    items.length ? (
      <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 pr-4">
        {items.map((item, index) => {
          const itemName = item?.name || item?.product_name || "Smartphone";
          const href = createSmartphoneDetailPath(
            item?.model ||
              item?.product_name ||
              item?.productName ||
              itemName,
          );
          const image = item?.image || item?.image_url || item?.images?.[0];
          const itemPrice = item?.price || item?.starting_price;
          const scoreKey = String(
            item?.product_id ?? item?.productId ?? item?.id ?? "",
          );
          const specScore =
            item?.allow_spec_score === false || item?.allowSpecScore === false
              ? null
              : resolveSmartphoneBadgeScore(item) ?? resolvedSpecScores[scoreKey];

          return (
            <Link
              key={String(item?.id || item?.product_id || itemName)}
              to={href}
              className="grid h-[132px] w-[230px] shrink-0 snap-start grid-cols-[72px_minmax(0,1fr)] items-center gap-2.5 rounded-none border border-slate-200 bg-white p-3.5 !shadow-none transition-colors hover:border-blue-200 hover:!shadow-none"
            >
              <div className="flex h-[104px] w-[72px] items-center justify-center overflow-hidden bg-white p-1">
                {image ? (
                  <img
                    src={toCloudinaryResponsiveImage(image, 160)}
                    alt={itemName}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <FaMobile className="text-xl text-slate-300" />
                )}
              </div>
              <div className="min-w-0">
                {showRank ? (
                  <p className="mb-1 text-[9px] font-extrabold leading-none tracking-[0.16em] text-blue-600">
                    #{index + 1}
                  </p>
                ) : null}
                <p className="truncate text-sm font-bold text-slate-900">
                  {itemName}
                </p>
                {itemPrice ? (
                  <p className="mt-1.5 text-sm font-bold text-slate-900">
                    {formatPrice(itemPrice)}
                  </p>
                ) : null}
                {specScore != null ? (
                  <MobilesXSpecScore
                    score={specScore}
                    dense
                    showLabel={false}
                    className="mt-2 !max-w-full"
                  />
                ) : null}
              </div>
            </Link>
          );
        })}
      </div>
    ) : (
      <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>
    );

  const renderRemoteContent = (dataKey, emptyText) => {
    if (status[dataKey] === "loading" || status[dataKey] === "idle") {
      return (
        <p className="py-8 text-center text-sm text-slate-500">
          Loading smartphones...
        </p>
      );
    }
    if (status[dataKey] === "error") {
      return (
        <div className="py-6 text-center">
          <p className="text-sm text-slate-600">This list could not be loaded.</p>
          <button
            type="button"
            onClick={() => {
              requestedRef.current[dataKey] = false;
              setStatus((current) => ({ ...current, [dataKey]: "idle" }));
              setRetryCount((count) => count + 1);
            }}
            className="mt-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Try again
          </button>
        </div>
      );
    }
    return renderProductRow(products[dataKey], emptyText, true);
  };

  return (
    <section
      className={`w-full ${transparentBackground ? "bg-transparent" : "bg-white"}`}
    >
      <div className="mx-auto w-full max-w-[1440px] px-3 pb-10 pt-6 sm:px-6 sm:pb-12 lg:px-8">
        <div className="mx-auto w-full max-w-5xl bg-transparent">
          <section aria-labelledby="recently-viewed-smartphones-title">
            <div className="flex items-end justify-between gap-4">
              <div className="grid grid-cols-[14px_minmax(0,1fr)] gap-x-2">
                <span className="mt-1 inline-flex h-5 shrink-0 items-center gap-1" aria-hidden="true">
                  <span className="h-3 w-1 rounded-full bg-slate-950" />
                  <span className="h-5 w-1.5 rounded-full bg-blue-600" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="recently-viewed-smartphones-title"
                    className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
                  >
                    Recently viewed <span className="text-blue-600">smartphones</span>
                  </h2>
                  <p className="mt-2 hidden text-xs text-slate-500 sm:block">
                    Pick up where you left off.
                  </p>
                </div>
              </div>
              <Link
                to="/smartphones/directory/all-models/list"
                className="hidden items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
              >
                View all
                <FaArrowRight className="text-xs" />
              </Link>
            </div>
            {renderProductRow(
              recentlyViewed,
              "Your recently viewed phones will appear here.",
            )}
          </section>

          <section
            aria-labelledby="trending-smartphones-title"
            className="mt-7 border-t border-slate-100 pt-6"
          >
            <div className="flex items-end justify-between gap-4">
              <div className="grid grid-cols-[14px_minmax(0,1fr)] gap-x-2">
                <span className="mt-1 inline-flex h-5 shrink-0 items-center gap-1" aria-hidden="true">
                  <span className="h-3 w-1 rounded-full bg-slate-950" />
                  <span className="h-5 w-1.5 rounded-full bg-blue-600" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="trending-smartphones-title"
                    className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
                  >
                    Trending <span className="text-blue-600">smartphones</span>
                  </h2>
                  <p className="mt-2 hidden text-xs text-slate-500 sm:block">
                    Smartphones getting the most product views over the last 7 days.
                  </p>
                </div>
              </div>
              <Link
                to="/tech/trending/smartphones"
                className="hidden items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
              >
                View all
                <FaArrowRight className="text-xs" />
              </Link>
            </div>
            {renderRemoteContent(
              "trending",
              "There are no trending phones to show yet.",
            )}
          </section>

          <section
            aria-labelledby="most-searched-smartphones-title"
            className="mt-7 border-t border-slate-100 pt-6"
          >
            <div className="flex items-end justify-between gap-4">
              <div className="grid grid-cols-[14px_minmax(0,1fr)] gap-x-2">
                <span className="mt-1 inline-flex h-5 shrink-0 items-center gap-1" aria-hidden="true">
                  <span className="h-3 w-1 rounded-full bg-slate-950" />
                  <span className="h-5 w-1.5 rounded-full bg-blue-600" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="most-searched-smartphones-title"
                    className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
                  >
                    Most searched <span className="text-blue-600">smartphones</span>
                  </h2>
                  <p className="mt-2 hidden text-xs text-slate-500 sm:block">
                    Smartphones receiving the most product-search interest over the last 30 days.
                  </p>
                </div>
              </div>
              <Link
                to="/smartphones/directory/all-models/list?sort=most-searched"
                className="hidden items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex"
              >
                View all
                <FaArrowRight className="text-xs" />
              </Link>
            </div>
            {renderRemoteContent(
              "mostSearched",
              "No smartphone search activity is available yet.",
            )}
          </section>
        </div>
      </div>
    </section>
  );
};

export default ContinueBrowsingSmartphones;
