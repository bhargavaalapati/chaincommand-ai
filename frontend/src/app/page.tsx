import {
  ArrowRight,
  Bot,
  Boxes,
  CircleCheck,
  ClipboardCheck,
  Database,
  Eye,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Truck,
  Workflow,
} from "lucide-react";

const capabilities = [
  {
    icon: Eye,
    title: "See risk before it becomes a shortage",
    description:
      "Ask about any SKU and get a grounded view of current inventory, thresholds, and the supplier behind it.",
  },
  {
    icon: ClipboardCheck,
    title: "Stage decisions, keep people in control",
    description:
      "ChainCommand drafts a purchase order when stock is low. Your team reviews and approves every action.",
  },
  {
    icon: ShieldCheck,
    title: "Work within the rules already set",
    description:
      "Supplier contract terms, minimum quantities, lead times, and payment rules stay part of every recommendation.",
  },
];

const workflow = [
  ["01", "Ask", "Query inventory in plain language."],
  ["02", "Assess", "Check stock, supplier, and contract context."],
  ["03", "Approve", "Review a staged order before it is sent."],
];

function LogoMark() {
  return (
    <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/25">
      <Boxes className="size-5" aria-hidden="true" />
    </span>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f4f7fb] text-slate-950">
      <div className="relative isolate">
        <div className="absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(ellipse_at_top,_#d9e7ff_0%,_#edf3fc_45%,_#f4f7fb_78%)]" />
        <div className="absolute left-[15%] top-20 -z-10 size-[26rem] rounded-full bg-blue-300/25 blur-3xl" />
        <div className="absolute right-[8%] top-52 -z-10 size-[22rem] rounded-full bg-cyan-200/30 blur-3xl" />

        <header className="mx-auto mt-4 flex max-w-7xl items-center justify-between rounded-2xl border border-white/60 bg-white/45 px-5 py-3 shadow-[0_8px_32px_rgb(15_23_42/0.05)] backdrop-blur-xl sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3" aria-label="ChainCommand AI home">
            <LogoMark />
            <span className="text-base font-semibold tracking-tight">ChainCommand <span className="text-blue-600">AI</span></span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex" aria-label="Main navigation">
            <a className="transition hover:text-slate-950" href="#overview">Platform</a>
            <a className="transition hover:text-slate-950" href="#workflow">How it works</a>
            <a className="transition hover:text-slate-950" href="#governance">Governance</a>
          </nav>

          <a
            href="/command-center"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="hidden sm:inline">Explore the platform</span><span className="sm:hidden">Open console</span> <ArrowRight className="size-4" aria-hidden="true" />
          </a>
        </header>

        <section id="top" className="mx-auto max-w-5xl px-6 pb-20 pt-16 text-center sm:pt-24 lg:px-8 lg:pb-28">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/55 px-3 py-1.5 text-xs font-semibold text-blue-800 shadow-sm backdrop-blur-xl">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Supply chain intelligence, with human oversight
          </div>
          <h1 className="mx-auto mt-7 max-w-4xl text-balance text-5xl font-semibold tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">
            Turn inventory signals into confident next moves.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-8 text-slate-600">
            ChainCommand AI is the operational layer for supply teams: it checks live inventory, understands supplier constraints, and prepares the right action for your approval.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="/command-center" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xl shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
              Open command center <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a href="#governance" className="inline-flex items-center justify-center rounded-xl border border-white/80 bg-white/55 px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
              Built for controlled operations
            </a>
          </div>
        </section>
      </div>

      <section id="overview" className="relative mx-auto max-w-7xl px-6 lg:px-8">
        <div className="absolute -inset-x-8 inset-y-12 -z-10 rounded-[3rem] bg-gradient-to-r from-blue-400/20 via-white/30 to-cyan-300/20 blur-3xl" />
        <div className="overflow-hidden rounded-[1.75rem] border border-white/50 bg-slate-950/90 p-3 shadow-[0_30px_80px_rgb(15_23_42/0.22)] ring-1 ring-slate-950/5 backdrop-blur-xl sm:p-5">
          <div className="rounded-[1.25rem] border border-white/10 bg-[linear-gradient(135deg,rgba(30,41,59,.92),rgba(15,23,42,.82))] p-4 sm:p-6">
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <LogoMark />
                <div><p className="text-sm font-semibold text-white">Command center</p><p className="text-xs text-slate-400">Operations workspace</p></div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-400" />Agent online</span>
            </div>
            <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
              <div className="rounded-xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur-md">
                <div className="flex items-start gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-500/15 text-blue-300"><Bot className="size-4" /></span><div><p className="text-sm font-medium text-white">What needs attention today?</p><p className="mt-1 text-sm leading-6 text-slate-400">Check SKU-101 and prepare a restock if it is below threshold.</p></div></div>
                <div className="my-5 ml-11 border-l border-blue-400/30 pl-4"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-300">Inventory signal found</p><p className="mt-2 text-sm leading-6 text-slate-300">SKU-101 is at <span className="font-semibold text-amber-300">42 units</span>, below its reorder threshold of 60. Supplier SUP-002 has a 5-day lead time.</p></div>
                <div className="ml-11 rounded-lg border border-amber-300/20 bg-amber-300/5 p-4"><div className="flex items-center gap-2 text-sm font-medium text-amber-100"><ClipboardCheck className="size-4" />Purchase order staged</div><p className="mt-1 text-xs leading-5 text-amber-100/65">Restock 100 units · Subject to your approval</p><div className="mt-3 flex gap-2"><span className="rounded-md bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900">Review order</span><span className="rounded-md border border-white/20 px-2.5 py-1.5 text-xs font-medium text-white">View contract</span></div></div>
              </div>
              <div className="flex flex-col justify-between border-l border-white/10 pl-5">
                <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Live context</p><div className="mt-5 space-y-4"><StatusRow icon={Database} label="Inventory source" value="Connected" tone="emerald" /><StatusRow icon={Truck} label="Supplier match" value="SUP-002" tone="blue" /><StatusRow icon={LockKeyhole} label="Contract rules" value="Applied" tone="emerald" /></div></div>
                <div className="mt-8 border-t border-white/10 pt-5"><Sparkles className="size-5 text-blue-300" /><p className="mt-3 text-sm font-semibold text-white">Answers that can act.</p><p className="mt-1 text-sm leading-5 text-slate-400">Every recommendation is backed by the operational context your team needs.</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-28 lg:px-8">
        <div className="max-w-2xl"><p className="text-sm font-semibold text-blue-600">One operational brain, three clear advantages</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">From signal to a reviewed decision.</h2></div>
        <div className="mt-14 grid divide-y divide-slate-200 border-y border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0">
          {capabilities.map(({ icon: Icon, title, description }, index) => <article key={title} className="group px-0 py-8 md:px-8 md:py-2 first:md:pl-0 last:md:pr-0"><div className="flex items-center gap-3"><span className="text-xs font-bold tracking-[0.18em] text-blue-600">0{index + 1}</span><span className="text-slate-400 transition group-hover:text-blue-600"><Icon className="size-5" /></span></div><h3 className="mt-8 text-xl font-semibold tracking-tight">{title}</h3><p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">{description}</p></article>)}
        </div>
      </section>

      <section id="workflow" className="border-y border-white/70 bg-white/40 backdrop-blur-sm"><div className="mx-auto max-w-7xl px-6 py-24 lg:px-8"><div className="flex flex-col justify-between gap-8 md:flex-row md:items-end"><div className="max-w-xl"><p className="text-sm font-semibold text-blue-600">Designed for the way teams actually work</p><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A calm path from question to action.</h2></div><Workflow className="size-11 text-blue-600" /></div><div className="mt-14 grid gap-8 md:grid-cols-3">{workflow.map(([number, title, description]) => <div key={number} className="border-t border-slate-300/80 pt-5"><p className="text-xs font-bold tracking-[0.18em] text-blue-600">{number}</p><h3 className="mt-4 text-xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></div>)}</div></div></section>

      <section id="governance" className="mx-auto max-w-7xl px-6 py-28 lg:px-8"><div className="relative isolate overflow-hidden rounded-[2rem] border border-white/15 bg-slate-950/95 shadow-2xl shadow-slate-950/20"><div className="absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-blue-500/25 blur-3xl" /><div className="grid md:grid-cols-2"><div className="p-8 sm:p-12"><span className="grid size-11 place-items-center rounded-xl border border-white/10 bg-white/10 text-blue-300 backdrop-blur"><LockKeyhole className="size-5" /></span><p className="mt-8 text-sm font-semibold text-blue-300">Governed by design</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Automation that earns trust.</h2><p className="mt-4 max-w-md text-sm leading-6 text-slate-300">ChainCommand keeps consequential actions staged until a person approves them. The team gets speed without losing control.</p></div><div className="flex items-center border-t border-white/10 p-8 md:border-l md:border-t-0 sm:p-12"><ul className="space-y-5">{["Live inventory checks before recommendations", "Supplier contract terms included in context", "Purchase orders staged for human approval"].map((item) => <li key={item} className="flex gap-3 text-sm leading-6 text-slate-200"><CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-400" />{item}</li>)}</ul></div></div></div></section>

      <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8"><div className="flex items-center gap-2 font-semibold text-slate-800"><LogoMark />ChainCommand AI</div><p>Operational intelligence for supply teams.</p></div></footer>
    </main>
  );
}

function StatusRow({ icon: Icon, label, value, tone }: { icon: typeof Database; label: string; value: string; tone: "emerald" | "blue" }) {
  const colors = tone === "emerald" ? "bg-emerald-400/10 text-emerald-300" : "bg-blue-400/10 text-blue-300";
  return <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3 text-sm text-slate-300"><span className={`grid size-7 place-items-center rounded-md ${colors}`}><Icon className="size-3.5" /></span>{label}</div><span className="text-xs font-medium text-slate-400">{value}</span></div>;
}
