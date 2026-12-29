import React from "react";
import {
  FiArrowRight, FiBatteryCharging, FiCamera, FiCheck, FiCpu, FiExternalLink,
  FiHardDrive, FiLayers, FiMessageCircle, FiPlus, FiShare2, FiSmartphone, FiUser,
} from "react-icons/fi";
import ProductAiSummary from "../Product/ProductAiSummary";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../../utils/mobileNavigation";
import { normalizeMemoryFilterLabel } from "../../utils/smartphoneListingState";
import { getFastChargeWatt, getRefreshRateHz } from "../../utils/smartphonePopularFeatures";
import "../../styles/smartphone-overview.css";

const priceText = amount => amount > 0 ? "₹" + amount.toLocaleString("en-IN") : "";
const text = value => typeof value === "string" && !/^(n\/a|unknown|null|not specified|not available)$/i.test(value.trim())
  ? value.trim() : "";

// Explain a price change only when exactly one memory specification changes.
function configurationNote(options, selected) {
  const current = options[selected];
  if (!(current?.amount > 0)) return "";
  const ram = normalizeMemoryFilterLabel(current.ram);
  const storage = normalizeMemoryFilterLabel(current.storage);
  if (!ram || !storage) return "";
  const alternatives = options.filter(option => option.amount > 0 && option !== current &&
    text(option.color) === text(current.color)).sort((a, b) =>
      Math.abs(a.amount - current.amount) - Math.abs(b.amount - current.amount));
  for (const other of alternatives) {
    const otherRam = normalizeMemoryFilterLabel(other.ram);
    const otherStorage = normalizeMemoryFilterLabel(other.storage);
    if (!otherRam || !otherStorage || (otherRam === ram) === (otherStorage === storage)) continue;
    const delta = other.amount - current.amount;
    const cost = !delta ? "costs the same" : "costs " + priceText(Math.abs(delta)) + (delta > 0 ? " more" : " less");
    return otherRam === ram
      ? `With ${ram} of RAM, the ${otherStorage} version ${cost}.`
      : `With ${storage} of storage, the ${otherRam} RAM version ${cost}.`;
  }
  return "";
}

