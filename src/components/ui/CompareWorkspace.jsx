import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaChevronDown, FaExchangeAlt, FaSearch, FaTimes } from "react-icons/fa";

export function CompareHeader({ count, limit, title, description, phone, onAdd, onShare, onClear }) {
  return (
    <header className="mb-5 flex min-w-0 flex-col gap-3 border-b border-slate-200 px-4 pb-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-0 sm:pb-5">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="mb-1 text-xs font-medium text-slate-400 sm:text-sm">
          <Link to="/" className="text-blue-600 hover:underline">Home</Link>
          <span className="px-2">/</span>Compare
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {title || (phone ? "Compare Phones Your Way" : "Compare Devices Side by Side")}
        </h1>
        <p className="mt-1 text-sm leading-5 text-slate-500 sm:text-base">
          {description || `Compare prices, specifications and features side by side to find the right ${phone ? "phone" : "device"} for you.`}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
        <div className="text-xs font-medium text-slate-500 sm:text-sm">
          <span aria-live="polite">{count} of {limit} selected</span>
          {count > 0 && (
            <div className="mt-1 flex gap-3 text-xs font-semibold text-blue-700">
              <button type="button" onClick={onShare}>Share</button>
              <button type="button" onClick={onClear}>Clear</button>
            </div>
          )}
        </div>
        <button type="button" onClick={onAdd} disabled={count >= limit} className="mx-compare-add">
          <span aria-hidden="true" className="text-lg leading-none">+</span> Add {phone ? "Phone" : "Device"}
        </button>
      </div>
    </header>
  );
}

function ExchangeIcon() {
  return (
    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center justify-self-center rounded-full border border-blue-200 bg-blue-50 text-blue-600 shadow-sm">
      <FaExchangeAlt className="text-xs" />
    </span>
  );
}

