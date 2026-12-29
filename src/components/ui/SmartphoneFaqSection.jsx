import React, { useId, useState } from "react";
import PhoneSectionHeading from "./PhoneSectionHeading";
import {
  FiBattery, FiCamera, FiChevronDown, FiChevronsDown, FiChevronsUp, FiCpu, FiHelpCircle, FiLayers,
  FiMinus, FiPlus, FiSettings, FiShoppingBag, FiSmartphone, FiWifi,
} from "react-icons/fi";

const topicIcons = new Map([
  ["", FiLayers], ["buying", FiShoppingBag], ["performance", FiCpu],
  ["camera", FiCamera], ["battery", FiBattery], ["display", FiSmartphone],
  ["connectivity", FiWifi], ["software", FiSettings],
]);

const cleanText = value => String(value || "").replace(/\s+/g, " ").trim();

function topicFor(category) {
  const topic = cleanText(category).toLowerCase();
  return topic === "purchase" ? "buying" : topic || "general";
}

export default function SmartphoneFaqSection({ items = [], initialLimit = 6 }) {
  const prefix = useId();
  const [topic, setTopic] = useState("");
  const [openIds, setOpenIds] = useState(() => new Set());
  const [showAll, setShowAll] = useState(false);

  const questions = (Array.isArray(items) ? items : []).map((item, index) => ({
    id: `${prefix}-answer-${index}`,
    question: cleanText(item?.question),
    answer: cleanText(item?.answer),
    topic: topicFor(item?.category),
  })).filter(item => item.question && item.answer);

  if (!questions.length) return null;
  const counts = new Map([["", questions.length]]);
  for (const item of questions) counts.set(item.topic, (counts.get(item.topic) || 0) + 1);
  const hasTopics = counts.size > 2;
  const activeTopic = hasTopics && counts.has(topic) ? topic : "";
  const results = activeTopic ? questions.filter(item => item.topic === activeTopic) : questions;
  const limit = Math.max(1, Number(initialLimit) || 6);
  const canExpand = !activeTopic && results.length > limit;
  const allOpen = results.every(item => openIds.has(item.id));
  const ExpandIcon = allOpen ? FiChevronsUp : FiChevronsDown;
  // Independent columns keep the other side in place when an answer opens.
  const middle = Math.ceil(results.length / 2);
  const columns = [results.slice(0, middle), results.slice(middle)].filter(column => column.length);

  function toggleAnswer(id) {
    setOpenIds(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectTopic(value, button) {
    const row = button.parentElement;
    if (row.scrollWidth > row.clientWidth) {
      const offset = button.getBoundingClientRect().left - row.getBoundingClientRect().left;
      row.scrollLeft += offset - (row.clientWidth - button.offsetWidth) / 2;
    }
    if (value === activeTopic) return;
    setTopic(value);
    const first = questions.find(item => item.topic === value);
    setOpenIds(new Set(first ? [first.id] : []));
    setShowAll(false);
  }

  return (
    <section id="detail-faqs" className="mx-device-wrap mx-reading">
      <PhoneSectionHeading title="Frequently asked" accent="questions">
        {results.length > 1 && (
          <button type="button" className="mx-faq-expand" aria-controls={`${prefix}-list`}
            onClick={() => setOpenIds(new Set(allOpen ? [] : results.map(item => item.id)))}>
            <ExpandIcon aria-hidden="true" />
            {allOpen ? "Collapse all" : "Expand all"}
          </button>
        )}
      </PhoneSectionHeading>
      {hasTopics && (
        <div className="mx-faq-topics" role="group" aria-label="Filter questions by topic">
          {Array.from(counts, ([value, count]) => {
            const Icon = topicIcons.get(value) || FiHelpCircle;
            return (
              <button type="button" key={value} aria-pressed={activeTopic === value}
                onClick={event => selectTopic(value, event.currentTarget)}>
                <Icon aria-hidden="true" />
                {value ? value[0].toUpperCase() + value.slice(1) : "All questions"}
                <span>{count}</span>
              </button>
            );
          })}
        </div>
      )}
      <div id={`${prefix}-list`} className="mx-faq-answers">
        {columns.map((column, side) => (
          <div key={side} className="mx-faq-column">
            {column.map(({ id, question, answer }, index) => {
              const open = openIds.has(id);
              const Icon = open ? FiMinus : FiPlus;
              const extra = canExpand && !showAll && side * middle + index >= limit;
              return (
                <div key={id} className="mx-faq-item" data-extra={extra || undefined}>
                  <h3>
                    <button type="button" aria-expanded={open} aria-controls={id}
                      onClick={() => toggleAnswer(id)}>
                      <Icon aria-hidden="true" />
                      {question}
                    </button>
                  </h3>
                  <p id={id} hidden={!open}>{answer}</p>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {canExpand && (
        <button type="button" className="mx-faq-more" aria-expanded={showAll}
          aria-controls={`${prefix}-list`} onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer questions" : `View all ${results.length} questions`}
          <FiChevronDown aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
