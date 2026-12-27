import React from "react";

export default function MobilesXLogo() {
  return <img src="/mobilesx-logo.svg" width="64" height="31" alt="MobilesX" />;
}

export function MobilesXIcon({ className, alt = "" }) {
  return (
    <img
      src="/mobilex-favicon.svg"
      width="24"
      height="24"
      className={className}
      alt={alt}
    />
  );
}
