import React, { useId, useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { normalizeMemoryFilterLabel } from "../../utils/smartphoneListingState";
import { getBatteryMah, getFastChargeWatt } from "../../utils/smartphonePopularFeatures";

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

// A cheaper 256 GB configuration can be behind a card showing its 128 GB model.
// variantOptions has already been narrowed to the current budget and memory filters.
function matchingPrices(phone) {
  const options = phone.variantOptions?.length ? phone.variantOptions :
    [{ storage: phone.specs?.storage, numericPrice: phone.numericPrice }];
  return options.filter(option => Number.isFinite(option.numericPrice) && option.numericPrice > 0)
    .map(option => ({
      phone, variant: option.variant, price: option.numericPrice,
      storage: normalizeMemoryFilterLabel(option.storage),
    }));
}

function PhoneLink({ phone, variant, visit }) {
  const name = phone.name || phone.model;
  return <a href={createSmartphoneDetailPath(name)} onClick={event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    visit(variant ? { ...phone, variant } : phone, event);
  }}>{name}</a>;
}

// Work from the complete filtered list, never just the current page or the unfiltered feed.
export default function PhoneListingIntro({ intro, phones, visit, useOverview, formatLaunchDate }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const now = Date.now();
  const recent = phones.filter(phone => phone.launchDate && Date.parse(phone.launchDate) <= now)
    .sort((a, b) => Date.parse(b.launchDate) - Date.parse(a.launchDate)).slice(0, 5);
  const latest = recent[0];
  const priced = phones.flatMap(matchingPrices).sort((a, b) => a.price - b.price);
  const lowest = priced[0];
  const low = lowest?.price;
  const high = priced.at(-1)?.price;
  const range = low < high && `Listed prices range from ${rupees.format(low)} to ${rupees.format(high)}.`;
  const overview = useOverview && phones.length > 1 && Boolean(range || latest);
  const storagePick = priced.find(option => option.storage === "256 GB");
  const truncate = !overview && intro.length > 170;
  const hasTable = recent.length > 1;
  const more = truncate || overview || hasTable;
  return (
    <>
      <p className="mxp-intro-copy">
        {overview ? <>
          {range && <>{range} </>}
          {latest && <>The newest release is <PhoneLink phone={latest} visit={visit} /> ({formatLaunchDate(Date.parse(latest.launchDate))}).</>}
        </> : truncate && !open ? intro.slice(0, 150).replace(/\s+\S*$/, "") + "…" : intro}
        {more && <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
          {open ? "Show less" : "Read more"} <FiChevronDown aria-hidden="true" />
        </button>}
      </p>
      {more && <div className="mxp-overview" id={id} hidden={!open}>
        {overview && (range ? <p>
          <PhoneLink phone={lowest.phone} variant={lowest.variant} visit={visit} /> is listed at {rupees.format(low)}
          {lowest.storage && <> with {lowest.storage} of storage</>}.
          {storagePick && lowest.storage !== "256 GB" && <>
            {" "}The lowest 256 GB price in these results is {rupees.format(storagePick.price)} for <PhoneLink phone={storagePick.phone} variant={storagePick.variant} visit={visit} />.
          </>}
        </p> : <p>{intro}</p>)}
        {!overview && range && <p>{range}</p>}
        {hasTable && <table>
          <caption>Recent launches in these results</caption>
          <thead><tr><th scope="col">Phone</th><th scope="col">Launch date</th><th scope="col">Price</th></tr></thead>
          <tbody>{recent.map(phone => {
            const variant = [phone.specs?.ram, phone.specs?.storage]
              .map(value => normalizeMemoryFilterLabel(value)).filter(Boolean).join(" / ");
            const battery = getBatteryMah(phone);
            const watts = getFastChargeWatt(phone);
            return <tr key={phone.variantProductKey}>
              <th scope="row">
                <PhoneLink phone={phone} visit={visit} />
                <small>{[battery && battery.toLocaleString("en-IN") + " mAh", watts && watts + " W"].filter(Boolean).join(" · ")}</small>
              </th>
              <td>{formatLaunchDate(Date.parse(phone.launchDate))}</td>
              <td>{phone.numericPrice > 0 ? rupees.format(phone.numericPrice) : "Pending"}<small>{variant}</small></td>
            </tr>;
          })}</tbody>
        </table>}
      </div>}
    </>
  );
}
