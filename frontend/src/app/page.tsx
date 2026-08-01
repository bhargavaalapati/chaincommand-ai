'use client';

import { useState } from 'react';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  toolUsed?: string | null;
  toolData?: { order_id?: string; [key: string]: unknown } | null;
}

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'ChainCommand AI active. Ask me to check SKU stock levels or draft purchase orders.',
    },
  ]);

  // Use environment variable or default to local/Render backend
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

  const handleSend = async () => {
    if (!prompt.trim() || loading) return;

    const userMessage: Message = { role: 'user', text: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setPrompt('');
    setLoading(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();

      const assistantMessage: Message = {
        role: 'assistant',
        text: data.text,
        toolUsed: data.toolUsed,
        toolData: data.toolData,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Error connecting to ChainCommand agent backend.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 font-sans">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 p-4 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
          <h1 className="text-xl font-bold tracking-wide">ChainCommand AI</h1>
        </div>
        <span className="text-xs bg-slate-700 px-3 py-1.5 rounded-md font-mono border border-slate-600">
          Agent Protocol: MCP Active
        </span>
      </header>

      {/* Chat Messages */}
      <main className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-xl max-w-[85%] ${
              msg.role === 'user'
                ? 'ml-auto bg-blue-600 text-white'
                : 'mr-auto bg-slate-800 border border-slate-700 text-slate-200'
            }`}
          >
            <p className="text-sm leading-relaxed">{msg.text}</p>

            {/* Visualizing Tool Execution */}
            {msg.toolUsed && (
              <div className="mt-3 pt-3 border-t border-slate-700 text-xs font-mono text-emerald-400 flex items-center gap-2">
                <span>⚡ Tool Executed:</span>
                <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                  {msg.toolUsed}
                </span>
              </div>
            )}

            {/* Human-In-The-Loop (HITL) Action Card */}
            {msg.toolUsed === 'draft_purchase_order' && msg.toolData && (
              <div className="mt-4 p-4 bg-amber-950/40 border border-amber-500/40 rounded-lg text-amber-200">
                <div className="font-bold text-sm mb-1 flex items-center gap-2">
                  <span>🛡️ HITL Action Required</span>
                </div>
                <p className="text-xs mb-3">
                  Order ID: <span className="font-mono">{msg.toolData.order_id}</span> | Status: Staged by AI
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => alert('Purchase Order Approved!')}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded font-medium transition"
                  >
                    Approve PO
                  </button>
                  <button
                    onClick={() => alert('Purchase Order Rejected.')}
                    className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-3 py-1.5 rounded font-medium transition"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl max-w-[80%] mr-auto flex items-center gap-3 text-slate-400 text-sm">
            <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            Agent is querying MongoDB via MCP tools...
          </div>
        )}
      </main>

      {/* Input Box */}
      <footer className="p-4 bg-slate-800 border-t border-slate-700">
        <div className="max-w-4xl mx-auto flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask about SKU stock or request a restock..."
            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-500 text-slate-100 placeholder-slate-500"
          />
          <button
            onClick={handleSend}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white px-6 py-3 rounded-lg text-sm font-medium transition"
          >
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}