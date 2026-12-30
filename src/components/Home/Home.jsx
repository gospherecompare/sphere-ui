import { createElement, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight, FiArrowUpRight, FiBatteryCharging, FiCalendar, FiCamera, FiClock,
  FiCpu, FiInfo, FiMonitor, FiSliders, FiSmartphone, FiTv, FiWifi, FiZap,
} from "react-icons/fi";
import { HiOutlineScale, HiOutlineSparkles } from "react-icons/hi2";
import { TbDeviceGamepad2, TbSignal5G } from "react-icons/tb";
import SEO from "../SEO";
import { PHONE_FINDER_PATH } from "../../utils/phoneFinderSeo";
import {
  buildPublicSmartphoneBrandPath, buildPublicSmartphoneFeaturePath, buildPublicSmartphoneFilterPath,
} from "../../utils/smartphoneListingRoutes";
import { usePublicNewsFeed, createNewsStoryPath } from "../../hooks/usePublicNews";
import { hasStoryPhoto } from "../News/hasStoryPhoto";
import { displayImage } from "../../utils/displayImage";
import { formatPrice } from "./homeData";
import { phoneBudgets, phonesInBudget, useHomeCatalog } from "./homeCatalog";
import HomeSearch from "./HomeSearch";
import { CompareBar, PopularComparisons, ProductShelf, SectionHeading } from "./HomeProducts";
import "./home.css";

const budgets = [0, ...phoneBudgets];
const features = [
  ["high-camera", "50 MP+ camera", FiCamera],
  ["long-battery", "6,000 mAh+", FiBatteryCharging],
  ["gaming", "Gaming", TbDeviceGamepad2],
  ["amoled", "AMOLED", FiMonitor],
  ["fast-charging", "Fast charging", FiZap],
  ["5g", "5G phones", TbSignal5G],
];

function PhoneDiscovery({ catalog, comparison }) {
  const [budget, setBudget] = useState(0);
  const { phones, ranked, loading, retry } = catalog;
  const title = budget ? "Phones under " + formatPrice(budget) : ranked ? "Trending phones" : "Explore phones";
  const link = budget ? buildPublicSmartphoneFilterPath("under-" + budget) :
    ranked ? "/trending/smartphones" : "/smartphones";

  return (
    <div className="mxh-discovery">
      <div className="mxh-filters">
        <div role="group" aria-label="Filter phones by price">
          {budgets.map((value) => (
            <button key={value} type="button" aria-pressed={budget === value} onClick={() => setBudget(value)}>
              {value ? "Under " + formatPrice(value) : "All prices"}
            </button>
          ))}
        </div>
        <Link to={PHONE_FINDER_PATH}><FiSliders /> Phone Finder <FiArrowRight /></Link>
      </div>
      <ProductShelf title={title} link={link} items={budget ? phonesInBudget(phones, budget) : phones}
        loading={loading} retry={phones.length ? null : retry} comparison={comparison} eager />
    </div>
  );
}

