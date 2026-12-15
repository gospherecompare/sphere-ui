import React from "react";
import { roundSpecScoreDisplay } from "../../utils/smartphoneBadgeScore";

const MobilesXScoreLogo = ({ className = "h-8 w-8" }) => (
  <svg
    viewBox="0 0 874 420"
    className={className}
    preserveAspectRatio="xMidYMid meet"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    aria-hidden="true"
  >
    <path
      fill="#111318"
      d="M0 419H99L101 142L288 327L471 145L400 75L288 185L101 0H0V419Z"
    />
    <path fill="#111318" d="M365 0L568 202L357 419H476L689 202L488 0H365Z" />
    <path fill="#2563EB" d="M868 0H746L639 117L700 179L868 0Z" />
    <path fill="#2563EB" d="M631 298L746 420H874L694 235L631 298Z" />
  </svg>
);

const normalizeScore = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  if (number <= 1) return Math.max(0, Math.min(100, number * 100));
  if (number <= 10) return Math.max(0, Math.min(100, number * 10));
  return Math.max(0, Math.min(100, number));
};

const MobilesXSpecScore = ({
  score,
  compact = false,
  dense = false,
  showLabel = true,
  className = "",
}) => {
  const rounded = roundSpecScoreDisplay(score);
  if (rounded == null) return null;

  return (
    <div
      className={`inline-flex max-w-full items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-blue-700 ${compact ? "h-9 rounded-lg px-2.5" : ""} ${dense ? "h-7 gap-1 !rounded-none px-1.5 py-1" : ""} ${className}`}
      aria-label={`MobilesX score ${rounded} out of 100`}
    >
      <MobilesXScoreLogo
        className={dense ? "h-5 w-5" : compact ? "h-7 w-7" : "h-8 w-8"}
      />
      <span className="flex min-w-0 items-baseline">
        <strong
          className={`${dense ? "text-base" : compact ? "text-xl" : "text-2xl"} font-black leading-none`}
        >
          {rounded}
        </strong>
        <small
          className={`${dense ? "text-[8px]" : "text-[10px]"} ml-0.5 font-bold text-blue-500`}
        >
          /100
        </small>
      </span>
      {showLabel ? (
        <span
          className={`border-l border-blue-200 font-extrabold uppercase text-blue-700 ${dense ? "pl-1 text-[7px] tracking-[0.05em]" : "pl-2 text-[9px] tracking-[0.12em]"}`}
        >
          MobilesX score
        </span>
      ) : null}
    </div>
  );
};

export default MobilesXSpecScore;
