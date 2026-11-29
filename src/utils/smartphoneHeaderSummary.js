export const getCompactProcessorLabel = (raw) => {
  const text = String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";

  const dimensity = text.match(/Dimensity\s+\d+\w*(?:[-\s]?Ultra)?/i);
  if (dimensity) return dimensity[0].trim();

  const snapdragon = text.match(
    /Snapdragon\s+[A-Za-z0-9+\-]+(?:\s+Gen\s+\d+)?/i,
  );
  if (snapdragon) return snapdragon[0].trim();

  const tensor = text.match(/Tensor\s+G\d+/i);
  if (tensor) return tensor[0].trim();

  const exynos = text.match(/Exynos\s+\d+/i);
  if (exynos) return exynos[0].trim();

  const apple = text.match(/A\d+\s*Bionic/i);
  if (apple) return apple[0].trim();

  return text.split(" ").slice(0, 4).join(" ");
};

export const getCompactDisplayLabel = (raw) => {
  const text = String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  const match = text.match(/(\d+(?:\.\d+)?)\s*(?:inch|inches|in|")/i);
  if (match) return `${match[1]}"`;
  return text;
};

export const normalizeMemoryLabel = (raw) => {
  const text = String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";

  const cleaned = text
    .replace(/\b(RAM|Storage)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "";
  return cleaned.toUpperCase().includes("GB") ? cleaned : `${cleaned}GB`;
};

export const buildSmartphoneHeaderSummary = ({
  headerTitle,
  headerProcessor,
  headerDisplay,
  currentVariantLabel,
  currentMainCameraMp,
  batteryForShare,
}) => {
  const processorText = headerProcessor || "a capable chipset";
  const displayText = headerDisplay
    ? `a ${headerDisplay} display`
    : "a clear display";
  const variantText = currentVariantLabel
    ? `the ${currentVariantLabel} configuration`
    : "multiple memory options";
  const cameraText = currentMainCameraMp
    ? `${currentMainCameraMp} MP main camera`
    : "balanced camera hardware";
  const batteryText = batteryForShare
    ? `${batteryForShare} battery`
    : "reliable battery life";

  const intro = `${headerTitle} is powered by ${processorText} and brings ${displayText}, ${variantText}, ${cameraText}, and ${batteryText} together in one balanced package.`;
  const closing =
    "It is designed for smooth everyday performance, clear media viewing, dependable photography, and all-day battery life.";

  return `${intro} ${closing}`;
};

export const buildSmartphoneLongDescription = ({
  phoneName,
  sourceDescription,
  headerProcessor,
  headerDisplay,
  currentVariantLabel,
  currentMainCameraMp,
  batteryForShare,
}) => {
  const name = String(phoneName || "This smartphone").trim();
  const source = String(sourceDescription || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const sourceWords = source.split(/\s+/).filter(Boolean);
  const limitAtSentenceEnd = (text, maxWords = 200) => {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return text;

    const sentences = text.match(/[^.!?]+[.!?]+(?:["')\]]+)?/g) || [];
    const completeSentences = [];
    let completeWordCount = 0;

    for (const sentence of sentences) {
      const sentenceWords = sentence.trim().split(/\s+/).filter(Boolean);
      if (completeWordCount + sentenceWords.length > maxWords) break;
      completeSentences.push(sentence.trim());
      completeWordCount += sentenceWords.length;
    }

    if (completeWordCount >= 100) return completeSentences.join(" ");

    const partialLimit = words.slice(0, maxWords).join(" ");
    const lastSentenceEnd = Math.max(
      partialLimit.lastIndexOf("."),
      partialLimit.lastIndexOf("!"),
      partialLimit.lastIndexOf("?"),
    );
    return lastSentenceEnd >= 0
      ? partialLimit.slice(0, lastSentenceEnd + 1).trim()
      : `${partialLimit.replace(/[,:;\s]+$/, "")}.`;
  };
  if (sourceWords.length >= 100) {
    return limitAtSentenceEnd(source);
  }

  const processor = headerProcessor || "the listed chipset";
  const display = headerDisplay ? `${headerDisplay} display` : "the listed display";
  const variant = currentVariantLabel || "the available memory options";
  const camera = currentMainCameraMp
    ? `${currentMainCameraMp} MP main camera`
    : "the listed camera system";
  const battery = batteryForShare || "the listed battery";

  const generatedDescription = [
    `${name} combines ${processor}, ${display}, ${camera}, and ${battery} in the ${variant} configuration. These details give a concise picture of the phone's core hardware. The exact specification set can vary by version or market, so check that the memory, storage, colour, and model shown by a retailer match the configuration you intend to buy.`,
    `The processor coordinates applications and system tasks, while RAM provides working space for apps in use and storage keeps apps, photos, video, and downloads. Actual responsiveness depends on software, memory, thermal limits, and workload, so the chipset name alone cannot describe every experience. Comparing the exact RAM and storage option helps distinguish one version of the phone from another.`,
    `The listed display size describes the screen's viewing area; resolution, panel type, and refresh rate add further detail when provided. Camera specifications identify the imaging hardware, but megapixel count by itself does not determine photo quality. Sensor design, lenses, processing, stabilisation, lighting, and recording modes also matter. Reviews and sample images can help explain how those components perform in practice.`,
    `Battery capacity is useful when comparing phones, although time between charges also depends on brightness, network conditions, apps, video playback, gaming, and settings. Charging speed and charger availability are separate details that should be checked in the full specifications or retailer listing. Reviewing battery, screen, processor, and memory information together gives a more complete view than relying on one number.`,
    `Before ordering, confirm the selected ${variant} option, seller, warranty, colour, and delivery region. Prices and availability can differ across versions, and a displayed starting price may apply to only one configuration. The specification sections on this page provide the individual values for closer review, helping you compare the phone's hardware with your needs and check that the store listing matches the model being considered.`,
  ].join("\n\n");

  const combined = source
    ? `${source}\n\n${generatedDescription}`
    : generatedDescription;
  return limitAtSentenceEnd(combined);
};
