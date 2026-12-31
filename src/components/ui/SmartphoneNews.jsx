import React from "react";
import { Link } from "react-router-dom";
import { FiArrowUpRight, FiClock } from "react-icons/fi";
import PhoneSectionHeading from "./PhoneSectionHeading";
import { createNewsStoryPath, usePublicNewsFeed } from "../../hooks/usePublicNews";
import ProductImage from "./ProductImage";
import { hasStoryPhoto } from "../News/hasStoryPhoto";
import StoryImage from "../News/StoryImage";
import "../../styles/smartphone-reading.css";

const COVERAGE_LIMIT = 3;
const LATEST_LIMIT = 4;

function PhoneStory({ story, phones }) {
  const phone = phones?.get(String(story.productId));
  return (
    <article>
      <Link className="mx-phone-story" to={createNewsStoryPath(story.slug)}>
        {!hasStoryPhoto(story) && phone?.image ? (
          <span className="mx-phone-story-product" aria-hidden="true">
            <ProductImage item={phone} size={420} />
          </span>
        ) : (
          <StoryImage story={story} />
        )}
        <div className="mx-phone-story-copy">
          <div className="mx-phone-story-meta">
            <span>{story.label || "News"}</span>
            <time dateTime={story.publishedIso}>{story.publishedAt}</time>
          </div>
          <h3>{story.title}</h3>
          <div className="mx-phone-story-byline">
            <span>{story.author || "MobilesX"}</span>
            {story.readTime && <span><FiClock aria-hidden="true" /> {story.readTime}</span>}
            <FiArrowUpRight aria-hidden="true" />
          </div>
        </div>
      </Link>
    </article>
  );
}

function LatestStories({ stories, loading, error, phones, listing = false }) {
  return (
    <section aria-busy={loading} className={listing ? "mx-reading mxp-news" : undefined}>
      <PhoneSectionHeading title="Latest"
        accent={listing ? "tech news" : <><span className="mx-news-device">smartphone </span>news</>}
        to="/news" action="All news" />
      {stories.length > 0 ? (
        <div className="mx-phone-stories">
          {stories.map(story => <PhoneStory key={story.slug} story={story} phones={phones} />)}
        </div>
      ) : (
        <p role="status">
          {loading ? "Loading stories…" : error ? "News is temporarily unavailable."
            : listing ? "No recent stories." : "No other smartphone news yet."}
        </p>
      )}
    </section>
  );
}

export function SmartphoneListingNews({ devices }) {
  const { stories, loading, error } = usePublicNewsFeed({ limit: LATEST_LIMIT });
  // Only use real catalogue IDs for artwork, never the listing's fallback row number.
  const phones = new Map();
  for (const device of devices) {
    const source = device.source;
    const id = source?.product_id ?? source?.productId ?? source?.id;
    if (id != null && device.image) phones.set(String(id), device);
  }
  return <LatestStories listing stories={stories.slice(0, LATEST_LIMIT)} phones={phones} loading={loading} error={error} />;
}

export default function SmartphoneNews({ productId, productName, phones }) {
  const id = Number(productId);
  const { stories: related } = usePublicNewsFeed({
    limit: COVERAGE_LIMIT,
    productId,
    enabled: Number.isInteger(id) && id > 0,
  });
  const { stories, loading, error } = usePublicNewsFeed({
    limit: LATEST_LIMIT + COVERAGE_LIMIT,
    productType: "smartphone",
  });

  // A product filter can return general stories too. Only label exact matches as coverage.
  const coverage = related.filter(story =>
    story.productLinked && story.productIds?.some(value => Number(value) === id),
  ).slice(0, COVERAGE_LIMIT);
  const covered = new Set(coverage.map(story => story.slug));
  const latest = stories.filter(story => !covered.has(story.slug)).slice(0, LATEST_LIMIT);

  return (
    <div id="detail-news" className="mx-device-wrap mx-reading">
      {coverage.length > 0 && (
        <section className="mx-phone-coverage">
          <PhoneSectionHeading title={productName || "Smartphone"} accent="news" />
          <div className="mx-phone-stories">
            {coverage.map(story => <PhoneStory key={story.slug} story={story} phones={phones} />)}
          </div>
        </section>
      )}
      <LatestStories stories={latest} phones={phones} loading={loading} error={error} />
    </div>
  );
}
