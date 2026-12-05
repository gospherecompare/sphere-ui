import React from "react";
import { Link, useParams } from "react-router-dom";
import SEO from "../SEO";

const toTitle = (value = "") =>
  String(value)
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const SmartphonePriceHistory = () => {
  const { brandSlug = "", modelSlug = "" } = useParams();
  const productName = `${toTitle(brandSlug)} ${toTitle(modelSlug)}`.trim();
  const productPath = `/smartphones/brands/${brandSlug}/${modelSlug}`;
  const historyPath = `${productPath}/price-history`;

  return (
    <>
      <SEO
        title={`${productName} price history unavailable | MobilesX`}
        description={`MobilesX no longer provides historical price charts for ${productName}. Current prices are shown on the product page.`}
        url={`https://mobilesx.in${historyPath}`}
        robots="noindex, follow"
      />
      <main className="smartphone-price-history-page min-h-[calc(100vh-4.5rem)] w-full bg-white px-4 py-10">
        <section className="mx-auto flex min-h-[55vh] w-full max-w-5xl items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              MobilesX
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Price history is unavailable
            </h1>
            <p className="mt-4 text-base leading-7 text-slate-600">
              MobilesX no longer provides historical price charts for {productName}.
              Current product and retailer prices are shown on the product page.
            </p>
            <Link
              to={productPath}
              className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            >
              View {productName} details
            </Link>
          </div>
        </section>
      </main>
    </>
  );
};

export default SmartphonePriceHistory;
