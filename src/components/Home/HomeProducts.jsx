import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiActivity, FiArrowRight, FiBattery, FiCalendar, FiCheck, FiChevronLeft, FiChevronRight,
  FiCpu, FiMonitor, FiSmartphone, FiTv, FiX,
} from "react-icons/fi";
import { buildCanonicalComparePathFromDevices } from "../../utils/compareRoutes";
import { formatPrice, formatLaunchDate } from "./homeData";
import { priceDifference } from "./homeCatalog";

export function ProductImage({ item, size = 440, eager = false }) {
  const [failed, setFailed] = useState("");
  const source = typeof item.image === "string" ? item.image : "";
  const small = source.replace("/image/upload/", "/image/upload/e_trim/c_limit,w_" + size + ",h_" + size + ",q_auto,f_auto/");
  if (!source || failed === source) {
    return item.type === "tvs" || item.type === "tv" ? <FiTv aria-hidden="true" /> : <FiSmartphone aria-hidden="true" />;
  }
  const src = small === failed ? source : small;
  return <img alt="" loading={eager ? "eager" : "lazy"} decoding="async" src={src} onError={() => setFailed(src)} />;
}

export function SectionHeading({ title, link, label = "View all", children }) {
  return (
    <div className="mxh-heading">
      <h2>{title}</h2>
      {link && <Link to={link} aria-label={label + " – " + title}>{label} <FiArrowRight /></Link>}
      {children}
    </div>
  );
}

export function ScoreRing({ score }) {
  const label = "MobilesX score " + score + " out of 100";
  return (
    <span className="mxh-score" role="img" aria-label={label} title={label}>
      <svg aria-hidden="true" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="16" />
        <circle cx="18" cy="18" r="16" pathLength="100" strokeDasharray={score + " 100"} />
      </svg>
      {score}
    </span>
  );
}

function compactSpecs({ battery, refresh }) {
  const mah = battery?.match(/([\d,]+)\s*mAh/i)?.[1];
  const hz = refresh.match(/[\d.]+\s*Hz/gi)?.at(-1)?.replace(/\s*Hz/i, " Hz");
  return { capacity: mah ? mah + " mAh" : battery, rate: hz || refresh };
}

function ProductSpecs({ item, latest }) {
  const { battery, panel, processor, refresh, size } = item.specs;
  const chip = processor?.replace(/^(Qualcomm|MediaTek) /i, "").replace(/ Mobile Platform$/i, "");
  const { capacity, rate } = compactSpecs(item.specs);
  return (
    <div className="mxh-specs">
      {latest && item.launchDate && <p><FiCalendar /> Launched {formatLaunchDate(item.launchDate)}</p>}
      {!latest && chip && <p title={processor}><FiCpu /> <span>{chip}</span></p>}
      <div>
        {size && <span><FiMonitor />{size.replace(/\s*inch(es)?$/i, "″")}</span>}
        {panel && <span>{panel}</span>}
        {battery && <span title={battery} aria-label={"Battery " + battery}>
          <FiBattery />{capacity}
        </span>}
        {refresh && <span title={refresh} aria-label={"Refresh rate " + refresh}>
          <FiActivity />{rate}
        </span>}
      </div>
    </div>
  );
}

export function ProductCard({ item, comparison, eager, latest, children }) {
  const selected = comparison?.items.some((entry) => entry.id === item.id);
  const full = comparison?.items.length >= 3 && !selected;
  return (
    <article className="mxh-card" data-selected={selected || undefined}>
      {item.type === "smartphones" && (
        <div className="mxh-card-tools">
          {item.score != null && <ScoreRing score={item.score} />}
          {item.canCompare && comparison && (
            <button type="button" aria-pressed={selected} disabled={full}
              aria-label={"Compare " + item.name} onClick={() => comparison.toggle(item)}>
              <span aria-hidden="true">{selected && <FiCheck />}</span>
              {selected ? "Selected" : "Compare"}
            </button>
          )}
        </div>
      )}
      <Link to={item.path} className="mxh-product" title={item.name}>
        <div className="mxh-media">
          <ProductImage item={item} eager={eager} />
        </div>
        <h3>{item.name}</h3>
        <strong>{formatPrice(item.price)}</strong>
        {children ?? <ProductSpecs item={item} latest={latest} />}
      </Link>
    </article>
  );
}

