import { createElement, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  FiArrowRight, FiBatteryCharging, FiCalendar, FiChevronDown, FiChevronRight, FiClock,
  FiGrid, FiMenu, FiMonitor, FiSearch, FiSliders, FiSmartphone, FiTag, FiTrendingUp,
  FiTv, FiWifi, FiX, FiZap,
} from "react-icons/fi";
import { HiOutlineChatBubbleOvalLeftEllipsis, HiOutlineNewspaper } from "react-icons/hi2";
import { TbColumns2, TbDeviceGamepad2, TbDeviceMobileSearch, TbSignal5G } from "react-icons/tb";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import { buildPublicSmartphoneFilterPath, buildPublicSmartphoneFeaturePath } from "../../utils/smartphoneListingRoutes";
import MobilesXLogo from "../ui/MobileX";
import HeaderDialog from "./HeaderDialog";

const devices = [
  ["All smartphones", "/smartphones", FiSmartphone],
  ["Latest phones", "/smartphones/filter/new", FiCalendar],
  ["Upcoming phones", "/smartphones/upcoming", FiClock],
  ["Trending phones", "/trending/smartphones", FiTrendingUp],
];
const tvs = [
  ["All smart TVs", "/tvs", FiTv],
  ["4K Ultra HD", "/tvs/features/ultra-hd-4k", FiMonitor],
  ["OLED & QLED", "/tvs/features/oled-qled", FiTv],
  ["Gaming TVs", "/tvs/features/gaming", TbDeviceGamepad2],
];
const budgets = [10, 15, 20, 25, 30, 40, 50].map((amount) => [
  "Under ₹" + amount + ",000", buildPublicSmartphoneFilterPath("under-" + amount + "000"),
]);
budgets.push(["Above ₹50,000", buildPublicSmartphoneFilterPath("above-50000")]);
const features = [
  ["5G phones", "5g", TbSignal5G], ["AMOLED display", "amoled", FiMonitor],
  ["120 Hz and above", "high-refresh-rate", FiTrendingUp],
  ["Long battery life", "long-battery", FiBatteryCharging],
  ["Fast charging", "fast-charging", FiZap], ["Gaming phones", "gaming", TbDeviceGamepad2],
].map(([label, slug, icon]) => [label, buildPublicSmartphoneFeaturePath(slug), icon]);
const shortcuts = [
  ["Compare", "/compare", TbColumns2],
  ["Phone Finder", PHONE_FINDER_PATH, TbDeviceMobileSearch],
];
const primary = [
  ["Smartphones", "/smartphones"],
  ["Latest Phones", "/smartphones/filter/new"],
  ["Upcoming Phones", "/smartphones/upcoming"],
  ["Trending Phones", "/trending/smartphones"],
  ...shortcuts.map(([label, path]) => [label, path]),
  ["Smart TVs", "/tvs"], ["Tech News", "/news"],
];

function Logo({ close }) {
  return (
    <Link className="mx-nav-logo" to="/" aria-label="MobilesX home" onClick={close}>
      <MobilesXLogo />
    </Link>
  );
}

function Links({ items, close }) {
  return items.map(([label, path, Icon]) => (
    <NavLink key={path} end={path === "/smartphones" || (path === "/tvs" && items !== primary)} to={path} onClick={close}>
      {Icon && <Icon aria-hidden="true" />}{label}
    </NavLink>
  ));
}

