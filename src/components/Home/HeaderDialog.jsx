import { useLayoutEffect, useRef } from "react";

export default function HeaderDialog({ name, label, children, onDismiss }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const input = dialog.querySelector("input");
    input?.focus({ preventScroll: true });
    // The on-screen keyboard can shrink the visual viewport without changing 100dvh.
    const viewport = input && window.visualViewport;
    const fit = () => {
      dialog.style.setProperty("--mx-search-height", viewport.height + "px");
      dialog.style.setProperty("--mx-search-top", viewport.offsetTop + "px");
    };
    if (viewport) {
      fit();
      viewport.addEventListener("resize", fit);
      viewport.addEventListener("scroll", fit);
    }
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      dialog.close();
    };
  }, []);
  return (
    <dialog className={"mx-nav-dialog mx-nav-" + name} ref={ref} aria-label={label}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
      {children}
    </dialog>
  );
}
