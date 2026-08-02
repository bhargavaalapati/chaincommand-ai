"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import localforage from "localforage";

export interface ToolData {
  order_id?: string;
  product_id?: string;
  quantity?: number;
  supplier_id?: string;
  status?: string;
  current_stock?: number;
  reorder_threshold?: number;
  contract_terms?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  toolUsed?: string | null;
  toolData?: ToolData | null;
  timestamp: string;
}

type ActionStatus = "approved" | "dismissed";
type StoredActionStatuses = Record<string, ActionStatus>;

const HISTORY_KEY = "chaincommand_chat_history";
const ACTION_STATUS_KEY = "chaincommand_action_statuses";
const REQUEST_TIMEOUT_MS = 30_000;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:5000";

const sanitizeInput = (rawInput: string) =>
  rawInput.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();

const createMessage = (role: Message["role"], text: string): Message => ({
  id: `${role}-${crypto.randomUUID()}`,
  role,
  text,
  timestamp: new Date().toLocaleTimeString(),
});

const createWelcomeMessage = () =>
  createMessage("assistant", "ChainCommand AI active. Ready to monitor stock thresholds, fetch contracts, and stage purchase orders.");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseToolData = (value: unknown): ToolData | null => {
  if (!isRecord(value)) return null;

  const data: ToolData = {};
  if (typeof value.order_id === "string") data.order_id = value.order_id;
  if (typeof value.product_id === "string") data.product_id = value.product_id;
  if (typeof value.quantity === "number") data.quantity = value.quantity;
  if (typeof value.supplier_id === "string") data.supplier_id = value.supplier_id;
  if (typeof value.status === "string") data.status = value.status;
  if (typeof value.current_stock === "number") data.current_stock = value.current_stock;
  if (typeof value.reorder_threshold === "number") data.reorder_threshold = value.reorder_threshold;
  if (typeof value.contract_terms === "string") data.contract_terms = value.contract_terms;
  return data;
};

const parseChatResponse = (value: unknown) => {
  if (!isRecord(value)) throw new Error("The server returned an invalid response.");

  return {
    text: typeof value.text === "string" && value.text.trim() ? value.text : "No response returned.",
    toolUsed: typeof value.toolUsed === "string" ? value.toolUsed : null,
    toolData: parseToolData(value.toolData),
  };
};

const toRequestError = (error: unknown, fallback: string) => {
  if (error instanceof DOMException && error.name === "AbortError") {
    return "The request timed out. Please check the backend and try again.";
  }
  return fallback;
};

/**
 * Operational console wired to the existing Express API. Configure its base URL
 * with NEXT_PUBLIC_BACKEND_URL; no backend routes are changed by this component.
 */