export function ProductShelf({ title, link, items, comparison, loading, retry, latest = false, tv = false, eager = false }) {
  const track = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const first = items[0]?.path;

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    row.scrollLeft = 0;
    const update = () => {
      const start = row.scrollLeft <= 2;
      const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
      setEdges((prev) => prev.start === start && prev.end === end ? prev : { start, end });
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update);
    update();
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [first, items.length, link]);

  const move = (direction) => {
    const row = track.current;
    const step = row.children[1].offsetLeft - row.children[0].offsetLeft;
    row.scrollBy({ left: direction * step * Math.round(row.clientWidth / step) });
  };
  return (
    <section className={"mxh-block mxh-shelf" + (tv ? " mxh-tvs" : "")} aria-label={title}>
      <SectionHeading title={title} link={link}>
        {items.length > 1 && !(edges.start && edges.end) && (
          <div className="mxh-arrows">
            <button type="button" disabled={edges.start} aria-label={"Previous " + title} onClick={() => move(-1)}><FiChevronLeft /></button>
            <button type="button" disabled={edges.end} aria-label={"Next " + title} onClick={() => move(1)}><FiChevronRight /></button>
          </div>
        )}
      </SectionHeading>
      {items.length ? (
        <div className="mxh-track" ref={track}>
          {items.slice(0, 12).map((item, index) => (
            <ProductCard key={item.path} item={item} comparison={comparison} latest={latest} eager={eager && index < 5} />
          ))}
        </div>
      ) : loading ? (
        <div className="mxh-track" role="status" aria-label="Loading products">
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="mxh-placeholder" />)}
        </div>
      ) : (
        <div className="mxh-empty">
          {retry ? "Products are temporarily unavailable." : "No phones found at this price."}
          {retry && <button type="button" onClick={retry}>Try again</button>}
        </div>
      )}
    </section>
  );
}

function ComparisonLink({ items, children, className, label }) {
  const initialProducts = items.map((phone) => ({
    ...phone.raw, id: phone.id, name: phone.name, productType: "smartphone",
  }));
  return (
    <Link className={className} aria-label={label} to={buildCanonicalComparePathFromDevices({ devices: items })}
      state={{ initialProducts }}>
      {children}
    </Link>
  );
}

export function CompareBar({ items, toggle, clear }) {
  if (!items.length) return null;
  return (
    <aside className="mxh-bar" aria-label="Phone comparison">
      <div className="mxh-bar-items">
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => toggle(item)} aria-label={"Remove " + item.name} title={item.name}>
            <ProductImage item={item} size={88} />
            <FiX />
          </button>
        ))}
      </div>
      <strong role="status">{items.length === 1 ? "Add another phone" : items.length + " of 3 selected"}</strong>
      <button type="button" onClick={clear}>Clear</button>
      {items.length > 1
        ? <ComparisonLink items={items} className="mxh-action">Compare <FiArrowRight /></ComparisonLink>
        : <button className="mxh-action" disabled>Compare</button>}
    </aside>
  );
}

function ComparisonPreview({ items }) {
  const [left, right] = items;
  const gap = priceDifference(left, right);
  const [first, second] = items.map((phone) => compactSpecs(phone.specs));
  const hasScores = left.score != null && right.score != null;
  return (
    <ComparisonLink items={items} className="mxh-pair" label={"Compare " + left.name + " and " + right.name}>
      <div className="mxh-matchup">
        {items.map((phone) => (
          <div className="mxh-contender" key={phone.id}>
            <ProductImage item={phone} size={320} />
            <h3>{phone.name}</h3>
            <strong>{phone.price > 0 && <small>From </small>}{formatPrice(phone.price)}</strong>
          </div>
        ))}
        <span className="mxh-versus" aria-hidden="true">VS</span>
      </div>
      <div className="mxh-pair-stats">
        {hasScores && (
          <div>
            <ScoreRing score={left.score} />
            <span>Out of 100</span>
            <ScoreRing score={right.score} />
          </div>
        )}
        {first.capacity && second.capacity && (
          <div>
            <b title={left.specs.battery}>{first.capacity}</b>
            <span>Battery</span>
            <b title={right.specs.battery}>{second.capacity}</b>
          </div>
        )}
        {first.rate && second.rate && (
          <div>
            <b title={left.specs.refresh}>{first.rate}</b>
            <span>Max refresh</span>
            <b title={right.specs.refresh}>{second.rate}</b>
          </div>
        )}
      </div>
      <div className="mxh-pair-action">
        {gap && <span>{gap}</span>}
        <strong>Compare specs <FiArrowRight /></strong>
      </div>
    </ComparisonLink>
  );
}

export function PopularComparisons({ pairs }) {
  if (!pairs.length) return null;
  return (
    <section className="mxh-block">
      <SectionHeading title="Popular comparisons" link="/popular-comparisons" />
      <div className="mxh-pairs">
        {pairs.map((items) => (
          <ComparisonPreview key={items.map((p) => p.id).join("-")} items={items} />
        ))}
      </div>
    </section>
  );
}
