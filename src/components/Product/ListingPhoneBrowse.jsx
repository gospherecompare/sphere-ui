import React, { useId } from "react";
import { useLocation } from "react-router-dom";
import { FiActivity, FiCalendar, FiCamera, FiMonitor, FiTrendingUp, FiZap, FiTag } from "react-icons/fi";
import { TbSignal5G } from "react-icons/tb";
import { phoneShortcuts } from "../../utils/phoneBrowse";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import { buildSmartphoneFilterPath } from "../../utils/smartphoneListingRoutes";
import { formatPrice } from "../Home/homeData";
import NewsPhoneBrowse, { PhoneBrowseHeading } from "../News/NewsPhoneBrowse";
import PhoneFeatureLinks from "../ui/PhoneFeatureLinks";
import PhoneSectionHeading from "../ui/PhoneSectionHeading";

const budgets = [10000, 15000, 20000, 25000, 30000, 50000].map(amount => ({
  label: "Under " + formatPrice(amount), filter: "under-" + amount,
}));

const shortcuts = {
  "/trending/smartphones": [FiTrendingUp, "Trending phones"],
  "/smartphones/filter/new": [FiCalendar, "Latest launches"],
  "/smartphones/feature/ois": [FiCamera, "OIS cameras"],
  "/smartphones/feature/high-refresh-rate": [FiActivity, "120 Hz+ displays"],
  "/smartphones/feature/fast-charging": [FiZap, "Fast charging"],
  "/smartphones/feature/amoled": [FiMonitor, "AMOLED displays"],
};

export default function ListingPhoneBrowse({ brands, brand }) {
  const heading = useId();
  const { pathname, search } = useLocation();
  const current = pathname + search;
  const tiles = budgets.filter(tile => buildSmartphoneFilterPath(tile.filter) !== current).slice(0, 5);
  const links = phoneShortcuts(brand, undefined, current).map(({ path, label }) => {
    const [icon, title] = shortcuts[path] || [path.endsWith("/5g") ? TbSignal5G : FiTag, label];
    return { path, label: title, icon };
  });

  return (
    <div className="mxp-browse">
      <NewsPhoneBrowse compact heading={PhoneBrowseHeading} brands={brands}
        tiles={tiles} currentPath={current} className="mx-phone-browse" />
      {links.length > 0 && (
        <section aria-labelledby={heading}>
          <PhoneSectionHeading id={heading} title="Explore" accent="phones" to={PHONE_FINDER_PATH} action="Phone Finder" />
          <PhoneFeatureLinks items={links} />
        </section>
      )}
    </div>
  );
}
