import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  FaArrowRight,
  FaEnvelope,
  FaFacebookF,
  FaInstagram,
  FaLink,
  FaLinkedinIn,
  FaTelegramPlane,
  FaWhatsapp,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

import { FiArrowRight, FiChevronLeft, FiChevronRight, FiClock, FiList, FiMessageCircle, FiShare2, FiTrendingUp, FiX, FiZap } from "react-icons/fi";
import { LuNewspaper, LuTags } from "react-icons/lu";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../../utils/mobileNavigation";
import StoryImage from "../News/StoryImage";
import { articleHeadlines } from "../News/newsFeed";
import esimCover from "../News/esim-cover.svg";
import SEO from "../SEO";
import NotFound from "./NotFound";
import AiSummary from "../News/AiSummary";

import {
  createBreadcrumbSchema,
  createNewsArticleSchema,
} from "../../utils/schemaGenerators";

import {
  buildRelatedNewsStories,
  createNewsStoryPath,
  usePublicNewsFeed,
  usePublicNewsStory,
} from "../../hooks/usePublicNews";

import GoogleSwgBasic from "../News/GoogleSwgBasic";
import GooglePreferredSourceButton from "../News/GooglePreferredSourceButton";
import NewsPhoneBrowse from "../News/NewsPhoneBrowse";
import { hasStoryPhoto } from "../News/hasStoryPhoto";

import "./news-article.css";

import { buildNewsArticleSeo } from "../../utils/newsSeo";

const SITE_ORIGIN = "https://mobilesx.in";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const MOBILE_RELATED_STORIES_PER_PAGE = 2;
const DESKTOP_RELATED_STORIES_PER_PAGE = 4;
const ARTICLE_MOBILE_QUERY = "(max-width: 639px)";

function ArticleAuthorAvatar({ author, image }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="mxa-avatar" aria-hidden="true">
      {image && !failed ? (
        <img src={image} alt="" onError={() => setFailed(true)} />
      ) : author.charAt(0).toUpperCase()}
    </span>
  );
}

const parseStoryDate = (story) => {
  const raw = story?.publishedIso || story?.updatedIso || story?.publishedAt;

  const date = new Date(raw);

  return Number.isNaN(date.getTime()) ? null : date;
};

const parseStoryUpdatedDate = (story) => {
  const raw = story?.updatedIso || story?.updatedAt;

  const date = new Date(raw);

  return Number.isNaN(date.getTime()) ? null : date;
};

