import React from "react";
import directory from "virtual:comparison-directory";
import SEO from "./SEO";
import PopularMobileComparisonsStrip from "./ui/PopularMobileComparisonsStrip";
import ComparisonDirectory, { ComparisonDirectoryHeader } from "./ui/ComparisonDirectory";
import { comparisonDirectorySeo } from "../utils/comparisonDirectory";
import { createCollectionSchema } from "../utils/schemaGenerators";

export default function PopularComparisonsPage() {
  return (
    <main className="mx-directory">
      <SEO
        {...comparisonDirectorySeo}
        schema={({ canonicalUrl }) => createCollectionSchema({
          name: comparisonDirectorySeo.title, description: comparisonDirectorySeo.description, url: canonicalUrl,
        })}
        url="https://mobilesx.in/popular-comparisons"
      />
      <ComparisonDirectoryHeader />
      <PopularMobileComparisonsStrip directory />
      <ComparisonDirectory interactive entries={directory} />
    </main>
  );
}
