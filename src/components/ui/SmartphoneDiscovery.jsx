import { useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity, FiArrowDownRight, FiArrowRight, FiArrowUpRight, FiBattery, FiCamera,
  FiColumns, FiCpu, FiHardDrive, FiLayers, FiSmartphone, FiZap,
} from "react-icons/fi";
import { selectPhoneBrands, selectRelatedPhones } from "../../utils/smartphoneDiscovery";
import { createSmartphoneDetailPath } from "../../utils/slugGenerator";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { comparisonLimit, competitorRows, competitorSpecs } from "../../utils/competitorSpecs";
import { ProductImage } from "../Home/HomeProducts";
import { formatPrice } from "../Home/homeData";
import PhoneCarousel from "./PhoneCarousel";
import PhoneOptions from "./PhoneOptions";
import PhoneSectionHeading from "./PhoneSectionHeading";
import "../../styles/smartphone-rows.css";
import NewsPhoneBrowse from "../News/NewsPhoneBrowse";
import { RecentlyViewedPhones, TrendingPhones, MostSearchedPhones } from "./SmartphoneRows";

const metrics = {
  battery: FiBattery, charging: FiZap, processor: FiCpu, display: FiSmartphone,
  refresh: FiActivity, ram: FiLayers, storage: FiHardDrive, rear: FiCamera, front: FiCamera,
};

// Offer fields that can be checked against the current phone. Prefer a
// measurement available for every model, then one that actually varies.
function prepareRow(items, reference) {
  const phones = items.map(phone => {
    const specs = competitorSpecs(phone.source, phone.price);
    const rows = competitorRows(specs, reference.specs);
    const status = phone.source?.launch_status ?? phone.source?.launchStatus;
    const comparable = reference.canCompare && Number(phone.id) > 0 &&
      comparisonLimit(phone.source) >= 2 && !/^rumou?red$/i.test(status);
    const comparePath = comparable && buildCanonicalComparePathFromDevices({
      devices: [reference, { id: phone.id, name: phone.name, variantIndex: specs.variantIndex }],
    });
    return {
      ...phone, rows, comparePath: comparePath !== "/compare" ? comparePath : null,
    };
  });
  const choices = Object.keys(metrics).flatMap(key => {
    const readings = phones.map(phone => phone.rows.find(row => row.key === key && row.base)).filter(Boolean);
    if (!readings.length) return [];
    const { label, base } = readings[0];
    return [{ key, label, base, coverage: readings.length, changes: readings.some(row => row.different) }];
  }).sort((a, b) => b.coverage - a.coverage || Number(b.changes) - Number(a.changes));
  return { phones, choices };
}

function RelatedPhone({ phone, reference, metric }) {
  const score = Number.isFinite(phone.score) ? Math.round(phone.score) : null;
  const difference = reference.price > 0 ? Math.round(phone.price) - Math.round(reference.price) : null;
  const path = createSmartphoneDetailPath(phone.name);
  const Icon = metrics[metric?.key];
  const reading = phone.rows.find(row => row.key === metric?.key);
  return (
    <article className="mx-related-phone">
      <Link className="mx-related-product" to={path}>
        <div className="mx-related-photo">
          <ProductImage item={phone} size={280} />
          {score != null && (
            <span className="mx-device-score" role="img" aria-label={`MobilesX score ${score} out of 100`}
              title={`MobilesX score ${score} out of 100`}>
              <strong style={{ "--score": score + "%" }}>{score}</strong>
            </span>
          )}
        </div>
        <h3>{phone.name}</h3>
        <strong className="mx-related-price"><small>From</small> {formatPrice(phone.price)}</strong>
        {difference !== null && (
          <span className="mx-related-diff" data-lower={difference < 0}>
            {difference < 0 && <FiArrowDownRight aria-hidden="true" />}
            {difference > 0 && <FiArrowUpRight aria-hidden="true" />}
            {!difference ? "Same price" : formatPrice(Math.abs(difference)) + (difference < 0 ? " less" : " more")}
          </span>
        )}
        {metric && (
          <span className="mx-related-reading">
            <Icon aria-hidden="true" />
            <span><span className="sr-only">{metric.label} </span>{reading?.value || "Not listed"}</span>
          </span>
        )}
        {!phone.comparePath && (
          <span className="mx-related-action">View specs <FiArrowRight aria-hidden="true" /></span>
        )}
      </Link>
      {phone.comparePath && (
        <Link className="mx-related-action" to={phone.comparePath}
          aria-label={`Compare ${reference.name} with ${phone.name}`}>
          <FiColumns aria-hidden="true" /> Compare
        </Link>
      )}
    </article>
  );
}

