import { createElement } from "react";
import { Link } from "react-router-dom";
import "./phone-feature-links.css";

export default function PhoneFeatureLinks({ items }) {
  return (
    <div className="mxh-features" style={{ "--links": items.length }}>
      {items.map(({ path, label, icon }) => (
        <Link key={path} to={path}>
          <span>{createElement(icon, { "aria-hidden": true })}</span>{label}
        </Link>
      ))}
    </div>
  );
}
