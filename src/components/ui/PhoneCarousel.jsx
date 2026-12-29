import React, { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

// Each card occupies a whole column. The CSS sets the number of visible columns.
export default function PhoneCarousel({ items, headingId, className, children }) {
  const track = useRef(null);
  const count = items.length;
  const [{ first, shown }, setRange] = useState({ first: 0, shown: count });
  const itemIds = items.map(item => item.id).join(",");

  useEffect(() => {
    const row = track.current;
    if (!row?.firstElementChild) return;
    row.scrollLeft = 0;
    const update = () => {
      const width = row.firstElementChild.getBoundingClientRect().width;
      if (!width) return;
      const shown = Math.min(count, Math.round(row.clientWidth / width));
      const first = Math.max(0, Math.min(count - shown, Math.round(row.scrollLeft / width)));
      setRange(prev => prev.first === first && prev.shown === shown ? prev : { first, shown });
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [count, itemIds]);

  function page(direction) {
    const row = track.current;
    // A partial last page shares cards with the previous page. Go back to
    // the original page boundary, including on five-phone lists.
    const next = direction > 0
      ? Math.min(count - shown, (Math.floor(first / shown) + 1) * shown)
      : Math.max(0, (Math.ceil(first / shown) - 1) * shown);
    row.scrollTo({
      left: next * row.firstElementChild.getBoundingClientRect().width,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  if (!count) return null;
  return (
    <>
      <div className={className} id={headingId + "-phones"} ref={track} style={{ "--phones": count }}>
        {children}
      </div>
      {shown < count && (
        <div className="mx-related-pages" role="group" aria-labelledby={headingId}>
          <button type="button" aria-controls={headingId + "-phones"} disabled={first === 0} onClick={() => page(-1)}>
            <FiChevronLeft aria-hidden="true" /> Previous
          </button>
          <span role="status" aria-atomic="true">{first + 1}–{first + shown} of {count}</span>
          <button type="button" aria-controls={headingId + "-phones"} disabled={first + shown >= count} onClick={() => page(1)}>
            Next <FiChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
