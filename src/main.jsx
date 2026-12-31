import React from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/design-system.css";
import "./styles/company-pages.css";
import App from "./App.jsx";
import { Provider } from "react-redux";
import { store } from "./store";
import { HelmetProvider } from "react-helmet-async";
import { installApiAliasFetch } from "./utils/installApiAliasFetch";
import { installFetchActivityTracker } from "./utils/installFetchActivityTracker";
import { createEncryptedFetch } from "./utils/apiResponseEncryption";
import { API_BASE_URL, DEFAULT_REMOTE_API_BASE_URL } from "./utils/apiUrl";
import { preferredComparisonPath } from "./utils/compareRoutes";
import { snapshotProductId } from "./utils/productSnapshot";
import { prepareInitialPhone } from "./utils/phoneDetailRequest";
import { LEGACY_PHONE_FINDER_PATH, PHONE_FINDER_PATH } from "./utils/phoneFinderSeo";

// Apply the optional body font without blocking initial document rendering.
const bodyFont = document.getElementById("mx-body-font");
if (bodyFont) bodyFont.media = "all";

// Old bookmarks can use the same document without a second page request.
const { pathname, search, hash } = window.location;
if (pathname.replace(/\/+$/, "") === LEGACY_PHONE_FINDER_PATH) {
  window.history.replaceState(window.history.state, "", PHONE_FINDER_PATH + search + hash);
} else if (/^\/(?:tech\/)?compare(?:\/|$)/.test(pathname)) {
  const preferred = preferredComparisonPath(pathname);
  if (preferred !== pathname) {
    window.history.replaceState(window.history.state, "", preferred + search + hash);
  }
}

// Keep the transport below alias rewriting and activity tracking.
window.fetch = createEncryptedFetch(
  window.fetch.bind(window),
  [API_BASE_URL, DEFAULT_REMOTE_API_BASE_URL, window.location.origin],
  window.location.origin,
);
installApiAliasFetch();
installFetchActivityTracker();
// Use the installed transport while the lazy detail component downloads.
prepareInitialPhone(snapshotProductId(window.location.pathname));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </Provider>
  </StrictMode>,
);