export function CommandCenter() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [actionStatuses, setActionStatuses] = useState<StoredActionStatuses>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const chatRequestRef = useRef<AbortController | null>(null);
  const isSendingRef = useRef(false);

  useEffect(() => {
    const loadConsoleState = async () => {
      try {
        const [savedMessages, savedStatuses] = await Promise.all([
          localforage.getItem<Message[]>(HISTORY_KEY),
          localforage.getItem<StoredActionStatuses>(ACTION_STATUS_KEY),
        ]);
        setMessages(savedMessages?.length ? savedMessages : [createWelcomeMessage()]);
        if (savedStatuses && isRecord(savedStatuses)) setActionStatuses(savedStatuses as StoredActionStatuses);
      } catch (error) {
        console.error("Failed to load console state:", error);
        setMessages([createWelcomeMessage()]);
        setRequestError("Saved chat history could not be loaded. A new session has started.");
      } finally {
        setIsHydrated(true);
      }
    };

    void loadConsoleState();
    return () => {
      chatRequestRef.current?.abort();
      chatRequestRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void localforage.setItem(HISTORY_KEY, messages.slice(-200)).catch((error) => {
      console.error("Failed to save chat history:", error);
    });
  }, [isHydrated, messages]);

  useEffect(() => {
    if (!isHydrated) return;
    void localforage.setItem(ACTION_STATUS_KEY, actionStatuses).catch((error) => {
      console.error("Failed to save approval state:", error);
    });
  }, [actionStatuses, isHydrated]);

  const fetchWithTimeout = useCallback(async (url: string, options: RequestInit, controller: AbortController) => {
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  const clearHistory = useCallback(async () => {
    try {
      await Promise.all([localforage.removeItem(HISTORY_KEY), localforage.removeItem(ACTION_STATUS_KEY)]);
      setActionStatuses({});
      setMessages([createMessage("assistant", "Memory cache cleared. ChainCommand AI is re-initialized.")]);
      setRequestError(null);
    } catch (error) {
      console.error("Failed to clear console history:", error);
      setRequestError("History could not be cleared. Please try again.");
    }
  }, []);

  const sendPrompt = async () => {
    if (isSendingRef.current) return;
    const cleanPrompt = sanitizeInput(prompt);

    if (!cleanPrompt) {
      setInputError("Prompt cannot be empty or contain only invalid characters.");
      return;
    }
    if (cleanPrompt.length > 500) {
      setInputError("Prompt exceeds the maximum limit of 500 characters.");
      return;
    }

    const controller = new AbortController();
    chatRequestRef.current = controller;
    isSendingRef.current = true;
    setInputError(null);
    setRequestError(null);
    setPrompt("");
    setLoading(true);
    setMessages((current) => [...current, createMessage("user", cleanPrompt)]);

    try {
      const response = await fetchWithTimeout(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: cleanPrompt }),
      }, controller);

      if (!response.ok) throw new Error(`Chat request failed with status ${response.status}`);
      const data = parseChatResponse(await response.json());
      setMessages((current) => [...current, { ...createMessage("assistant", data.text), toolUsed: data.toolUsed, toolData: data.toolData }]);
    } catch (error) {
      if (chatRequestRef.current !== controller) return;
      const message = toRequestError(error, "Unable to reach ChainCommand agent backend. Check server connectivity.");
      setRequestError(message);
      setMessages((current) => [...current, createMessage("assistant", `⚠️ ${message}`)]);
    } finally {
      if (chatRequestRef.current === controller) {
        chatRequestRef.current = null;
        isSendingRef.current = false;
        setLoading(false);
      }
    }
  };

  const approvePurchaseOrder = async (orderId: string) => {
    if (approvingOrderId) return;
    const controller = new AbortController();
    setApprovingOrderId(orderId);
    setRequestError(null);

    try {
      const response = await fetchWithTimeout(`${BACKEND_URL}/api/orders/${orderId}/approve`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
      }, controller);
      if (!response.ok) throw new Error(`Approval failed with status ${response.status}`);

      setActionStatuses((current) => ({ ...current, [orderId]: "approved" }));
      setMessages((current) => [...current, createMessage("assistant", `✅ Purchase Order ${orderId} has been approved and transmitted to the supplier.`)]);
    } catch (error) {
      setRequestError(toRequestError(error, "Unable to approve this purchase order. Check the backend connection and try again."));
    } finally {
      setApprovingOrderId(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-slate-900 font-sans text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-700 bg-slate-800 p-4 shadow-lg">
        <div className="flex items-center gap-3"><div className="size-3 rounded-full bg-emerald-400 motion-safe:animate-pulse" /><h1 className="text-xl font-bold tracking-wide">ChainCommand AI</h1><span className="hidden rounded bg-slate-700 px-2.5 py-1 font-mono text-xs text-slate-300 sm:inline">v1.0 MCP Edition</span></div>
        <div className="flex items-center gap-3"><button type="button" onClick={() => void clearHistory()} className="rounded border border-slate-600 bg-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">Clear history</button><span className="hidden rounded border border-emerald-800 bg-emerald-950 px-3 py-1.5 font-mono text-xs text-emerald-400 sm:inline">Protocol: Active</span></div>
      </header>

      {requestError && <div className="mx-auto w-full max-w-4xl px-4 pt-4 sm:px-6" role="alert"><div className="flex items-start justify-between gap-4 rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-100"><span>{requestError}</span><button type="button" onClick={() => setRequestError(null)} className="font-semibold underline underline-offset-2">Dismiss</button></div></div>}

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6" aria-live="polite" aria-relevant="additions">
        {messages.map((message) => <ChatMessage key={message.id} message={message} actionStatus={message.toolData?.order_id ? actionStatuses[message.toolData.order_id] : undefined} approving={approvingOrderId === message.toolData?.order_id} onApprove={approvePurchaseOrder} onDismiss={(orderId) => setActionStatuses((current) => ({ ...current, [orderId]: "dismissed" }))} />)}
        {loading && <div className="mr-auto flex max-w-[80%] items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4 text-sm text-slate-400"><div className="size-4 rounded-full border-2 border-blue-400 border-t-transparent motion-safe:animate-spin" />Agent processing request and querying tools…</div>}
      </main>

      <footer className="border-t border-slate-700 bg-slate-800 p-4"><form className="mx-auto flex max-w-4xl flex-col gap-2" onSubmit={(event) => { event.preventDefault(); void sendPrompt(); }}><div className="flex gap-2"><input value={prompt} maxLength={500} onChange={(event) => { setPrompt(event.target.value); if (inputError) setInputError(null); }} onKeyDown={(event) => { if (event.nativeEvent.isComposing) event.preventDefault(); }} placeholder="Ask about SKU stock, fetch contracts, or request a restock…" aria-label="Message ChainCommand AI" aria-invalid={Boolean(inputError)} aria-describedby={inputError ? "prompt-error" : undefined} className={`flex-1 rounded-lg border bg-slate-900 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 ${inputError ? "border-rose-500 focus:ring-rose-500" : "border-slate-700 focus:ring-blue-500"}`} /><button type="submit" disabled={loading || !prompt.trim()} className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-500 disabled:bg-slate-700">Send</button></div>{inputError && <p id="prompt-error" className="ml-1 text-xs font-medium tracking-wide text-rose-400" role="alert">{inputError}</p>}</form></footer>
    </div>
  );
}

