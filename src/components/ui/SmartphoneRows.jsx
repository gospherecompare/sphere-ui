import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaChevronRight, FaMobileAlt } from "react-icons/fa";
import { buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import {
  resolvePhoneCards,
  TRENDING_PHONES_ENDPOINT,
  MOST_SEARCHED_PHONES_ENDPOINT,
} from "../../utils/smartphoneDiscovery";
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

export function PhoneRow({ items, related = false }) {
  return (
    <div className="mx-phone-row mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
      {items.map((phone) => (
        <PhoneCard key={phone.id} phone={phone} related={related} />
      ))}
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

function RankedPhones({ phones, endpoint, emptyText, initialItems, ...section }) {
  const [items, setItems] = useState(initialItems ?? null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicJson(buildApiUrl(endpoint), { signal: controller.signal })
      .then((payload) => {
        const rows = payload?.smartphones ?? payload?.trending ?? payload?.data ?? payload;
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

export function TrendingPhones(props) {
  return (
    <RankedPhones
      title="Trending"
      subtitle="Smartphones with the most product views in the last 7 days."
      to="/trending/smartphones"
      {...props}
      endpoint={TRENDING_PHONES_ENDPOINT}
      emptyText="There are no trending phones to show yet."
    />
  );
}

export function MostSearchedPhones(props) {
  return (
    <RankedPhones
      title="Most searched"
      subtitle="Smartphones with the most searches in the last 30 days."
      to="/smartphones"
      {...props}
      endpoint={MOST_SEARCHED_PHONES_ENDPOINT}
      emptyText="No smartphone search activity is available yet."
    />
  );
}

export function RecentlyViewedPhones({ recentlyViewed, phones }) {
  const recent = useMemo(() => resolvePhoneCards(recentlyViewed, phones), [recentlyViewed, phones]);
  return (
    <BrowsingSection title="Recently viewed" subtitle="Pick up where you left off." to="/smartphones">
      {recent.length ? (
        <PhoneRow items={recent} />
      ) : (
        <p className="py-8 text-center text-sm text-slate-500">Your recently viewed phones will appear here.</p>
      )}
    </BrowsingSection>
  );
}
