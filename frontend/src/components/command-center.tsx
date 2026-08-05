"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import localforage from "localforage";
import {
  Bot, Boxes, CircleCheck, Database, LockKeyhole, ShieldCheck,
  User, SendHorizontal, Plus, MessageSquare,
  Zap, Activity, ChevronLeft, Layers, TriangleAlert, X,
} from "lucide-react";

export interface ToolData {
  order_id?: string; product_id?: string; quantity?: number;
  supplier_id?: string; status?: string; current_stock?: number;
  reorder_threshold?: number; contract_terms?: string;
}
export interface Message {
  id: string; role: "user" | "assistant"; text: string;
  toolUsed?: string | null; toolData?: ToolData | null;
  toolsUsed?: string[]; toolsData?: ToolData[]; timestamp: string;
}
export interface ChatSession { id: string; title: string; updatedAt: number; }
type ActionStatus = "approved" | "dismissed";
type StoredActionStatuses = Record<string, ActionStatus>;

const SESSIONS_KEY = "chaincommand_sessions";
const SESSION_PREFIX = "chaincommand_session_";
const ACTION_STATUS_KEY = "chaincommand_action_statuses";
const REQUEST_TIMEOUT_MS = 60_000;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:5000";

const sanitizeInput = (s: string) => s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();
const createMessage = (role: Message["role"], text: string): Message => ({
  id: `${role}-${crypto.randomUUID()}`, role, text,
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
});
const createWelcomeMessage = () => createMessage("assistant", "ChainCommand AI active. Ready to monitor stock thresholds, fetch contracts, and stage purchase orders.");
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const parseToolData = (value: unknown): ToolData | null => {
  if (!isRecord(value)) return null;
  const d: ToolData = {};
  if (typeof value.order_id === "string") d.order_id = value.order_id;
  if (typeof value.product_id === "string") d.product_id = value.product_id;
  if (typeof value.quantity === "number") d.quantity = value.quantity;
  if (typeof value.supplier_id === "string") d.supplier_id = value.supplier_id;
  if (typeof value.status === "string") d.status = value.status;
  if (typeof value.current_stock === "number") d.current_stock = value.current_stock;
  if (typeof value.reorder_threshold === "number") d.reorder_threshold = value.reorder_threshold;
  if (typeof value.contract_terms === "string") d.contract_terms = value.contract_terms;
  return d;
};
const parseChatResponse = (value: unknown) => {
  if (!isRecord(value)) throw new Error("Invalid server response.");
  return {
    text: typeof value.text === "string" && value.text.trim() ? value.text : "No response returned.",
    toolUsed: typeof value.toolUsed === "string" ? value.toolUsed : null,
    toolData: parseToolData(value.toolData),
    toolsUsed: Array.isArray(value.toolsUsed) ? value.toolsUsed : [],
    toolsData: Array.isArray(value.toolsData) ? (value.toolsData.map(parseToolData).filter(Boolean) as ToolData[]) : [],
  };
};
const toRequestError = (error: unknown, fallback: string) =>
  (error instanceof DOMException && error.name === "AbortError")
    ? "The request timed out. Please check the backend and try again."
    : fallback;

// ── Sub-components ──────────────────────────────────────────────────────────