const stripMarkup = (value) =>
  decodeTextEntities(
    String(value || "")
      .replace(/(\*\*|__)([\s\S]*?)\1/g, " $2 ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

const normalizeTagKey = (value) =>
  stripMarkup(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const dedupeStories = (stories = []) => {
  const seen = new Set();

  return stories.filter((item) => {
    const key = String(item?.slug || normalizeTagKey(item?.title || "")).trim();

    if (!key || seen.has(key)) return false;

    seen.add(key);

    return true;
  });
};

const decodeHtmlEntitiesOnce = (value) => {
  let text = String(value || "");

  const replacements = [
    ["&lt;", "<"],
    ["&gt;", ">"],
    ["&quot;", '"'],
    ["&#39;", "'"],
    ["&nbsp;", " "],
    ["&amp;", "&"],
  ];

  replacements.forEach(([encoded, decoded]) => {
    text = text.split(encoded).join(decoded);
  });

  return text;
};

const containsArticleMarkup = (value) =>
  /<\s*\/?(?:p|br|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|pre|code|figure|figcaption|img)\b/i.test(
    String(value || ""),
  );

const normalizeArticleHtml = (value) => {
  let text = String(value || "")
    .replace(/\r\n?/g, "\n")
    .trim();

  for (
    let pass = 0;
    pass < 3 && text && !containsArticleMarkup(text);
    pass += 1
  ) {
    const next = decodeHtmlEntitiesOnce(text);

    if (next === text) break;

    text = next;
  }

  return text;
};

const decodeTextEntities = (value) => {
  let text = String(value || "");

  for (let pass = 0; pass < 3; pass += 1) {
    const next = decodeHtmlEntitiesOnce(text);

    if (next === text) break;

    text = next;
  }

  return text;
};

const applyInlineBoldMarkers = (value) =>
  String(value || "")
    .split(/(<(?:pre|code)\b[^>]*>[\s\S]*?<\/(?:pre|code)>)/gi)
    .map((segment) => {
      if (/^<(?:pre|code)\b/i.test(segment)) return segment;

      return segment
        .split(/(<[^>]+>)/g)
        .map((part) => {
          if (!part || part.startsWith("<")) return part;

          return part
            .replace(/\*\*([\s\S]*?)\*\*/g, (full, inner) => {
              const text = String(inner || "").trim();

              return text ? `<strong>${text}</strong>` : full;
            })
            .replace(/__([\s\S]*?)__/g, (full, inner) => {
              const text = String(inner || "").trim();

              return text ? `<strong>${text}</strong>` : full;
            });
        })
        .join("");
    })
    .join("");

const hasStructuredArticleMarkup = (value) =>
  /<\s*(?:p|h[1-6]|ul|ol|table|blockquote|pre|code|figure|figcaption|img)\b/i.test(
    normalizeArticleHtml(value),
  );

const sanitizeArticleHtml = (value) => {
  const normalized = normalizeArticleHtml(value)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|canvas)[^>]*>[\s\S]*?<\/\1>/gi,
      "",
    )
    .replace(/<h1\b/gi, "<h2")
    .replace(/<\/h1>/gi, "</h2>")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(
      /\s(?:style|class|id|aria-[\w-]+|data-[\w-]+)\s*=\s*("[^"]*"|'[^']*')/gi,
      "",
    )
    .replace(/\s(?:style|class|id)\s*=\s*[^\s>]+/gi, "")
    .replace(/href\s*=\s*(['"])\s*javascript:[^'"]*\1/gi, 'href="#"')
    .replace(/src\s*=\s*(['"])\s*javascript:[^'"]*\1/gi, "");

  return applyInlineBoldMarkers(normalized)
    .replace(
      /<(?!\/?(?:p|br|strong|em|b|i|u|s|del|code|pre|a|ul|ol|li|h2|h3|h4|h5|h6|blockquote|table|thead|tbody|tr|th|td|figure|figcaption|img)\b)[^>]+>/gi,
      "",
    )
    .replace(/<table\b([^>]*)>/gi, '<div class="article-table-wrap"><table$1>')
    .replace(/<\/table>/gi, "</table></div>")
    .trim();
};

const getStoryCategory = (story) =>
  stripMarkup(story?.label || story?.category || "News");

const formatAbsoluteDate = (story) => {
  const date = parseStoryDate(story);

  if (!date) return story?.publishedAt || "Recent update";

  return DATE_FORMATTER.format(date);
};

const formatUpdatedDate = (story) => {
  const updatedDate = parseStoryUpdatedDate(story);

  if (!updatedDate) return "";

  const publishedDate = parseStoryDate(story);

  const updatedLabel = DATE_FORMATTER.format(updatedDate);

  const publishedLabel = publishedDate
    ? DATE_FORMATTER.format(publishedDate)
    : "";

  if (publishedLabel && updatedLabel === publishedLabel) {
    return "";
  }

  return updatedLabel;
};

const formatImageCredit = (story) => {
  const raw = [
    story?.imageCredit,
    story?.credit,
    story?.heroImageCredit,
    story?.hero_image_credit,
    story?.photoCredit,
    story?.photo_credit,
    story?.credits,
    story?.heroImageCaption,
    story?.heroImageSource,
  ]
    .map((value) => String(value || "").trim())
    .find(Boolean);

  if (!raw || /^(asset|url|mobilex news)$/i.test(raw)) return "";

  if (/^https?:\/\//i.test(raw)) {
    try {
      return new URL(raw).hostname.replace(/^www\./i, "");
    } catch {
      return "";
    }
  }

  return raw;
};

const buildStoryBreadcrumbs = (story, canonicalUrl) => {
  const items = [
    {
      label: "Home",
      to: "/",
      url: `${SITE_ORIGIN}/`,
    },
    {
      label: "News",
      to: "/news",
      url: `${SITE_ORIGIN}/news`,
    },
  ];

  if (story?.title) {
    items.push({
      label: story.title,
      url: canonicalUrl,
    });
  }

  return items;
};

const createAnchorId = (value, fallback = "section") => {
  const normalized = stripMarkup(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || fallback;
};

const extractArticleHeadings = (html) => {
  const headings = [];
  const seen = new Map();

  String(html || "").replace(
    /<h([2-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
    (full, level, inner) => {
      const text = stripMarkup(inner);

      if (!text) return full;

      const baseId = createAnchorId(text, `section-${headings.length + 1}`);

      const count = seen.get(baseId) || 0;

      const id = count ? `${baseId}-${count + 1}` : baseId;

      seen.set(baseId, count + 1);

      headings.push({
        id,
        text,
        level: Number(level),
      });

      return full;
    },
  );

  return headings;
};

const injectHeadingIds = (html, headings = []) => {
  let headingIndex = 0;

  return String(html || "").replace(
    /<h([2-4])\b([^>]*)>/gi,
    (full, level, attrs = "") => {
      const heading = headings[headingIndex];

      headingIndex += 1;

      if (!heading || /\sid\s*=/.test(attrs)) {
        return full;
      }

      return `<h${level}${attrs} id="${heading.id}">`;
    },
  );
};

const ArticleShareLinks = ({ title, description, url }) => {
  const dialog = useRef(null);
  const [copied, setCopied] = useState(false);

  const fallbackUrl = typeof window !== "undefined" ? window.location.href : "";

  const currentUrl = url || fallbackUrl;

  const shareTitle = stripMarkup(title || "MobilesX");

  const shareDescription = stripMarkup(description || "");

  const shareText = [shareTitle, shareDescription].filter(Boolean).join("\n\n");

  const encodedUrl = encodeURIComponent(currentUrl || "");

  const encodedText = encodeURIComponent(shareText || shareTitle || "");

  const encodedQuote = encodeURIComponent(shareDescription || shareTitle || "");

  const copyLink = async () => {
    if (!currentUrl || typeof navigator === "undefined") {
      return;
    }

    try {
      await navigator.clipboard.writeText(currentUrl);

      setCopied(true);

      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access can be unavailable.
    }
  };

  const shareOnInstagram = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: shareTitle || "MobilesX",
          text: shareText || shareTitle || "MobilesX",
          url: currentUrl,
        });

        return;
      }
    } catch {
      // Native share cancelled or unavailable.
    }

    await copyLink();

    if (typeof window !== "undefined") {
      window.open(
        "https://www.instagram.com/",
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  const shareLinks = [
    {
      name: "Facebook",
      icon: FaFacebookF,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedQuote}`,
    },
    {
      name: "X",
      icon: FaXTwitter,
      url: `https://x.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    },
    {
      name: "LinkedIn",
      icon: FaLinkedinIn,
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      name: "WhatsApp",
      icon: FaWhatsapp,
      url: `https://wa.me/?text=${encodedText}%0A%0A${encodedUrl}`,
    },
    {
      name: "Telegram",
      icon: FaTelegramPlane,
      url: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      name: "Email",
      icon: FaEnvelope,
      url: `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n\n${currentUrl}`)}`,
    },
    {
      name: "Instagram",
      icon: FaInstagram,
      onClick: shareOnInstagram,
    },
  ];

  return (
    <>
      <button className="mxa-share" type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        <FiShare2 aria-hidden="true" />Share
      </button>
      <dialog ref={dialog} aria-label="Share this article" className="mxa-dialog"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}>
        <div className="mxa-dialog-inner">
          <div className="mxa-section-head">
            <h2>Share this article</h2>
            <button type="button" aria-label="Close sharing" onClick={() => dialog.current.close()}><FiX /></button>
          </div>
          <p>{shareTitle}</p>
          <div className="mxa-networks">
            {shareLinks.map((item) => {
              const { name, icon: Icon, onClick, url: href } = item;
              const content = <><Icon aria-hidden="true" />{name}</>;
              if (onClick) return <button type="button" key={name} onClick={onClick}>{content}</button>;
              return (
                <a key={name} href={href} target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer">{content}</a>
              );
            })}
            <button type="button" onClick={copyLink} aria-live="polite">
              <FaLink aria-hidden="true" />{copied ? "Link copied" : "Copy link"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
};

function LatestHeadlines({ stories }) {
  const track = useRef(null);
  if (!stories.length) return null;

  const nextHeadline = () => {
    const row = track.current;
    const last = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
    row.scrollTo({ left: last ? 0 : row.scrollLeft + row.clientWidth });
  };

  return (
    <nav className="mxa-latest" aria-label="Latest headlines">
      <Link to="/news" className="mxa-latest-label"><FiZap aria-hidden="true" />Latest</Link>
      <div ref={track} className="mxa-headlines">
        {stories.map(({ slug, title }) => (
          <Link key={slug} to={createNewsStoryPath(slug)}><span>{title}</span></Link>
        ))}
      </div>
      {stories.length > 1 && (
        <button type="button" aria-label="Next headline" onClick={nextHeadline}>
          <FiChevronRight aria-hidden="true" />
        </button>
      )}
    </nav>
  );
}

function StorySection({ title, stories, trending = false }) {
  if (!stories.length) return null;
  return (
    <section className={trending ? "mxa-section mxa-ranked" : "mxa-section"}>
      <div className="mxa-section-head">
        <h2>{trending && <FiTrendingUp aria-hidden="true" />}{title}</h2>
        {!trending && <Link to="/news">All news <FiArrowRight aria-hidden="true" /></Link>}
      </div>
      <div className="mxa-stories">
        {stories.map((item, index) => (
          <Link key={item.slug} to={createNewsStoryPath(item.slug)} className="mxa-story">
            {trending && <b className="mxa-rank" aria-hidden="true">{String(index + 1).padStart(2, "0")}</b>}
            <StoryImage story={item} />
            <div>
              <span>{getStoryCategory(item)}</span>
              <h3>{item.title}</h3>
              <time dateTime={item.publishedIso}>{formatAbsoluteDate(item)}</time>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function RelatedNews({ stories, page, pageCount, onPageChange }) {
  if (!stories.length) return null;

  return (
    <section className="mxa-related" aria-labelledby="related-news-title">
      <div className="mx-browse-heading">
        <h2 id="related-news-title"><LuNewspaper aria-hidden="true" />Related news</h2>
        <Link to="/news">All news <FiArrowRight aria-hidden="true" /></Link>
      </div>
      <div className="mxa-related-grid" aria-live="polite" aria-atomic="true">
        {stories.map((item) => (
          <Link key={item.slug} to={createNewsStoryPath(item.slug)} className="mxa-related-story">
            <StoryImage story={item} productPreview />
            <div>
              <div className="mxa-related-meta">
                <span>{getStoryCategory(item)}</span>
                <time dateTime={item.publishedIso}>{formatAbsoluteDate(item)}</time>
                {item.readTime && <span><FiClock aria-hidden="true" />{item.readTime}</span>}
              </div>
              <h3>{item.title}</h3>
            </div>
          </Link>
        ))}
      </div>
      {pageCount > 1 && (
        <nav className="mxa-pages" aria-label="Related news pages">
          <button type="button" onClick={() => onPageChange(page - 1)}
            disabled={page === 0} aria-label="Show previous related stories">
            <FiChevronLeft aria-hidden="true" />
          </button>
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => onPageChange(index)}
              aria-label={`Show related stories page ${index + 1}`}
              aria-current={index === page ? "page" : undefined}
            >
              {index + 1}
            </button>
          ))}
          <button type="button" onClick={() => onPageChange(page + 1)}
            disabled={page === pageCount - 1} aria-label="Show next related stories">
            <FiChevronRight aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}

const LoadingState = () => (
  <main className="mxa-page mxa-loading" aria-label="Loading article" aria-busy="true">
    <div /><div /><div /><div />
  </main>
);

const ErrorState = ({ message = "" }) => (
  <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-lg bg-[#fff5f5] p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-rose-700">
          MobilesX News
        </p>

        <h2 className="mt-3 text-3xl font-black tracking-[-0.04em] text-rose-900">
          We could not load the story
        </h2>

        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-rose-700">
          {message || "The article is unavailable right now."}
        </p>

        <Link
          to="/news"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-800"
        >
          Back to stories
          <FaArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  </main>
);

const NewsStoryArticlePage = ({ brands = [] }) => {
  const { slug = "" } = useParams();

  const { story, loading, error, notFound } = usePublicNewsStory(slug);

  const { stories: feedStories = [] } = usePublicNewsFeed({
    limit: 18,
  });

  const [relatedPage, setRelatedPage] = useState(0);

  const [isMobileLayout, setIsMobileLayout] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia(ARTICLE_MOBILE_QUERY).matches;
  });

  const canonicalUrl = `${SITE_ORIGIN}${createNewsStoryPath(slug)}`;

  const feedStoriesOrdered = useMemo(
    () =>
      [...feedStories].sort((a, b) => {
        const left = parseStoryDate(a)?.getTime() || 0;

        const right = parseStoryDate(b)?.getTime() || 0;

        return right - left;
      }),
    [feedStories],
  );

  const articleParagraphs = useMemo(() => {
    const body = Array.isArray(story?.body)
      ? story.body.map(stripMarkup).filter(Boolean)
      : [];

    if (body.length) return body;

    const summary = stripMarkup(story?.summary);

    return summary ? [summary] : [];
  }, [story?.body, story?.summary]);

  const articleSeo = useMemo(
    () =>
      buildNewsArticleSeo(story, {
        articleParagraphs,
      }),
    [story, articleParagraphs],
  );

  const articleDescription = articleSeo.description;

  const articleHtml = useMemo(
    () => sanitizeArticleHtml(story?.contentHtml || ""),
    [story?.contentHtml],
  );

  const hasStructuredArticle = useMemo(
    () => hasStructuredArticleMarkup(story?.contentHtml || ""),
    [story?.contentHtml],
  );

  const storyTags = (() => {
    const candidates = [
      ...(Array.isArray(story?.tags) ? story.tags : []),
      story?.label,
      story?.brandName,
      story?.productName,
    ]
      .map((value) => stripMarkup(value))
      .filter(Boolean);

    const seen = new Set();

    return candidates
      .filter((value) => {
        const key = normalizeTagKey(value);

        if (!key || seen.has(key)) {
          return false;
        }

        seen.add(key);

        return true;
      })
      .slice(0, 4);
  })();

  const storyAuthor =
    String(story?.author || "MobilesX editorial").trim() ||
    "MobilesX editorial";

  const storyEditor = String(
    story?.editor || story?.editedBy || story?.editorName || "",
  ).trim();

  const imageCredit = formatImageCredit(story);

  const updatedDateLabel = formatUpdatedDate(story);

  const articleHeadings = useMemo(
    () => extractArticleHeadings(articleHtml),
    [articleHtml],
  );

  const articleHtmlWithAnchors = useMemo(
    () => injectHeadingIds(articleHtml, articleHeadings),
    [articleHtml, articleHeadings],
  );

  const { latest, trendingStories, moreStories } = useMemo(
    () => articleHeadlines(feedStories, slug),
    [feedStories, slug],
  );

  const relatedStories = useMemo(
    () =>
      dedupeStories(
        buildRelatedNewsStories(feedStoriesOrdered, story, 18),
      ).slice(0, 12),
    [feedStoriesOrdered, story],
  );

  useEffect(() => {
    setRelatedPage(0);
  }, [story?.slug]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const mediaQuery = window.matchMedia(ARTICLE_MOBILE_QUERY);

    const syncMobileLayout = () =>
      setIsMobileLayout(mediaQuery.matches);

    syncMobileLayout();

    mediaQuery.addEventListener("change", syncMobileLayout);

    return () => {
      mediaQuery.removeEventListener("change", syncMobileLayout);
    };
  }, []);

  const relatedStoriesPerPage = isMobileLayout
    ? MOBILE_RELATED_STORIES_PER_PAGE
    : DESKTOP_RELATED_STORIES_PER_PAGE;

  const relatedPageCount = Math.max(
    1,
    Math.ceil(relatedStories.length / relatedStoriesPerPage),
  );

  const currentRelatedPage = Math.min(relatedPage, relatedPageCount - 1);

  const paginatedRelatedStories = useMemo(
    () =>
      relatedStories.slice(
        currentRelatedPage * relatedStoriesPerPage,

        currentRelatedPage * relatedStoriesPerPage + relatedStoriesPerPage,
      ),
    [currentRelatedPage, relatedStories, relatedStoriesPerPage],
  );

  const articleKeywords = useMemo(() => {
    const candidates = [
      story?.productName,
      story?.brandName,
      story?.label,
      ...storyTags,
    ]
      .map((value) => stripMarkup(value))
      .filter(Boolean);

    const seen = new Set();

    return candidates
      .filter((value) => {
        const key = normalizeTagKey(value);

        if (!key || seen.has(key)) {
          return false;
        }

        seen.add(key);

        return true;
      })
      .slice(0, 6);
  }, [story?.brandName, story?.label, story?.productName, storyTags]);

  const storyBreadcrumbs = useMemo(
    () => buildStoryBreadcrumbs(story, canonicalUrl),
    [story, canonicalUrl],
  );

  const schema = story
    ? [
        createBreadcrumbSchema(
          storyBreadcrumbs.map(({ label, url }) => ({
            label,
            url,
          })),
        ),

        createNewsArticleSchema({
          headline: articleSeo.headline,
          description: articleDescription,
          url: canonicalUrl,
          image: story.image,
          imageAlt: story.heroImageAlt || story.title,
          datePublished: story.publishedIso,
          dateModified: story.updatedIso,
          authorName: storyAuthor,
          articleSection: story.label,
          keywords: [story.label, story.category, ...storyTags].filter(Boolean),
        }),
      ]
    : [];

  if (loading) return <LoadingState />;

  if (notFound) return <NotFound />;

  if (!story) {
    return <ErrorState message={error} />;
  }

  const hasPhoto = hasStoryPhoto(story);
  const isEsim = !hasPhoto && /\besim\b/i.test(story.title);
  const mainSections = articleHeadings.filter(({ level }) => level === 2);
  const sectionLinks = mainSections.length > 1 ? mainSections : articleHeadings;
  const caption = story.heroImageCaption || (story.heroImageAlt !== story.title && story.heroImageAlt);

  const hasDeck = articleDescription && articleDescription !== story.title;
  const inlineIntro = isMobileLayout && hasDeck;
  const media = hasPhoto ? (
    <figure className="mxa-media mxa-cover">
      <StoryImage story={story} lead alt={story.heroImageAlt || story.title} />
      {(caption || imageCredit) && (
        <figcaption>
          {caption}
          {imageCredit && imageCredit !== caption && <span>Photo credit: {imageCredit}</span>}
        </figcaption>
      )}
    </figure>
  ) : isEsim ? (
    <img className="mxa-media mxa-illustration" src={esimCover} width="960" height="414" alt="An eSIM and a connected smartphone" fetchPriority="high" />
  ) : story.productId ? (
    <div className="mxa-media mxa-product"><StoryImage story={story} lead /></div>
  ) : null;

  return (
    <>
      <SEO
        title={articleSeo.title}
        description={articleDescription}
        keywords={articleKeywords.join(", ")}
        url={canonicalUrl}
        robots="index, follow, max-image-preview:large"
        ogType="article"
        image={story.image}
        imageAlt={story.heroImageAlt || story.title}
        schema={schema}
      />

      <GoogleSwgBasic />

      <main className="mxa-page">
        <LatestHeadlines key={slug} stories={latest} />
        <div className="mxa-layout">
          <article className="mxa-article">
            <header className="mxa-header">
              <nav className="mxa-path" aria-label="Breadcrumb">
                <Link to="/">Home</Link><FiChevronRight aria-hidden="true" />
                <Link to="/news">Tech News</Link><FiChevronRight aria-hidden="true" />
                <span>{getStoryCategory(story)}</span>
              </nav>
              <h1 className={story.title?.length > 90 ? "mxa-long-title" : undefined}>
                {story.title}
              </h1>
              {hasDeck && (
                <div className="mxa-intro">
                  {inlineIntro && media}
                  <p className="mxa-deck">{articleDescription}</p>
                </div>
              )}
              <div className="mxa-details">
                <div className="mxa-byline">
                  <ArticleAuthorAvatar key={story.slug} author={storyAuthor} image={story.authorImage} />
                  <div>
                    <p>By <strong>{storyAuthor}</strong>{storyEditor && <> · Edited by <strong>{storyEditor}</strong></>}</p>
                    <div className="mxa-date">
                      <time dateTime={updatedDateLabel ? story.updatedIso : story.publishedIso}>
                        {updatedDateLabel ? `Updated ${updatedDateLabel}` : formatAbsoluteDate(story)}
                      </time>
                      {story.readTime && <span><FiClock aria-hidden="true" />{story.readTime}</span>}
                    </div>
                  </div>
                </div>
                <div className="mxa-actions">
                  <GooglePreferredSourceButton variant="news" className="mxa-follow" />
                  <div className="mxa-mobile-tools">
                    {story.aiSummary && <AiSummary key={story.slug} summary={story.aiSummary} />}
                    {isMobileLayout && (
                      <button
                        type="button"
                        className="mxa-ask"
                        aria-haspopup="dialog"
                        onClick={() => window.dispatchEvent(new CustomEvent(MOBILE_OPEN_ASSISTANT_EVENT))}
                      >
                        <FiMessageCircle aria-hidden="true" />Ask MX
                      </button>
                    )}
                    <ArticleShareLinks key={canonicalUrl} title={story.title} description={articleDescription} url={canonicalUrl} />
                  </div>
                </div>
              </div>
            </header>

            {hasStructuredArticle && sectionLinks.length > 1 && (
              <details className="mxa-contents" key={story.slug}>
                <summary><FiList aria-hidden="true" />In this article<FiChevronRight aria-hidden="true" /></summary>
                {sectionLinks.map(({ id, text }) => <a key={id} href={`#${id}`}>{text}</a>)}
              </details>
            )}

            {!inlineIntro && media}
            {hasStructuredArticle && articleHtmlWithAnchors ? (
              <div className="mxa-prose" dangerouslySetInnerHTML={{ __html: articleHtmlWithAnchors }} />
            ) : (
              <div className="mxa-prose">
                {articleParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
            )}
            {storyTags.length > 0 && (
              <nav className="mxa-tags" aria-label="Article topics">
                <strong><LuTags aria-hidden="true" />Topics</strong>
                {storyTags.map((tag) => (
                  <Link
                    key={tag}
                    to="/news"
                    state={{ newsSearch: tag }}
                    aria-label={`Search news for ${tag}`}
                  >
                    {tag}
                  </Link>
                ))}
              </nav>
            )}
          </article>

          {trendingStories.length > 0 && (
            <aside className="mxa-aside" aria-label="More technology news">
              <StorySection title="Trending now" stories={trendingStories} trending />
              <StorySection title="More headlines" stories={moreStories} />
            </aside>
          )}
        </div>
        <RelatedNews
          stories={paginatedRelatedStories}
          page={currentRelatedPage}
          pageCount={relatedPageCount}
          onPageChange={setRelatedPage}
        />
        <NewsPhoneBrowse compact brands={brands} className="mxa-discovery" />
      </main>
    </>
  );
};

export default NewsStoryArticlePage;
