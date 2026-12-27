import React, { useMemo } from "react";
import { selectPhoneBrands, selectRelatedPhones } from "../../utils/smartphoneDiscovery";
import NewsPhoneBrowse from "../News/NewsPhoneBrowse";
import { PhoneRow, RecentlyViewedPhones, TrendingPhones, MostSearchedPhones } from "./SmartphoneRows";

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

export function SmartphoneBrowsing({ phones, brands, recentlyViewed }) {
  const popularBrands = useMemo(() => selectPhoneBrands(phones, brands), [phones, brands]);

  return (
    <>
      <NewsPhoneBrowse brands={popularBrands} className="mx-phone-browse" />
      <div className="mx-auto w-full max-w-[1440px] px-3 pb-10 pt-6 sm:px-6 sm:pb-12 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-7">
          <RecentlyViewedPhones recentlyViewed={recentlyViewed} phones={phones} />
          <TrendingPhones phones={phones} />
          <MostSearchedPhones phones={phones} />
        </div>
      </div>
    </>
  );
}
