import { useLocation } from "react-router-dom";
import Spinner from "./ui/Spinner";

// App imports this before createRoot replaces the generated HTML. Keep only
// the public product markup, never an API payload or a second copy of <head>.
const product = typeof document === "undefined"
  ? null
  : document.querySelector('#root > main[data-product-prerendered="true"]');
const canonical = product && document.querySelector('link[rel="canonical"]')?.href;
const path = canonical && new URL(canonical).pathname;

function restoreProduct(container) {
  if (container) container.replaceChildren(product.cloneNode(true));
}

export default function ProductFallback({ retry, routePending = false }) {
  const { pathname } = useLocation();
  const matchingProduct = product && path === pathname.replace(/\/+$/, "");
  if (!matchingProduct && routePending) return null;

  return (
    <>
      {retry && (
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-3 px-4 py-4 text-sm" role="status">
          <span>{matchingProduct ? "Showing the last available product details." : "We couldn’t load the latest product details."}</span>
          <button className="font-semibold text-blue-700 underline" type="button" onClick={() => retry()}>
            Try again
          </button>
        </div>
      )}
      {matchingProduct ? (
        <div ref={restoreProduct} />
      ) : !retry && (
        <div role="status" className="flex items-center justify-center gap-3 p-8">
          <Spinner /> Loading product details…
        </div>
      )}
    </>
  );
}
