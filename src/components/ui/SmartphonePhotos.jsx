import React, { useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import { FiMaximize2 } from "react-icons/fi";

function PhotoArrows({ onPrevious, onNext }) {
  return (
    <>
      <button
        type="button"
        onClick={onPrevious}
        aria-label="Previous product image"
        className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-3 text-slate-600 hover:text-blue-700"
      >
        <FaChevronLeft className="text-xs" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next product image"
        className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-3 text-slate-600 hover:text-blue-700"
      >
        <FaChevronRight className="text-xs" />
      </button>
    </>
  );
}

// Cloudinary originals can contain wide transparent margins around the phone.
function PhoneImage({ source, alt = "", size, ...props }) {
  const url = source?.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    "$1e_trim/c_limit,w_" + size + ",h_" + size + ",q_auto,f_auto/");
  if (!source) return <span className="mx-device-missing">Photo unavailable</span>;
  return (
    <img {...props} src={url} alt={alt} decoding="async"
      onError={event => {
        const img = event.currentTarget;
        if (url !== source && img.getAttribute("src") === url) img.src = source;
        else img.hidden = true;
      }}
    />
  );
}

function Thumbnails({ images, active, onSelect, name, expanded = false }) {
  const rail = useRef(null);
  useEffect(() => {
    const row = rail.current;
    const item = row?.children[active];
    if (!item) return;
    const left = item.offsetLeft - row.scrollLeft;
    if (left < 0 || left + item.offsetWidth > row.clientWidth) {
      row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
    }
  }, [active]);

  if (images.length < 2) return null;
  return (
    <div ref={rail} className={"mx-device-thumbs no-scrollbar" + (expanded ? " is-expanded" : "")}>
      {images.map((image, index) => (
        <button
          key={image + index}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`View ${name} image ${index + 1}`}
          aria-pressed={active === index}
        >
          <PhoneImage source={image} loading="lazy" size={160} />
        </button>
      ))}
    </div>
  );
}

function usePhotoSwipe(previous, next) {
  const start = useRef(null);
  return {
    onTouchStart: event => { start.current = event.touches.length === 1 ? event.touches[0] : null; },
    onTouchEnd: event => {
      if (!start.current) return;
      const dx = event.changedTouches[0].clientX - start.current.clientX;
      const dy = event.changedTouches[0].clientY - start.current.clientY;
      start.current = null;
      if (Math.abs(dx) > Math.max(36, Math.abs(dy))) (dx < 0 ? next : previous)();
    },
  };
}

function PhotoViewer({ images, index, select, name, onClose }) {
  const dialog = useRef(null);
  const move = (step) => select((index + step + images.length) % images.length);
  const swipe = usePhotoSwipe(() => move(-1), () => move(1));

  useEffect(() => {
    const panel = dialog.current;
    panel.showModal();
    return () => panel.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="phone-photo-title"
      className="mx-phone-viewer"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
    >
      <div className="flex h-full flex-col bg-white">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-2 sm:px-6">
          <div className="min-w-0">
            <h2 id="phone-photo-title" className="truncate text-sm font-semibold sm:text-base">{name}</h2>
            <p aria-live="polite" className="text-xs text-slate-500">Photo {index + 1} of {images.length}</p>
          </div>
          <button type="button" className="rounded-full p-3 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close gallery">
            <FaTimes />
          </button>
        </header>
        <div {...swipe} className="relative min-h-0 flex-1 px-8 py-4 sm:px-14 sm:py-6">
          <PhoneImage key={images[index]} source={images[index]} size={1800} alt={`${name} photo ${index + 1}`} className="h-full w-full object-contain" />
          {images.length > 1 && <PhotoArrows onPrevious={() => move(-1)} onNext={() => move(1)} />}
        </div>
        <Thumbnails images={images} name={name} active={index} onSelect={select} expanded />
      </div>
    </dialog>
  );
}

export default function SmartphonePhotos({ images, name, isAiPhone, expanded, onExpand }) {
  const [active, select] = useState(0);
  const index = active < images.length ? active : 0;
  const move = step => {
    if (images.length > 1) select((index + step + images.length) % images.length);
  };
  const previous = () => move(-1);
  const next = () => move(1);
  const swipe = usePhotoSwipe(previous, next);

  return (
    <div id="detail-photos" className="mx-device-gallery" onKeyDown={event => {
      if (expanded) return;
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    }}>
      <div className="mx-device-stage" {...swipe}>
        {isAiPhone && <span className="mx-device-ai">AI Phone</span>}
        {images.length > 1 && <PhotoArrows onPrevious={previous} onNext={next} />}
        <button type="button" disabled={!images.length} className="mx-device-enlarge"
          aria-haspopup="dialog" aria-label={`View all photos of ${name}`} onClick={() => onExpand(true)}>
          <PhoneImage key={images[index]} source={images[index]} alt={name + " product image " + (index + 1)}
            size={800} width="800" height="800" loading="eager" fetchpriority="high" />
          {images.length > 0 && (
            <span><FiMaximize2 aria-hidden="true" />{index + 1} / {images.length}</span>
          )}
        </button>
      </div>
      <Thumbnails images={images} name={name} active={index} onSelect={select} />
      {expanded && images.length > 0 && (
        <PhotoViewer images={images} index={index} select={select} name={name} onClose={() => onExpand(false)} />
      )}
    </div>
  );
}
