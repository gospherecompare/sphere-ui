import React, { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiActivity, FiArrowRight, FiBattery } from "react-icons/fi";
import { buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import {
  resolvePhoneCards,
  TRENDING_PHONES_ENDPOINT,
  MOST_SEARCHED_PHONES_ENDPOINT,
} from "../../utils/smartphoneDiscovery";
import { getBatteryMah, getRefreshRateHz } from "../../utils/smartphonePopularFeatures";
import ProductImage from "./ProductImage";
import { formatPrice, toNumber } from "../Home/homeData";
import PhoneCarousel from "./PhoneCarousel";
import PhoneSectionHeading from "./PhoneSectionHeading";

function PhoneCard({ phone, source }) {
  const score = Number.isFinite(phone.score) ? Math.round(phone.score) : null;
  const capacity = getBatteryMah(source);
  const refresh = getRefreshRateHz(source);
  return (
    <Link to={createSmartphoneDetailPath(phone.name)} className="mx-shelf-phone">
      <span className="mx-shelf-photo">
        <ProductImage item={phone} size={320} />
      </span>
      {score != null && (
        <span className="mx-shelf-score" role="img" aria-label={`MobilesX score ${score} out of 100`}
          title={`MobilesX score ${score} out of 100`} style={{ "--score": score + "%" }}>
          {score}
        </span>
      )}
      <h3>{phone.name}</h3>
      <strong className="mx-shelf-price">{formatPrice(toNumber(phone.price))}</strong>
      <span className="mx-shelf-facts">
        {capacity > 0 && <span><FiBattery aria-hidden="true" />{capacity.toLocaleString("en-IN")} mAh</span>}
        {refresh > 0 && <span><FiActivity aria-hidden="true" />{refresh} Hz</span>}
        {!(capacity > 0 || refresh > 0) && <span>View specs <FiArrowRight aria-hidden="true" /></span>}
      </span>
    </Link>
  );
}

function BrowsingSection({ title, subtitle, to, items, phones, children }) {
  const headingId = useId();
  return (
    <section className="mx-phone-shelf" aria-labelledby={headingId}>
      <PhoneSectionHeading id={headingId} title={title} accent="smartphones" subtitle={subtitle}
        to={to} action={to === "/smartphones" ? "All phones" : "View all"} />
      {items.length ? (
        <PhoneCarousel headingId={headingId} items={items}
          className={items.length <= 2 ? "mx-shelf-track is-short" : "mx-shelf-track"}>
          {items.map(phone => (
            <PhoneCard key={phone.id} phone={phone} source={phones.get(phone.id)?.source} />
          ))}
        </PhoneCarousel>
      ) : (
        <div className="mx-shelf-message" role="status">{children}</div>
      )}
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
    <BrowsingSection {...section} items={cards} phones={phones}>
      {failed ? (
        <button type="button" onClick={() => {
          setFailed(false);
          setAttempt(value => value + 1);
        }}>
          Couldn’t load phones. Try again
        </button>
      ) : items ? emptyText : "Loading smartphones…"}
    </BrowsingSection>
  );
}

export function TrendingPhones(props) {
  return (
    <RankedPhones
      title="Trending"
      subtitle="Most viewed in the last 7 days"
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
      subtitle="Top searches in the last 30 days"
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
    <BrowsingSection title="Recently viewed" items={recent} phones={phones} to="/smartphones">
      Your recently viewed phones will appear here.
    </BrowsingSection>
  );
}