function ChatMessage({ message, actionStatus, approving, onApprove, onDismiss }: { message: Message; actionStatus?: ActionStatus; approving: boolean; onApprove: (orderId: string) => Promise<void>; onDismiss: (orderId: string) => void }) {
  const orderId = message.toolData?.order_id;
  const statusLabel = actionStatus === "dismissed" ? "Dismissed locally" : actionStatus ?? "Staged by AI";
  return <article className={`max-w-[90%] rounded-xl p-4 transition-all sm:max-w-[85%] ${message.role === "user" ? "ml-auto bg-blue-600 text-white shadow-md" : "mr-auto border border-slate-700 bg-slate-800 text-slate-200"}`}><div className="mb-1 flex items-center justify-between text-xs opacity-75"><span className="font-semibold">{message.role === "user" ? "You" : "ChainCommand Agent"}</span><time>{message.timestamp}</time></div><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.text}</p>{message.toolUsed && <div className="mt-3 flex items-center gap-2 border-t border-slate-700/80 pt-3 font-mono text-xs text-emerald-400"><span>⚡ Tool executed:</span><span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5">{message.toolUsed}</span></div>}{message.toolUsed === "search_supplier_contracts" && message.toolData?.contract_terms && <div className="mt-4 rounded-lg border border-slate-600/50 bg-slate-900/50 p-4 text-slate-300"><p className="text-sm font-bold">📄 Retrieved contract terms</p><p className="mt-1 break-words font-mono text-xs">{message.toolData.contract_terms}</p></div>}{message.toolUsed === "draft_purchase_order" && orderId && <div className="mt-4 rounded-lg border border-amber-500/40 bg-amber-950/40 p-4 text-amber-200"><p className="text-sm font-bold">🛡️ Approval required</p><p className="mt-1 text-xs">Order ID: <span className="font-mono text-amber-100">{orderId}</span> · Status: <span className="font-semibold text-amber-300">{statusLabel}</span></p>{actionStatus === "approved" ? <p className="mt-3 rounded border border-emerald-800 bg-emerald-950 p-2 text-xs text-emerald-400">✓ Approved and logged in the database.</p> : actionStatus === "dismissed" ? <p className="mt-3 rounded border border-slate-600 bg-slate-900/70 p-2 text-xs text-slate-300">Dismissed in this browser. No cancellation was sent to the backend.</p> : <div className="mt-3 flex gap-2"><button type="button" disabled={approving} onClick={() => void onApprove(orderId)} className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-60">{approving ? "Approving…" : "Approve PO"}</button><button type="button" disabled={approving} onClick={() => onDismiss(orderId)} className="rounded bg-slate-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-500 disabled:opacity-60">Dismiss</button></div>}</div>}</article>;
}
