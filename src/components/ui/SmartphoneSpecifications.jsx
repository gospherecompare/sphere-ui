import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import PhoneOptions from "./PhoneOptions";
import {
  FiActivity, FiBatteryCharging, FiBox, FiCamera, FiChevronDown,
  FiCpu, FiHeadphones, FiInfo, FiLayers, FiMinus, FiPlus, FiSearch,
  FiSmartphone, FiWifi, FiX, FiBarChart2,
} from "react-icons/fi";

const icons = {
  general: FiInfo, display: FiSmartphone, performance: FiCpu, camera: FiCamera,
  battery: FiBatteryCharging, body: FiBox, os: FiLayers, network: FiBarChart2,
  connectivity: FiWifi, audio: FiHeadphones, sensors: FiActivity,
};

const terms = {
  wifi: "Wi-Fi", volte: "VoLTE", vowifi: "VoWiFi", esim: "eSIM", usb: "USB",
  gps: "GPS", hdr: "HDR", oled: "OLED", amoled: "AMOLED", ppi: "PPI", ai: "AI",
  hfr: "HFR", ufs: "UFS", nfc: "NFC", ip: "IP", sim: "SIM", ui: "UI", os: "OS",
  cpu: "CPU", gpu: "GPU", ram: "RAM", rom: "ROM", lcd: "LCD", fov: "FOV",
  ois: "OIS", eis: "EIS", lte: "LTE", fm: "FM", fps: "fps", mp: "MP", mah: "mAh",
  gb: "GB", hz: "Hz", ghz: "GHz", w: "W", "5g": "5G", "4g": "4G", "3g": "3G", "2g": "2G",
};

function labelFor(key) {
  return String(key).replace(/mAh|VoLTE|VoWiFi|eSIM|WiFi/gi, word => word.toLowerCase())
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_\s]+/g, " ").trim().split(" ")
    .map((word, i) => terms[word.toLowerCase()] ??
      (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word.toLowerCase()))
    .join(" ");
}

// Keep the same readable text in the search index and the table, including nested specs.
function linesFor(raw) {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    const lines = raw.flatMap(linesFor);
    return raw.some(item => typeof item === "object") ? lines : [lines.join(", ")].filter(Boolean);
  }
  if (typeof raw === "object") {
    return Object.entries(raw).flatMap(([key, value]) => {
      if (/(^|[_-])score$|sphere_rating/i.test(key)) return [];
      const values = linesFor(value);
      return values.length ? [labelFor(key) + ": " + values.join(" · ")] : [];
    });
  }
  if (typeof raw === "boolean") return [raw ? "Yes" : "No"];
  const text = String(raw).trim();
  if (!text || /^(n\/?a|null|undefined|\[object Object\])$/i.test(text)) return [];
  return text.split(/\s+\|\s+/).filter(Boolean);
}

const searchable = text => text.toLowerCase().replace(/[^a-z0-9]+/g, "");

function filteredGroups(groups, query) {
  const words = query.trim().split(/\s+/).map(searchable);
  return groups.flatMap(group => {
    const seen = new Set();
    const rows = group.rows.flatMap(([key, raw]) => {
      let label = labelFor(key);
      let lines = linesFor(raw);
      if (!lines.length) return [];
      // A phone can have both a formatted capacity and an equivalent numeric field.
      // Keep distinct values such as rated and typical capacities.
      if (group.id === "battery" && /^(?:battery)?(?:capacity)?(?:mah)?$/.test(searchable(key))) {
        const capacity = lines[0].replace(/,/g, "").match(/^(\d{3,6})\s*(?:mah)?$/i);
        if (capacity && lines.length === 1) {
          label = "Capacity";
          lines = [Number(capacity[1]).toLocaleString("en-IN") + " mAh"];
        }
      }
      const signature = searchable(label) + ":" + lines.join("|").trim().toLowerCase();
      if (seen.has(signature)) return [];
      seen.add(signature);
      const haystack = searchable([group.title, label, ...lines].join(" "));
      return words.every(word => haystack.includes(word)) ? [{ key, label, lines }] : [];
    });
    return rows.length ? [{ ...group, rows }] : [];
  });
}

export function PhoneJumpMenu({ sections, groups, activeId, onNavigate, onSpec }) {
  const specs = filteredGroups(groups, "").map(({ id, title }) => ({
    id, label: title, Icon: icons[id] || FiInfo,
  }));
  return (
    <PhoneOptions jump title="Jump to a section" label="Jump to" value={activeId}
      groups={[
        { label: "On this page", items: sections },
        { label: "Detailed specifications", items: specs },
      ]}
      onChoose={id => sections.some(section => section.id === id) ? onNavigate(id) : onSpec(id)}
    />
  );
}

