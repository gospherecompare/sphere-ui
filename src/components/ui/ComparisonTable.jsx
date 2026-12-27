import React, { useEffect, useRef, useState } from "react";
import {
  FiArrowUp, FiArrowUpRight, FiBattery, FiBox, FiCamera, FiCheck, FiChevronDown,
  FiCpu, FiGrid, FiHeadphones, FiInfo, FiLayers, FiMonitor, FiShoppingBag,
  FiSliders, FiTag, FiWifi, FiX,
} from "react-icons/fi";
import { ProductImage } from "../Home/HomeProducts";
import { priceGap } from "../../utils/compareDevices";
import "../../styles/compare-results.css";

const icons = {
  key: FiGrid, prices: FiShoppingBag, general: FiInfo, display: FiMonitor,
  body: FiBox, processor: FiCpu, battery: FiBattery, camera: FiCamera,
  network: FiWifi, features: FiLayers, audio: FiHeadphones,
};
const priceSection = { id: "prices", label: "Prices" };

export function SpecList({ children, limit = 3, moreLabel }) {
  const [open, setOpen] = useState(false);
  const items = React.Children.toArray(children);
  return (
    <div className="mx-spec-list">
      {items.slice(0, open ? items.length : limit).map((item, index) => <div key={index}>{item}</div>)}
      {items.length > limit && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : moreLabel || "+" + (items.length - limit) + " more"} <FiChevronDown />
        </button>
      )}
    </div>
  );
}

function DifferencesToggle({ checked, onChange }) {
  return (
    <label className="mx-differences">
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span aria-hidden="true" />
      Differences only
    </label>
  );
}

function ModelSummary({ cards, onRemove, toggle }) {
  const gap = priceGap(cards);
  const lowest = gap > 0 ? Math.min(...cards.map((card) => card.amount)) : null;
  return (
    <div className="mx-models">
      {cards.map((card, index) => (
        <article key={card.id} className="mx-model">
          {cards.length > 2 && index > 0 && <span className="mx-versus" aria-hidden="true">VS</span>}
          {card.score > 0 && (
            <span className="mx-model-score" role="img" aria-label={`MobilesX score ${Math.round(card.score)} out of 100`}
              title="MobilesX score out of 100" style={{ "--score": card.score + "%" }}>
              {Math.round(card.score)}
            </span>
          )}
          <button type="button" className="mx-model-remove" onClick={() => onRemove(card.id)} aria-label={`Remove ${card.name}`}>
            <FiX />
          </button>
          <div className="mx-model-image"><ProductImage item={card} size={360} eager /></div>
          <h2>{card.name}</h2>
          <strong className="mx-model-price">{card.price}</strong>
          <div className="mx-model-variant">{card.variant}</div>
        </article>
      ))}
      <div className="mx-price-summary">
        {cards.length === 2 && <span className="mx-versus" aria-hidden="true">VS</span>}
        <div>
          {gap == null ? <><FiLayers />{cards.length} devices</> : (
            <><FiTag /><span>Price gap</span><strong>₹{gap.toLocaleString("en-IN")}</strong></>
          )}
        </div>
        {cards.length > 2 && lowest != null && (
          <div className="mx-lowest-price">
            <FiCheck aria-hidden="true" /> Lowest price <strong>₹{lowest.toLocaleString("en-IN")}</strong>
          </div>
        )}
        {toggle}
      </div>
    </div>
  );
}

function StoreRows({ cards, stores }) {
  return stores.map((name) => {
    const logo = /^(amazon|flipkart)$/i.test(name);
    return (
      <tr key={name}>
        <th scope="row">
          {logo ? <img className="mx-store-logo" src={"/asset/" + name.toLowerCase() + ".svg"} alt={name} /> : name}
        </th>
        {cards.map((card) => {
          const store = card.stores.find((offer) => offer.storeName === name);
          return (
            <td key={card.id}>
              {!store ? <span className="mx-missing">Not listed</span> : store.url ? (
                <a href={store.url} target="_blank" rel="nofollow sponsored noopener noreferrer"
                  aria-label={`${card.name} at ${name} ${store.label || "View offer"}`}>
                  {store.label || "View offer"} <FiArrowUpRight />
                </a>
              ) : store.label}
            </td>
          );
        })}
      </tr>
    );
  });
}

function SpecCell({ value }) {
  return (
    <td>
      {value == null || value === "" ? <span className="mx-missing" aria-label="Not listed">—</span>
        : value === "Yes" ? <span className="mx-spec-yes"><FiCheck /> Yes</span>
        : value}
    </td>
  );
}

function CameraRows({ row, cards }) {
  const [expanded, setExpanded] = useState(false);
  const preview = row.fields.length === 4 ? 4 : 3;
  const extra = row.fields.length - preview;
  const visible = expanded ? row.fields : row.fields.slice(0, preview);
  return (
    <>
      <tr className="mx-camera-heading">
        <th colSpan={cards.length + 1}>
          {row.label}
          {extra > 0 && (
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
              aria-label={`${expanded ? "Show fewer" : "Show all"} ${row.label} details`}>
              {expanded ? "Show less" : `+${extra} more`} <FiChevronDown />
            </button>
          )}
        </th>
      </tr>
      {visible.map(({ key, group, label, values }) => (
        <tr key={key} className="mx-camera-field">
          <th scope="row">
            <span className="sr-only">{row.label} </span>
            {group && <small>{group}</small>}
            {label}
          </th>
          {cards.map((card, index) => <SpecCell key={card.id} value={values[index]} />)}
        </tr>
      ))}
    </>
  );
}

