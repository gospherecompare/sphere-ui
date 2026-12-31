import React, { useMemo, useState } from "react";
import { FiPlus, FiSearch } from "react-icons/fi";
import { Link } from "react-router-dom";
import Breadcrumbs from "../Breadcrumbs";
import { alphabetic, comparisonHeading, groupComparisons } from "../../utils/comparisonDirectory.js";

export function ComparisonDirectoryHeader() {
  return (
    <>
      <div className="mx-directory-path"><Breadcrumbs variant="plain" inlineSchema /></div>
      <header>
        <div>
          <h1>{comparisonHeading}</h1>
          <p>Search by brand or model to compare prices, cameras, displays and battery capacity side by side.</p>
        </div>
        <Link to="/compare"><FiPlus aria-hidden="true" /> Create comparison</Link>
      </header>
    </>
  );
}

// Keep every link in the initial document and in the unfiltered client view.
export default function ComparisonDirectory({ entries, interactive = false }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const brands = useMemo(() => [...new Set(entries.flatMap((entry) => entry.brands))]
    .sort(alphabetic.compare), [entries]);
  const groups = useMemo(() => groupComparisons(entries, query, brand), [entries, query, brand]);
  const count = groups.reduce((total, [, rows]) => total + rows.length, 0);
  const reset = () => { setQuery(""); setBrand(""); };
  return (
    <section className="mx-directory-list" aria-labelledby="mx-directory-title">
      <div className="mx-directory-tools">
        <h2 id="mx-directory-title">All comparisons <span role="status">{count}</span></h2>
        {interactive && <>
          <label>
            <FiSearch aria-hidden="true" />
            <input aria-label="Search comparisons" type="search" placeholder="Search phones"
              value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Filter by brand" value={brand} onChange={(event) => setBrand(event.target.value)}>
            <option value="">All brands</option>
            {brands.map((name) => <option key={name}>{name}</option>)}
          </select>
        </>}
      </div>
      {!count && <p>No matches found. <button type="button" onClick={reset}>Clear filters</button></p>}
      {groups.map(([name, rows]) => (
        <details key={JSON.stringify([name, query, brand])} open>
          <summary>{name} <span>({rows.length})</span></summary>
          <ul>
            {rows.map((entry) => (
              <li key={entry.path}>
                <a href={entry.path}>
                  <span>{entry.names.map((model, i) => (
                    <React.Fragment key={model}>{i > 0 && <em> vs </em>}{model}</React.Fragment>
                  ))}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
