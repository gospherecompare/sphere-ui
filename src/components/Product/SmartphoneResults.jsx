import React, { useEffect, useRef, useState } from "react";
import {
  FiArrowRight, FiBatteryCharging, FiCamera, FiCheck, FiChevronDown, FiCpu,
  FiExternalLink, FiGrid, FiHeart, FiImage, FiList, FiSliders,
  FiSmartphone, FiWifi, FiZap, FiX, FiBarChart2, FiMonitor, FiShield, FiAperture,
  FiHardDrive, FiLayers, FiActivity, FiShoppingBag, FiArrowUp, FiArrowDown, FiChevronLeft, FiChevronRight, FiMessageCircle,
} from "react-icons/fi";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../../utils/mobileNavigation";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { normalizeMemoryFilterLabel } from "../../utils/smartphoneListingState";
import { getBatteryMah, getFastChargeWatt, getRefreshRateHz, getWirelessChargeWatt } from "../../utils/smartphonePopularFeatures";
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

const compactFilters = "(max-width: 1023px)";

export const PhoneFilters = React.forwardRef(function PhoneFilters(
  { sections, clear, canReset, total, selected, search }, ref,
) {
  const [inSheet, setInSheet] = useState(false);
  const [active, setActive] = useState(() => sections.find(section => section.badge)?.id || sections[0]?.id);
  const prefix = React.useId();
  const scroller = useRef(null);
  const expandedGroup = useRef(null);

  // Scroll only the filter panel, keeping the shopper's position in the results.
  const reveal = (id, focus = false) => {
    setActive(id);
    requestAnimationFrame(() => {
      const group = expandedGroup.current;
      if (!group || !scroller.current) return;
      scroller.current.scrollTop = group.offsetTop;
      if (focus) group.querySelector("button")?.focus({ preventScroll: true });
    });
  };

  React.useImperativeHandle(ref, () => ({
    open(section) {
      if (window.matchMedia(compactFilters).matches) setInSheet(true);
      if (section) reveal(section, true);
    },
  }));

  useEffect(() => {
    if (!inSheet) return;
    const media = window.matchMedia(compactFilters);
    const onResize = () => { if (!media.matches) setInSheet(false); };
    media.addEventListener("change", onResize);
    onResize();
    return () => media.removeEventListener("change", onResize);
  }, [inSheet]);

  const controls = (
    <>
      {search}
      {inSheet && selected}
      <div className="mxp-options" ref={scroller}>
        {sections.map((section, index) => {
          const expanded = active === section.id;
          const id = prefix + "-" + index;
          return (
            <section className="mxp-filter-group" key={section.id} ref={expanded ? expandedGroup : null}>
              <button type="button" aria-expanded={expanded} aria-controls={id}
                onClick={() => expanded ? setActive(null) : reveal(section.id)}>
                <strong>{section.title}</strong>
                {section.badge > 0 && <span>{section.badge}</span>}
                <FiChevronDown aria-hidden="true" />
              </button>
              <div id={id} hidden={!expanded}>{section.content}</div>
            </section>
          );
        })}
      </div>
    </>
  );
  const reset = <button type="button" disabled={!canReset} onClick={clear}>Reset all</button>;
  if (!inSheet) return (
    <aside className="mxp-sidebar" aria-label="Smartphone filters">
      <header><h2><FiSliders />Filters</h2>{reset}</header>
      {controls}
    </aside>
  );
  return (
    <Sheet title="Filters" className="mxp-filters" close={() => setInSheet(false)}>
      {controls}
      <footer>{reset}
        <button type="button" className="mxp-primary" onClick={() => setInSheet(false)}>
          {total === 1 ? "Show 1 phone" : "Show " + total + " phones"}
        </button>
      </footer>
    </Sheet>
  );
});

