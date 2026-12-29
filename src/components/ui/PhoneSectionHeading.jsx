import React from "react";
import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

export default function PhoneSectionHeading({ id, title, accent, subtitle, to, action, children }) {
  return (
    <div className="mx-phone-section-head">
      <div>
        <h2 id={id}>{title} <span>{accent}</span></h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {to && <Link to={to}>{action} <FiArrowRight aria-hidden="true" /></Link>}
      {children}
    </div>
  );
}
