import React, { useEffect, useRef, useState } from "react";
import {
  FiArrowRight, FiBatteryCharging, FiCamera, FiCheck, FiChevronDown, FiCpu,
  FiExternalLink, FiGrid, FiHeart, FiImage, FiList, FiSliders,
  FiSmartphone, FiWifi, FiZap, FiX, FiBarChart2, FiMonitor, FiShield, FiAperture,
  FiHardDrive, FiActivity, FiShoppingBag, FiArrowUp, FiArrowDown,
} from "react-icons/fi";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { normalizeMemoryFilterLabel } from "../../utils/smartphoneListingState";
import { getBatteryMah, getFastChargeWatt, getRefreshRateHz } from "../../utils/smartphonePopularFeatures";
import { formatSmartphoneBadgeScore, resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";
import "../../styles/smartphone-results.css";

const money = value => value > 0 ? "₹" + Number(value).toLocaleString("en-IN") : "";
const memory = ({ram, storage}) => [
  normalizeMemoryFilterLabel(ram), normalizeMemoryFilterLabel(storage),
].filter(Boolean).join(" / ");
const featureIcons = {
  "5g": FiBarChart2, "wifi-7": FiWifi, amoled: FiMonitor, "high-camera": FiCamera,
  "high-refresh-rate": FiActivity, "ip-rating": FiShield, "high-ram": FiHardDrive,
  "long-battery": FiBatteryCharging, "fast-charging": FiZap, "wireless-charging": FiZap,
  ois: FiAperture, gaming: FiCpu,
};

function Sheet({ title, className, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog ref={ref} className={"mxp-sheet " + className} aria-label={title}
      onCancel={close} onClick={event => { if (event.target === ref.current) close(); }}>
      <div className="mxp-sheet-inner">
        <header><h2>{title}</h2><button type="button" aria-label="Close" onClick={close}><FiX /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function PhoneFilters({ sections, close, clear, total, selected, search, start }) {
  const [active, setActive] = useState(start || sections[0]?.id);
  const current = sections.find(section => section.id === active) || sections[0];
  return (
    <Sheet title="Filters" className="mxp-filters" close={close}>
      {search}
      {selected}
      <div className="mxp-filter-columns">
        <div role="group" aria-label="Filter categories">
          {sections.map(section => (
            <button type="button" key={section.id} aria-pressed={section.id === current.id}
              onClick={() => setActive(section.id)}>
              {section.title}{section.badge > 0 && <span>{section.badge}</span>}
            </button>
          ))}
        </div>
        <section key={current.id} aria-label={current.title} className="mxp-options">
          {current.content}
        </section>
      </div>
      <footer><button type="button" onClick={clear}>Reset all</button>
        <button type="button" className="mxp-primary" onClick={close}>
          {total === 1 ? "Show 1 phone" : "Show " + total + " phones"}
        </button>
      </footer>
    </Sheet>
  );
}

export function PhoneToolbar({ features, featureLabel, filters, change, view, setView, sort, sorts, setSort,
  openFilters, count, selected }) {
  const [sorting, setSorting] = useState(false);
  return (
    <div className="mxp-toolbar">
      <div className="mxp-tools">
        <button type="button" className="mxp-mobile-tool" onClick={() => openFilters()}>
          <FiSliders /> Filters {count > 0 && <b>{count}</b>}
        </button>
        <div className="mxp-quick" role="group" aria-label="Quick filters">
          {features.map(feature => {
            const Icon = featureIcons[feature.id] || FiSmartphone;
            const active = filters.additionalFeatures.includes(feature.id);
            return (
              <button type="button" key={feature.id} aria-pressed={active}
                onClick={() => change(feature.id)} title={feature.description}>
                {active ? <FiCheck /> : <Icon />}{featureLabel(feature)}
              </button>
            );
          })}
        </div>
        <button type="button" className="mxp-more" onClick={() => openFilters("Additional Features")}>More <FiChevronDown /></button>
        <button type="button" className="mxp-mobile-tool" onClick={() => setSorting(true)}>
          <SortIcon />{sort === "featured" ? "Sort" : sorts.find(item => item.value === sort)?.label}
        </button>
        <label className="mxp-sort">
          <SortIcon />
          <select aria-label="Sort smartphones" value={sort} onChange={e => setSort(e.target.value)}>
            {sorts.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
          </select>
          <FiChevronDown />
        </label>
        <div className="mxp-view" role="group" aria-label="Results layout">
          <button type="button" aria-label="Grid view" title="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><FiGrid /></button>
          <button type="button" aria-label="List view" title="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><FiList /></button>
        </div>
      </div>
      {selected}
      {sorting && (
        <Sheet title="Sort phones" className="mxp-sort-sheet" close={() => setSorting(false)}>
          {sorts.map(item => <button type="button" key={item.value} aria-pressed={sort === item.value}
            onClick={() => {setSort(item.value); setSorting(false);}}>
            {item.label}{sort === item.value && <FiCheck />}
          </button>)}
        </Sheet>
      )}
    </div>
  );
}

function SortIcon() {
  return <span aria-hidden="true" className="mxp-sort-icon"><FiArrowUp /><FiArrowDown /></span>;
}

function StorePrices({ offers, name, variant, close }) {
  return (
    <Sheet title="Store prices" className="mxp-stores" close={close}>
      <div>
        <h3>{name}</h3>
        {variant && <p>{variant}</p>}
        {offers.map(({store, price, logo, url, cta_label}, index) => (
          <div className="mxp-offer" key={index}>
            {logo && <img src={logo} alt="" onError={e => {e.currentTarget.hidden = true;}} />}
            <span>{store}</span><strong>{money(price)}</strong>
            {url && <a target="_blank" rel="noopener noreferrer sponsored" href={url}
              aria-label={(cta_label || "View offer") + " at " + store}>Visit <FiExternalLink /></a>}
          </div>
        ))}
        <p>Check the final price and availability with the store.</p>
      </div>
    </Sheet>
  );
}

export function PhoneCard({ device, index, policy, offers, upcoming, expectedPrice, date,
  selected, disabled, compare, variantChange, saved, save, openGallery, visit, camera, selfie }) {
  const [prices, setPrices] = useState(false);
  const [photo, setPhoto] = useState(0);
  const name = device.name || device.model;
  const href = createSmartphoneDetailPath(name);
  const photos = [...new Set((device.images || []).filter(Boolean))];
  const score = policy.allowSpecScore ? formatSmartphoneBadgeScore(resolveSmartphoneBadgeScore(device)) : null;
  const options = device.variantOptions || [];
  const variant = memory(device.specs) || options.find(item => item.variantId === device.selectedVariantId)?.label;
  const price = money(device.numericPrice) || money(expectedPrice);
  const battery = getBatteryMah(device);
  const hz = getRefreshRateHz(device);
  const watts = getFastChargeWatt(device);
  const display = device.display;
  const rawSize = display?.inches || display?.size || display?.display_size || device.specs?.display;
  const size = String(rawSize || "").match(/(\d+(?:\.\d+)?)\s*(?:"|″|inch|in\b)/i)?.[1] ||
    (Number(rawSize) > 2 && Number(rawSize) < 10 ? rawSize : null);
  const screen = [size && size + "″", hz && hz + " Hz"].filter(Boolean).join(" · ");
  const specs = [
    [FiCpu, "Processor", device.specs?.processor || device.processor],
    [FiSmartphone, "Display", screen],
    [FiCamera, "Camera", [camera && camera + " MP rear", selfie && selfie + " MP front"].filter(Boolean).join(" · ")],
    [FiBatteryCharging, "Battery", [battery && battery + " mAh", watts && watts + " W"].filter(Boolean).join(" · ")],
  ].filter(([, , value]) => typeof value === "string" && value && !/^(unknown|n\/a|processor info|not available)$/i.test(value));
  const onVisit = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    visit(device, event);
  };
  return (
    <article className="mxp-phone" data-selected={selected}>
      <div className="mxp-art">
        <a href={href} onClick={onVisit} className="mxp-photo" tabIndex={-1}>
          {photos[photo] ? (
            <img src={photos[photo]} alt={name} loading={index < 3 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"} onError={() => setPhoto(i => i + 1)} />
          ) : <span><FiSmartphone />Image coming soon</span>}
        </a>
        {Number(score) > 0 && (
          <span className="mxp-score" style={{"--score": score + "%"}} role="img"
            aria-label={"MobilesX score " + score + " out of 100"} title={"MobilesX score " + score + " out of 100"}>
            <b>{score}</b>
          </span>
        )}
        <button type="button" className="mxp-save" aria-pressed={saved} onClick={event => save(device, event)}
          aria-label={(saved ? "Unsave " : "Save ") + name} title={saved ? "Remove from saved" : "Save phone"}><FiHeart /></button>
        {photos[photo] && <button type="button" className="mxp-gallery" aria-label={"View photos of " + name}
          onClick={() => openGallery({ name, images: photos.slice(photo) })}><FiImage />{photos.length - photo}</button>}
      </div>
      <div className="mxp-info">
        <h2><a href={href} onClick={onVisit}>{name}</a></h2>
        {(upcoming || date) && <p className="mxp-date">{date || "Upcoming"}</p>}
        <div className="mxp-price-row">
          <strong className={price ? "mxp-price" : "mxp-missing"}>{price || "Price pending"}</strong>
          {price && !device.numericPrice && <small>Expected</small>}
          {offers.length > 0 && (
            <button type="button" className="mxp-prices" aria-label={"Store prices for " + name}
              onClick={() => setPrices(true)}><FiShoppingBag /><span>{offers.length === 1 ? "1 store" : offers.length + " stores"}</span><FiChevronDown /></button>
          )}
        </div>
        {variant && (
          options.length > 1 ? (
            <label className="mxp-variant">
              <select aria-label={"Variant for " + name} value={device.selectedVariantId}
                onChange={event => variantChange(event.target.value)}>
                {options.map(option => <option key={option.variantId} value={option.variantId}>
                  {memory(option) || option.label}{option.variant?.color_name ? " · " + option.variant.color_name : ""}
                </option>)}
              </select>
              <FiChevronDown />
            </label>
          ) : <div className="mxp-memory">{variant}</div>
        )}
      </div>
      <ul className="mxp-specs" aria-label={"Specifications for " + name}>
        {specs.map(([Icon, label, value]) => (
          <li key={label} title={label + " · " + value}>{React.createElement(Icon, {"aria-hidden":true})}<span><span className="sr-only">{label} </span>{value}</span></li>
        ))}
      </ul>
      <div className="mxp-actions">
        {policy.allowCompare && policy.compareLimit > 0 && (
          <button type="button" aria-pressed={selected} onClick={() => compare(device)} disabled={disabled}
            title={disabled ? "Remove a phone to compare another" : "Compare " + name}
            aria-label={"Compare " + name}>
            <span>{selected && <FiCheck />}</span>Compare
          </button>
        )}
        <a href={href} onClick={onVisit} aria-label={"View specifications for " + name}>
          <span>View specs</span> <FiArrowRight />
        </a>
      </div>
      {prices && <StorePrices name={name} variant={variant} offers={offers} close={() => setPrices(false)} />}
    </article>
  );
}

export function CompareTray({ items, limit, clear, toggle, go }) {
  return (
    <aside className="mxp-tray" aria-label="Selected phones">
      <div className="mxp-picked">
        {items.map((item, index) => (
          <button type="button" key={index} onClick={() => toggle(item)} aria-label={"Remove " + item.name} title={item.name}>
            {item.images?.[0] && <img src={item.images[0]} alt="" />}
            <span>{item.name}<small>{memory(item.specs)}</small></span><FiX />
          </button>
        ))}
      </div>
      <button type="button" className="mxp-clear" onClick={clear}>Clear</button>
      <button type="button" className="mxp-primary" disabled={items.length < 2} onClick={go}>
        Compare {items.length}/{limit}<FiArrowRight />
      </button>
    </aside>
  );
}