function DiscoveryLinks({ brands }) {
  return (
    <>
      <section className="mxh-block">
        <SectionHeading title="Browse by feature" link={PHONE_FINDER_PATH} label="Phone Finder" />
        <div className="mxh-features">
          {features.map(([feature, label, Icon]) => (
            <Link key={feature} to={buildPublicSmartphoneFeaturePath(feature)}>
              <span>{createElement(Icon, { "aria-hidden": true })}</span>{label}
            </Link>
          ))}
        </div>
      </section>
      {brands.length > 0 && (
        <section className="mxh-block">
          <SectionHeading title="Popular brands" link="/smartphones" label="All phones" />
          <div className="mxh-brands">
            {brands.map((brand) => (
              <Link key={brand.name} to={buildPublicSmartphoneBrandPath(brand.name)}>
                {brand.logo && <img src={brand.logo} loading="lazy" alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
                {brand.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function StoryArtwork({ story, featured }) {
  const [failed, setFailed] = useState("");
  const photo = hasStoryPhoto(story) && failed !== story.image;
  const thumbnail = photo && displayImage(story.image, featured ? 1080 : 320);
  const src = failed === thumbnail ? story.image : thumbnail;
  const topic = story.category + " " + story.title;
  const illustration = /\besim\b|\bwi-fi\b|\bnetwork\b/i.test(topic) ? "network"
    : /phone|mobile/i.test(topic) ? "phone" : "tech";
  return (
    <div className="mxh-story-art" aria-hidden="true">
      {photo ? (
        <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(src)} />
      ) : (
        <div className={"mxh-story-symbol " + illustration}>
          {illustration === "phone" ? <FiSmartphone /> : illustration === "network" ? <FiWifi /> : <FiCpu />}
        </div>
      )}
    </div>
  );
}

function StoryLink({ story, featured = false }) {
  return (
    <Link className={featured ? "mxh-lead" : "mxh-story"} to={createNewsStoryPath(story.slug)}>
      <StoryArtwork story={story} featured={featured} />
      <div className="mxh-story-copy">
        <div className="mxh-story-meta">
          <span>{story.label}</span>
          <time dateTime={story.publishedIso}>{story.publishedAt}</time>
        </div>
        <h3>{story.title}</h3>
        {featured && (
          <div className="mxh-byline">
            <span>{story.author}</span>
            <span><FiClock aria-hidden="true" />{story.readTime}</span>
            <FiArrowUpRight aria-hidden="true" />
          </div>
        )}
      </div>
    </Link>
  );
}

function TechNews() {
  const { stories, loading, error } = usePublicNewsFeed({ limit: 18 });
  const lead = stories.slice(0, 5).find(hasStoryPhoto) || stories[0];
  const more = stories.filter((story) => story !== lead).slice(0, 4);
  return (
    <section className="mxh-block">
      <SectionHeading title="Latest tech news" link="/news" label="All news" />
      {stories.length ? (
        <div className="mxh-news">
          <StoryLink key={lead.slug} story={lead} featured />
          {more.length > 0 && (
            <div className="mxh-headlines">
              {more.map((story) => <StoryLink key={story.slug} story={story} />)}
            </div>
          )}
        </div>
      ) : (
        <p className="mxh-empty" role="status">
          {loading ? "Loading stories…" : error ? "News is temporarily unavailable." : "No recent stories."}
        </p>
      )}
    </section>
  );
}

export default function Home() {
  const catalog = useHomeCatalog();
  const [items, setItems] = useState([]);
  const toggle = (item) => setItems((current) => {
    if (current.some((entry) => entry.id === item.id)) return current.filter((entry) => entry.id !== item.id);
    return current.length < 3 ? [...current, item] : current;
  });
  const comparison = { items, toggle };
  return (
    <>
      <SEO
        title="Compare Smartphones, TVs & Gadgets in India | MobilesX"
        description="Compare smartphones, laptops, TVs and technology products with specifications, prices, feature comparisons and practical buying information."
        url="https://mobilesx.in/"
      />
      <main className="mxh">
        <HomeSearch catalog={catalog} />
        <PhoneDiscovery catalog={catalog} comparison={comparison} />
        <PopularComparisons pairs={catalog.pairs} />
        <DiscoveryLinks brands={catalog.brands} />
        {catalog.latest.length > 0 && (
          <ProductShelf title="New launches" link="/smartphones/filter/new" items={catalog.latest} comparison={comparison} latest />
        )}
        <section className="mxh-help">
          <HiOutlineSparkles aria-hidden="true" />
          <div>
            <h2>Which phone is right for you?</h2>
            <p>Tell us your budget and what matters most, from camera quality to battery life.</p>
          </div>
          <Link to={PHONE_FINDER_PATH}>Phone Finder <FiArrowRight /></Link>
          <Link to="/compare" className="mxh-action">Compare phones <FiArrowRight /></Link>
        </section>
        <ProductShelf title="Trending smart TVs" link="/tvs" items={catalog.tvs} loading={catalog.tvLoading} retry={catalog.retry} tv />
        <TechNews />
        <nav className="mxh-explore" aria-label="More from MobilesX">
          <strong>Explore more</strong>
          <Link to="/smartphones"><FiSmartphone />All smartphones</Link>
          <Link to="/smartphones/upcoming"><FiCalendar />Upcoming phones</Link>
          <Link to="/compare"><HiOutlineScale />Compare devices</Link>
          <Link to="/tvs"><FiTv />Smart TVs</Link>
          <Link to="/networking"><FiWifi />Networking</Link>
          <Link to="/about"><FiInfo />About MobilesX</Link>
        </nav>
        <CompareBar {...comparison} clear={() => setItems([])} />
      </main>
    </>
  );
}