function SpecRows({ section, cards, getValue }) {
  return section.rows.map((row, index) => {
    if (row.fields) return <CameraRows key={row.rowKey} row={row} cards={cards} />;
    const values = cards.map((card) => getValue(row, card.device));
    if (values.every((value) => value.missingValue)) return null;
    return (
      <tr key={row.rowKey}>
        <th scope="row">
          {row.groupLabel && section.rows[index - 1]?.groupLabel !== row.groupLabel && <small>{row.groupLabel}</small>}
          {row.label}
        </th>
        {cards.map((card, i) => (
          <SpecCell key={card.id} value={values[i].missingValue ? null : values[i].renderedValue} />
        ))}
      </tr>
    );
  });
}

export function ComparisonTable({ cards, sections, getValue, onRemove, hideCommon, onHideCommon }) {
  const [collapsed, setCollapsed] = useState({});
  const [current, setCurrent] = useState("");
  const [pinned, setPinned] = useState(false);
  const dock = useRef(null);
  const jumpTarget = useRef(null);
  const stores = [...new Set(cards.flatMap((card) => card.stores.map((store) => store.storeName)))];
  const groups = [...sections];
  groups.splice(groups[0]?.id === "key" ? 1 : 0, 0, priceSection);
  const groupIds = groups.map((section) => section.id).join(",");
  const toggle = <DifferencesToggle checked={hideCommon} onChange={onHideCommon} />;

  // Keep the selected tab and model names aligned as the site header hides
  // and reappears. The compact strip never changes document height.
  useEffect(() => {
    const bar = dock.current;
    const nodes = groupIds.split(",").map((id) => document.getElementById("mx-spec-" + id));
    const update = () => {
      if (jumpTarget.current && Math.abs(window.scrollY - jumpTarget.current.y) > 1) {
        jumpTarget.current = null;
      }
      const offset = parseFloat(getComputedStyle(bar).top) || 0;
      setPinned(bar.getBoundingClientRect().top <= offset + 1);
      const edge = offset + bar.offsetHeight + 6;
      const active = nodes.filter((node) => node.getBoundingClientRect().top <= edge).at(-1) || nodes[0];
      setCurrent(active.dataset.section);
    };
    update();
    // On mobile the site header changes its offset just after a jump.
    // Correct only that jump, never a subsequent manual scroll.
    const observer = new MutationObserver(() => {
      const target = jumpTarget.current;
      if (target && target.offset !== getComputedStyle(bar).top) {
        jumpTarget.current = null;
        if (target.node.isConnected && Math.abs(window.scrollY - target.y) <= 1) {
          target.node.scrollIntoView({ block: "start", behavior: "instant" });
        }
      }
      update();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      jumpTarget.current = null;
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [groupIds]);

  useEffect(() => {
    const tab = dock.current.querySelector('[aria-current="true"]');
    if (!tab) return;
    const nav = tab.parentElement;
    const reveal = () => {
      const left = tab.offsetLeft - nav.offsetLeft;
      if (left < nav.scrollLeft || left + tab.offsetWidth > nav.scrollLeft + nav.clientWidth) {
        nav.scrollLeft = left - (nav.clientWidth - tab.offsetWidth) / 2;
      }
    };
    reveal();
    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [current]);

  const jump = (id) => {
    setCollapsed((previous) => ({ ...previous, [id]: false }));
    requestAnimationFrame(() => {
      const node = document.getElementById("mx-spec-" + id);
      if (!node || !dock.current) return;
      const offset = getComputedStyle(dock.current).top;
      node.scrollIntoView({ block: "start", behavior: "instant" });
      jumpTarget.current = { node, offset, y: window.scrollY };
    });
  };

  return (
    <div id="compare-spec-workspace" className="mx-compare-table" data-count={cards.length}
      data-type={cards[0]?.type} style={{ "--models": cards.length }}>
      <ModelSummary cards={cards} onRemove={onRemove} toggle={toggle} />
      <div ref={dock} className="mx-compare-dock" data-pinned={pinned}>
        <nav aria-label="Comparison sections">
          {groups.map(({ id, label }) => (
            <button type="button" key={id} aria-current={current === id ? "true" : undefined} onClick={() => jump(id)}>
              {id === "key" ? "Key specs" : label}
            </button>
          ))}
        </nav>
        <div className="mx-compact-models">
          {toggle}
          {cards.map((card) => (
            <button type="button" key={card.id} onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}
              title={`Back to ${card.name}`}>
              <ProductImage item={card} size={88} />
              <span>{card.name}</span><FiArrowUp />
            </button>
          ))}
        </div>
      </div>
      {groups.map((section) => {
        const { id, label } = section;
        const Icon = icons[id] || FiSliders;
        const rows = id === "prices" ? stores : section.rows;
        return (
          <section key={id} id={"mx-spec-" + id} data-section={id} className="mx-spec-block">
            <h2>
              <button type="button" aria-expanded={!collapsed[id]} aria-controls={"mx-rows-" + id}
                onClick={() => setCollapsed((previous) => ({ ...previous, [id]: !previous[id] }))}>
                <Icon />{label}<small>{rows.length}</small><FiChevronDown />
              </button>
            </h2>
            <table id={"mx-rows-" + id} hidden={collapsed[id]} aria-label={label}>
              <thead className="sr-only">
                <tr><th scope="col">{label}</th>{cards.map((card) => <th scope="col" key={card.id}>{card.name}</th>)}</tr>
              </thead>
              <tbody>
                {id === "prices" ? <StoreRows cards={cards} stores={stores} /> : <SpecRows section={section} cards={cards} getValue={getValue} />}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
