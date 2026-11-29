import { normalizeScore100Value } from "./groupScoreStats";

export const roundSpecScoreDisplay = (value) => {
  const normalized = normalizeScore100Value(value);
  if (normalized == null) return null;
  return Math.round(normalized);
};

export const resolveSmartphoneBadgeScore = (device) => {
  if (!device || typeof device !== "object") return null;

  const candidates = [
    device.spec_score,
    device.specScore,
    device.spec_score_v2,
    device.specScoreV2,
    device.spec_score_v2_display_80_98,
    device.specScoreV2Display8098,
    device.spec_score_display,
    device.specScoreDisplay,
    device.spec_score_v2_raw,
    device.specScoreV2Raw,
    device.overall_score_v2_display_80_98,
    device.overallScoreV2Display8098,
    device.overall_score_v2,
    device.overallScoreV2,
    device.overall_score,
    device.overallScore,
    device.field_profile?.score,
    device.fieldProfile?.score,
  ];

  for (const candidate of candidates) {
    if (candidate == null || candidate === "") continue;
    const normalized = normalizeScore100Value(candidate);
    if (normalized != null) return normalized;
  }
  return null;
};

export const formatSmartphoneBadgeScore = (value) => {
  const rounded = roundSpecScoreDisplay(value);
  return rounded == null ? null : String(rounded);
};

export default resolveSmartphoneBadgeScore;
