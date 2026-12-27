import React, { useEffect, useMemo, useState } from "react";
import { buildApiUrl } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { indexPhones, RECENT_STORAGE_KEY } from "../../utils/smartphoneDiscovery";
import { lowestPriceFor, productRowsFromPayload } from "../Home/homeData";
import MobilePhoneHighlights from "../ui/MobilePhoneHighlights";
import { MostSearchedPhones, RecentlyViewedPhones, TrendingPhones } from "../ui/SmartphoneRows";

function readRecentPhones() {
  try {
    const history = JSON.parse(window.localStorage.getItem(RECENT_STORAGE_KEY) || "[]");
    return Array.isArray(history) ? history.filter(phone => phone?.name).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export default function PhoneFinderBrowse({ catalog = [], trending, highlights, searches }) {
  const [devices, setDevices] = useState(catalog);
  const [recent, setRecent] = useState([]);
  const phones = useMemo(() => indexPhones(devices, lowestPriceFor), [devices]);

  useEffect(() => {
    // Browsing history stays in this browser and never enters the static page.
    setRecent(readRecentPhones());
    const controller = new AbortController();
    // Shares the highlights request through the public feed cache.
    fetchPublicJson(buildApiUrl("/smartphones"), { signal: controller.signal })
      .then(payload => setDevices(productRowsFromPayload(payload)))
      .catch(() => {
        // The ranking feeds also provide standalone cards.
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="pf-discovery space-y-7">
      <TrendingPhones phones={phones} initialItems={trending} />
      <MobilePhoneHighlights devices={devices} initialHighlights={highlights} />
      <MostSearchedPhones phones={phones} initialItems={searches} />
      <RecentlyViewedPhones phones={phones} recentlyViewed={recent} />
    </div>
  );
}
