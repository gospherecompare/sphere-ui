import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import bundles from "virtual:buying-guides";
import { guideBucket } from "../utils/guideBucket";
import BuyingGuide from "./BuyingGuide";
import "../styles/buying-guide.css";

function GuideForPath({ path }) {
  const [guide, setGuide] = useState(null);
  useEffect(() => {
    let active = true;
    const load = bundles[guideBucket(path, bundles.length)];
    load().then(({ default: guides }) => {
      if (active) setGuide(guides[path] || null);
    }).catch(() => {
      // A stale optional chunk must not prevent the main product from rendering.
    });
    return () => { active = false; };
  }, [path]);
  return <BuyingGuide guide={guide} />;
}

export default function RouteBuyingGuide({ phoneLinks = false }) {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "");
  const eligible = phoneLinks
    ? /^\/smartphones\/[^/]+-price-in-india$/
    : /^\/(?:tvs\/(?:[^/]+|features\/wifi)|compare\/[^/]+|news\/[^/]+|smartphones\/(?:upcoming|filter\/new)|networking|trending\/(?:networking|tvs))$/;
  if (!eligible.test(path)) return null;
  return <GuideForPath key={path} path={path} />;
}
