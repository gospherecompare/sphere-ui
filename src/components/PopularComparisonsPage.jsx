import React from "react";
import { Link } from "react-router-dom";
import { FiPlus } from "react-icons/fi";
import directory from "virtual:comparison-directory";
import SEO from "./SEO";
import PopularMobileComparisonsStrip from "./ui/PopularMobileComparisonsStrip";
import ComparisonDirectory from "./ui/ComparisonDirectory";
import "../styles/comparison-directory.css";

export default function PopularComparisonsPage() {
  return (
    <main className="mx-directory">
      <SEO
        title="Popular Smartphone Comparisons in India | MobilesX"
        description="Explore popular smartphone comparisons and compare specifications, features and important differences side by side."
        url="https://mobilesx.in/popular-comparisons"
      />
      <header>
        <h1>Popular Smartphone Comparisons in India</h1>
        <Link to="/compare"><FiPlus aria-hidden="true" /> Create comparison</Link>
      </header>
      <PopularMobileComparisonsStrip directory />
      <ComparisonDirectory interactive entries={directory} />
    </main>
  );
}
