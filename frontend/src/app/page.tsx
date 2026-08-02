'use client';

import { useState, useEffect, useCallback } from 'react';
import localforage from 'localforage';

// 1. Strongly Typed Interfaces
export interface ToolData {
  order_id?: string;
  product_id?: string;
  quantity?: number;
  supplier_id?: string;
  status?: string;
  current_stock?: number;
  reorder_threshold?: number;
  contract_terms?: string;
  [key: string]: unknown;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  toolUsed?: string | null;
  toolData?: ToolData | null;
  toolsUsed?: string[];
  toolsData?: ToolData[];
  timestamp: string;
}

// 2. Zero-Trust Input Sanitizer
const sanitizeInput = (rawInput: string): string => {
  return rawInput
    .replace(/<[^>]*>/g, '') // Strip HTML tags to prevent XSS
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove hidden control characters
    .trim();
};

export default function Home() {
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputError, setInputError] = useState<string | null>(null);
  const [actionStatuses, setActionStatuses] = useState<Record<string, 'pending' | 'approved' | 'rejected'>>({});

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

  // 3. Load History from IndexedDB on Mount
  useEffect(() => {
    const initHistory = async () => {
      try {
        const saved = await localforage.getItem<Message[]>('chaincommand_chat_history');
        if (saved && saved.length > 0) {
          setMessages(saved);
        } else {
          setMessages([
            {
              id: 'init-1',
              role: 'assistant',
              text: 'ChainCommand AI active. Ready to monitor stock thresholds, fetch contracts, and stage purchase orders.',
              timestamp: new Date().toLocaleTimeString(),
            },
          ]);
        }
      } catch (err) {
        console.error('Failed to load chat history from IndexedDB:', err);
      }
    };
    initHistory();
  }, []);

  // 4. Persist History to IndexedDB on Message Update
  useEffect(() => {
    if (messages.length > 0) {
      localforage.setItem('chaincommand_chat_history', messages).catch((err) => {
        console.error('Failed to save chat history to IndexedDB:', err);
      });
    }
  }, [messages]);

  // 5. Clear Chat History
  const handleClearHistory = useCallback(async () => {
    try {
      await localforage.removeItem('chaincommand_chat_history');
      setActionStatuses({});
      setMessages([
        {
          id: `clear-${Date.now()}`,
          role: 'assistant',
          text: 'Memory cache cleared. ChainCommand AI is re-initialized.',
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  }, []);

  // 6. Send Prompt Handler
  const handleSend = async () => {
    const cleanPrompt = sanitizeInput(prompt);

    if (!cleanPrompt) {
      setInputError('Prompt cannot be empty or contain only invalid characters.');
      return;
    }
    if (cleanPrompt.length > 500) {
      setInputError('Prompt exceeds the maximum limit of 500 characters.');
      return;
    }
    
    setInputError(null);

    const userMessage: Message = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setPrompt('');
    setLoading(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: cleanPrompt }),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();

      const assistantMessage: Message = {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        text: data.text || 'No response returned.',
        toolUsed: data.toolUsed || null,
        toolData: data.toolData || null,
        toolsUsed: data.toolsUsed || [],
        toolsData: data.toolsData || [],
        timestamp: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: '⚠️ Unable to reach ChainCommand agent backend. Check server connectivity.',
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // 7. Human-In-The-Loop Approval Action
  const handleApprovePO = async (orderId: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${orderId}/approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        setActionStatuses((prev) => ({ ...prev, [orderId]: 'approved' }));
        // Automatically add a success message to the chat
        setMessages((prev) => [
          ...prev,
          {
            id: `sys-${Date.now()}`,
            role: 'assistant',
            text: `✅ Purchase Order ${orderId} has been successfully approved and transmitted to the supplier.`,
            timestamp: new Date().toLocaleTimeString(),
          }
        ]);
      } else {
        alert('Failed to execute order approval in database.');
      }
    } catch (err) {
      alert('Network error when approving order.');
    }
  };

  const handleRejectPO = (orderId: string) => {
    setActionStatuses((prev) => ({ ...prev, [orderId]: 'rejected' }));
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans">
      {/* Header Bar */}
      <header className="bg-slate-800 border-b border-slate-700 p-4 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
          <h1 className="text-xl font-bold tracking-wide">ChainCommand AI</h1>
          <span className="text-xs bg-slate-700 px-2.5 py-1 rounded text-slate-300 font-mono hidden sm:inline">
            v1.0 MCP Edition
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleClearHistory}
            className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded transition border border-slate-600"
            title="Clear IndexedDB Local Memory"
          >
            Clear History
          </button>
          <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1.5 rounded font-mono">
            Protocol: Active
          </span>
        </div>
      </header>

      {/* Main Chat Feed */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-4 rounded-xl max-w-[90%] sm:max-w-[85%] transition-all ${
              msg.role === 'user'
                ? 'ml-auto bg-blue-600 text-white shadow-md'
                : 'mr-auto bg-slate-800 border border-slate-700 text-slate-200'
            }`}
          >
            <div className="flex justify-between items-center mb-1 text-xs opacity-75">
              <span className="font-semibold">{msg.role === 'user' ? 'User' : 'ChainCommand Agent'}</span>
              <span>{msg.timestamp}</span>
            </div>

            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>

            {/* MCP Tool Execution Visual Indicator */}
            {msg.toolsUsed && msg.toolsUsed.length > 0 ? (
              msg.toolsUsed.map((tool, idx) => (
                <div key={idx} className="mt-3 pt-3 border-t border-slate-700/80 text-xs font-mono text-emerald-400 flex items-center gap-2">
                  <span>⚡ Tool Executed:</span>
                  <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                    {tool}
                  </span>
                </div>
              ))
            ) : msg.toolUsed ? (
              <div className="mt-3 pt-3 border-t border-slate-700/80 text-xs font-mono text-emerald-400 flex items-center gap-2">
                <span>⚡ Tool Executed:</span>
                <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                  {msg.toolUsed}
                </span>
              </div>
            ) : null}

            {/* RAG Contract Tool Response Visualization */}
            {msg.toolUsed === 'search_supplier_contracts' && msg.toolData?.contract_terms && (
              <div className="mt-4 p-4 bg-slate-900/50 border border-slate-600/50 rounded-lg text-slate-300">
                <div className="font-bold text-sm mb-1 flex items-center gap-2">
                  <span>📄 Retrieved Contract Terms</span>
                </div>
                <p className="text-xs font-mono">{msg.toolData.contract_terms}</p>
              </div>
            )}

            {/* Human-In-The-Loop (HITL) Interactive Approval Card */}
            {msg.toolUsed === 'draft_purchase_order' && msg.toolData?.order_id && (
              <div className="mt-4 p-4 bg-amber-950/40 border border-amber-500/40 rounded-lg text-amber-200">
                <div className="font-bold text-sm mb-1 flex items-center gap-2">
                  <span>🛡️ HITL Action Governance Required</span>
                </div>
                <p className="text-xs mb-3">
                  Order ID: <span className="font-mono text-amber-100">{msg.toolData.order_id}</span> | Status:{' '}
                  <span className="font-semibold text-amber-300">
                    {actionStatuses[msg.toolData.order_id] || 'Staged by AI'}
                  </span>
                </p>

                {actionStatuses[msg.toolData.order_id] === 'approved' ? (
                  <div className="text-xs bg-emerald-950 text-emerald-400 p-2 rounded border border-emerald-800">
                    ✓ Approved & Logged in MongoDB database.
                  </div>
                ) : actionStatuses[msg.toolData.order_id] === 'rejected' ? (
                  <div className="text-xs bg-rose-950 text-rose-400 p-2 rounded border border-rose-800">
                    ✕ Purchase Order Cancelled by User.
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprovePO(msg.toolData!.order_id!)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded font-medium transition"
                    >
                      Approve PO
                    </button>
                    <button
                      onClick={() => handleRejectPO(msg.toolData!.order_id!)}
                      className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-3 py-1.5 rounded font-medium transition"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl max-w-[80%] mr-auto flex items-center gap-3 text-slate-400 text-sm animate-pulse">
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            Agent processing request & querying MongoDB via MCP tools...
          </div>
        )}
      </main>

      {/* Input Form */}
      <footer className="p-4 bg-slate-800 border-t border-slate-700">
        <div className="max-w-4xl mx-auto flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              maxLength={500}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (inputError) setInputError(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about SKU stock, fetch contracts, or request a restock..."
              className={`flex-1 bg-slate-900 border rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-1 text-slate-100 placeholder-slate-500 transition-colors ${
                inputError ? 'border-rose-500 focus:ring-rose-500' : 'border-slate-700 focus:ring-blue-500'
              }`}
            />
            <button
              onClick={handleSend}
              disabled={loading || !prompt.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white px-6 py-3 rounded-lg text-sm font-medium transition"
            >
              Send
            </button>
          </div>
          {/* Dynamic Error Message */}
          {inputError && (
            <p className="text-rose-500 text-xs ml-1 font-medium tracking-wide">
              {inputError}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}