export function PhoneToolbar({ total, features, featureLabel, filters, change, view, setView, sort, sorts, setSort,
  openFilters, count, selected }) {
  const [sorting, setSorting] = useState(false);
  const sortLabel = sorts.find(item => item.value === sort)?.label;
  const compactSort = { "price-low": "Price ↑", "price-high": "Price ↓", rating: "Rating", newest: "Newest" };
  return (
    <div className="mxp-toolbar">
      <div className="mxp-tools">
        <span className="mxp-found" aria-live="polite">{total != null && <><b>{total}</b> {total === 1 ? "phone found" : "phones found"}</>}</span>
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
        <button type="button" aria-label="More features" className="mxp-more" onClick={() => openFilters("Additional Features")}>More <FiChevronDown /></button>
        <div className="mxp-controls">
          <button type="button" className="mxp-mobile-tool" aria-haspopup="dialog" onClick={() => openFilters()}>
            <FiSliders /> Filters {count > 0 && <b>{count}</b>}
          </button>
          <button type="button" className="mxp-mobile-tool" aria-haspopup="dialog"
            aria-label={"Sort by " + sortLabel} data-active={sort !== "featured"} onClick={() => setSorting(true)}>
            <SortIcon />{compactSort[sort] || "Sort"}
          </button>
          <label className="mxp-sort"><span className="mxp-sort-caption">Sort by</span>
            <select aria-label="Sort smartphones" value={sort} onChange={e => setSort(e.target.value)}>
              {sorts.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
            </select>
            <FiChevronDown />
          </label>
          <div className="mxp-view" role="group" aria-label="Results layout">
            <button type="button" aria-label="Grid view" title="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><FiGrid /></button>
            <button type="button" aria-label="List view" title="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><FiList /></button>
          </div>
          <button type="button" className="mxp-ask" aria-label="Ask MobilesX" aria-haspopup="dialog"
            onClick={() => window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT))}>
            <FiMessageCircle aria-hidden="true" />
          </button>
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

function ListedOffers({ offers, more, price: displayedPrice }) {
  return (
    <div className="mxp-listed-offers">
      {offers.slice(0, 2).map(({store, logo, price, url}, index) => {
        const offer = (
          <>
            {logo && <img loading="lazy" src={logo} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
            <span>{url && offers.length === 1 && <span className="mxp-shop-label">View on </span>}{store}</span>
            <strong data-current={price > 0 && price === displayedPrice}>{money(price) || "Check price"}</strong>
            {url && <FiExternalLink aria-hidden="true" />}
          </>
        );
        return url ? (
          <a key={index} href={url} target="_blank" rel="noopener noreferrer sponsored"
            aria-label={"Check " + (money(price) || "price") + " at " + store}>{offer}</a>
        ) : <div key={index}>{offer}</div>;
      })}
      {offers.length > 1 && (
        <button type="button" aria-haspopup="dialog" onClick={more}
          className={offers.length === 2 ? "mxp-extra-offer" : undefined}
          aria-label={`View all ${offers.length} store offers`}>
          <span>All {offers.length} store prices <FiChevronDown /></span>
          <span className="mxp-more-stores">{offers.length} stores <FiChevronDown /></span>
        </button>
      )}
    </div>
  );
}

function optionColor(variant) {
  const color = variant?.color_name || variant?.colorName || variant?.color;
  return typeof color === "string" ? color.trim() : "";
}

export function VariantChoices({ options, currentId, choose }) {
  const activePrice = options.find(item => item.variantId === currentId)?.numericPrice;
  return (
    <div className="mxp-choices-list">
      {options.map(option => {
        const { variantId, numericPrice, variant } = option;
        const current = variantId === currentId;
        const color = optionColor(variant);
        const delta = numericPrice - activePrice;
        const showDifference = !current && numericPrice > 0 && activePrice > 0;
        return (
          <button type="button" key={variantId} aria-pressed={current} onClick={() => choose(variantId)}>
            <span className="mxp-choice-mark">{current && <FiCheck />}</span>
            <span>{memory(option) || option.label}
              {color && <small>{color}</small>}
            </span>
            <span>{money(numericPrice) || "Price pending"}
              {current && <small>Selected</small>}
              {showDifference && <small>{delta === 0 ? "Same price" :
                money(Math.abs(delta)) + (delta > 0 ? " more" : " less")}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function VariantPicker({ device, name, variant, change }) {
  const [open, setOpen] = useState(false);
  const options = device.variantOptions || [];
  if (options.length < 2) return variant ? <div className="mxp-memory">{variant}</div> : null;
  const label = [variant, optionColor(device.variant)].filter(Boolean).join(" · ");
  return (
    <>
      <button type="button" className="mxp-variant" aria-haspopup="dialog" aria-expanded={open}
        aria-label={`Variant for ${name}, ${label}, ${options.length} options`} onClick={() => setOpen(true)}>
        <span>{label}</span><FiChevronDown />
      </button>
      {open && <Sheet title="Choose a variant" className="mxp-variants" close={() => setOpen(false)}>
        <p>{name}</p>
        <VariantChoices options={options} currentId={device.selectedVariantId} choose={id => {
          setOpen(false);
          if (id !== device.selectedVariantId) change(id);
        }} />
      </Sheet>}
    </>
  );
}

function PhonePhotos({ images, name, detailed, index, href, onVisit, openGallery, children }) {
  const [selected, setSelected] = useState(null);
  const [failed, setFailed] = useState([]);
  const touch = useRef(null);
  const swiped = useRef(false);
  const sources = Array.isArray(images) ? images : [images];
  const photos = [...new Set(sources.filter(src => typeof src === "string" && src && !failed.includes(src)))];
  const active = Math.max(0, photos.indexOf(selected));
  const move = step => setSelected(photos[(active + step + photos.length) % photos.length]);
  const multiple = detailed && photos.length > 1;
  const source = photos[active];
  // Use the same trimmed thumbnail as the home cards. Keep originals for the gallery.
  const thumb = source?.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    "$1e_trim/c_limit,w_440,h_440,q_auto,f_auto/");
  const startSwipe = event => {
    swiped.current = false;
    touch.current = multiple && event.pointerType === "touch" && event.isPrimary
      ? { x: event.clientX, y: event.clientY } : null;
  };
  const endSwipe = event => {
    const start = touch.current;
    touch.current = null;
    if (!start || !multiple) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) < 34 || Math.abs(dx) <= Math.abs(event.clientY - start.y)) return;
    swiped.current = true;
    move(dx < 0 ? 1 : -1);
  };
  return (
    <div className="mxp-art">
      <a href={href} className="mxp-photo" tabIndex={-1} data-swipe={multiple}
        onPointerDown={startSwipe} onPointerUp={endSwipe} onPointerCancel={() => { touch.current = null; }}
        onClick={event => {
          if (swiped.current && event.detail > 0) event.preventDefault();
          else onVisit(event);
          swiped.current = false;
        }}>
        {source ? (
          <picture>
            {thumb !== source && !failed.includes(thumb) && <source media="(max-width: 700px)" srcSet={thumb} />}
            <img src={source} alt={name} width="440" height="440" decoding="async" loading={index < 3 ? "eager" : "lazy"}
              fetchpriority={index === 0 ? "high" : "auto"} onError={event => {
                const broken = event.currentTarget.currentSrc === thumb ? thumb : source;
                setFailed(prev => [...prev, broken]);
              }} />
          </picture>
        ) : <span><FiSmartphone />Image coming soon</span>}
      </a>
      {children}
      {photos.length > 0 && <div className="mxp-photo-tools">
        {multiple && <button type="button" aria-label={"Previous photo of " + name} onClick={() => move(-1)}><FiChevronLeft /></button>}
        <button type="button" className="mxp-gallery" aria-label={"View photos of " + name}
          onClick={() => openGallery({ name, images: photos, initialIndex: active })}>
          <FiImage />
          <span className="mxp-photo-index" aria-live={multiple ? "polite" : undefined}>
            {multiple ? `${active + 1} / ${photos.length}` : detailed ? "View photo" : photos.length}
          </span>
          {detailed && <span className="mxp-photo-count">{photos.length} {photos.length === 1 ? "photo" : "photos"}</span>}
        </button>
        {multiple && <button type="button" aria-label={"Next photo of " + name} onClick={() => move(1)}><FiChevronRight /></button>}
      </div>}
    </div>
  );
}

// Only combine resolutions explicitly listed for separate rear lenses.
function rearCameraLabel(camera, maxMp) {
  const rear = camera?.rear_camera ?? camera?.rear_cameras ?? camera?.rear;
  const lenses = Array.isArray(rear) ? rear : Array.isArray(rear?.cameras)
    ? rear.cameras : Object.values(rear || {});
  const values = lenses.map(lens => {
    const raw = lens?.resolution ?? lens?.resolution_mp ?? lens?.megapixels ?? lens?.mp;
    const match = String(raw ?? "").trim().match(/^(\d+(?:\.\d+)?)\s*(?:mp|megapixels?)?$/i);
    return match ? Number(match[1]) : 0;
  }).filter(Boolean).sort((a,b) => b - a);
  if (values.length > 1 && values[0] === maxMp) return values.join(" + ") + " MP";
  return maxMp ? maxMp + " MP" : "";
}

// Memory type belongs to the hardware. Capacity must come from the selected variant.
function memorySpec(capacity, label, type, pattern) {
  if (!capacity) return "";
  const technology = typeof type === "string" && type.trim().match(pattern)?.[0];
  return capacity + " " + label + (technology ? " (" + technology + ")" : "");
}

// Compare only options still eligible after price, RAM and storage filters.
function variantNote(device) {
  const current = device.variantOptions?.find(option => option.variantId === device.selectedVariantId);
  if (!(current?.numericPrice > 0) || !current.ram || !current.storage) return "";
  const ram = normalizeMemoryFilterLabel(current.ram);
  const storage = normalizeMemoryFilterLabel(current.storage);
  if (!ram || !storage) return "";
  const alternatives = device.variantOptions.filter(option =>
    option.numericPrice > 0 && normalizeMemoryFilterLabel(option.ram) && normalizeMemoryFilterLabel(option.storage) &&
    memory(option) !== memory(current));
  const distance = option => Math.abs(option.numericPrice - current.numericPrice);
  alternatives.sort((a, b) => distance(a) - distance(b));
  const other = alternatives.find(option => normalizeMemoryFilterLabel(option.ram) === ram) || alternatives[0];
  if (!other) return "";
  const delta = other.numericPrice - current.numericPrice;
  const cost = delta === 0 ? "costs the same" : "costs " + money(Math.abs(delta)) + (delta > 0 ? " more" : " less");
  const otherRam = normalizeMemoryFilterLabel(other.ram);
  const otherStorage = normalizeMemoryFilterLabel(other.storage);
  if (ram === otherRam) return `With the same ${ram} of RAM, the ${otherStorage} version ${cost}.`;
  if (storage === otherStorage) return `Switching from ${ram} to ${otherRam} of RAM ${cost}. Storage stays at ${storage}.`;
  return `The version with ${otherRam} of RAM and ${otherStorage} of storage ${cost}.`;
}

function PhoneSummary({ device, upcoming, size, hz, battery, watts }) {
  const [expanded, setExpanded] = useState(false);
  const id = React.useId();
  const rear = device.camera?.rear_camera;
  const telephoto = rear?.telephoto || rear?.telephoto_camera || rear?.periscope_telephoto;
  const zoom = String(telephoto?.optical_zoom || "").match(/^(\d+(?:\.\d+)?)\s*[x×]$/i)?.[1];
  const main = rear?.main || rear?.primary_camera || rear?.main_camera;
  const stabilised = lens => lens?.ois === true || /^(ois|supported|yes)$/i.test(lens?.ois || lens?.stabilization);
  const lensMp = lens => String(lens?.resolution || "").match(/^(\d+(?:\.\d+)?)\s*MP$/i)?.[1];
  const wireless = getWirelessChargeWatt(device);
  const weight = String(device.build_design?.weight || "").match(/^(\d+(?:\.\d+)?)\s*g$/i)?.[1];
  const notes = [];
  const supplied = [device.summary, device.description].find(value =>
    typeof value === "string" && value.length > 30 && !/[<>]/.test(value));
  if (supplied) notes.push(...supplied.trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/));
  if (Number(zoom) > 1) {
    const mp = lensMp(telephoto);
    notes.push(`The ${mp ? mp + " MP " : ""}telephoto camera offers ${zoom}× optical zoom for distant subjects.`);
  } else if (stabilised(telephoto) || stabilised(main)) {
    const useTelephoto = stabilised(telephoto);
    const mp = lensMp(useTelephoto ? telephoto : main);
    notes.push(`The ${mp ? mp + " MP " : ""}${useTelephoto ? "telephoto" : "main"} camera uses optical stabilisation to reduce blur from hand movement.`);
  }
  const choice = !upcoming && variantNote(device);
  if (choice) notes.push(choice);
  if (wireless) notes.push(watts
    ? `Charging reaches up to ${watts} W by cable and ${wireless} W wirelessly.`
    : `This model supports wireless charging at up to ${wireless} W.`);
  if (weight && battery) notes.push(`The phone weighs ${weight} g with a ${battery.toLocaleString("en-IN")} mAh battery.`);
  if (!notes.length && size && hz) notes.push(`The ${size}-inch display supports refresh rates up to ${hz} Hz for smoother scrolling.`);
  if (!notes.length) return null;
  return (
    <p className="mxp-phone-summary">
      {notes[0]}
      {notes.length > 1 && <>
        <span id={id} hidden={!expanded}> {notes.slice(1).join(" ")}</span>
        <button type="button" aria-expanded={expanded} aria-controls={id}
          aria-label={(expanded ? "Show less about " : "Read more about ") + (device.name || device.model)}
          onClick={() => setExpanded(value => !value)}>{expanded ? "Show less" : "Read more"}</button>
      </>}
    </p>
  );
}

export function PhoneCard({ detailed, device, index, policy, offers, upcoming, expectedPrice, date, priceLimit,
  selected, disabled, compare, variantChange, saved, save, openGallery, visit, camera, selfie }) {
  const [prices, setPrices] = useState(false);
  const name = device.name || device.model;
  const href = createSmartphoneDetailPath(name);
  const score = policy.allowSpecScore ? formatSmartphoneBadgeScore(resolveSmartphoneBadgeScore(device)) : null;
  const options = device.variantOptions || [];
  const variant = memory(device.specs) || options.find(item => item.variantId === device.selectedVariantId)?.label;
  const price = money(device.numericPrice) || money(expectedPrice);
  const withinBudget = !upcoming && device.numericPrice > 0 && priceLimit >= device.numericPrice;
  const battery = getBatteryMah(device);
  const hz = getRefreshRateHz(device);
  const watts = getFastChargeWatt(device);
  const display = device.display;
  const rawSize = display?.inches || display?.size_inches || display?.size || display?.display_size || display?.screen_size || device.specs?.display;
  const cm = String(rawSize || "").match(/^(\d+(?:\.\d+)?)\s*cm$/i)?.[1];
  const size = String(rawSize || "").match(/(\d+(?:\.\d+)?)\s*(?:"|″|inch|in\b)/i)?.[1] ||
    (cm ? (Number(cm) / 2.54).toFixed(2) : Number(rawSize) > 2 && Number(rawSize) < 10 ? rawSize : null);
  const panel = display?.panel || display?.panel_type || display?.display_type || display?.type;
  const screen = [size && size + "″", detailed && typeof panel === "string" && panel, hz && hz + " Hz"].filter(Boolean).join(" · ");
  const rear = detailed ? rearCameraLabel(device.camera, camera) : camera && camera + " MP";
  const ram = normalizeMemoryFilterLabel(device.specs?.ram);
  const storage = normalizeMemoryFilterLabel(device.specs?.storage);
  const perf = device.performance || {};
  const memoryDetails = detailed && [
    memorySpec(ram, "RAM", perf.ram_type || perf.ram, /^LPDDR\dX?(?: Ultra(?: Pro)?)?$/i),
    memorySpec(storage, "storage", perf.storage_type || perf.storage, /^(?:UFS|eMMC)\s*\d+(?:\.\d+)?$/i),
  ].filter(Boolean);
  const charger = device.battery?.charger_in_box ?? device.battery?.charger_included;
  const chargingDetails = [
    battery && battery.toLocaleString("en-IN") + " mAh",
    watts && watts + (detailed ? " W charging" : " W"),
    detailed && (charger === true ? "Charger included" : charger === false ? "No charger included" : ""),
  ].filter(Boolean).join(" · ");
  const processor = typeof perf.chipset === "string" && perf.chipset.trim() || device.specs?.processor || device.processor;
  const specs = [
    [FiCpu, "Processor", !detailed && typeof processor === "string"
      ? processor.replace(/^(Qualcomm (?=Snapdragon)|MediaTek (?=Dimensity|Helio))/i, "") : processor],
    [FiSmartphone, "Display", screen],
    [FiCamera, "Camera", [rear && rear + " rear", selfie && selfie + " MP front"].filter(Boolean).join(" · ")],
    [FiBatteryCharging, "Battery", chargingDetails],
    [FiHardDrive, "Memory", detailed && memoryDetails.join(" · ")],
    [FiLayers, "Software", detailed && device.specs?.os],
  ].filter(([, , value]) => typeof value === "string" && value && !/^(unknown|n\/a|processor info|not available)$/i.test(value));
  const status = !upcoming && (device.displayStatus || device.display_status);
  const showAvailability = status && /^(available now|in stock|sold out|out of stock)$/i.test(status);
  const onVisit = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    visit(device, event);
  };
  const heading = (
    <div className="mxp-name">
      <h2><a href={href} onClick={onVisit}>{name}</a></h2>
      {(upcoming || date || (detailed && showAvailability)) && <p className="mxp-date">
        {detailed && showAvailability && (
          <span className="mxp-availability" data-available={/^(available now|in stock)$/i.test(status)}>{status}</span>
        )}
        {(upcoming || date) && <span>{date || "Upcoming"}</span>}
      </p>}
    </div>
  );
  const saveButton = (
    <button type="button" className="mxp-save" aria-pressed={saved} onClick={event => save(device, event)}
      aria-label={(saved ? "Unsave " : "Save ") + name} title={saved ? "Remove from saved" : "Save phone"}>
      <FiHeart aria-hidden="true" />{detailed && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
  const compareButton = policy.allowCompare && policy.compareLimit > 0 && (
    <button type="button" className="mxp-compare" aria-pressed={selected} onClick={() => compare(device)} disabled={disabled}
      title={disabled ? "Remove a phone to compare another" : "Compare " + name} aria-label={"Compare " + name}>
      <span>{selected && <FiCheck />}</span>{selected ? "Added" : "Compare"}
    </button>
  );
  const detailLink = (
    <a className="mxp-details" href={href} onClick={onVisit} aria-label={"View specifications for " + name}>
      <span>{detailed ? "View full specs" : "View specs"}</span> <FiArrowRight />
    </a>
  );
  const badge = Number(score) > 0 && (
    <span className="mxp-score" style={{"--score": score + "%"}} role="img"
      aria-label={"MobilesX score " + score + " out of 100"} title={"MobilesX score " + score + " out of 100"}>
      <b>{score}</b>
    </span>
  );
  return (
    <article className="mxp-phone" data-selected={selected}>
      {detailed && <header className="mxp-phone-head">
        <div className="mxp-model">
          {heading}
          {badge && <div className="mxp-rating">{badge}<span aria-hidden="true">MobilesX score</span></div>}
        </div>
        <div className="mxp-row-controls">{saveButton}{compareButton}</div>
      </header>}
      <PhonePhotos images={device.images} name={name} index={index} detailed={detailed}
        href={href} onVisit={onVisit} openGallery={openGallery}>
        {!detailed && <>{badge}{saveButton}</>}
      </PhonePhotos>
      <div className="mxp-info">
        {!detailed && heading}
        <div className="mxp-cost">
          <div className="mxp-price-row">
            <strong className={price ? "mxp-price" : "mxp-missing"}>{price || "Price pending"}</strong>
            {price && !device.numericPrice && <small>Expected</small>}
            {!detailed && offers.length > 0 && (
              <button type="button" className="mxp-prices" aria-label={"Store prices for " + name}
                onClick={() => setPrices(true)}><FiShoppingBag /><span>{offers.length === 1 ? "1 store" : offers.length + " stores"}</span><FiChevronDown /></button>
            )}
          </div>
          {withinBudget && <p className="mxp-remaining"><FiCheck />{priceLimit === device.numericPrice
            ? "At price limit" : money(priceLimit - device.numericPrice) + " below limit"}</p>}
        </div>
        <VariantPicker device={device} name={name} variant={variant} change={variantChange} />
        {detailed && offers.length > 0 && <ListedOffers offers={offers} price={device.numericPrice} more={() => setPrices(true)} />}
      </div>
      {detailed && <PhoneSummary device={device} upcoming={upcoming} size={size} hz={hz} battery={battery} watts={watts} />}
      {specs.length > 0 && <ul className="mxp-specs" aria-label={"Specifications for " + name}>
        {specs.map(([Icon, label, value]) => (
          <li key={label} data-spec={label} title={label + " · " + value}>
            <span className="mxp-spec-label">{React.createElement(Icon, {"aria-hidden":true})}
              <span className={detailed ? undefined : "sr-only"}>{label}</span>
            </span>
            <span className="mxp-spec-value">{label === "Memory" && memoryDetails.length === 2
              ? <>{memoryDetails[0]}<span className="mxp-spec-divider"> · </span><span className="mxp-storage">{memoryDetails[1]}</span></>
              : value}</span>
          </li>
        ))}
      </ul>}
      <div className="mxp-actions">
        {!detailed && compareButton}
        {detailLink}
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