function ProductSearch({ picker, inline = false, onPick }) {
  const { items, query, onQuery, loading, remaining, inputRef, listRef, onMore } = picker;
  const searchLabel = picker.phone ? "Search by phone name or brand" : "Search by device name or brand";
  return (
    <>
      <div className="shrink-0 border-b border-slate-200 px-4 py-3 sm:px-5">
        <label className="relative block">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true" />
          <input
            autoFocus
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="w-full border border-slate-300 bg-white py-3 pl-11 pr-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
          />
        </label>
        {!inline && (
          <div className="mt-2 flex justify-between text-xs text-slate-500" role="status">
            <span>{items.length} devices shown</span>
            <span>{remaining} {remaining === 1 ? "slot" : "slots"} available</span>
          </div>
        )}
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {items.map(({ id, name, image, detail, price, disabled, selected, item }) => (
          <button
            type="button"
            key={id}
            disabled={disabled || selected || remaining === 0}
            onClick={() => onPick(item)}
            className="group flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-slate-50 disabled:cursor-default disabled:opacity-60 sm:px-5"
          >
            <span className={inline ? "h-10 w-8 shrink-0" : "h-14 w-14 shrink-0 sm:h-16 sm:w-16"}>
              {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-contain" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-5 text-slate-900">{name}</span>
              <span className="mt-1 block truncate text-xs text-slate-500">
                {[detail, price].filter(Boolean).join(" · ")}
              </span>
            </span>
            {!inline && (
              <span className="shrink-0 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 group-hover:bg-blue-100">
                {selected ? "Selected" : disabled ? "Unavailable" : "+ Add"}
              </span>
            )}
          </button>
        ))}
        {onMore && (
          <button type="button" onClick={onMore} className="w-full py-3 text-sm font-semibold text-blue-700">
            Show more devices
          </button>
        )}
        {!items.length && (
          <div role="status" className="px-4 py-10 text-center text-sm font-medium">
            {loading ? "Loading device catalogue…" : !picker.hasCatalogue ? (
              <p>The device catalogue is temporarily unavailable. Please try again later.</p>
            ) : (
              <>
                <FaSearch className="mx-auto mb-3 h-10 w-10 bg-slate-50 p-3 text-slate-400" />
                No matching devices found
                <p className="mt-1 text-xs text-slate-500">Try a different name or brand.</p>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export function ComparePicker({ picker, onClose, onCompare, canCompare, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const panel = dialog.current;
    panel.showModal();
    return () => panel.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="compare-picker-title"
      className="mx-compare-dialog"
    >
      <div className="flex h-[92dvh] max-h-[92dvh] w-full flex-col bg-white sm:h-auto sm:max-h-[min(84vh,760px)]">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="compare-picker-title" className="text-base font-bold tracking-tight text-slate-950 sm:text-lg">
                Select a {picker.phone ? "mobile" : "device"} to compare
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {picker.count}/{picker.limit} selected
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Search the catalogue and add up to {picker.limit} compatible devices.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close comparison picker" className="p-3 text-slate-500 hover:text-blue-700">
            <FaTimes className="h-3 w-3" />
          </button>
        </header>
        {children}
        <ProductSearch picker={picker} onPick={picker.onPick} />
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 p-4 text-sm sm:px-5">
          <span className="text-slate-500">{canCompare ? "Ready to compare" : "Select at least 2 devices to compare."}</span>
          <button type="button" className="shrink-0 bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700" onClick={canCompare ? onCompare : onClose}>
            {canCompare ? "Compare Now!" : "Done"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}

function ProductSlot({ index, card, picker, onRemove }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const popover = useRef(null);

  useEffect(() => {
    if (open) popover.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  if (card) {
    return (
      <div className="flex min-w-0 items-center gap-2 border-2 border-blue-200 px-3 py-1.5">
        {card.image && <img className="h-9 w-8 object-contain" src={card.image} alt="" />}
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-sm">{card.name}</strong>
          {card.variant}
        </span>
        <button type="button" className="p-2 text-slate-500 hover:text-red-700" onClick={() => onRemove(card.id)} aria-label={`Remove ${card.name}`}>
          <FaTimes className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={`Select product ${index + 1}`}
        aria-expanded={open}
        onClick={() => {
          picker.onQuery("");
          setOpen(!open);
        }}
        className="flex h-12 w-full items-center justify-between gap-3 border-2 border-slate-200 bg-white px-3 text-sm font-medium text-slate-500 hover:border-blue-400"
      >
        Select a product <FaChevronDown aria-hidden="true" className="h-2.5 w-2.5" />
      </button>
      {open && (
        <div ref={popover} className="mx-compare-popover">
          <ProductSearch inline picker={picker} onPick={(item) => {
            setOpen(false);
            picker.onPick(item);
          }} />
        </div>
      )}
    </div>
  );
}

export function CompareBuilder({ cards, picker, onAdd, onCompare, onRemove, canCompare }) {
  const range = picker.limit > 2 ? `2 to ${picker.limit}` : "2";
  const slotCount = Math.min(picker.limit, Math.max(3, cards.length + 1));
  const first = cards[0];
  return (
    <>
      {!first ? (
        <section className="flex min-h-64 flex-col items-center justify-center px-4 py-10 text-center sm:min-h-72">
          <span aria-hidden="true" className="mb-4 flex h-10 w-10 items-center justify-center text-3xl font-light leading-none text-blue-600">+</span>
          <h2 className="text-xl font-semibold text-slate-900 sm:text-2xl">Start Your Comparison</h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500 sm:text-base">Select {range} phones to explore their differences.</p>
          <button type="button" onClick={onAdd} className="mt-5 inline-flex min-h-10 items-center gap-2 px-2 py-2 text-sm font-semibold text-blue-700 hover:text-blue-800">
            + Select a phone
          </button>
        </section>
      ) : (
        <section className="mx-auto mb-6 max-w-4xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-4 sm:px-6 sm:py-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              {canCompare ? `${cards.length} devices selected` : "One device selected"}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-950 sm:text-xl">
              {canCompare ? "Ready to compare" : "Add one more device to compare"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">You can compare {range} compatible devices at a time.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            {cards.map((card) => (
              <div key={card.id} className="flex min-w-0 items-center gap-3">
                {card.image && <img src={card.image} alt="" className="h-20 w-16 object-contain" />}
                <div>
                  <h3 className="text-sm font-bold sm:text-base">{card.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{card.price}</p>
                </div>
              </div>
            ))}
            <button type="button" onClick={canCompare ? onCompare : onAdd} className="mx-compare-add">
              {canCompare ? "Compare Now!" : "Add second device"}
            </button>
          </div>
        </section>
      )}
      <section className="border-t-4 border-slate-100 px-4 py-5 sm:px-0 sm:py-6">
        <div className="mb-4">
          <h2 className="border-l-4 border-blue-600 pl-3 text-base font-semibold text-slate-900 sm:text-lg">
            Build Your {picker.phone ? "Phone" : "Device"} Comparison
          </h2>
          <p className="mt-1 pl-4 text-sm text-slate-500">
            Choose {range} {picker.phone ? "smartphones" : "devices"} to compare their prices, features and specifications.
          </p>
        </div>
        <div className="mx-compare-slots" style={{ "--slot-count": slotCount }}>
          {Array.from({ length: slotCount }, (_, index) => (
            <React.Fragment key={index}>
              {index > 0 && <ExchangeIcon />}
              <ProductSlot index={index} card={cards[index]} picker={picker} onRemove={onRemove} />
            </React.Fragment>
          ))}
        </div>
        <button type="button" disabled={!canCompare} onClick={onCompare} className="mx-auto mt-4 block min-h-11 w-full max-w-xs bg-blue-600 px-4 text-base font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">
          Compare Now!
        </button>
      </section>
    </>
  );
}

export function CompareMatchups({ pairs }) {
  if (!pairs.length) return null;
  return (
    <section className="mx-auto mt-8 w-full max-w-5xl border-t border-slate-200 px-4 pt-5 sm:px-0 sm:pt-6">
      <div className="mb-4">
        <h2 className="border-l-4 border-blue-600 pl-3 text-lg font-semibold text-slate-900">
          Popular <span className="text-blue-600">Phone Matchups</span>
        </h2>
        <p className="mt-1 pl-4 text-sm text-slate-500">
          Explore popular smartphone combinations and see how their features stack up.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {pairs.map(({ path, phones }) => (
          <Link
            key={path}
            to={path}
            aria-label={`Compare ${phones[0].name} with ${phones[1].name}`}
            className="group flex min-h-20 items-center gap-2 rounded-lg border-2 border-slate-200 px-3 py-2 hover:border-blue-300 hover:bg-blue-50/30"
          >
            {phones.map((phone, index) => (
              <React.Fragment key={phone.id}>
                {index > 0 && <ExchangeIcon />}
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {phone.image && <img src={phone.image} alt="" loading="lazy" className="h-10 w-8 shrink-0 object-contain sm:h-12 sm:w-9" />}
                  <span className="line-clamp-2 min-w-0 text-xs font-semibold leading-5 text-slate-900 group-hover:text-blue-800 sm:text-sm">
                    {phone.name}
                  </span>
                </div>
              </React.Fragment>
            ))}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ComparisonTable({
  cards, sections, getValue, onRemove, hideCommon, onHideCommon, heroRef, condensed,
}) {
  const [current, setCurrent] = useState("prices");
  const stores = [...new Set(cards.flatMap((card) => card.stores.map((store) => store.storeName)))];
  const tabs = [{ id: "prices", label: "Prices" }, ...sections];

  return (
    <div id="compare-spec-workspace" className="scroll-mt-24">
      <div className="mb-4 flex min-w-0 items-center justify-end gap-4 border-b border-slate-200 px-4 pb-3 sm:mb-5 sm:px-0">
        <nav aria-label="Comparison sections" className="hidden min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] md:flex lg:gap-2">
          {tabs.map((section) => (
            <button
              type="button"
              key={section.id}
              aria-current={current === section.id ? "true" : undefined}
              onClick={() => {
                setCurrent(section.id);
                document.getElementById(`mx-spec-${section.id}`)?.scrollIntoView({ block: "start" });
              }}
              className={`shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2 text-xs font-medium lg:px-3 lg:py-2.5 ${current === section.id ? "border-blue-600 text-blue-700" : "border-transparent text-slate-600 hover:border-blue-300 hover:text-blue-700"}`}
            >
              {section.label}
            </button>
          ))}
        </nav>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-slate-600 sm:text-sm">
          <input type="checkbox" checked={hideCommon} onChange={(event) => onHideCommon(event.target.checked)} className="h-4 w-4 accent-blue-600" />
          Hide common specifications
        </label>
      </div>
      <div aria-label="Device comparison table" className="mx-compare-table" style={{ "--phone-count": cards.length }}>
        <div ref={heroRef} className="mx-compare-row border-b border-slate-200">
          {cards.map((card) => (
            <article key={card.id} className="relative flex min-w-0 flex-col items-center border-r border-slate-200 px-1.5 pb-3 pt-3 text-center last:border-r-0 sm:px-3 xl:px-4 xl:pt-4">
              <button type="button" onClick={() => onRemove(card.id)} aria-label={`Remove ${card.name}`} className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center text-xl text-slate-400 hover:bg-blue-50 hover:text-blue-700">
                ×
              </button>
              <div className="flex h-24 w-full items-center justify-center md:h-28 xl:h-32">
                {card.image ? <img src={card.image} alt={card.name} className="max-h-20 max-w-[75%] object-contain md:max-h-24 xl:max-h-28" /> : <span className="text-xs text-slate-400">No image</span>}
              </div>
              <h2 className="mt-2 min-h-10 max-w-[260px] break-words text-[13px] font-bold leading-tight text-slate-950 md:text-sm md:leading-5 xl:text-base">
                {card.name}
              </h2>
              {card.variant}
            </article>
          ))}
        </div>
        {condensed && (
          <div className="mx-compare-row mx-compare-sticky" aria-hidden="true">
            {cards.map((card) => <span key={card.id}>{card.name}</span>)}
          </div>
        )}
        <section id="mx-spec-prices">
          <div className="border-b border-slate-200 px-3 py-3 xl:px-4">
            <h3 className="text-sm font-bold text-blue-900 xl:text-base">Compare Prices</h3>
            <p className="mt-0.5 text-xs leading-5 text-slate-600 xl:text-sm">Check the selected variant and retailer before buying.</p>
          </div>
          {stores.map((name) => (
            <div key={name}>
              <div className="mx-compare-label">{name}</div>
              <div className="mx-compare-row">
                {cards.map((card) => {
                  const store = card.stores.find((offer) => offer.storeName === name);
                  return (
                    <div key={card.id} className="mx-compare-cell">
                      {!store ? <span className="text-slate-400">Not listed</span> : store.url ? (
                        <a href={store.url} target="_blank" rel="nofollow sponsored noopener noreferrer" className="font-semibold text-blue-700 hover:underline">
                          {store.label || "View offer"} ↗
                        </a>
                      ) : store.label}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
        {sections.map((section) => (
          <section key={section.id} id={`mx-spec-${section.id}`}>
            <div className="flex items-center gap-2 bg-blue-50 px-3 py-3 xl:px-4">
              <span className="h-5 w-1 bg-blue-600" />
              <h3 className="text-sm font-bold text-blue-950 xl:text-base">{section.label}</h3>
              <span className="text-xs text-slate-500">({section.rows.length})</span>
            </div>
            {section.rows.map((row, index) => (
              <div key={row.rowKey}>
                <div className="mx-compare-label">
                  {row.groupLabel && section.rows[index - 1]?.groupLabel !== row.groupLabel && (
                    <span className="mr-2 text-blue-700">{row.groupLabel}</span>
                  )}
                  {row.label}
                </div>
                <div className="mx-compare-row">
                  {cards.map((card) => {
                    const { missingValue, renderedValue } = getValue(row, card.device);
                    return (
                      <div key={card.id} className="mx-compare-cell">
                        {missingValue ? <span className="text-slate-400">—</span> : renderedValue}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
