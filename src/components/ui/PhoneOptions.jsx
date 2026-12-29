import { useEffect, useId, useRef, useState } from "react";
import { FiCheck, FiChevronDown, FiList, FiX } from "react-icons/fi";
import "../../styles/phone-options.css";

function positionPanel(panel, trigger) {
  const box = trigger.getBoundingClientRect();
  const gap = 8;
  const edge = 12;
  const above = box.top - edge - gap;
  const below = window.innerHeight - box.bottom - edge - gap;
  const height = panel.firstElementChild.offsetHeight + panel.lastElementChild.scrollHeight + 2;
  const up = below < height && above > below;
  const left = Math.max(edge, Math.min(box.right, window.innerWidth - edge) - panel.offsetWidth);
  panel.style.setProperty("--left", left + "px");
  panel.style.setProperty("--top", up ? "auto" : box.bottom + gap + "px");
  panel.style.setProperty("--bottom", up ? window.innerHeight - box.top + gap + "px" : "auto");
  panel.style.setProperty("--space", Math.max(0, up ? above : below) + "px");
}

function navigateOptions(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const items = Array.from(event.currentTarget.querySelectorAll("button[value]"));
  const index = items.indexOf(event.target);
  if (!items.length) return;
  let next;
  switch (event.key) {
    case "Home": next = 0; break;
    case "End": next = items.length - 1; break;
    case "ArrowDown":
    case "ArrowRight": next = (index + 1) % items.length; break;
    case "ArrowUp":
    case "ArrowLeft": next = index <= 0 ? items.length - 1 : index - 1; break;
    default: return;
  }
  event.preventDefault();
  items[next].focus();
}

// The native dialog supplies focus containment, Escape and focus restoration.
// Position it above or below its trigger on desktop and dock it on mobile.
export default function PhoneOptions({ title, label, value, groups, onChoose, jump = false }) {
  const id = useId();
  const button = useRef(null);
  const panel = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const fit = () => {
      if (panel.current?.open && button.current) positionPanel(panel.current, button.current);
    };
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, [open]);

  function show() {
    const dialog = panel.current;
    dialog.showModal();
    positionPanel(dialog, button.current);
    const target = dialog.querySelector('[aria-current], [aria-pressed="true"]') || dialog.querySelector("button[value]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
    setOpen(true);
  }

  return (
    <>
      <button ref={button} type="button" aria-haspopup="dialog" aria-controls={id}
        aria-expanded={open} aria-label={jump ? title : title + ", " + label}
        className={jump ? "mx-device-jump" : "mx-related-selector"} onClick={show}>
        {jump && <FiList aria-hidden="true" />}
        <span>{label}</span>
        <FiChevronDown aria-hidden="true" />
      </button>
      <dialog ref={panel} id={id} aria-labelledby={id + "-title"}
        className={jump ? "mx-phone-options is-jump" : "mx-phone-options"}
        onClose={() => setOpen(false)}
        onKeyDown={navigateOptions}
        onClick={event => {
          if (event.target === event.currentTarget) panel.current.close();
        }}>
        <div className="mx-options-head">
          <strong id={id + "-title"}>{title}</strong>
          <button type="button" aria-label="Close" onClick={() => panel.current.close()}>
            <FiX aria-hidden="true" />
          </button>
        </div>
        <div className="mx-options-body">
          {groups.map(group => group.items.length > 0 && (
            <div key={group.label} role="group" aria-label={group.label}>
              {jump && <div className="mx-options-label">{group.label}</div>}
              <div className="mx-options-grid">
                {group.items.map(item => {
                  const selected = value === item.id;
                  const Icon = item.Icon;
                  return (
                    <button type="button" key={item.id} value={item.id}
                      aria-current={jump && selected ? "location" : undefined}
                      aria-pressed={jump ? undefined : selected}
                      onClick={() => {
                        panel.current.close();
                        onChoose(item.id);
                      }}>
                      {Icon && <Icon aria-hidden="true" />}
                      <span>{item.label}{item.detail && <small>{item.detail}</small>}</span>
                      {selected && <FiCheck aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </dialog>
    </>
  );
}