function RelatedRow({ title, items, reference }) {
  const { phones, choices } = useMemo(() => prepareRow(items, reference), [items, reference]);
  const [choice, setChoice] = useState("");
  const metric = choices.find(option => option.key === choice) || choices[0];
  const headingId = useId();

  if (!phones.length) return null;
  return (
    <section aria-labelledby={headingId}>
      <div className="mx-related-heading">
        <h2 id={headingId}>{title}</h2>
        <div className="mx-related-reference">
          <p>
            <span>vs <strong>{reference.name}</strong></span>
            {reference.price > 0 && <span>{formatPrice(reference.price)}</span>}
            {metric && <span>{metric.base}</span>}
          </p>
          {metric && (choices.length === 1 ? (
            <span className="mx-related-selector">{metric.label}</span>
          ) : (
            <PhoneOptions title="Compare specifications" label={metric.label} value={metric.key}
              groups={[{ label: reference.name, items: choices.map(({ key, label, base }) => ({
                id: key, label, detail: base, Icon: metrics[key],
              })) }]} onChoose={setChoice} />
          ))}
        </div>
      </div>
      <PhoneCarousel className="mx-related-list" items={phones} headingId={headingId}>
        {phones.map(phone => <RelatedPhone key={phone.id} phone={phone} reference={reference} metric={metric} />)}
      </PhoneCarousel>
    </section>
  );
}

export function RelatedSmartphones({
  phones, device, price, productName, selectedPrice, selectedVariant, variantIndex, compareLimit,
}) {
  const reference = useMemo(() => {
    const id = device?.product_id ?? device?.productId ?? device?.id;
    return {
      id, name: productName, variantIndex, price: selectedPrice,
      specs: competitorSpecs(device, selectedPrice, selectedVariant),
      canCompare: Number(id) > 0 && compareLimit >= 2 && comparisonLimit(device) >= 2,
    };
  }, [device, productName, selectedPrice, selectedVariant, variantIndex, compareLimit]);
  const { brand, segment, sameBrand, samePrice } = useMemo(
    () => selectRelatedPhones(phones, device, price),
    [phones, device, price],
  );
  if (!sameBrand.length && !samePrice.length) return null;

  return (
    <div id="related-smartphones" className="mx-device-wrap mx-related">
      <RelatedRow
        title={<>More from <span>{brand}</span></>}
        reference={reference}
        items={sameBrand}
      />
      <RelatedRow
        title={<>More phones {segment?.startsWith("₹") && "in "}<span>{segment?.toLowerCase()}</span></>}
        reference={reference}
        items={samePrice}
      />
    </div>
  );
}

function PhoneBrowseHeading({ id, category, to }) {
  const byPrice = category === "Price";
  return <PhoneSectionHeading id={id} title="Phones by" accent={byPrice ? "budget" : "brand"}
    to={to} action={byPrice ? "All phones" : "All brands"} />;
}

export function SmartphoneBrowsing({ phones, brands, recentlyViewed }) {
  const popularBrands = useMemo(() => selectPhoneBrands(phones, brands), [phones, brands]);

  return (
    <>
      <NewsPhoneBrowse compact heading={PhoneBrowseHeading} brands={popularBrands} className="mx-device-wrap mx-phone-browse" />
      <div className="mx-device-wrap mx-phone-collections">
        <RecentlyViewedPhones recentlyViewed={recentlyViewed} phones={phones} />
        <TrendingPhones phones={phones} />
        <MostSearchedPhones phones={phones} />
      </div>
    </>
  );
}
