import { createElement, useEffect, useMemo, useRef, useState } from "react";
import {
  LuLayoutGrid, LuList, LuBatteryCharging, LuCamera, LuCheck, LuChevronDown, LuCpu,
  LuMemoryStick, LuSearch, LuSlidersHorizontal, LuSmartphone, LuX, LuSignal, LuActivity,
} from "react-icons/lu";
import { CompareBar, ProductCard } from "../Home/HomeProducts";
import { useCatalogFeed } from "../Home/homeCatalog";
import { TRENDING_PHONES_ENDPOINT } from "../../utils/smartphoneDiscovery";
import { featureLabels, filterPhones, finderCatalog, finderDefaults } from "./finderCatalog.js";
import { FINDER_PAGE_SIZE, finderListJson } from "./finderModels";
import "../Home/home.css";
import "../../styles/finder-catalog.css";

const shortcuts = { fiveG: LuSignal, oled: LuSmartphone, camera: LuCamera, battery: LuBatteryCharging, smooth: LuActivity };
const prices = [10000, 15000, 20000, 30000, 50000, 75000];
const toggle = (list, key) => list.includes(key) ? list.filter(k => k !== key) : [...list, key];
const invalid = ({ min, max }) => max !== "" && Number(max) < Number(min);

function Group({ name, children }) {
  return (
    <details open className="fc-group">
      <summary>{name}<LuChevronDown /></summary>
      {children}
    </details>
  );
}

function Filters({ filters, update, brands, reset, limit }) {
  const [search, setSearch] = useState("");
  const shown = brands.filter(([name]) => name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <div className="fc-filters-title">
        <h2><LuSlidersHorizontal />Filters</h2>
        <button type="button" onClick={() => { reset(); setSearch(""); }}>Clear all</button>
      </div>
      <Group name="Starting price">
        <div className="fc-amounts">
          {["min", "max"].map(key => (
            <label key={key}>₹
              <input type="text" inputMode="numeric" maxLength={7}
                aria-label={key === "min" ? "Minimum price" : "Maximum price"}
                placeholder={key === "min" ? "Min" : "Max"}
                value={filters[key]} onChange={e => update({ [key]: e.target.value.replace(/\D/g, "") })} />
            </label>
          ))}
        </div>
        <input className="fc-range" type="range" aria-label="Maximum price slider" min="0" max={limit}
          step="500" value={filters.max || limit}
          style={{ "--progress": Math.min(100, (filters.max || limit) / limit * 100) + "%" }}
          onChange={e => update({ max: e.target.valueAsNumber === limit ? "" : e.target.value })} />
        {invalid(filters) && <p role="alert">Minimum price exceeds maximum.</p>}
        <div className="fc-presets">
          {prices.map(price => {
            const active = !Number(filters.min) && Number(filters.max) === price;
            return <button key={price} type="button" aria-pressed={active}
              onClick={() => update({ min: "", max: active ? "" : String(price) })}>Up to ₹{price / 1000}k</button>;
          })}
        </div>
      </Group>
      <Group name="Brand">
        <label className="fc-search"><LuSearch /><input value={search} type="search" placeholder="Search brands"
          aria-label="Search brands" onChange={e => setSearch(e.target.value)} /></label>
        <div className="fc-brands">
          {shown.map(([brand, count]) => (
            <label key={brand}><input type="checkbox" checked={filters.brands.includes(brand)}
              onChange={() => update({ brands: toggle(filters.brands, brand) })} />
              {brand}<small>{count}</small>
            </label>
          ))}
          {!shown.length && <p>No matching brands</p>}
        </div>
      </Group>
      <Group name="RAM">
        <p className="fc-help">Based on the highest RAM option. Higher configurations may cost more.</p>
        <div className="fc-presets">
          {[4, 6, 8, 12].map(ram => <button type="button" key={ram} aria-pressed={filters.ram === ram}
            onClick={() => update({ ram: filters.ram === ram ? 0 : ram })}>{ram} GB+</button>)}
        </div>
      </Group>
      <Group name="Features">
        {Object.entries(featureLabels).map(([key, name]) => (
          <label key={key}><input type="checkbox" checked={filters.features.includes(key)}
            onChange={() => update({ features: toggle(filters.features, key) })} />{name}</label>
        ))}
      </Group>
    </>
  );
}

