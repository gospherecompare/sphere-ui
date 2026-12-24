import React from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/design-system.css";
import App from "./App.jsx";
import { Provider } from "react-redux";
import { store } from "./store";
import { HelmetProvider } from "react-helmet-async";
import { installApiAliasFetch } from "./utils/installApiAliasFetch";
import { installFetchActivityTracker } from "./utils/installFetchActivityTracker";
import { createEncryptedFetch } from "./utils/apiResponseEncryption";
import { API_BASE_URL, DEFAULT_REMOTE_API_BASE_URL } from "./utils/apiUrl";

// Keep the transport below alias rewriting and activity tracking.
window.fetch = createEncryptedFetch(
  window.fetch.bind(window),
  [API_BASE_URL, DEFAULT_REMOTE_API_BASE_URL, window.location.origin],
  window.location.origin,
);
installApiAliasFetch();
installFetchActivityTracker();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </Provider>
  </StrictMode>,
);
