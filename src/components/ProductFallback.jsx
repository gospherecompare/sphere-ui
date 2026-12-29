import { useCallback, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { FiRefreshCw } from "react-icons/fi";
import { productSnapshot } from "../utils/productSnapshot";
import "../styles/product-preview.css";

export default function ProductFallback({ retry, routePending = false }) {
  const { pathname } = useLocation();
  const snapshot = productSnapshot(pathname);
  const restore = useCallback(container => {
    if (container && snapshot) container.replaceChildren(snapshot.cloneNode(true));
  }, [snapshot]);

  useEffect(() => {
    if (!retry) return;
    const reconnect = () => retry();
    window.addEventListener("online", reconnect, { once: true });
    return () => window.removeEventListener("online", reconnect);
  }, [retry]);

  if (!snapshot && routePending) return null;
  const tv = pathname.startsWith("/tvs/");
  return (
    <div className="mx-product-state">
      <div className="mx-preview-status">
        <span role="status">
          {retry
            ? snapshot ? "Showing saved details. Prices may have changed." : "We couldn’t load this product. Check your connection and try again."
            : snapshot ? "Checking current prices and specifications…" : "Loading product details…"}
        </span>
        {retry && (
          <button type="button" onClick={() => retry()}><FiRefreshCw aria-hidden="true" />Try again</button>
        )}
      </div>
      {snapshot ? <div ref={restore} /> : retry ? (
        <a className="mx-preview-browse" href={tv ? "/tvs" : "/smartphones"}>
          {tv ? "Browse all TVs" : "Browse all smartphones"}
        </a>
      ) : (
        <div className="mx-preview-skeleton" aria-hidden="true"><div /><div /></div>
      )}
    </div>
  );
}
