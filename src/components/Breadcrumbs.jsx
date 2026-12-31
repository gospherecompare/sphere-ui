import React, { useEffect, useMemo, useState } from "react";
import { FaChevronRight, FaHome } from "react-icons/fa";
import { Helmet } from "react-helmet-async";
import { Link, useLocation } from "react-router-dom";
import { createBreadcrumbSchema } from "../utils/schemaGenerators";
import { toCanonicalPageUrl } from "../utils/publicUrl";
import { buildCrumbs } from "../utils/breadcrumbs";
import { PHONE_FINDER_PATH } from "../utils/phoneFinderSeo";

const resolveVisibleHeading = () => {
  if (typeof document === "undefined") return "";
  const heading = document.querySelector("main h1, [role='main'] h1, h1");
  const value = heading?.textContent?.replace(/\s+/g, " ").trim();
  if (!value || value.length > 140) return "";
  return value;
};

const Breadcrumbs = ({ variant = "default", inlineSchema = false }) => {
  const location = useLocation();
  const schemaOnly = location.pathname.replace(/\/+$/, "").toLowerCase() === PHONE_FINDER_PATH;
  const [dynamicHeading, setDynamicHeading] = useState("");

  useEffect(() => {
    setDynamicHeading("");
    if (schemaOnly || typeof document === "undefined") return undefined;

    const update = () => {
      const heading = resolveVisibleHeading();
      if (heading) setDynamicHeading(heading);
    };

    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    const timeout = window.setTimeout(update, 1200);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [location.pathname, schemaOnly]);

  const crumbs = useMemo(
    () => buildCrumbs(location.pathname, dynamicHeading),
    [location.pathname, dynamicHeading],
  );

  const schema = useMemo(
    () =>
      createBreadcrumbSchema(
        crumbs.map((crumb) => ({
          label: crumb.label,
          url: toCanonicalPageUrl(crumb.path),
        })),
      ),
    [crumbs],
  );

  const isPlain = variant === "plain";
  const isCompareRoute =
    location.pathname === "/compare" ||
    location.pathname.startsWith("/compare/");

  if (crumbs.length <= 1 || (!isPlain && isCompareRoute)) return null;

  const hasPageBreadcrumbs = typeof document !== "undefined" &&
    [...document.querySelectorAll("script[data-hooks-prerender-schema]")].some(
      (tag) => tag.dataset.hooksPrerenderCanonical === toCanonicalPageUrl(location.pathname) &&
        tag.textContent.includes('"BreadcrumbList"'),
    );

  const metadata = inlineSchema ? (
    <script type="application/ld+json" data-hooks-breadcrumb-schema="true"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  ) : typeof document !== "undefined" && !hasPageBreadcrumbs ? (
    <Helmet>
      <script type="application/ld+json" data-hooks-breadcrumb-schema="true">
        {JSON.stringify(schema).replace(/</g, "\\u003c")}
      </script>
    </Helmet>
  ) : null;

  if (schemaOnly) return metadata;

  return (
    <div className={isPlain ? "bg-transparent" : "hooks-breadcrumb-wrap"}>
      {metadata}

      <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-5 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className={
            isPlain
              ? " no-scrollbar flex min-h-10 items-center gap-2 overflow-x-auto py-2.5 text-xs sm:text-sm"
              : "hooks-breadcrumbs no-scrollbar flex items-center gap-1 overflow-x-auto py-1.5"
          }
        >
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.path}-${index}`}>
                {index > 0 ? (
                  isPlain ? (
                    <span
                      className="shrink-0 text-slate-300 "
                      aria-hidden="true"
                    >
                      ›
                    </span>
                  ) : (
                    <FaChevronRight
                      className="hooks-breadcrumb-separator h-2.5 w-2.5 shrink-0"
                      aria-hidden="true"
                    />
                  )
                ) : null}

                {isLast ? (
                  <span
                    className={
                      isPlain
                        ? "max-w-[19rem] shrink-0 truncate font-semibold text-slate-900 "
                        : "hooks-breadcrumb-current max-w-[19rem] shrink-0 truncate"
                    }
                    aria-current="page"
                  >
                    {!isPlain && index === 0 ? (
                      <FaHome className="mr-1.5 h-3 w-3" />
                    ) : null}
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    to={crumb.path}
                    className={
                      isPlain
                        ? "max-w-[15rem] shrink-0 truncate font-medium text-slate-500 transition-colors hover:text-blue-600  "
                        : "hooks-breadcrumb-link max-w-[15rem] shrink-0 truncate"
                    }
                  >
                    {!isPlain && index === 0 ? (
                      <FaHome className="mr-1.5 h-3 w-3" />
                    ) : null}
                    {crumb.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default Breadcrumbs;
