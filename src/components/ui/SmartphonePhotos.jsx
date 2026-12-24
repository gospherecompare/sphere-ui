import React, { useEffect, useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";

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

function Thumbnails({ images, active, onSelect, name, expanded = false }) {
  if (images.length < 2) return null;

  return (
    <div className={expanded
      ? "no-scrollbar flex shrink-0 gap-2 overflow-x-auto border-t border-slate-100 p-3"
      : "no-scrollbar mt-3 flex gap-2 overflow-x-auto py-1 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:flex-col sm:overflow-y-auto"
    }>
      {(expanded ? images : images.slice(0, 6)).map((image, index) => (
        <button
          key={`${image}-${index}`}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`View ${name} image ${index + 1}`}
          aria-pressed={active === index}
          className={`shrink-0 rounded-md border border-slate-100 bg-white p-1 shadow-xs transition-colors hover:border-blue-300 aria-pressed:border-blue-500 ${
            expanded ? "h-16 w-16 sm:h-20 sm:w-20" : "h-14 w-14 sm:w-full"
          }`}
        >
          <img src={image} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
        </button>
      ))}
    </div>
  );
}

function PhotoViewer({ images, initialIndex, name, onClose }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(initialIndex);
  const move = (step) => setIndex((i) => (i + step + images.length) % images.length);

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
        <div className="relative min-h-0 flex-1 px-8 py-4 sm:px-14 sm:py-6">
          <img src={images[index] || images[0]} alt={`${name} photo ${index + 1}`} className="h-full w-full object-contain" />
          {images.length > 1 && <PhotoArrows onPrevious={() => move(-1)} onNext={() => move(1)} />}
        </div>
        <Thumbnails images={images} name={name} active={index} onSelect={setIndex} expanded />
      </div>
    </dialog>
  );
}

export default function SmartphonePhotos({ images, active, name, onSelect, onPrevious, onNext, isAiPhone }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div id="detail-photos" className="row-start-2 min-w-0 bg-white p-2 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:p-2.5 lg:p-3">
      <div className="grid min-w-0 grid-cols-1 sm:grid-cols-[48px_minmax(0,1fr)] sm:items-center sm:gap-2 lg:grid-cols-[52px_minmax(0,1fr)] lg:gap-3">
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(145deg,#f8fafc_0%,#ffffff_58%,#f4f7fb_100%)] p-4 sm:col-start-2 sm:min-h-[280px] sm:p-4 lg:min-h-[360px] lg:p-8">
          {isAiPhone && (
            <span className="absolute left-3 top-3 z-10 rounded-full bg-blue-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              AI Phone
            </span>
          )}
          {images.length > 1 && <PhotoArrows onPrevious={onPrevious} onNext={onNext} />}
          <img
            src={images[active] || images[0] || "/placeholder-image.jpg"}
            alt={`${name} product image`}
            loading="eager"
            fetchpriority="high"
            decoding="async"
            className="relative z-[1] max-h-[240px] w-full max-w-[260px] object-contain sm:max-h-[280px] sm:max-w-[260px] lg:max-h-[390px] lg:max-w-[330px]"
            onError={(event) => {
              event.currentTarget.src =
                "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='360' viewBox='0 0 360 360'%3E%3Crect width='360' height='360' rx='28' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle' font-family='Arial' font-size='18' fill='%2394a3b8'%3EPhone image%3C/text%3E%3C/svg%3E";
            }}
          />
          {images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
              {images.slice(0, 8).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-label={`Open product image ${index + 1}`}
                  aria-pressed={active === index}
                  className="py-1"
                >
                  <span className={`block h-1.5 rounded-full transition-all ${active === index ? "w-7 bg-blue-600" : "w-1.5 bg-slate-300"}`} />
                </button>
              ))}
            </div>
          )}
        </div>
        {images.length > 0 && (
          <div className="mt-2 flex flex-col items-center gap-1.5 sm:col-start-2 sm:row-start-2">
            <p className="text-[11px] font-medium text-slate-500">{active + 1} / {images.length}</p>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="min-h-8 rounded-md border border-slate-100 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700"
              aria-haspopup="dialog"
            >
              View all photos ({images.length})
            </button>
          </div>
        )}
        <Thumbnails images={images} name={name} active={active} onSelect={onSelect} />
      </div>
      {expanded && images.length > 0 && (
        <PhotoViewer images={images} initialIndex={active} name={name} onClose={() => setExpanded(false)} />
      )}
    </div>
  );
}