function ConfigurationChoices({ options, selected, onChange, upcoming }) {
  if (!options.length) return null;
  const note = !upcoming && configurationNote(options, selected);
  return (
    <fieldset className="mx-device-options">
      <legend>RAM &amp; storage</legend>
      <div>
        {options.map(({ id, ram, storage, color, amount }, index) => {
          const label = [normalizeMemoryFilterLabel(ram), normalizeMemoryFilterLabel(storage)]
            .filter(Boolean).join(" / ");
          const active = index === selected;
          return (
            <button key={id ?? index} type="button" aria-pressed={active} onClick={() => onChange(index)}>
              <span>{label || text(color) || "Option " + (index + 1)}</span>
              {label && text(color) && <small>{color}</small>}
              <strong>{priceText(amount) || "Price pending"}</strong>
              {active && <FiCheck aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {note && <p>{note}</p>}
    </fieldset>
  );
}

function Retailer({ store, primary }) {
  const { storeName, logo, url, cta_label: label, numericPrice } = store;
  const action = /^(buy now|shop now|view deal)$/i.test(label) ? "View on" : label;
  return (
    <div className="mx-device-store">
      {!primary && <strong>{priceText(numericPrice) || "Price pending"}</strong>}
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {logo && <img src={logo} alt="" onError={e => { e.currentTarget.hidden = true; }} />}
          <span>{action} {storeName}</span>
          <FiExternalLink aria-hidden="true" />
        </a>
      ) : <span>{storeName} · Unavailable</span>}
    </div>
  );
}

function KeySpecifications({ phone, processor, display, megapixels, battery, os, jump, option }) {
  const screen = phone.display || phone.display_json;
  const size = display || text(screen?.screen_size) ||
    (Number(screen?.size_inches || screen?.inches) > 0 ? (screen.size_inches || screen.inches) + "″" : "");
  const chipset = text(phone.performance?.chipset) || text(processor);
  const panel = text(screen?.panel || screen?.panel_type || screen?.display_type);
  const hz = getRefreshRateHz(phone);
  const watts = getFastChargeWatt(phone);
  const front = phone.camera?.front_camera || phone.camera?.front;
  const selfie = String(front?.resolution ?? front?.megapixels ?? phone.camera?.front_camera_megapixels ?? "")
    .match(/^(\d+(?:\.\d+)?)\s*(?:mp\b|$)/i)?.[1];
  const specs = [
    ["performance", FiCpu, "Processor", chipset],
    ["display", FiSmartphone, "Display", [size, panel, hz && hz + " Hz"].filter(Boolean).join(" · ")],
    ["battery", FiBatteryCharging, "Battery", [battery, watts && watts + " W"].filter(Boolean).join(" · ")],
    ["camera", FiCamera, "Main camera", megapixels && megapixels + " MP"],
    ["camera", FiUser, "Front camera", selfie && selfie + " MP"],
    text(os) ? ["os", FiLayers, "Software", text(os)]
      : ["general", FiHardDrive, "Memory", [normalizeMemoryFilterLabel(option?.ram),
        normalizeMemoryFilterLabel(option?.storage)].filter(Boolean).join(" / ")],
  ].filter(([, , , value]) => value);
  if (!specs.length) return null;

  return (
    <section id="detail-highlights" className="mx-device-facts" aria-label="Key specifications">
      <div>
        <h2>Key specifications</h2>
        <button type="button" onClick={() => jump("specifications")}>
          Full specs <FiArrowRight aria-hidden="true" />
        </button>
      </div>
      <ul>
        {specs.map(([section, Icon, title, value]) => (
          <li key={title}>
            <button type="button" onClick={() => jump(section)}>
              <span>{React.createElement(Icon, { "aria-hidden": true })}{title}</span>
              <strong>{value}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SmartphoneOverview({
  phone, title, launchDate, upcoming, score, amount, offers, options, selected, onChange,
  onCompare, compareDisabled, onShare, specs, children,
}) {
  const stock = text(phone.display_status || phone.displayStatus).toLowerCase();
  const soldOut = /^(out of stock|sold out)$/.test(stock);
  const available = !upcoming && !soldOut && (
    /^(available now|in stock)$/.test(stock) ||
    offers.some(offer => /^(in stock|live|available)$/i.test(offer.availability_status))
  );
  const status = upcoming ? "Upcoming" : soldOut ? "Out of stock" : available ? "Available" : "";
  const primary = offers.find(offer => offer.url && offer.numericPrice === amount);
  const others = offers.filter(offer => offer !== primary);

  return (
    <div className="mx-device-overview">
      <div className="mx-device-heading">
        <div>
          <h1>{title}</h1>
          <div className="mx-device-meta">
            {status && <span data-available={available}>{status}</span>}
            {launchDate && <span>{upcoming ? "Expected" : "Launched"} {launchDate}</span>}
          </div>
        </div>
        {score != null && (
          <div className="mx-device-score" role="img" aria-label={"MobilesX score " + score + " out of 100"}>
            <strong style={{ "--score": score + "%" }}>{score}</strong>
            <span>MobilesX<br />Score</span>
          </div>
        )}
      </div>

      {children}

      <div id="detail-store-prices" className="mx-device-price">
        <div aria-live="polite" aria-atomic="true">
          <span>{upcoming ? "Expected price" : "Price in India"}</span>
          <strong className={amount > 0 ? "" : "is-pending"}>{priceText(amount) || "Price pending"}</strong>
        </div>
        {primary && <Retailer key={primary.id} store={primary} primary />}
        {others.length > 0 && (
          <details key={selected}>
            <summary>{primary ? "Other stores" : "Store prices"} ({others.length})</summary>
            {others.map(store => <Retailer key={store.id} store={store} />)}
          </details>
        )}
        {!offers.length && <small>No store offers yet</small>}
        <button type="button" className="mx-device-ask" aria-haspopup="dialog"
          onClick={() => window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT))}>
          <FiMessageCircle aria-hidden="true" /> Ask MX
        </button>
      </div>

      <ConfigurationChoices options={options} selected={selected} onChange={onChange} upcoming={upcoming} />
      <div className="mx-device-actions">
        <button type="button" disabled={compareDisabled} onClick={onCompare}>
          <FiPlus aria-hidden="true" />Compare
        </button>
        {phone.aiSummary && <ProductAiSummary summary={phone.aiSummary} />}
        <button type="button" onClick={onShare} aria-label="Share smartphone">
          <FiShare2 aria-hidden="true" />Share
        </button>
      </div>

      <KeySpecifications phone={phone} option={options[selected]} {...specs} />
    </div>
  );
}
