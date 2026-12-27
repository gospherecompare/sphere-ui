import { useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiGrid, FiSearch, FiX } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi2";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../../utils/mobileNavigation";
import { formatPrice } from "./homeData";
import { searchCatalog, searchCollection } from "./homeCatalog";
import { ProductImage } from "./HomeProducts";

function openAssistant(prompt = "") {
  window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT, { detail: { prompt } }));
}

function ProductSearch({ phones, tvs, loading }) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const text = input.trim();
  const show = open && Boolean(text);
  const field = useRef(null);
  const id = useId();
  const navigate = useNavigate();
  const collection = show && searchCollection(phones, text);
  const results = show ? searchCatalog([...phones, ...tvs], text).slice(0, collection ? 4 : 5) : [];
  if (collection) results.unshift(collection);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const submit = (event) => {
    event.preventDefault();
    field.current?.focus();
    if (!show) {
      setOpen(true);
      return;
    }
    const item = results[active] || results[0];
    if (item) {
      close();
      navigate(item.path);
    }
  };

  return (
    <form
      role="search"
      className="mxh-search"
      onSubmit={submit}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          field.current?.focus();
          close();
        }
      }}
    >
      <FiSearch aria-hidden="true" />
      <input
        ref={field}
        role="combobox"
        aria-label="Search phones, brands or TVs"
        aria-expanded={show}
        aria-autocomplete="list"
        aria-controls={show ? id : undefined}
        aria-activedescendant={results[active] ? id + active : undefined}
        autoComplete="off"
        maxLength={140}
        placeholder="Search phones, brands or TVs"
        value={input}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setInput(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={(event) => {
          if (!["ArrowUp", "ArrowDown"].includes(event.key) || !results.length) return;
          event.preventDefault();
          const direction = event.key === "ArrowDown" ? 1 : -1;
          const next = active < 0 && direction < 0
            ? results.length - 1
            : (active + direction + results.length) % results.length;
          setActive(next);
          document.getElementById(id + next)?.scrollIntoView({ block: "nearest" });
        }}
      />
      {text && (
        <button type="button" className="mxh-clear" aria-label="Clear search" onClick={() => {
          setInput(""); setActive(-1); field.current?.focus();
        }}>
          <FiX />
        </button>
      )}
      <button className="mxh-submit" aria-label="Search products">
        <span>Search</span><FiArrowRight aria-hidden="true" />
      </button>
      {show && (
        <div className="mxh-suggestions" onMouseDown={(event) => event.preventDefault()}>
          <div id={id} role="listbox" aria-label="Product matches">
            {results.map((item, index) => (
              <Link key={item.path} id={id + index} role="option" aria-selected={active === index}
                to={item.path} onClick={close} onMouseEnter={() => setActive(index)}>
                {item === collection ? <FiGrid aria-hidden="true" /> : <ProductImage item={item} size={90} />}
                <strong>{item.name}</strong>
                {item === collection && <span><FiArrowRight /></span>}
                {item.price > 0 && <span>{formatPrice(item.price)}</span>}
              </Link>
            ))}
          </div>
          {!results.length && <p role="status">{loading ? "Searching…" : "No matching products. Try a model, brand or budget."}</p>}
          <button type="button" onClick={() => { close(); openAssistant(text); }}>
            <HiOutlineSparkles aria-hidden="true" /> Ask MobilesX about “<span>{text}</span>” <FiArrowRight />
          </button>
        </div>
      )}
    </form>
  );
}

export function HandsetArt() {
  return (
    <div className="mxh-art" aria-hidden="true">
      <div className="mxh-orbit" />
      <div className="mxh-handsets">
        <div className="mxh-galaxy"><img src="/home/galaxy-s26-ultra.webp" alt="" /></div>
        <div className="mxh-pixel"><img src="/home/pixel-10.png" alt="" /></div>
        <div className="mxh-apple"><img src="/home/iphone-17-pro-max.webp" alt="" fetchpriority="high" /></div>
      </div>
    </div>
  );
}

export default function HomeSearch({ catalog }) {
  const { mostSearched } = catalog;
  return (
    <section className="mxh-hero" aria-labelledby="mxh-title">
      <HandsetArt />
      <div className="mxh-hero-copy">
        <h1 id="mxh-title">Find your next phone<span>.</span></h1>
        <p>Explore prices, compare specs and find the right fit for your budget.</p>
        <ProductSearch phones={catalog.phones} tvs={catalog.tvs} loading={catalog.loading || catalog.tvLoading} />
        <div className="mxh-hero-links">
          {mostSearched.length > 0 ? (
            <>
              <span title="Most searched phones in the last 30 days">Most searched</span>
              {mostSearched.map((item) => (
                <Link key={item.id} to={item.path} title={item.name}>
                  {item.name.replace(/^(Apple|Samsung) /, "")}
                </Link>
              ))}
            </>
          ) : (
            <>
              <span>Explore</span>
              <Link to="/smartphones">All phones</Link>
              <Link to="/smartphones/filter/new">New launches</Link>
              <Link to="/tvs">Smart TVs</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
