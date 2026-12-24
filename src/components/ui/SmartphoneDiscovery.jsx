import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaChevronRight, FaMobileAlt } from "react-icons/fa";
import { buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import {
  resolvePhoneCards,
  selectPhoneBrands,
  selectRelatedPhones,
} from "../../utils/smartphoneDiscovery";
import NewsPhoneBrowse from "../News/NewsPhoneBrowse";
import MobilesXSpecScore from "./MobileXSpecScore";

const priceFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

function PhoneCard({ phone, related }) {
  const price = Number(String(phone.price ?? "").replace(/[^\d.]/g, ""));
  return (
    <Link
      to={createSmartphoneDetailPath(phone.name)}
      aria-label={`View ${phone.name} price and specifications`}
      className={`group grid shrink-0 snap-start items-center gap-3 border bg-white p-3 transition-colors hover:border-blue-300 ${
        related
          ? "w-[250px] grid-cols-[76px_minmax(0,1fr)] rounded-2xl border-slate-100 shadow-xs"
          : "w-[230px] grid-cols-[72px_minmax(0,1fr)] rounded-md border-slate-200"
      }`}
    >
      <div className={`grid h-[104px] place-items-center p-1.5 ${related ? "rounded-xl bg-slate-50" : ""}`}>
        {phone.image ? (
          <img
            src={phone.image}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-[92px] w-full object-contain transition-transform group-hover:scale-105"
          />
        ) : (
          <FaMobileAlt aria-hidden="true" className="text-2xl text-slate-300" />
        )}
      </div>
      <div className="min-w-0">
        {related && (
          <p className="mb-1 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {phone.brand}
          </p>
        )}
        <p className="line-clamp-2 text-[13px] font-bold leading-5 text-slate-900 group-hover:text-blue-700">
          {phone.name}
        </p>
        {price > 0 && (
          <p className="mt-1.5 truncate text-sm font-bold text-slate-950">₹ {priceFormat.format(price)}</p>
        )}
        <div className="mt-2 flex items-center justify-between gap-1">
          {phone.score != null ? (
            <MobilesXSpecScore score={phone.score} dense />
          ) : (
            <span className="text-[10px] font-medium text-slate-500">View specifications</span>
          )}
          {related && <FaChevronRight aria-hidden="true" className="text-[10px] text-slate-300 group-hover:text-blue-600" />}
        </div>
      </div>
    </Link>
  );
}

function PhoneRow({ items, related = false }) {
  return (
    <div className="mx-phone-row mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
      {items.map((phone) => (
        <PhoneCard key={phone.id} phone={phone} related={related} />
      ))}
    </div>
  );
}

function RelatedRow({ title, description, items }) {
  if (!items.length) return null;
  return (
    <section>
      <div className="flex items-end justify-between gap-4 border-b border-slate-100 pb-3">
        <div className="min-w-0 border-l-[3px] border-blue-600 pl-3">
          <h2 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">{description}</p>
        </div>
        <span className="shrink-0 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 sm:text-[11px]">
          {String(items.length).padStart(2, "0")} {items.length === 1 ? "phone" : "phones"}
        </span>
      </div>
      <PhoneRow items={items} related />
    </section>
  );
}

export function RelatedSmartphones({ phones, device, price }) {
  const { brand, segment, sameBrand, samePrice } = useMemo(
    () => selectRelatedPhones(phones, device, price),
    [phones, device, price],
  );
  if (!sameBrand.length && !samePrice.length) return null;

  return (
    <div id="related-smartphones" className="mx-auto w-full max-w-5xl space-y-7 py-4 sm:space-y-8 sm:py-7">
      <RelatedRow
        title={`More from ${brand}`}
        description="Same-brand phones, ranked by price and specification similarity."
        items={sameBrand}
      />
      <RelatedRow
        title={`More phones in ${segment}`}
        description="Other brands in the same budget segment, ordered by closest price and spec score."
        items={samePrice}
      />
    </div>
  );
}

function BrowsingSection({ title, subtitle, to, children }) {
  return (
    <section className="border-t border-slate-100 pt-6 first:border-0 first:pt-0">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
            {title} <span className="text-blue-600">smartphones</span>
          </h2>
          <p className="mt-2 hidden text-xs text-slate-500 sm:block">{subtitle}</p>
        </div>
        <Link to={to} className="hidden items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 sm:inline-flex">
          {to === "/smartphones" ? "Browse all phones" : "View all"}
          <FaArrowRight aria-hidden="true" className="text-xs" />
        </Link>
      </div>
      {children}
    </section>
  );
}

function RankedPhones({ phones, endpoint, emptyText, ...section }) {
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicJson(buildApiUrl(endpoint), { signal: controller.signal })
      .then((payload) => {
        const rows = payload?.smartphones ?? payload?.trending ?? payload?.data;
        if (!controller.signal.aborted) setItems(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [endpoint, attempt]);

  const cards = useMemo(() => resolvePhoneCards(items || [], phones), [items, phones]);
  return (
    <BrowsingSection {...section}>
      {cards.length ? (
        <PhoneRow items={cards} />
      ) : (
        <div role="status" className="py-8 text-center text-sm text-slate-500">
          {failed ? (
            <button
              type="button"
              className="font-semibold text-blue-600"
              onClick={() => {
                setFailed(false);
                setAttempt((value) => value + 1);
              }}
            >
              Couldn’t load phones. Try again
            </button>
          ) : items ? emptyText : "Loading smartphones…"}
        </div>
      )}
    </BrowsingSection>
  );
}

export function SmartphoneBrowsing({ phones, brands, recentlyViewed }) {
  const recent = useMemo(() => resolvePhoneCards(recentlyViewed, phones), [recentlyViewed, phones]);
  const popularBrands = useMemo(() => selectPhoneBrands(phones, brands), [phones, brands]);

  return (
    <>
      <NewsPhoneBrowse brands={popularBrands} className="mx-phone-browse" />
      <div className="mx-auto w-full max-w-[1440px] px-3 pb-10 pt-6 sm:px-6 sm:pb-12 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-7">
          <BrowsingSection title="Recently viewed" subtitle="Pick up where you left off." to="/smartphones">
            {recent.length ? (
              <PhoneRow items={recent} />
            ) : (
              <p className="py-8 text-center text-sm text-slate-500">Your recently viewed phones will appear here.</p>
            )}
          </BrowsingSection>
          <RankedPhones
            title="Trending"
            subtitle="Smartphones with the most product views in the last 7 days."
            to="/trending/smartphones"
            phones={phones}
            endpoint="/public/trending/smartphones/views?limit=12"
            emptyText="There are no trending phones to show yet."
          />
          <RankedPhones
            title="Most searched"
            subtitle="Smartphones with the most searches in the last 30 days."
            to="/smartphones"
            phones={phones}
            endpoint="/public/most-searched/smartphones?limit=12&days=30"
            emptyText="No smartphone search activity is available yet."
          />
        </div>
      </div>
    </>
  );
}
