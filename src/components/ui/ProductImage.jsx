import React, { useState } from "react";
import { FiSmartphone, FiTv } from "react-icons/fi";

export default function ProductImage({ item, size = 440, eager = false }) {
  const [failed, setFailed] = useState("");
  const source = typeof item.image === "string" ? item.image : "";
  const small = source.replace("/image/upload/", "/image/upload/e_trim/c_limit,w_" + size + ",h_" + size + ",q_auto,f_auto/");
  if (!source || failed === source) {
    return item.type === "tvs" || item.type === "tv" ? <FiTv aria-hidden="true" /> : <FiSmartphone aria-hidden="true" />;
  }
  const src = small === failed ? source : small;
  return <img alt="" loading={eager ? "eager" : "lazy"} decoding="async" src={src} onError={() => setFailed(src)} />;
}