function Brands({ items, close }) {
  return (
    <div className="mx-nav-brands">
      {items.map(({ label, href, logo }) => (
        <Link to={href} key={href} onClick={close}>
          {logo && <img src={logo} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
          {label}
        </Link>
      ))}
    </div>
  );
}

function MegaMenu({ brands, close }) {
  return (
    <nav className="mx-nav-mega" aria-label="Explore products" id="mx-nav-products">
      <div className="mx-nav-columns">
        <section>
          <h2>Discover</h2>
          <Links items={devices} close={close} />
          <Links items={[["Smart TVs", "/tvs", FiTv], ["Networking", "/networking", FiWifi], ["Tech news", "/news", HiOutlineNewspaper]]} close={close} />
        </section>
        <section>
          <h2>By price</h2>
          <Links items={budgets} close={close} />
        </section>
        <section>
          <h2>By feature</h2>
          <Links items={features} close={close} />
        </section>
        <section>
          <h2>Phone brands</h2>
          <Brands items={brands} close={close} />
        </section>
        <div className="mx-nav-tools">
          <Link to={PHONE_FINDER_PATH} onClick={close} className="mx-nav-finder">
            <span>Phone Finder <FiArrowRight /></span>
            <p>Find phones that fit your budget.</p>
            <div aria-hidden="true"><img src="/home/iphone-17-pro-max.webp" alt="" /></div>
          </Link>
          <Link to="/popular-comparisons" onClick={close}>Popular comparisons <FiArrowRight /></Link>
        </div>
      </div>
      <div className="mx-nav-tv"><strong>Smart TVs</strong><Links items={tvs} close={close} /></div>
    </nav>
  );
}

function Drawer({ brands, close, ask, search }) {
  const [expanded, setExpanded] = useState("");
  const groups = [
    ["Smartphones", FiSmartphone, devices],
    ["By price", FiTag, budgets],
    ["By brand", FiGrid, null],
    ["By feature", FiZap, features],
    ["Smart TVs", FiTv, tvs],
  ];
  return (
    <HeaderDialog name="drawer" label="Explore MobilesX" onDismiss={close}>
      <div className="mx-nav-drawer-inner">
        <div className="mx-nav-drawer-head">
          <Logo close={close} />
          <button aria-label="Open search" onClick={search}><FiSearch /></button>
          <button aria-label="Close navigation" onClick={close}><FiX /></button>
        </div>
        <nav className="mx-nav-drawer-body" aria-label="Browse products">
          <div className="mx-nav-shortcuts"><Links items={shortcuts} close={close} /></div>
          <h2>Explore</h2>
          {groups.map(([label, Icon, items], index) => {
            const open = expanded === label;
            return (
              <div key={label} className="mx-nav-group" data-prices={items === budgets}>
                <button aria-expanded={open} aria-controls={"mx-nav-group-" + index}
                  onClick={() => setExpanded(open ? "" : label)}>
                  {createElement(Icon, { "aria-hidden": true })} {label} <FiChevronDown />
                </button>
                <div hidden={!open} id={"mx-nav-group-" + index}>
                  {items ? <Links items={items} close={close} /> : <Brands items={brands} close={close} />}
                </div>
              </div>
            );
          })}
          <Links items={[
            ["Networking", "/networking", FiWifi], ["Tech news", "/news", HiOutlineNewspaper],
            ["Popular comparisons", "/popular-comparisons", TbColumns2],
          ]} close={close} />
          <div className="mx-nav-about">
            <Link to="/about" onClick={close}>About MobilesX</Link>
            <Link to="/contact" onClick={close}>Contact</Link>
          </div>
        </nav>
        <button className="mx-nav-drawer-ask" onClick={ask}>
          <HiOutlineChatBubbleOvalLeftEllipsis /> Ask MobilesX <FiChevronRight />
        </button>
      </div>
    </HeaderDialog>
  );
}

export default function HeaderNavigation({ brands, mobileRef, mega, drawer, onMenu, close, search, ask }) {
  const trigger = useRef(null);
  const menu = useRef(null);
  useEffect(() => {
    if (!mega) return;
    const outside = (e) => { if (!menu.current?.contains(e.target)) onMenu(""); };
    const escape = (e) => {
      if (e.key === "Escape") {
        onMenu("");
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [mega, onMenu]);

  return (
    <>
      <div className="mx-nav-desktop">
        <div className="mx-nav-row mx-nav-masthead">
          <Logo close={close} />
          <button type="button" className="mx-nav-trigger" onClick={search} aria-label="Search MobilesX" aria-haspopup="dialog" aria-keyshortcuts="/">
            <FiSearch aria-hidden="true" />
            <span>Search phones, brands, TVs and more</span>
            <kbd aria-hidden="true">/</kbd>
          </button>
          <button type="button" onClick={ask} className="mx-nav-ask" aria-label="Ask MobilesX">
            <HiOutlineChatBubbleOvalLeftEllipsis aria-hidden="true" /><span>Ask MX</span>
          </button>
        </div>
        <div className="mx-nav-band">
          <div className="mx-nav-sections">
            <div className="mx-nav-explore" ref={menu}>
              <button type="button" ref={trigger} aria-expanded={mega}
                aria-controls={mega ? "mx-nav-products" : undefined}
                onClick={() => onMenu(mega ? "" : "explore")}>
                <FiGrid aria-hidden="true" /> Explore <FiChevronDown aria-hidden="true" />
              </button>
              {mega && <MegaMenu brands={brands} close={close} />}
            </div>
            <nav aria-label="Main navigation"><Links items={primary} close={close} /></nav>
          </div>
        </div>
      </div>
      <div ref={mobileRef} className="mx-nav-mobile">
        <div className="mx-nav-row">
          <button type="button" aria-label="Open navigation" className="mx-nav-burger" aria-haspopup="dialog" aria-expanded={drawer} onClick={() => onMenu("drawer")}>
            <FiMenu aria-hidden="true" />
          </button>
          <Logo close={close} />
          <NavLink className="mx-nav-mobile-finder" to={PHONE_FINDER_PATH} onClick={close}>
            <span><FiSliders aria-hidden="true" />Phone Finder</span>
          </NavLink>
          <button type="button" className="mx-nav-search-button" onClick={search} aria-label="Search MobilesX" aria-haspopup="dialog" aria-keyshortcuts="/">
            <FiSearch aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>
      {drawer && <Drawer brands={brands} ask={ask} search={search} close={close} />}
    </>
  );
}
