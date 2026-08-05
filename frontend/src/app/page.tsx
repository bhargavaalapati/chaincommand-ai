import Link from "next/link";
import {
  ArrowRight, Bot, Boxes, CircleCheck, ClipboardList,
  Database, LockKeyhole, MessageCircle, ScanSearch,
  ShieldCheck, Truck, Zap, Activity, Layers, BarChart2, PackageCheck,
} from "lucide-react";

// ─── Data ─────────────────────────────────────────────────────────────────────

const features = [
  {
    icon: BarChart2,
    emoji: "📊",
    title: "See risk before it becomes a shortage",
    description: "Ask about any SKU and get a grounded view of current inventory, thresholds, and the supplier behind it — in plain language.",
    accent: "#3b82f6",
    accentBg: "rgba(59,130,246,0.08)",
  },
  {
    icon: ClipboardList,
    emoji: "📋",
    title: "Stage decisions, keep people in control",
    description: "ChainCommand drafts purchase orders when stock is low. Your team reviews and approves every consequential action before it ships.",
    accent: "#8b5cf6",
    accentBg: "rgba(139,92,246,0.08)",
  },
  {
    icon: ShieldCheck,
    emoji: "🛡️",
    title: "Work within the rules already set",
    description: "Supplier contract terms, minimum quantities, lead times, and payment rules stay part of every AI recommendation via RAG.",
    accent: "#10b981",
    accentBg: "rgba(16,185,129,0.08)",
  },
];

const workflow = [
  {
    num: "01",
    icon: MessageCircle,
    label: "Ask",
    desc: "Type what you need in plain language. No dashboards to navigate, no filters to set — just talk to your warehouse.",
    color: "#60a5fa",
    bg: "rgba(96,165,250,0.1)",
  },
  {
    num: "02",
    icon: ScanSearch,
    label: "Assess",
    desc: "The agent scans live stock, reads supplier contracts via RAG, checks risk scores, and cross-references reorder thresholds.",
    color: "#a78bfa",
    bg: "rgba(167,139,250,0.1)",
  },
  {
    num: "03",
    icon: PackageCheck,
    label: "Approve",
    desc: "Every consequential action — every PO, every restock — is staged and held until a human reviews and approves it.",
    color: "#34d399",
    bg: "rgba(52,211,153,0.1)",
  },
];

const stats = [
  { value: "8", label: "MCP Tools", icon: Zap, color: "#60a5fa" },
  { value: "RAG", label: "Contract Intelligence", icon: Layers, color: "#a78bfa" },
  { value: "HITL", label: "Human Oversight", icon: ShieldCheck, color: "#34d399" },
  { value: "AI", label: "Gemini 2.5 Flash", icon: Activity, color: "#fbbf24" },
];

