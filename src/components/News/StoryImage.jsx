import React, { useEffect, useState } from "react";
import { FiCpu, FiSmartphone, FiWifi } from "react-icons/fi";
import { buildApiUrl, NEWS_API_BASE_URL } from "../../utils/apiUrl";
import { fetchPublicJson } from "../../utils/publicJsonRequest";
import { hasStoryPhoto } from "./hasStoryPhoto";
import "./story-image.css";

function ProductPhoto({ story, lead }) {
  const [image, setImage] = useState("");
  const { productId } = story;

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicJson(buildApiUrl(`/public/product/${encodeURIComponent(productId)}`, NEWS_API_BASE_URL), {
      signal: controller.signal,
    })
      .then((product) => {
        const photo = product.images?.[0];
        if (typeof photo === "string" && photo) setImage(photo);
      })
      .catch(() => {
        // The topic illustration stays visible if the catalogue is unavailable.
      });
    return () => controller.abort();
  }, [productId]);

  return image ? (
    <img className="mxn-product" src={image} alt="" loading={lead ? "eager" : "lazy"}
      fetchPriority={lead ? "high" : "auto"} onError={() => setImage("")} />
  ) : (
    <TopicArt story={story} />
  );
}

function TopicArt({ story }) {
  if (/\besim\b/i.test(story.title)) {
    return (
      <span className="mxn-art mxn-art-network" aria-hidden="true">
        <svg className="mxn-sim" viewBox="0 0 180 120" fill="none">
          <g transform="rotate(-14 90 60)">
            <path d="M66 19h35l21 21v51a10 10 0 0 1-10 10H66a10 10 0 0 1-10-10V29a10 10 0 0 1 10-10Z" fill="#83d5ed" transform="translate(-4 3)" />
            <path d="M66 19h35l21 21v51a10 10 0 0 1-10 10H66a10 10 0 0 1-10-10V29a10 10 0 0 1 10-10Z" fill="#f0ffff" />
            <rect x="69" y="57" width="40" height="32" rx="6" fill="#ffcf6a" />
            <path d="M69 68h11l5-5v-6m24 11H98l-5-5v-6M69 78h11l5 5v6m24-11H98l-5 5v6m-13-21v10m18-10v10" stroke="#ad6d18" strokeWidth="1.5" />
            <text x="89" y="47" textAnchor="middle" fontSize="16" fontWeight="800" fill="#065681">eSIM</text>
          </g>
          <path d="M126 27q7 1 9 9m-8-17q14 2 16 16m-15-24q20 3 23 23" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  const network = /\b5g\b|telecom|wi-fi|\bnetwork\b/i.test(story.title);
  const Icon = network ? FiWifi : /mobile|phone/.test(story.category) ? FiSmartphone : FiCpu;
  return (
    <span className={`mxn-art${network ? " mxn-art-network" : ""}`} aria-hidden="true">
      <Icon strokeWidth={1.5} />
    </span>
  );
}

export default function StoryImage({ story, lead = false, productPreview = false, alt = "" }) {
  const [broken, setBroken] = useState("");
  const photo = hasStoryPhoto(story) && story.image !== broken;
  return (
    <span className={`mxn-image${photo ? " has-photo" : ""}`} aria-hidden={!alt}>
      {photo ? (
        <img
          src={story.image}
          width="1200"
          height="675"
          decoding="async"
          alt={alt}
          loading={lead ? "eager" : "lazy"}
          fetchPriority={lead ? "high" : "auto"}
          onError={() => setBroken(story.image)}
        />
      ) : (lead || productPreview) && story.productId ? (
        <ProductPhoto key={story.productId} story={story} lead={lead} />
      ) : (
        <TopicArt story={story} />
      )}
    </span>
  );
}