const SmartphoneSpecifications = forwardRef(function SmartphoneSpecifications(
  { groups, description, onNavigate }, ref,
) {
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState([]);
  const [active, setActive] = useState("");
  const indexList = useRef(null);
  const table = useRef(null);
  const input = useRef(null);
  const visible = filteredGroups(groups, query);
  const total = visible.reduce((n, group) => n + group.rows.length, 0);
  const currentId = visible.some(group => group.id === active) ? active : visible[0]?.id;
  const allOpen = visible.every(group => !closed.includes(group.id));

  const search = value => {
    setQuery(value);
    setClosed([]);
  };

  function jump(id, reset = false) {
    if (reset) setQuery("");
    setClosed(prev => prev.filter(key => key !== id));
    requestAnimationFrame(() => {
      const target = document.getElementById("spec-" + id);
      const dest = target || document.getElementById("spec-specifications");
      if (!dest) return;
      dest.querySelector("h3 button")?.focus({ preventScroll: true });
      onNavigate(dest.id);
    });
  }
  useImperativeHandle(ref, () => ({ jump: id => jump(id, true) }));

  const ids = visible.map(group => group.id).join(",");
  useEffect(() => {
    const elements = Array.from(table.current?.querySelectorAll("article[id]") || []);
    let frame;
    function update() {
      frame = null;
      const style = getComputedStyle(document.documentElement);
      const top = (parseFloat(style.getPropertyValue("--site-sticky-header-offset")) || 0)
        + (parseFloat(style.getPropertyValue("--detail-page-nav-height")) || 54) + 32;
      const current = elements.findLast(el => el.getBoundingClientRect().top <= top) || elements[0];
      setActive(current?.id.slice(5) || "");
    }
    function schedule() {
      if (frame == null) frame = requestAnimationFrame(update);
    }
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame != null) cancelAnimationFrame(frame);
    };
  }, [ids, closed, query]);

  // On short screens, reveal the active category without scrolling the page.
  useEffect(() => {
    const list = indexList.current;
    const item = list?.querySelector("[aria-current]");
    if (!item) return;
    function reveal() {
      if (list.scrollWidth > list.clientWidth) {
        if (item === list.firstElementChild) list.scrollLeft = 0;
        return;
      }
      const start = item.offsetTop - list.scrollTop;
      const end = start + item.offsetHeight - list.clientHeight;
      const inset = list.firstElementChild.offsetTop;
      if (start < inset) list.scrollTop += start - inset;
      else if (end > -inset) list.scrollTop += end + inset;
    }
    reveal();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [currentId, ids]);

  return (
    <section id="spec-specifications" className="mx-full-specs mx-device-wrap" aria-labelledby="mx-spec-title">
      <div className="mx-research-head">
        <div>
          <h2 id="mx-spec-title">Detailed <span>specifications</span></h2>
          {description && <p id="smartphone-description">{description}</p>}
        </div>
        <div className="mx-spec-tools">
          <div className="mx-spec-search">
            <FiSearch aria-hidden="true" />
            <input ref={input} value={query} aria-label="Search specifications"
              placeholder="Search specs" onChange={event => search(event.target.value)}
              onKeyDown={event => { if (event.key === "Escape") search(""); }} />
            {query && <button type="button" aria-label="Clear search" onClick={() => {
              search("");
              input.current?.focus();
            }}><FiX /></button>}
          </div>
          <button type="button" disabled={!visible.length} className="mx-spec-toggle"
            onClick={() => setClosed(allOpen ? visible.map(group => group.id) : [])}>
            {allOpen ? <FiMinus /> : <FiPlus />}{allOpen ? "Collapse all" : "Expand all"}
          </button>
        </div>
      </div>
      <div role="status" className={query ? "mx-spec-message" : "sr-only"}>
        {query && (total ? total + (total === 1 ? " matching specification" : " matching specifications")
          : "No matching specifications. Try a different term.")}
      </div>
      <div className="mx-spec-layout">
        {visible.length > 1 && (
          <nav className="mx-spec-index" aria-label="Specification categories">
            <div className="mx-spec-index-heading">
              <strong>Categories</strong>
              <span>{total} {total === 1 ? "spec" : "specs"}</span>
            </div>
            <div className="mx-spec-categories" ref={indexList}>
              {visible.map(({ id, title, rows }) => {
                const Icon = icons[id] || FiInfo;
                return (
                  <button key={id} type="button" aria-controls={"spec-" + id}
                    aria-current={currentId === id ? "location" : undefined}
                    onClick={() => jump(id)}>
                    <span className="mx-spec-symbol"><Icon aria-hidden="true" /></span>
                    {title}
                    <span className="mx-spec-count">
                      {rows.length}<span className="sr-only">{rows.length === 1 ? " specification" : " specifications"}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
        <div ref={table} className="mx-spec-tables">
          {visible.map(({ id, title, rows }) => {
            const Icon = icons[id] || FiInfo;
            const open = !closed.includes(id);
            return (
              <article key={id} id={"spec-" + id} className="mx-spec-group">
                <h3>
                  <button type="button" aria-controls={"rows-" + id} aria-expanded={open}
                    onClick={() => setClosed(prev => open ? [...prev, id] : prev.filter(key => key !== id))}>
                    <Icon aria-hidden="true" />{title}<small>{rows.length}</small><FiChevronDown aria-hidden="true" />
                  </button>
                </h3>
                <dl id={"rows-" + id} hidden={!open}>
                  {rows.map(({ key, label, lines }) => (
                    <div key={key}>
                      <dt>{label}</dt>
                      <dd>{lines.map((line, index) => <span key={index}>{line}</span>)}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
});

export default SmartphoneSpecifications;