function ContextBadge({ label, value, color }: { label: string; value: string; color: "emerald" | "blue" | "amber" }) {
  const c = { emerald: "text-emerald-300 bg-emerald-400/10", blue: "text-blue-300 bg-blue-400/10", amber: "text-amber-300 bg-amber-400/10" };
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${c[color]}`}>{value}</span>
    </div>
  );
}

function renderInline(text: string) {
  return text.split(/(\*\*.*?\*\*|`.*?`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i} className="font-semibold text-slate-100">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return <code key={i} className="font-mono text-[11px] text-sky-300 bg-sky-950/60 px-1.5 py-0.5 rounded border border-sky-900/50">{part.slice(1, -1)}</code>;
    return part;
  });
}

function FormattedMarkdown({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-300">
      {text.split(/\n\n+/).map((block, bi) => (
        <div key={bi} className="space-y-1">
          {block.split("\n").map((line, li) => {
            if (/^\s*([*\-]|\d+\.)\s+/.test(line.trim())) {
              const clean = line.replace(/^\s*([*\-]|\d+\.)\s+/, "");
              return (
                <div key={li} className="flex items-start gap-2.5 py-0.5">
                  <span className="inline-block size-1 rounded-full bg-blue-400/60 mt-2.5 shrink-0" />
                  <span className="flex-1">{renderInline(clean)}</span>
                </div>
              );
            }
            return <p key={li} className="leading-relaxed">{renderInline(line)}</p>;
          })}
        </div>
      ))}
    </div>
  );
}

function ToolExecutedList({ tools }: { tools: string[] }) {
  const [visible, setVisible] = useState(0);
  useEffect(() => {
    if (visible < tools.length) {
      const t = setTimeout(() => setVisible(v => v + 1), 420);
      return () => clearTimeout(t);
    }
  }, [visible, tools.length]);
  if (tools.length === 0) return null;
  const done = visible >= tools.length;
  return (
    <div className="mt-3 rounded-lg border border-slate-700/50 bg-slate-900/60 px-3 py-2.5">
      <div className="flex items-center gap-1.5 mb-2">
        <span className={`size-1.5 rounded-full ${done ? "bg-emerald-400" : "bg-blue-400 animate-pulse"}`} />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          {done ? `${tools.length} tool${tools.length > 1 ? "s" : ""} executed` : "Agent querying tools..."}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tools.slice(0, visible).map((tool, i) => (
          <span key={i} className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-300 bg-slate-800/80 border border-slate-700/60 px-2 py-0.5 rounded-md">
            <Zap className="size-2.5 text-blue-400" />{tool}
          </span>
        ))}
      </div>
    </div>
  );
}

function ChatMessage({ message, actionStatus, approving, onApprove, onDismiss }: {
  message: Message; actionStatus?: ActionStatus; approving: boolean;
  onApprove: (orderId: string) => Promise<void>; onDismiss: (orderId: string) => void;
}) {
  const orderId = message.toolData?.order_id || message.toolsData?.find(d => d?.order_id)?.order_id;
  const toolsUsed = message.toolsUsed?.length ? message.toolsUsed : message.toolUsed ? [message.toolUsed] : [];
  const contractTerms = message.toolsData?.find(d => d?.contract_terms)?.contract_terms || message.toolData?.contract_terms;
  const isError = message.text.includes("Warning:") || message.text.includes("System encountered");

  if (message.role === "user") {
    return (
      <div className="flex items-end justify-end gap-2.5 group">
        {/* Mobile First: max-w-[85%] on mobile, 72% on md+ */}
        <div className="max-w-[85%] md:max-w-[72%] rounded-2xl rounded-br-sm bg-gradient-to-br from-blue-600 to-blue-700 px-4 py-2.5 shadow-sm shadow-blue-900/20">
          <p className="text-sm leading-relaxed text-white">{message.text}</p>
        </div>
        <span className="mb-0.5 hidden sm:grid size-7 shrink-0 place-items-center rounded-full border border-slate-700 bg-slate-800 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
          <User className="size-3.5" />
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 sm:gap-3 group">
      <span className="mt-0.5 grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/20">
        <Bot className="size-3 sm:size-3.5" />
      </span>
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">ChainCommand</span>
          <span className="text-[10px] text-slate-700">{message.timestamp}</span>
        </div>
        {isError ? (
          <div className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-950/30 px-3 py-2.5 text-sm text-rose-300">
            <TriangleAlert className="size-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{message.text.replace("Warning: ", "")}</span>
          </div>
        ) : (
          <>
            {message.text && message.text !== "No response returned." && <FormattedMarkdown text={message.text} />}
            <ToolExecutedList tools={toolsUsed} />
            {contractTerms && (
              <div className="rounded-lg border border-slate-700/50 bg-slate-900/50 p-3 mt-2">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2">
                  <LockKeyhole className="size-3" /> Retrieved Contract Terms
                </div>
                <p className="text-xs leading-5 text-slate-400 font-mono break-words">{contractTerms}</p>
              </div>
            )}
            {toolsUsed.includes("draft_purchase_order") && orderId && (
              <div className="mt-2 rounded-xl border border-amber-500/25 bg-amber-950/30 p-3 sm:p-4">
                <div className="flex items-center gap-2 mb-1">
                  <ShieldCheck className="size-4 text-amber-400" />
                  <span className="text-sm font-semibold text-amber-300">Action Governance Required</span>
                </div>
                <p className="text-xs text-amber-200/60 mb-4">
                  Purchase Order <code className="font-mono text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded">{orderId}</code> is staged and awaiting your approval.
                </p>
                {actionStatus === "approved" ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-900/30 px-3 py-2 text-xs font-medium text-emerald-300">
                    <CircleCheck className="size-3.5" /> Approved and committed to MongoDB
                  </div>
                ) : actionStatus === "dismissed" ? (
                  <div className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-500">
                    Dismissed — no action taken
                  </div>
                ) : (
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <button type="button" disabled={approving} onClick={() => void onApprove(orderId)}
                      className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-900/30 transition hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed">
                      <CircleCheck className="size-3.5" />{approving ? "Approving..." : "Approve Order"}
                    </button>
                    <button type="button" disabled={approving} onClick={() => onDismiss(orderId)}
                      className="flex-1 sm:flex-none rounded-lg border border-slate-600/60 bg-slate-800/60 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-700/60 hover:text-white disabled:opacity-50">
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export function CommandCenter() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [actionStatuses, setActionStatuses] = useState<StoredActionStatuses>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false); // Default closed on mobile

  const chatRequestRef = useRef<AbortController | null>(null);
  const isSendingRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Open sidebar on desktop mount
    if (window.innerWidth >= 768) setSidebarOpen(true);
  }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  useEffect(() => {
    const load = async () => {
      try {
        const [savedSessions, savedStatuses] = await Promise.all([
          localforage.getItem<ChatSession[]>(SESSIONS_KEY),
          localforage.getItem<StoredActionStatuses>(ACTION_STATUS_KEY),
        ]);
        if (savedStatuses && isRecord(savedStatuses)) setActionStatuses(savedStatuses as StoredActionStatuses);
        if (savedSessions && savedSessions.length > 0) {
          setSessions(savedSessions);
          const id = savedSessions[0].id;
          setCurrentSessionId(id);
          const msgs = await localforage.getItem<Message[]>(`${SESSION_PREFIX}${id}`);
          setMessages(msgs?.length ? msgs : [createWelcomeMessage()]);
        } else setMessages([createWelcomeMessage()]);
      } catch { setMessages([createWelcomeMessage()]); } finally { setIsHydrated(true); }
    };
    void load();
    return () => { chatRequestRef.current?.abort(); };
  }, []);

  useEffect(() => { if (!isHydrated || !currentSessionId) return; void localforage.setItem(`${SESSION_PREFIX}${currentSessionId}`, messages.slice(-200)); }, [isHydrated, messages, currentSessionId]);
  useEffect(() => { if (!isHydrated) return; void localforage.setItem(SESSIONS_KEY, sessions); }, [isHydrated, sessions]);
  useEffect(() => { if (!isHydrated) return; void localforage.setItem(ACTION_STATUS_KEY, actionStatuses); }, [actionStatuses, isHydrated]);

  const fetchWithTimeout = useCallback(async (url: string, opts: RequestInit, ctrl: AbortController) => {
    const t = window.setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { window.clearTimeout(t); }
  }, []);

  const startNewChat = () => {
    setCurrentSessionId(null); setMessages([createWelcomeMessage()]); setRequestError(null);
    if (window.innerWidth < 768) setSidebarOpen(false); // Close sidebar on mobile after selection
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const switchSession = async (id: string) => {
    if (id === currentSessionId) return;
    setCurrentSessionId(id); setRequestError(null);
    if (window.innerWidth < 768) setSidebarOpen(false); // Close sidebar on mobile
    try {
      const msgs = await localforage.getItem<Message[]>(`${SESSION_PREFIX}${id}`);
      setMessages(msgs?.length ? msgs : [createWelcomeMessage()]);
    } catch { setMessages([createWelcomeMessage()]); }
  };

  const clearAllHistory = async () => {
    try { await localforage.clear(); setSessions([]); setActionStatuses({}); startNewChat(); }
    catch { setRequestError("Could not clear history."); }
  };

  const sendPrompt = async () => {
    if (isSendingRef.current) return;
    const clean = sanitizeInput(prompt);
    if (!clean) { setInputError("Prompt cannot be empty."); return; }
    if (clean.length > 500) { setInputError("Prompt exceeds 500 characters."); return; }

    const ctrl = new AbortController();
    chatRequestRef.current = ctrl;
    isSendingRef.current = true;
    setInputError(null); setRequestError(null); setPrompt(""); setLoading(true);

    let activeId = currentSessionId;
    if (!activeId) {
      activeId = crypto.randomUUID();
      setCurrentSessionId(activeId);
      const title = clean.slice(0, 32) + (clean.length > 32 ? "..." : "");
      const nid = activeId;
      setSessions(prev => [{ id: nid, title, updatedAt: Date.now() }, ...prev]);
    } else {
      const eid = activeId;
      setSessions(prev => prev.map(s => s.id === eid ? { ...s, updatedAt: Date.now() } : s).sort((a, b) => b.updatedAt - a.updatedAt));
    }

    setMessages(cur => [...cur, createMessage("user", clean)]);
    try {
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: clean }) }, ctrl);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const data = parseChatResponse(await res.json());
      setMessages(cur => [...cur, { ...createMessage("assistant", data.text), toolUsed: data.toolUsed, toolData: data.toolData, toolsUsed: data.toolsUsed, toolsData: data.toolsData }]);
    } catch (error) {
      if (chatRequestRef.current !== ctrl) return;
      const msg = toRequestError(error, "Unable to reach the agent backend.");
      setRequestError(msg);
      setMessages(cur => [...cur, createMessage("assistant", `Warning: ${msg}`)]);
    } finally {
      if (chatRequestRef.current === ctrl) { chatRequestRef.current = null; isSendingRef.current = false; setLoading(false); }
    }
  };

  const approvePurchaseOrder = async (orderId: string) => {
    if (approvingOrderId) return;
    const ctrl = new AbortController();
    setApprovingOrderId(orderId); setRequestError(null);
    try {
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/orders/${orderId}/approve`, { method: "PUT", headers: { "Content-Type": "application/json" } }, ctrl);
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setActionStatuses(cur => ({ ...cur, [orderId]: "approved" }));
      setMessages(cur => [...cur, createMessage("assistant", `Purchase Order ${orderId} approved and transmitted to the supplier.`)]);
    } catch (error) {
      setRequestError(toRequestError(error, "Unable to approve this order. Check the backend connection."));
    } finally { setApprovingOrderId(null); }
  };

  const latestSupplier = messages.slice().reverse().find(m => m.toolsUsed?.some(t => ["search_supplier_contracts", "assess_supplier_risk"].includes(t)))?.toolData?.supplier_id ?? "—";
  const rulesApplied = messages.some(m => m.toolsUsed?.includes("search_supplier_contracts"));
  const lastPOMsg = messages.slice().reverse().find(m => m.toolsUsed?.includes("draft_purchase_order"));
  const lastPO = lastPOMsg?.toolsData?.find(d => d?.order_id)?.order_id || lastPOMsg?.toolData?.order_id;
  const currentSession = sessions.find(s => s.id === currentSessionId);

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#080d17] text-slate-100" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* Mobile Backdrop for Sidebar */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}

      {/* LEFT SIDEBAR (Mobile First Absolute -> Desktop Relative) */}
      <aside
        className={`flex flex-col shrink-0 overflow-hidden transition-all duration-300 absolute z-50 h-full md:relative md:h-auto`}
        style={{ width: sidebarOpen ? 256 : 0, background: "#0b1120", borderRight: "1px solid rgba(255,255,255,0.03)" }}
      >
        <div className="flex items-center gap-3 px-4 py-4 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
          <img src="/apple-touch-icon.png" alt="ChainCommand Logo" className="size-8 rounded-lg shadow-lg shadow-blue-900/40" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white leading-none whitespace-nowrap">ChainCommand</p>
            <p className="text-[10px] mt-0.5 whitespace-nowrap" style={{ color: "#475569" }}>Operations Agent</p>
          </div>
        </div>

        <div className="px-3 py-3 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
          <button
            onClick={startNewChat}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white transition-all active:scale-[0.98] whitespace-nowrap"
            style={{ background: "rgba(37,99,235,0.9)", border: "1px solid rgba(96,165,250,0.2)" }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(37,99,235,1)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(37,99,235,0.9)")}
          >
            <Plus className="size-4" /> New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-4 opacity-40">
              <MessageSquare className="size-7 text-slate-600 mb-2" />
              <p className="text-xs text-slate-600 text-center">No sessions yet</p>
            </div>
          ) : (
            <>
              <p className="px-3 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#334155" }}>Recent</p>
              {sessions.map(session => {
                const active = currentSessionId === session.id;
                return (
                  <button
                    key={session.id}
                    onClick={() => void switchSession(session.id)}
                    className="w-full text-left px-3 py-2.5 rounded-lg transition-all group relative overflow-hidden"
                    style={{ background: active ? "rgba(37,99,235,0.12)" : "transparent", border: `1px solid ${active ? "rgba(96,165,250,0.2)" : "transparent"}` }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(15,23,42,0.7)"; }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-blue-400" />}
                    <p className="text-xs truncate" style={{ color: active ? "#f1f5f9" : "#94a3b8", fontWeight: active ? 500 : 400 }}>{session.title}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: "#334155" }}>
                      {new Date(session.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </button>
                );
              })}
            </>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="px-3 py-3 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.03)" }}>
            <button
              onClick={clearAllHistory}
              className="w-full rounded-lg px-3 py-2 text-xs text-center whitespace-nowrap transition-all"
              style={{ color: "#334155" }}
              onMouseEnter={e => { e.currentTarget.style.color = "#f87171"; e.currentTarget.style.background = "rgba(127,29,29,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "#334155"; e.currentTarget.style.background = "transparent"; }}
            >
              Clear all history
            </button>
          </div>
        )}
      </aside>

      {/* CENTER CHAT */}
      <main className="flex flex-1 flex-col min-w-0 overflow-hidden relative z-0">
        {/* Header */}
        <header className="flex items-center justify-between px-4 sm:px-5 py-3 shrink-0" style={{ background: "transparent", backdropFilter: "blur(8px)" }}>
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="grid size-7 place-items-center rounded-md shrink-0 transition"
              style={{ color: "#475569" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(15,23,42,0.8)"; e.currentTarget.style.color = "#cbd5e1"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#475569"; }}
            >
              <ChevronLeft className="size-4" style={{ transform: sidebarOpen ? "none" : "rotate(180deg)", transition: "transform 0.2s" }} />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-white leading-none truncate">
                {currentSession?.title ?? "New Conversation"}
              </h1>
              <p className="text-[11px] mt-0.5 hidden sm:block truncate" style={{ color: "#475569" }}>Supply Chain Intelligence Agent</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a href="/" className="text-xs transition-colors hidden sm:block" style={{ color: "#475569" }}
              onMouseEnter={e => (e.currentTarget.style.color = "#94a3b8")}
              onMouseLeave={e => (e.currentTarget.style.color = "#475569")}>
              ← Home
            </a>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-medium"
              style={{ border: "1px solid rgba(52,211,153,0.2)", background: "rgba(52,211,153,0.08)", color: "#34d399" }}>
              <span className="inline-block size-1.5 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 5px rgba(52,211,153,0.7)" }} />
              Agent online
            </span>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6" style={{ scrollBehavior: "smooth" }}>
          {messages.length === 1 && messages[0].role === "assistant" && (
            <div className="flex overflow-x-auto sm:flex-wrap gap-2 mb-2 pb-2 sm:pb-0 hide-scrollbar">
              {["Scan all low-stock items", "Assess risk of SUP-002", "Show pending orders"].map(qp => (
                <button key={qp} onClick={() => { setPrompt(qp); inputRef.current?.focus(); }}
                  className="shrink-0 rounded-full px-3 py-1.5 text-xs transition-all whitespace-nowrap"
                  style={{ border: "1px solid rgba(30,41,59,0.8)", background: "rgba(15,23,42,0.5)", color: "#64748b" }}
                  onMouseEnter={e => { e.currentTarget.style.color = "#f1f5f9"; e.currentTarget.style.borderColor = "rgba(96,165,250,0.4)"; e.currentTarget.style.background = "rgba(37,99,235,0.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "rgba(30,41,59,0.8)"; e.currentTarget.style.background = "rgba(15,23,42,0.5)"; }}>
                  {qp}
                </button>
              ))}
            </div>
          )}

          {messages.map(message => {
            const oid = message.toolData?.order_id || message.toolsData?.find(d => d?.order_id)?.order_id;
            return (
              <ChatMessage key={message.id} message={message}
                actionStatus={oid ? actionStatuses[oid] : undefined}
                approving={oid ? approvingOrderId === oid : false}
                onApprove={approvePurchaseOrder}
                onDismiss={oid2 => setActionStatuses(cur => ({ ...cur, [oid2]: "dismissed" }))} />
            );
          })}

          {loading && (
            <div className="flex items-start gap-3">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg"
                style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.2)", color: "#93c5fd" }}>
                <Activity className="size-3.5 animate-pulse" />
              </span>
              <div className="space-y-1 pt-0.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: "#475569" }}>ChainCommand</div>
                <div className="flex items-center gap-2 text-xs" style={{ color: "#475569" }}>
                  <span className="flex gap-0.5">
                    {[0, 1, 2].map(i => <span key={i} className="inline-block size-1.5 rounded-full animate-bounce bg-blue-500" style={{ animationDelay: `${i * 150}ms` }} />)}
                  </span>
                  Evaluating context & queries...
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="shrink-0 px-3 sm:px-5 py-3 sm:py-4" style={{ background: "transparent", backdropFilter: "blur(8px)" }}>
          {requestError && (
            <div className="mb-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs"
              style={{ border: "1px solid rgba(239,68,68,0.2)", background: "rgba(127,29,29,0.2)", color: "#fca5a5" }}>
              <TriangleAlert className="size-3.5 shrink-0 mt-0.5" style={{ color: "#f87171" }} />
              <span className="flex-1">{requestError}</span>
              <button type="button" onClick={() => setRequestError(null)} style={{ color: "#ef4444" }}><X className="size-3.5" /></button>
            </div>
          )}
          <div className="relative">
            <input
              ref={inputRef}
              value={prompt}
              maxLength={500}
              onChange={e => { setPrompt(e.target.value); if (inputError) setInputError(null); }}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendPrompt(); } }}
              placeholder="Ask about SKU stock or restock..."
              className="w-full rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 pr-12 sm:pr-14 text-sm focus:outline-none transition-all shadow-sm shadow-black/20"
              style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${inputError ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.05)"}`, color: "#f1f5f9" }}
              onFocus={e => { if (!inputError) e.currentTarget.style.borderColor = "rgba(96,165,250,0.3)"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
              onBlur={e => { if (!inputError) e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
            />
            <button
              type="button"
              onClick={() => void sendPrompt()}
              disabled={loading || !prompt.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 grid size-9 place-items-center rounded-lg transition-all"
              style={{ background: loading || !prompt.trim() ? "rgba(15,23,42,0.8)" : "#2563eb" }}>
              <SendHorizontal className="size-4" style={{ color: loading || !prompt.trim() ? "#334155" : "white" }} />
            </button>
          </div>
          {inputError && <p className="mt-1.5 text-[11px] pl-1" style={{ color: "#f87171" }}>{inputError}</p>}
          <p className="mt-2 text-center text-[10px] hidden sm:block" style={{ color: "#1e293b" }}>
            {prompt.length > 0 ? `${500 - prompt.length} chars remaining` : "Enter to send · 8 MCP tools · Powered by Gemini 2.5 Flash"}
          </p>
        </div>
      </main>

      {/* RIGHT PANEL (Hidden on anything smaller than Extra Large displays) */}
      <aside className="hidden xl:flex w-60 shrink-0 flex-col" style={{ background: "#0b1120", borderLeft: "1px solid rgba(255,255,255,0.03)" }}>
        <div className="px-4 py-3.5 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: "#334155" }}>Live Context</p>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <div style={{ paddingBottom: "8px" }}>
            {[
              { label: "Inventory source", value: "Connected", color: "emerald" as const },
              { label: "Supplier match", value: latestSupplier, color: "blue" as const },
              { label: "Contract rules", value: rulesApplied ? "Applied" : "Pending", color: rulesApplied ? "emerald" as const : "amber" as const },
              ...(lastPO ? [{ label: "Last PO", value: lastPO.slice(-12), color: "amber" as const }] : []),
            ].map(({ label, value, color }, i, arr) => (
              <div key={label} className="py-0.5">
                <ContextBadge label={label} value={value} color={color} />
              </div>
            ))}
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: "#334155" }}>System</p>
            <div className="space-y-3">
              {[
                { icon: Zap, label: "MCP Tools", value: "8 active", color: "#93c5fd" },
                { icon: Database, label: "MongoDB", value: "Connected", color: "#6ee7b7" },
                { icon: Layers, label: "RAG / Pinecone", value: "Ready", color: "#c4b5fd" },
                { icon: Activity, label: "AI Model", value: "Gemini Flash", color: "#fcd34d" },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs" style={{ color: "#64748b" }}>
                    <Icon className="size-3.5" style={{ color }} />{label}
                  </div>
                  <span className="text-[11px] font-semibold" style={{ color }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderTop: "1px solid rgba(255,255,255,0.03)", paddingTop: "16px" }}>
            <p className="text-[10px] font-semibold uppercase tracking-widest mb-3" style={{ color: "#334155" }}>Try asking</p>
            <div className="space-y-2">
              {["Scan all at-risk SKUs", "Assess supplier SUP-001", "Show pending approvals", "Receive 50 units of SKU-103"].map(tip => (
                <p key={tip} className="text-[11px] leading-relaxed pl-2" style={{ color: "#334155", borderLeft: "2px solid rgba(30,41,59,0.8)" }}>{tip}</p>
              ))}
            </div>
          </div>
        </div>
        <div className="px-4 py-3 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.03)" }}>
          <p className="text-[10px] text-center" style={{ color: "#1e293b" }}>Powered by Gemini 2.5 Flash + MCP</p>
        </div>
      </aside>
    </div>
  );
}