function FinderSpecs({ item, grid }) {
  const { processor, panel, hz, mp, ram, mah } = item;
  const chip = processor.replace(/^(Qualcomm|MediaTek) /i, "").replace(/ Mobile Platform$/i, "");
  const specs = [
    [LuCpu, grid ? chip : processor],
    [LuSmartphone, [panel, hz && hz + " Hz"].filter(Boolean).join(" \u00b7 ")],
    [LuBatteryCharging, mah && mah.toLocaleString("en-IN") + " mAh"],
    [LuCamera, mp && mp + " MP" + (grid ? "" : " rear camera")],
    [LuMemoryStick, ram && "Up to " + ram + " GB RAM"],
  ];
  return (
    <ul className="fc-specs">
      {specs.filter(([, value]) => value).map(([icon, text]) => (
        <li key={text}>{createElement(icon, { "aria-hidden": true })}{text}</li>
      ))}
    </ul>
  );
}

export default function FinderCatalog({ visible = true }) {
  const inventory = useCatalogFeed("/smartphones");
  const ranking = useCatalogFeed(TRENDING_PHONES_ENDPOINT);
  const [filters, setFilters] = useState(finderDefaults);
  const [sort, setSort] = useState("popular");
  const [grid, setGrid] = useState(true);
  const [count, setCount] = useState(FINDER_PAGE_SIZE);
  const [chosen, setChosen] = useState([]);
  const dialog = useRef(null);
  const list = useRef(null);
  const phones = useMemo(() => finderCatalog(inventory.data, ranking.data), [inventory.data, ranking.data]);
  const results = useMemo(() => filterPhones(phones, filters, sort), [phones, filters, sort]);
  const displayed = useMemo(() => results.slice(0, count), [results, count]);
  const listJson = useMemo(() => visible ? finderListJson(displayed) : null, [displayed, visible]);
  const brands = useMemo(() => {
    const totals = new Map();
    for (const { brand } of phones) if (brand) totals.set(brand, (totals.get(brand) || 0) + 1);
    return [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [phones]);
  const limit = Math.max(100000, ...phones.map(phone => Math.ceil(phone.price / 5000) * 5000));
  const update = changes => {
    setFilters(current => ({ ...current, ...changes }));
    setCount(FINDER_PAGE_SIZE);
  };
  const reset = () => update(finderDefaults);
  const togglePhone = item => setChosen(current => current.some(entry => entry.id === item.id)
    ? current.filter(entry => entry.id !== item.id) : current.length < 3 ? [...current, item] : current);
  const active = [
    ...filters.brands.map(name => [name, { brands: toggle(filters.brands, name) }]),
    ...filters.features.map(key => [featureLabels[key], { features: toggle(filters.features, key) }]),
  ];
  if (filters.min || filters.max) active.push([
    (filters.min ? "₹" + Number(filters.min).toLocaleString("en-IN") : "₹0") +
      (filters.max ? " – ₹" + Number(filters.max).toLocaleString("en-IN") : "+"),
    { min: "", max: "" },
  ]);
  if (filters.ram) active.push([filters.ram + " GB+ RAM", { ram: 0 }]);
  const filterProps = { filters, brands, limit, reset, update };
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 901px)");
    const close = () => { if (wide.matches) dialog.current?.close(); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <div className="fc">
      <div className="fc-shortcuts">
        <strong>Quick filters</strong>
        {Object.entries(shortcuts).map(([key, icon]) => (
          <button key={key} type="button" aria-pressed={filters.features.includes(key)}
            onClick={() => update({ features: toggle(filters.features, key) })}>
            {createElement(filters.features.includes(key) ? LuCheck : icon)}{featureLabels[key]}
          </button>
        ))}
      </div>
      <div className="fc-layout">
        <aside className="fc-filters"><Filters {...filterProps} /></aside>
        <dialog ref={dialog} className="fc-sheet" aria-label="Filter phones">
          <div className="fc-sheet-scroll"><Filters {...filterProps} /></div>
          <div className="fc-sheet-actions">
            <button type="button" onClick={() => dialog.current.close()}>Close</button>
            <button type="button" className="fc-primary" onClick={() => {
              dialog.current.close();
              list.current.scrollIntoView({ block: "start" });
            }}>Show {results.length} phones</button>
          </div>
        </dialog>
        <section ref={list} className="fc-results" aria-label="Phone results">
          <div className="fc-toolbar">
            <h2 aria-live="polite">{inventory.loading ? "Loading…" : <><span>{results.length}</span> {results.length === 1 ? "phone" : "phones"}<span className="fc-found"> found</span></>}</h2>
            <label className="fc-search"><LuSearch /><input type="search" value={filters.query}
              aria-label="Search phones" placeholder="Search phones" onChange={e => update({ query: e.target.value })} /></label>
            <button className="fc-mobile" type="button" onClick={() => dialog.current.showModal()}>
              <LuSlidersHorizontal />Filters {active.length || ""}
            </button>
            <select aria-label="Sort phones" value={sort} onChange={e => { setSort(e.target.value); setCount(FINDER_PAGE_SIZE); }}>
              <option value="popular">{ranking.data ? "Trending" : "Default"}</option>
              <option value="new">Newest</option>
              <option value="score">Top scores</option>
              <option value="low">Price ↑</option>
              <option value="high">Price ↓</option>
            </select>
            <div className="fc-views" role="group" aria-label="Results layout">
              <button type="button" aria-label="Grid view" title="Grid view" aria-pressed={grid}
                onClick={() => setGrid(true)}><LuLayoutGrid /></button>
              <button type="button" aria-label="List view" title="List view" aria-pressed={!grid}
                onClick={() => setGrid(false)}><LuList /></button>
            </div>
          </div>
          {active.length > 0 && <div className="fc-active">
            {active.map(([label, changes]) => <button type="button" key={label} onClick={() => update(changes)}
              aria-label={"Remove " + label}>{label}<LuX /></button>)}
            <button type="button" onClick={reset}>Clear all</button>
          </div>}
          {listJson && <script type="application/ld+json">{listJson}</script>}
          {displayed.length > 0 && (
            <div className={grid ? "fc-products fc-grid" : "fc-products fc-list"}>
              {displayed.map((item, i) => (
                <ProductCard key={item.id} item={item} eager={i < 4}
                  comparison={{ items: chosen, toggle: togglePhone }}>
                  <FinderSpecs item={item} grid={grid} />
                </ProductCard>
              ))}
            </div>
          )}
          {inventory.loading && <div className="fc-placeholder" aria-hidden="true" />}
          {!inventory.loading && !results.length && <div className="fc-empty">
            <h3>{!inventory.data ? "Couldn’t load phones" : "No phones match these filters"}</h3>
            <button type="button" onClick={inventory.data ? reset : inventory.retry}>{inventory.data ? "Clear filters" : "Try again"}</button>
          </div>}
          {results.length > count && <button type="button" className="fc-next" onClick={() => setCount(count + FINDER_PAGE_SIZE)}>
            Show more phones <LuChevronDown />
          </button>}
        </section>
      </div>
      {chosen.length > 0 && <div className="mxh"><CompareBar items={chosen} toggle={togglePhone} clear={() => setChosen([])} /></div>}
    </div>
  );
}
