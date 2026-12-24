import { buildApiUrl } from "./apiUrl";
import { has5g } from "./smartphonePopularFeatures";

const RESULT_LIMIT = 6;

async function requestMatches(profile, fiveG, limit) {
  const response = await fetch(buildApiUrl("/smartphones/finder"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile,
      filters: { minPrice: profile.minBudget, maxPrice: profile.maxBudget, fiveG },
      limit,
    }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(data?.results)) {
    throw new Error(data?.message || "Unable to load phone recommendations.");
  }
  return data.results;
}

function supports5G(phone) {
  const network = phone.network;
  if (network?.["5g_support"] === false) return false;
  return (
    phone.network5G === true ||
    network?.["5g_support"] === true ||
    has5g(phone) ||
    /\b5g\b/i.test([network?.network_support, network?.network_type].join(" "))
  );
}

export async function fetchPhoneMatches(profile) {
  const require5G = profile.mustHave.includes("5g");
  const results = await requestMatches(profile, require5G, RESULT_LIMIT);
  if (!require5G || results.length) return results;

  // Some API responses flatten structured network specs to "[object Object]".
  // Check the original specs in the same budget, keeping the server's rank order.
  const candidates = await requestMatches(profile, false, 50);
  return candidates.filter(supports5G).slice(0, RESULT_LIMIT);
}
