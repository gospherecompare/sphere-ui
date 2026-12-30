import React from "react";

function GuideLinks({ items }) {
  return (
    <ul>
      {items.map(({ path, name }) => <li key={path}><a href={path}>{name}</a></li>)}
    </ul>
  );
}

// Render the same public copy in prerendered HTML and after client navigation.
export default function BuyingGuide({ guide }) {
  if (!guide) return null;
  const { heading, points, groups } = guide;
  if (guide.phoneLinks) {
    if (!groups.length) return null;
    return (
      <details className="mx-phone-links">
        <summary>{heading}</summary>
        <nav aria-label={heading}>
          {groups.map(({ heading: title, items }) => (
            <div className="mx-guide-links" key={title}>
              <h3>{title}</h3>
              <GuideLinks items={items} />
            </div>
          ))}
        </nav>
      </details>
    );
  }
  if (!points.length) {
    return (
      <nav className="mx-guide mx-guide-nav" aria-labelledby="mx-guide-title">
        <h2 id="mx-guide-title">{heading}</h2>
        {groups.map(({ heading: title, items }) => (
          <div className="mx-guide-links" key={title}>
            {groups.length > 1 && <h3>{title}</h3>}
            <GuideLinks items={items} />
          </div>
        ))}
      </nav>
    );
  }
  return (
    <section className="mx-guide" aria-labelledby="mx-guide-title" data-buying-guide="true">
      <h2 id="mx-guide-title">{heading}</h2>
      {points.length > 0 && (
        <dl className="mx-guide-facts" data-columns={points.length % 2 === 0 ? 2 : 3}>
          {points.map(({ label, text }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
      {guide.catalog && (
        <p className="mx-guide-source">
          Based on listed specifications and prices. Offers vary by configuration and store.
        </p>
      )}
      {groups.map(({ heading: title, items }) => (
        <div className="mx-guide-links" key={title}>
          <h3>{title}</h3>
          <GuideLinks items={items.slice(0, 6)} />
          {items.length > 6 && (
            <details>
              <summary>More comparisons ({items.length - 6})</summary>
              <GuideLinks items={items.slice(6)} />
            </details>
          )}
        </div>
      ))}
    </section>
  );
}
