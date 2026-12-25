import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  IoCheckmarkDone,
  IoChatbubbleEllipsesOutline,
  IoClose,
  IoRefresh,
  IoSend,
  IoSparklesOutline,
} from "react-icons/io5";
import { FaChartBar, FaChevronRight, FaListUl, FaSearch } from "react-icons/fa";
import MobilesXLogo from "./ui/MobileX";
import { MOBILE_OPEN_ASSISTANT_EVENT } from "../utils/mobileNavigation";
import { useDevice } from "../hooks/useDevice";
import { buildCanonicalComparePathFromDevices } from "../utils/compareRoutes";
import {
  MAX_CHAT_MESSAGES,
  WELCOME_MESSAGE,
  getChatCompareDevice,
  getRequestContext,
  readStoredChatSession,
  removeStoredChatSession,
  requestChatReply,
  sanitizeChatContext,
  saveChatSession,
} from "../utils/assistantChat";
import "../styles/chat.css";

const formatPrice = (value) => {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) return "Price not listed";
  return `From ₹${price.toLocaleString("en-IN")}`;
};

const formatMessageTime = (value) => {
  const timestamp = Number(value);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null;
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const MessageTimestamp = ({ createdAt, isUser = false, delivered = false }) => {
  const time = formatMessageTime(createdAt);
  if (!time) return null;
  return (
    <span className={`flex items-center gap-1 px-1 text-[10px] text-slate-500 ${isUser ? "justify-end" : ""}`}>
      {time}
      {delivered ? <IoCheckmarkDone className="text-blue-600" aria-label="Sent" /> : null}
    </span>
  );
};

const AgentAvatar = () => (
  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-slate-200 bg-white p-1.5 sm:h-10 sm:w-10">
    <MobilesXLogo title="" aria-label="MobilesX Assistant" darkBackground={false} className="h-4 w-6 object-contain sm:h-5 sm:w-7" />
  </span>
);

const ProductCard = ({ product, onAsk, onViewProduct, isSending }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const productUrl = product.url;

  return (
    <article className="overflow-hidden border border-slate-200/90 bg-white">
      <div className="flex min-h-[108px] gap-3 p-3 sm:gap-4 sm:p-4">
        <div className="flex h-[86px] w-[68px] shrink-0 items-center justify-center overflow-hidden bg-slate-50 sm:h-[96px] sm:w-[76px]">
          {product.image && !imageFailed ? (
            <img src={product.image} alt={product.name} loading="lazy" onError={() => setImageFailed(true)} className="h-full w-full object-contain mix-blend-multiply" />
          ) : (
            <IoSparklesOutline aria-hidden="true" className="text-2xl text-slate-300" />
          )}
        </div>
        <div className="min-w-0 flex-1 py-0.5">
          <p className="line-clamp-2 text-[14px] font-bold leading-5 text-slate-900 sm:text-base">{product.name}</p>
          <p className="mt-1 text-base font-extrabold leading-5 text-blue-700 sm:text-lg">{formatPrice(product.price)}</p>
          {Array.isArray(product.specs) && product.specs.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {product.specs.slice(0, 3).map((spec) => (
                <span key={`${product.id}-${spec.label}`} title={spec.label} className="max-w-full truncate bg-[#edf3fb] px-2.5 py-1 text-[10px] leading-4 text-slate-700 sm:text-[11px]">
                  {spec.value}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex min-h-[48px] flex-wrap items-center gap-2 border-t border-slate-100 px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={() => onAsk(product)}
          disabled={isSending}
          className="inline-flex min-h-9 items-center gap-2 px-1.5 text-[11px] disabled:opacity-50 font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:text-xs"
        >
          <FaSearch aria-hidden="true" />
          Ask about this
        </button>
        <Link
          to={productUrl}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onViewProduct(productUrl);
          }}
          className="ml-auto inline-flex min-h-9 items-center gap-2 bg-blue-600 px-3 text-[11px] font-bold text-white transition hover:bg-blue-700 sm:px-4 sm:text-xs"
        >
          View product
          <FaChevronRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};

const ComparisonProductRow = ({ product, onViewProduct }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const productUrl = product.url;

  return (
    <Link
      to={productUrl}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onViewProduct(productUrl);
      }}
      className="grid min-h-[66px] grid-cols-[48px_minmax(0,1fr)_14px] items-center gap-3 bg-white px-3 py-2 text-slate-900 no-underline transition hover:bg-blue-50 sm:grid-cols-[58px_minmax(0,1fr)_16px] sm:px-4"
    >
      <span className="flex h-[52px] w-12 items-center justify-center overflow-hidden bg-slate-50 sm:w-[58px]">
        {product.image && !imageFailed ? (
          <img src={product.image} alt="" loading="lazy" onError={() => setImageFailed(true)} className="h-full w-full object-contain mix-blend-multiply" />
        ) : (
          <IoSparklesOutline aria-hidden="true" className="text-lg text-slate-300" />
        )}
      </span>
      <span className="grid min-w-0 gap-0.5">
        <strong className="truncate text-xs font-bold sm:text-sm">{product.name}</strong>
        <span className="truncate text-xs font-bold text-blue-700 sm:text-sm">{formatPrice(product.price)}</span>
      </span>
      <FaChevronRight className="text-slate-500" aria-hidden="true" />
    </Link>
  );
};

const CompareButton = ({ products, onCompare }) => {
  const { getDevice } = useDevice({
    resources: [products[0].productType === "tv" ? "tvs" : "smartphones"],
  });

  const openComparison = () => {
    const devices = products.map((product) =>
      getChatCompareDevice(product, getDevice(product.productType, product.id)),
    );
    onCompare(devices);
  };

  return (
    <button
      type="button"
      onClick={openComparison}
      className="inline-flex min-h-10 items-center justify-center gap-1.5 border border-blue-600 bg-white px-2 text-[10px] font-bold text-blue-700 transition hover:bg-blue-50 sm:gap-2 sm:text-xs"
    >
      <FaChartBar aria-hidden="true" />
      Compare the top two
    </button>
  );
};

const ProductComparisonCard = ({ comparison, message, onCompare, onMore, onViewProduct, isSending }) => (
  <article className="w-full border border-blue-100 bg-white p-3 sm:p-4">
    <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
      {message.title || "Product comparison"}
    </h3>
    <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
      {message.content || "Here are the two products you asked to compare."}
    </p>
    <div className="mt-3 grid gap-1.5">
      {comparison.slice(0, 2).map((product) => (
        <ComparisonProductRow key={product.id} product={product} onViewProduct={onViewProduct} />
      ))}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <CompareButton products={comparison} onCompare={onCompare} />
      <button
        type="button"
        onClick={onMore}
        disabled={isSending}
        className="inline-flex min-h-10 items-center justify-center gap-1.5 border border-blue-600 bg-white px-2 text-[10px] font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50 sm:gap-2 sm:text-xs"
      >
        <FaListUl aria-hidden="true" />
        Show more options
      </button>
    </div>
  </article>
);

const AiChat = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [initialSession] = useState(() => readStoredChatSession(location.pathname));
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState(() => initialSession?.messages || [WELCOME_MESSAGE]);
  const [context, setContext] = useState(() =>
    initialSession?.context || sanitizeChatContext(null, location.pathname),
  );
  const dialogRef = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const requestRef = useRef(null);
  const productNavigationTimerRef = useRef(null);

  const resetChat = useCallback(() => {
    removeStoredChatSession();
    setMessages([WELCOME_MESSAGE]);
    setContext(sanitizeChatContext(null, location.pathname));
    setInput("");
    inputRef.current?.focus();
  }, [location.pathname]);

  useEffect(() => {
    const expiresAt = saveChatSession(messages, context);
    if (!expiresAt) return;
    const timer = window.setTimeout(resetChat, expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [messages, context, resetChat]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog.showModal();
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    return () => dialog.close();
  }, [isOpen]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // A long reply can fill the mobile viewport. Keep its first line in view.
    const latest = list.lastElementChild;
    if (latest && latest.offsetHeight > list.clientHeight - 32) {
      list.scrollTop = latest.offsetTop - 16;
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => () => {
    requestRef.current?.abort();
    window.clearTimeout(productNavigationTimerRef.current);
  }, []);

  const addMessage = (message) => {
    setMessages((current) => [...current.slice(1 - MAX_CHAT_MESSAGES), message]);
  };

  const sendMessage = useCallback(async (rawMessage, products = [], selectedId = null) => {
    const message = String(rawMessage || "").trim().slice(0, 300);
    if (!message) return;
    if (requestRef.current) {
      setInput(message);
      return;
    }

    const requestContext = getRequestContext(context, location.pathname, products, selectedId);
    const controller = new AbortController();
    requestRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 20000);
    const createdAt = Date.now();
    addMessage({ id: `user-${createdAt}`, role: "user", content: message, createdAt });
    setInput("");
    setIsSending(true);

    try {
      const reply = await requestChatReply(message, requestContext, controller.signal);
      setContext(reply.context);
      addMessage(reply.message);
    } catch (error) {
      const time = Date.now();
      addMessage({
        id: `error-${time}`,
        role: "assistant",
        createdAt: time,
        content: error.status === 429
          ? "Please wait a moment before sending another message."
          : "I couldn’t reach the product catalog. Please try again shortly.",
      });
      setInput((draft) => draft || message);
    } finally {
      window.clearTimeout(timer);
      requestRef.current = null;
      setIsSending(false);
    }
  }, [context, location.pathname]);

  useEffect(() => {
    const openAssistant = (event) => {
      window.clearTimeout(productNavigationTimerRef.current);
      setIsClosing(false);
      setIsOpen(true);
      if (event.detail?.prompt) sendMessage(event.detail.prompt);
    };

    window.addEventListener(MOBILE_OPEN_ASSISTANT_EVENT, openAssistant);
    return () => window.removeEventListener(MOBILE_OPEN_ASSISTANT_EVENT, openAssistant);
  }, [sendMessage]);

  const closeChat = () => {
    window.clearTimeout(productNavigationTimerRef.current);
    setIsOpen(false);
    setIsClosing(false);
  };

  const askAboutProduct = (product) =>
    sendMessage(`Tell me about ${product.name}`, [product], product.id);

  const handleSuggestion = (suggestion, items = []) => {
    if (/first result/i.test(suggestion) && items[0]) return askAboutProduct(items[0]);
    sendMessage(suggestion, items);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isSending) sendMessage(input);
  };

  const handleProductNavigation = (path) => {
    if (isClosing) return;
    setIsClosing(true);
    productNavigationTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      productNavigationTimerRef.current = null;
      navigate(path);
    }, 220);
  };

  const handleCompareProducts = (products) => {
    closeChat();
    navigate(buildCanonicalComparePathFromDevices({ devices: products }), {
      state: { initialProducts: products },
    });
  };

  return (
    <>
      <div className="fixed bottom-[calc(var(--mx-dock-height,64px)+env(safe-area-inset-bottom)+12px)] right-3 z-[50] sm:right-6 lg:bottom-3 lg:right-3">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open MobilesX chat"
          title="Chat with MobilesX"
          className="flex h-11 w-11 items-center justify-center gap-2.5 rounded-full border-2 border-white bg-blue-600 p-0 text-slate-900 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 lg:h-12 lg:w-auto lg:border-0 lg:bg-white lg:px-4 lg:shadow-[0_6px_20px_rgba(37,99,235,0.12)] lg:hover:shadow-[0_10px_26px_rgba(37,99,235,0.18)]"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
            <IoChatbubbleEllipsesOutline className="h-6 w-6 lg:h-5 lg:w-5" aria-hidden="true" />
          </span>
          <span className="hidden text-sm font-bold tracking-tight lg:inline">Chat</span>
        </button>
      </div>
      {isOpen && (
        <dialog
          ref={dialogRef}
          aria-label="MobilesX product chat"
          className="mx-chat-dialog"
          onCancel={closeChat}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeChat();
          }}
        >
          <section
            className={`mx-assistant-panel relative z-10 flex h-dvh w-full flex-col overflow-hidden overscroll-none border border-slate-200 bg-white shadow-[0_22px_70px_rgba(15,23,42,0.12)] transition-[transform,opacity] duration-200 ease-in-out sm:h-[min(680px,calc(100dvh-110px))] sm:w-[min(410px,calc(100vw-32px))] lg:h-[min(900px,calc(100dvh-24px))] lg:w-[min(594px,calc(100vw-24px))] ${isClosing ? "pointer-events-none translate-x-full opacity-0" : "translate-x-0 opacity-100"}`}
          >
            <header className="flex min-h-[68px] shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3.5 py-3 text-slate-900 sm:min-h-[76px] sm:px-5">
              <span className="flex h-8 w-[58px] shrink-0 items-center justify-start">
                <MobilesXLogo title="" aria-hidden="true" darkBackground={false} className="h-7 w-[58px] object-contain" />
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <h2 className="truncate text-sm font-semibold">MobilesX Chat</h2>
                <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="h-1.5 w-1.5 shrink-0 bg-emerald-400" />
                  <span className="truncate sm:hidden">Phones, TVs and prices</span>
                  <span className="hidden truncate sm:inline">Help with phones, TVs, prices and comparisons</span>
                </p>
              </div>
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={resetChat}
                  disabled={isSending}
                  title="New chat"
                  aria-label="New chat"
                  className="grid h-9 w-9 shrink-0 place-items-center border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <IoRefresh size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={closeChat}
                aria-label="Close chat"
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <IoClose size={19} />
              </button>
            </header>

            <div
              ref={listRef}
              role="log"
              aria-live="polite"
              aria-label="Chat messages"
              className="mx-assistant-messages relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-y-contain bg-white p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-5"
            >
              {messages.map((message, index) => {
                if (message.role === "user") {
                  return (
                    <div key={message.id} className="flex justify-end">
                      <div className="flex max-w-[86%] flex-col items-end gap-1">
                        <div className="border border-blue-200 bg-white px-4 py-3 text-sm leading-5 text-slate-800">
                          {message.content}
                        </div>
                        <MessageTimestamp
                          createdAt={message.createdAt}
                          isUser
                          delivered={messages[index + 1]?.id.startsWith("assistant-")}
                        />
                      </div>
                    </div>
                  );
                }

                const comparison = Array.isArray(message.comparison)
                  ? message.comparison.filter(Boolean).slice(0, 2)
                  : [];
                const hasComparison = comparison.length === 2;

                return (
                  <div key={message.id} className="flex items-start gap-2.5 sm:gap-3">
                    <AgentAvatar />
                    <div className="min-w-0 max-w-[calc(100%-2.75rem)] flex-1 space-y-2.5">
                      {hasComparison ? (
                        <ProductComparisonCard
                          comparison={comparison}
                          message={message}
                          onCompare={handleCompareProducts}
                          onMore={() => sendMessage("Show more options", comparison)}
                          onViewProduct={handleProductNavigation}
                          isSending={isSending}
                        />
                      ) : (
                        <>
                          <p className="ml-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            MobilesX Assistant
                          </p>
                          <div className="inline-block max-w-full border border-slate-200 bg-white px-3.5 py-3 text-sm leading-[1.55] text-slate-700 sm:px-4">
                            {message.title ? (
                              <p className="mb-1.5 font-bold text-slate-900">{message.title}</p>
                            ) : null}
                            <p className="whitespace-pre-wrap">{message.content}</p>
                          </div>
                          {Array.isArray(message.items) && message.items.slice(0, 2).map((product) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              isSending={isSending}
                              onAsk={askAboutProduct}
                              onViewProduct={handleProductNavigation}
                            />
                          ))}
                          {Array.isArray(message.suggestions) && message.suggestions.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {message.suggestions.map((suggestion) => (
                                <button
                                  key={suggestion}
                                  type="button"
                                  onClick={() => handleSuggestion(suggestion, message.items)}
                                  disabled={isSending}
                                  className="border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-blue-800 transition hover:bg-blue-50 disabled:opacity-50"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </>
                      )}
                      <MessageTimestamp createdAt={message.createdAt} />
                    </div>
                  </div>
                );
              })}
              {isSending && (
                <div className="flex items-start gap-2.5" aria-label="MobilesX Assistant is finding products">
                  <AgentAvatar />
                  <div className="flex h-10 items-center gap-2 border border-slate-200 bg-white px-4 text-xs text-slate-500">
                    <span className="h-1.5 w-1.5 animate-bounce bg-slate-400 [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce bg-slate-400 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce bg-slate-400" />
                    <span>Checking product details</span>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className="shrink-0 border-t border-slate-200 bg-white px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 sm:pb-4">
              <div className="flex min-h-[54px] items-end gap-2 border border-slate-300 bg-white p-1.5 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                      handleSubmit(event);
                    }
                  }}
                  rows={1}
                  maxLength={300}
                  placeholder="Ask about phones, TVs, prices or comparisons..."
                  aria-label="Type a question in MobilesX chat"
                  className="max-h-24 min-h-10 [field-sizing:content] min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-base leading-5 text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={isSending || !input.trim()}
                  aria-label="Send in chat"
                  className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                >
                  <IoSend size={17} />
                </button>
              </div>
            </form>
          </section>
        </dialog>
      )}
    </>
  );
};

export default AiChat;
