import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiCalendar, FiChevronDown, FiList } from "react-icons/fi";
import SEO from "../SEO";
import Breadcrumbs from "../Breadcrumbs";
import { companyPages, companySchema } from "../../utils/companyPages";

function Contents({ sections }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const nav = useRef(null);
  const list = useRef(null);
  const trigger = useRef(null);
  const current = sections[index] || sections[0];

  useEffect(() => {
    const items = sections.map(({ id }) => document.getElementById(id));
    const update = () => {
      const top = parseFloat(getComputedStyle(items[0]).scrollMarginTop);
      const visible = items.findLastIndex(item => item.getBoundingClientRect().top <= top + 8);
      setIndex(Math.max(0, visible));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  useEffect(() => {
    const panel = list.current;
    const link = panel.querySelector("[aria-current]");
    if (!link || !panel.clientHeight || panel.scrollHeight <= panel.clientHeight) return;
    const { top, bottom } = link.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    if (bottom > bounds.bottom) panel.scrollTop += bottom - bounds.bottom + 8;
    if (top < bounds.top) panel.scrollTop -= bounds.top - top + 8;
  }, [index, open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = event => {
      if (!nav.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);

  const counter = (
    <span className="mxco-count" aria-hidden="true">
      <b>{String(index + 1).padStart(2, "0")}</b> / {String(sections.length).padStart(2, "0")}
    </span>
  );
  return (
    <nav className="mxco-toc" aria-label="On this page" ref={nav}
      style={{ "--section-progress": ((index + 1) / sections.length) * 100 + "%" }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          setOpen(false);
          trigger.current.focus();
        }
      }}>
      <div className="mxco-toc-title">Contents {counter}</div>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="mxco-links"
        aria-label={"Contents, " + (current.navLabel || current.title)}
        onClick={() => {
          if (!open) nav.current.scrollIntoView({ block: "start", behavior: "instant" });
          setOpen(!open);
        }}>
        <FiList aria-hidden="true" />
        <span className="mxco-current">{current.navLabel || current.title}</span>
        {counter}
        <FiChevronDown aria-hidden="true" />
      </button>
      <ol id="mxco-links" ref={list}>
        {sections.map(({ id, title, navLabel, group }) => (
          <li key={id}>
            {group && <span className="mxco-group">{group}</span>}
            <a href={"#" + id} aria-current={current.id === id ? "location" : undefined}
              onClick={() => setOpen(false)}>
              {navLabel || title}
              {current.id === id && <FiArrowRight aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function CompanyPageShell({ path, intro, updated, highlights, sections, children }) {
  const { title, description, heading } = companyPages[path];
  return (
    <>
      <SEO title={title} description={description} url={path} />
      <Breadcrumbs inlineSchema />
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(companySchema(path)).replace(/</g, "\\u003c"),
      }} />
      <main className="mxco" data-static-prerendered={typeof window === "undefined" || undefined}>
        <header className="mxco-header">
          <div className="mxco-banner">
            <div className="mxco-wrap mxco-intro">
              <h1>{heading}</h1>
              <p>{intro}</p>
              {updated && <small><FiCalendar aria-hidden="true" /> Effective {updated}</small>}
              <svg className="mxco-art" viewBox="0 0 420 200" preserveAspectRatio="none" aria-hidden="true" fill="none">
                <path d="M0 -20h92l126 127L99 226H7l119-119Z" fill="#639eff" opacity=".2" />
                <path d="M102 -20h95l225 226H327Z" fill="#689fff" opacity=".58" />
                <path d="M102 227h95L425 -3H330Z" fill="#c1ddff" opacity=".8" />
                <path d="M225 103l48-49 48 49-48 48Z" fill="#ecf6ff" />
                <path d="M-4 224 116 104-6 -18M218 226l227-228M208 228 435 -2M101 -30l239 239"
                  stroke="white" opacity=".55" />
              </svg>
            </div>
          </div>
          <nav className="mxco-wrap mxco-tabs" aria-label="Company and policies">
            {Object.entries(companyPages).map(([to, page]) => (
              <Link key={to} to={to} aria-current={path === to ? "page" : undefined}>
                {page.label}
              </Link>
            ))}
          </nav>
        </header>
        <div className="mxco-wrap mxco-body">
          {highlights && (
            <ul className="mxco-highlights">
              {highlights.map(({ icon, title, text, to }) => (
                <li key={title}>
                  {React.createElement(icon, { "aria-hidden": true })}
                  <div>
                    <Link to={to}>{title} <FiArrowRight aria-hidden="true" /></Link>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {children}
          {sections && (
            <div className="mxco-reader">
              <Contents sections={sections} />
              <article className="mxco-article">
                {sections.map(({ id, title, description, paragraphs, bullets }) => (
                  <section key={id} id={id} tabIndex={-1}>
                    <h2>{title}</h2>
                    {description && <p className="mxco-lead">{description}</p>}
                    {paragraphs?.map((text, index) => <p key={index}>{text}</p>)}
                    {bullets && <ul>{bullets.map(text => <li key={text}>{text}</li>)}</ul>}
                  </section>
                ))}
                <div className="mxco-help">
                  <strong>{updated ? "Questions about our " + heading.toLowerCase() + "?" : "Get in touch with our team"}</strong>
                  <Link to="/contact">Contact MobilesX <FiArrowRight aria-hidden="true" /></Link>
                </div>
              </article>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