const trustPoints = [
  "Live inventory checks before every recommendation",
  "Supplier contract terms pulled into agent context via Pinecone RAG",
  "Purchase orders staged — human approves before anything ships",
  "Full order lifecycle tracked in MongoDB (Staged → Approved → Executed)",
  "8 MCP tools for real-time warehouse intelligence",
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <main
      className="min-h-screen overflow-x-hidden"
      style={{ background: "#060b14", color: "#e2e8f0", fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* Ambient glow orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[900px] h-[700px] rounded-full animate-glow-pulse"
          style={{ background: "radial-gradient(ellipse, rgba(37,99,235,0.22) 0%, transparent 70%)" }} />
        <div className="absolute top-[30%] left-[-10%] w-[600px] h-[500px] rounded-full animate-glow-pulse delay-400"
          style={{ background: "radial-gradient(ellipse, rgba(124,58,237,0.12) 0%, transparent 70%)" }} />
        <div className="absolute top-[20%] right-[-10%] w-[500px] h-[500px] rounded-full animate-glow-pulse delay-700"
          style={{ background: "radial-gradient(ellipse, rgba(8,145,178,0.1) 0%, transparent 70%)" }} />

        {/* Dot grid pattern */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "radial-gradient(circle, #fff 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      </div>

      <div className="relative" style={{ zIndex: 1 }}>

        {/* ── NAVBAR ─────────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-50 backdrop-blur-xl"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(6,11,20,0.85)" }}>
          <div className="mx-auto max-w-7xl flex items-center justify-between px-4 sm:px-6 py-4 lg:px-8">
            <a href="#top" className="flex items-center gap-3 group">
              <img 
                src="/apple-touch-icon.png" 
                alt="ChainCommand Logo" 
                className="size-8 sm:size-10 rounded-xl shadow-lg transition-transform group-hover:scale-105" 
                style={{ boxShadow: "0 0 20px rgba(37,99,235,0.4)" }} 
              />
              <span className="text-lg sm:text-xl font-bold tracking-tight text-white leading-none">
                Chain<span style={{ color: "#60a5fa" }}>Command</span>{" "}
                <span className="text-sm sm:text-base font-semibold hidden sm:inline-block" style={{ color: "#64748b" }}>AI</span>
              </span>
            </a>

            <nav className="hidden md:flex items-center gap-8 text-sm" style={{ color: "#64748b" }}>
              {[["Platform", "#overview"], ["How it works", "#workflow"], ["Governance", "#governance"]].map(([lbl, href]) => (
                <a key={lbl} href={href} className="transition-colors hover:text-white">{lbl}</a>
              ))}
            </nav>

            <Link href="/command-center"
              className="group inline-flex items-center gap-2 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white transition-all hover:scale-[1.03] active:scale-95"
              style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)", boxShadow: "0 0 20px rgba(37,99,235,0.3)" }}>
              Launch <span className="hidden sm:inline">console</span> <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </header>

        {/* ── HERO ────────────────────────────────────────────────────────────── */}
        <section id="top" className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 sm:pt-24 pb-16 sm:pb-24 lg:px-8 text-center">
          {/* Badge */}
          <div className="animate-fade-in mx-auto mb-6 sm:mb-8 inline-flex items-center gap-2 rounded-full px-3 sm:px-4 py-1.5 text-[10px] sm:text-xs font-semibold"
            style={{ border: "1px solid rgba(52,211,153,0.25)", background: "rgba(52,211,153,0.07)", color: "#34d399" }}>
            <span className="size-1.5 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 8px rgba(52,211,153,0.9)" }} />
            Supply chain intelligence · HITL 
          </div>

          {/* Headline */}
          <h1 className="animate-fade-in delay-100 mx-auto max-w-5xl text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-[5rem]" style={{ lineHeight: 1.1 }}>
            <span className="text-white">Turn inventory signals<br />into </span>
            <span className="gradient-text-animated">confident next moves.</span>
          </h1>

          <p className="animate-fade-in delay-200 mx-auto mt-6 sm:mt-8 max-w-2xl text-base sm:text-lg leading-7 sm:leading-8" style={{ color: "#64748b" }}>
            ChainCommand AI is the autonomous supply chain agent that monitors live inventory, reads supplier contracts, and stages purchase orders — always waiting for your approval before acting.
          </p>

          {/* CTAs */}
          <div className="animate-fade-in delay-300 mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/command-center"
              className="w-full sm:w-auto group inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 sm:py-4 text-sm sm:text-base font-bold text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
              style={{ background: "linear-gradient(135deg, #2563eb, #4f46e5)", boxShadow: "0 0 40px rgba(37,99,235,0.45), 0 8px 24px rgba(0,0,0,0.35)" }}>
              Open Command Center
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a href="#workflow"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 sm:py-4 text-sm font-medium transition-all hover:text-white hover:bg-white/5"
              style={{ border: "1px solid rgba(255,255,255,0.08)", color: "#64748b" }}>
              See how it works →
            </a>
          </div>

          {/* Stats row */}
          <div className="animate-fade-in delay-400 mx-auto mt-12 sm:mt-16 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl">
            {stats.map(({ value, label, icon: Icon, color }) => (
              <div key={label} className="card-hover rounded-2xl p-4 sm:p-5 text-center"
                style={{ border: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.02)" }}>
                <Icon className="size-4 sm:size-5 mx-auto mb-2" style={{ color }} />
                <p className="text-xl sm:text-2xl font-black text-white">{value}</p>
                <p className="mt-1 text-[10px] sm:text-xs leading-tight" style={{ color: "#475569" }}>{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── DEMO PREVIEW ─────────────────────────────────────────────────────── */}
        <section id="overview" className="mx-auto max-w-6xl px-4 sm:px-6 pb-20 sm:pb-32 lg:px-8">
          <div className="animate-fade-in delay-500 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl animate-border-glow"
            style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(10,16,30,0.95)" }}>
            {/* Window chrome */}
            <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 sm:py-3"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(6,11,20,0.7)" }}>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex gap-1.5">
                  <span className="size-2.5 sm:size-3 rounded-full" style={{ background: "#ef4444", opacity: 0.7 }} />
                  <span className="size-2.5 sm:size-3 rounded-full" style={{ background: "#f59e0b", opacity: 0.7 }} />
                  <span className="size-2.5 sm:size-3 rounded-full" style={{ background: "#22c55e", opacity: 0.7 }} />
                </div>
                <span className="text-[10px] sm:text-xs ml-1 sm:ml-2" style={{ color: "#334155" }}>ChainCommand</span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-[9px] sm:text-[11px] font-semibold"
                style={{ border: "1px solid rgba(52,211,153,0.2)", background: "rgba(52,211,153,0.08)", color: "#34d399" }}>
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Agent online
              </span>
            </div>

            {/* Chat preview */}
            <div className="grid lg:grid-cols-[1fr_210px]">
              <div className="p-4 sm:p-7 space-y-5" style={{ borderRight: "1px solid rgba(255,255,255,0.04)" }}>
                {/* User bubble */}
                <div className="flex justify-end animate-fade-in delay-600">
                  <div className="max-w-[85%] sm:max-w-sm rounded-2xl rounded-br-sm px-4 py-3 text-[13px] sm:text-sm text-white"
                    style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)" }}>
                    Do a full warehouse scan, assess SUP-002 risk, and draft a PO for the most urgent item.
                  </div>
                </div>

                {/* Agent response */}
                <div className="flex items-start gap-2 sm:gap-3 animate-fade-in delay-700">
                  <span className="mt-0.5 grid size-6 sm:size-7 shrink-0 place-items-center rounded-lg"
                    style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.2)", color: "#93c5fd" }}>
                    <Bot className="size-3 sm:size-3.5" />
                  </span>
                  <div className="flex-1 space-y-3">
                    <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#475569" }}>
                      ChainCommand <span className="ml-2 font-normal normal-case" style={{ color: "#1e293b" }}>just now</span>
                    </p>
                    <div className="text-[13px] sm:text-sm leading-relaxed space-y-1.5" style={{ color: "#cbd5e1" }}>
                      <p>Purchase order for <strong className="text-white">SKU-106 (Industrial Microcontroller v6)</strong> staged for human approval.</p>
                      {[["Quantity", "200 units"], ["Supplier", "SUP-002 (Rapid Parts)"], ["Order ID", "PO-178565390"]].map(([k, v]) => (
                        <div key={k} className="flex items-center gap-2 pl-1">
                          <span className="size-1 rounded-full bg-blue-400/50 shrink-0" />
                          <span><strong className="text-slate-200">{k}:</strong> {v}</span>
                        </div>
                      ))}
                    </div>

                    {/* Tools executed */}
                    <div className="rounded-xl px-3 py-2.5"
                      style={{ border: "1px solid rgba(30,41,59,0.8)", background: "rgba(8,13,23,0.7)" }}>
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="size-1.5 rounded-full bg-emerald-400" />
                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest" style={{ color: "#334155" }}>3 tools executed</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {["scan_all_low_stock_items", "assess_supplier_risk", "draft_purchase_order"].map(t => (
                          <span key={t} className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-mono px-2 py-0.5 rounded-lg"
                            style={{ background: "rgba(15,23,42,0.9)", border: "1px solid rgba(30,41,59,0.8)", color: "#64748b" }}>
                            <Zap className="size-2 sm:size-2.5 text-blue-400" />{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* HITL */}
                    <div className="rounded-2xl p-3 sm:p-4"
                      style={{ border: "1px solid rgba(245,158,11,0.18)", background: "rgba(120,53,15,0.12)" }}>
                      <div className="flex items-center gap-2 mb-1">
                        <ShieldCheck className="size-3.5 sm:size-4 text-amber-400" />
                        <span className="text-xs sm:text-sm font-bold text-amber-300">Action Governance Required</span>
                      </div>
                      <p className="text-[11px] sm:text-xs mb-3" style={{ color: "rgba(253,230,138,0.55)" }}>
                        PO <code className="font-mono text-amber-300 bg-amber-950/50 px-1 py-0.5 rounded">PO-178565390</code> is staged pending your approval.
                      </p>
                      <div className="flex flex-wrap sm:flex-nowrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                          style={{ background: "#059669" }}>
                          <CircleCheck className="size-3.5" /> Approve
                        </span>
                        <span className="rounded-xl px-3 py-1.5 text-xs font-medium"
                          style={{ border: "1px solid rgba(51,65,85,0.6)", background: "rgba(15,23,42,0.6)", color: "#64748b" }}>
                          Dismiss
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right context panel */}
              <div className="hidden lg:flex flex-col p-5 space-y-4">
                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#1e293b" }}>Live Context</p>
                {[
                  { icon: Database, label: "Inventory", value: "Connected", color: "#6ee7b7" },
                  { icon: Truck, label: "Supplier", value: "SUP-002", color: "#93c5fd" },
                  { icon: LockKeyhole, label: "Contract", value: "Applied", color: "#6ee7b7" },
                ].map(({ icon: Icon, label, value, color }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs" style={{ color: "#475569" }}>
                      <Icon className="size-3.5" style={{ color }} />{label}
                    </div>
                    <span className="text-[11px] font-bold" style={{ color }}>{value}</span>
                  </div>
                ))}
                <div className="pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "#1e293b" }}>System</p>
                  {[
                    { icon: Zap, label: "MCP Tools", value: "8 active", color: "#93c5fd" },
                    { icon: Layers, label: "Pinecone RAG", value: "Ready", color: "#c4b5fd" },
                    { icon: Activity, label: "Gemini Flash", value: "Online", color: "#fcd34d" },
                  ].map(({ icon: Icon, label, value, color }) => (
                    <div key={label} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2 text-xs" style={{ color: "#475569" }}>
                        <Icon className="size-3.5" style={{ color }} />{label}
                      </div>
                      <span className="text-[11px] font-bold" style={{ color }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FEATURES ─────────────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 sm:pb-32 lg:px-8">
          <div className="text-center mb-10 sm:mb-14">
            <p className="animate-fade-in text-[11px] sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4" style={{ color: "#3b82f6" }}>
              One operational brain, three clear advantages
            </p>
            <h2 className="animate-fade-in delay-100 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              From signal to a reviewed decision.
            </h2>
          </div>

          <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
            {features.map(({ icon: Icon, emoji, title, description, accent, accentBg }, i) => (
              <div key={title}
                className={`card-hover animate-fade-in rounded-2xl sm:rounded-3xl p-6 sm:p-7 delay-${(i + 1) * 100}`}
                style={{ border: "1px solid rgba(255,255,255,0.05)", background: accentBg }}>
                <div className="flex items-center gap-4 mb-4 sm:mb-5">
                  <div className="grid size-12 sm:size-14 place-items-center rounded-full flex-shrink-0"
                    style={{ background: `rgba(${accent === "#3b82f6" ? "59,130,246" : accent === "#8b5cf6" ? "139,92,246" : "16,185,129"},0.12)`, border: `1px solid ${accent}30` }}>
                    <Icon className="size-5 sm:size-6" style={{ color: accent }} />
                  </div>
                  <div>
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>0{i + 1}</span>
                    <span className="ml-2 text-sm">{emoji}</span>
                  </div>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mb-2 sm:mb-3">{title}</h3>
                <p className="text-[13px] sm:text-sm leading-6 sm:leading-7" style={{ color: "#64748b" }}>{description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────────────────────────────────── */}
        <section id="workflow" className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 sm:pb-32 lg:px-8">
          <div className="rounded-3xl p-6 sm:p-10 lg:p-16 relative overflow-hidden"
            style={{ border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.01)" }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[200px] opacity-20 animate-glow-pulse pointer-events-none"
              style={{ background: "radial-gradient(ellipse, #2563eb, transparent 70%)" }} />

            <div className="relative mb-10 sm:mb-14 text-center">
              <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4" style={{ color: "#60a5fa" }}>
                Designed for the way teams actually work
              </p>
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                A calm path from question to action.
              </h2>
            </div>

            <div className="relative grid md:grid-cols-3 gap-8 sm:gap-10">
              <div className="hidden md:block absolute top-8 left-[17%] right-[17%] h-px"
                style={{ background: "linear-gradient(to right, rgba(96,165,250,0.3), rgba(167,139,250,0.3), rgba(52,211,153,0.3))" }} />

              {workflow.map(({ num, icon: Icon, label, desc, color, bg }) => (
                <div key={num} className="relative text-center">
                  <div className="relative mx-auto mb-4 sm:mb-5 grid size-14 sm:size-16 place-items-center rounded-full animate-float"
                    style={{ background: bg, border: `2px solid ${color}30`, boxShadow: `0 0 24px ${color}20` }}>
                    <Icon className="size-6 sm:size-7" style={{ color }} />
                    <span className="absolute -top-1 -right-1 grid size-4 sm:size-5 place-items-center rounded-full text-[8px] sm:text-[9px] font-black text-white"
                      style={{ background: color }}>
                      {num.slice(1)}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-2 sm:mb-3">{label}</h3>
                  <p className="text-[13px] sm:text-sm leading-6 sm:leading-7 max-w-[260px] mx-auto" style={{ color: "#64748b" }}>{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── GOVERNANCE ───────────────────────────────────────────────────────── */}
        <section id="governance" className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 sm:pb-32 lg:px-8">
          <div className="rounded-3xl overflow-hidden relative" style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(10,16,30,0.95)" }}>
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full opacity-25 animate-glow-pulse pointer-events-none"
              style={{ background: "radial-gradient(ellipse, #2563eb, transparent 70%)" }} />
            <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full opacity-20 animate-glow-pulse delay-500 pointer-events-none"
              style={{ background: "radial-gradient(ellipse, #7c3aed, transparent 70%)" }} />

            <div className="grid md:grid-cols-2 relative">
              <div className="p-6 sm:p-10 lg:p-14">
                <div className="grid size-12 sm:size-14 place-items-center rounded-full mb-6 sm:mb-8"
                  style={{ border: "1px solid rgba(96,165,250,0.2)", background: "rgba(96,165,250,0.08)", color: "#93c5fd" }}>
                  <LockKeyhole className="size-5 sm:size-6" />
                </div>
                <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest mb-2 sm:mb-3" style={{ color: "#60a5fa" }}>Governed by design</p>
                <h2 className="text-2xl font-extrabold tracking-tight text-white mb-4 sm:mb-5 sm:text-4xl">
                  Automation that earns trust.
                </h2>
                <p className="text-[13px] sm:text-sm leading-6 sm:leading-7" style={{ color: "#64748b" }}>
                  ChainCommand keeps consequential actions staged until a person approves them. The team gets speed without losing control — every PO, every recommendation, fully auditable.
                </p>
                <Link href="/command-center"
                  className="w-full sm:w-auto justify-center group inline-flex items-center gap-2 mt-6 sm:mt-8 rounded-2xl px-6 py-3.5 sm:py-3 text-sm font-bold text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
                  style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)", boxShadow: "0 0 24px rgba(37,99,235,0.35)" }}>
                  Open Command Center
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>

              <div className="flex items-center p-6 sm:p-10 lg:p-14"
                style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                <ul className="space-y-3 sm:space-y-4 w-full">
                  {trustPoints.map((text, i) => (
                    <li key={text} className={`flex items-start gap-2 sm:gap-3 text-[13px] sm:text-sm leading-5 sm:leading-6 animate-fade-in delay-${(i + 1) * 100}`}
                      style={{ color: "#94a3b8" }}>
                      <CircleCheck className="mt-0.5 size-4 sm:size-5 shrink-0 text-emerald-400" />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ────────────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 sm:pb-32 lg:px-8 text-center">
          <div className="rounded-3xl px-6 sm:px-8 py-16 sm:py-20 relative overflow-hidden"
            style={{ background: "linear-gradient(135deg, rgba(37,99,235,0.12), rgba(124,58,237,0.08))", border: "1px solid rgba(96,165,250,0.12)" }}>
            <div className="absolute inset-0 pointer-events-none animate-glow-pulse"
              style={{ background: "radial-gradient(ellipse at center, rgba(37,99,235,0.1) 0%, transparent 70%)" }} />

            {/* Floating orbs */}
            <div className="absolute top-4 left-[10%] size-3 rounded-full bg-blue-400/30 animate-float delay-200" />
            <div className="absolute top-10 right-[15%] size-2 rounded-full bg-purple-400/30 animate-float delay-500" />
            <div className="absolute bottom-6 left-[20%] size-2 rounded-full bg-emerald-400/30 animate-float delay-300" />
            <div className="absolute bottom-8 right-[25%] size-3 rounded-full bg-blue-300/20 animate-float-slow" />

            <div className="relative">
              <p className="text-[11px] sm:text-sm font-bold uppercase tracking-widest mb-4 sm:mb-5" style={{ color: "#60a5fa" }}>
                Ready to see it live?
              </p>
              <h2 className="text-3xl font-extrabold tracking-tight text-white mb-4 sm:mb-5 sm:text-5xl">
                Your supply chain,{" "}
                <span className="gradient-text-animated block sm:inline">on autopilot.</span>
              </h2>
              <p className="text-[13px] sm:text-base mb-8 sm:mb-10 max-w-xl mx-auto" style={{ color: "#475569" }}>
                Open the command center and try a warehouse scan, risk assessment, or purchase order — all in one natural language prompt.
              </p>
              <Link href="/command-center"
                className="w-full sm:w-auto justify-center group inline-flex items-center gap-3 rounded-2xl px-6 sm:px-8 py-3.5 sm:py-4 text-sm sm:text-base font-extrabold text-white transition-all hover:scale-[1.04] active:scale-[0.97]"
                style={{ background: "linear-gradient(135deg, #2563eb, #4f46e5)", boxShadow: "0 0 50px rgba(37,99,235,0.55), 0 12px 32px rgba(0,0,0,0.45)" }}>
                Open Command Center
                <ArrowRight className="size-4 sm:size-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </section>

        {/* ── FOOTER ───────────────────────────────────────────────────────────── */}
        <footer style={{ borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(6,11,20,0.95)" }}>
          <div className="mx-auto max-w-7xl flex flex-col gap-4 px-4 sm:px-6 py-6 sm:py-8 text-xs sm:text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8">
            <div className="flex items-center gap-3">
              <img src="/apple-touch-icon.png" alt="ChainCommand Logo" className="size-6 sm:size-8 rounded-lg sm:rounded-xl" />
              <span className="text-sm sm:text-base font-bold text-white leading-none">
                Chain<span style={{ color: "#60a5fa" }}>Command</span> <span className="text-[10px] sm:text-sm font-semibold" style={{ color: "#334155" }}>AI</span>
              </span>
            </div>
            <p style={{ color: "#1e293b" }}>Operational intelligence for supply teams. Built for Idea2Impact Hackathon.</p>
          </div>
        </footer>

      </div>
    </main>
  );
}