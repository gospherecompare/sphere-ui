import React, { useRef } from "react";
import { FiX } from "react-icons/fi";
import { HiOutlineSparkles } from "react-icons/hi2";

export default function AiSummary({ summary }) {
  const dialog = useRef(null);
  if (!summary?.trim()) return null;

  return (
    <>
      <button className="mxa-summary" type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        <HiOutlineSparkles aria-hidden="true" />AI summary
      </button>
      <dialog ref={dialog} className="mxa-dialog" aria-label="AI summary"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current.close();
        }}>
        <div className="mxa-dialog-inner">
          <div className="mxa-section-head">
            <h2><HiOutlineSparkles aria-hidden="true" />AI summary</h2>
            <button type="button" aria-label="Close AI summary" onClick={() => dialog.current.close()}><FiX /></button>
          </div>
          <p>{summary}</p>
          <small>AI summaries can miss details or make mistakes. Check the full article for context.</small>
        </div>
      </dialog>
    </>
  );
}
