import React from "react";
import { MobilesXIcon } from "./MobileX";
import { roundSpecScoreDisplay } from "../../utils/smartphoneBadgeScore";

const MobilesXSpecScore = ({ score, compact = false, dense = false, className = "", label = "Spec score" }) => {
  const rounded = roundSpecScoreDisplay(score);
  if (rounded == null) return null;

  if (dense) {
    return (
      <div
        className={`inline-flex h-6 items-center gap-1 rounded-md bg-blue-50 px-2 text-blue-700 ${className}`}
        aria-label={`${label} ${rounded} out of 100`}
      >
        <MobilesXIcon className="h-4 w-4" />
        <strong className="text-sm leading-none">{rounded}</strong>
        <small className="text-[9px] font-bold text-slate-500">/100</small>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex max-w-full items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-blue-700 ${compact ? "h-9 rounded-lg px-2.5" : ""} ${className}`}
      aria-label={`${label} ${rounded} out of 100`}
    >
      <MobilesXIcon className={compact ? "h-5 w-5" : "h-6 w-6"} />
      <span className="flex min-w-0 items-baseline">
        <strong
          className={`${compact ? "text-xl" : "text-2xl"} font-black leading-none`}
        >
          {rounded}
        </strong>
        <small className="ml-0.5 text-[10px] font-bold text-blue-500">
          /100
        </small>
      </span>
      <span className="border-l border-blue-200 pl-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-blue-700">
        {label}
      </span>
    </div>
  );
};

export default MobilesXSpecScore;
