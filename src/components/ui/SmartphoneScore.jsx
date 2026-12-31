import React from "react";
import { formatSmartphoneBadgeScore, resolveSmartphoneBadgeScore } from "../../utils/smartphoneBadgeScore";

export default function SmartphoneScore({ device, detailed = false, allowed = device.allowSpecScore ?? device.allow_spec_score }) {
  if (allowed !== true) return null;
  const score = formatSmartphoneBadgeScore(resolveSmartphoneBadgeScore(device));
  if (!(Number(score) > 0)) return null;

  const label = "MobilesX score " + score + " out of 100";
  const ring = (
    <span className="mxp-score" style={{ "--score": score + "%" }} role="img" aria-label={label} title={label}>
      <b>{score}</b>
    </span>
  );
  return detailed
    ? <div className="mxp-rating">{ring}<span aria-hidden="true">MobilesX score</span></div>
    : ring;
}
