import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpenText, Boxes, CircleDollarSign, UsersRound } from "lucide-react";
import { ScribeMark } from "@/components/brand-mark";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({ meta: [
    { title: "Pricing — Scribe Log" },
    { name: "description", content: "Scribe Log pricing is coming soon. Explore what you can manage in a church workspace." },
  ] }),
});

const areas = [
  { icon: UsersRound, title: "People", text: "Keep track of members and staff." },
  { icon: CircleDollarSign, title: "Finance", text: "Organise income, expenses and reports." },
  { icon: BookOpenText, title: "Records", text: "Keep meetings and documents in one place." },
  { icon: Boxes, title: "Assets", text: "Track church assets across units." },
];

function PricingPage() {
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26705a]";
  return <div className="min-h-screen bg-[#f5f7f1] text-[#102a21]">
    <header className="border-b border-[#e1e9df] bg-[#fcfdf9]">
      <div className="mx-auto flex min-h-[72px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link to="/" className={`inline-flex shrink-0 items-center gap-2.5 rounded-md text-base font-semibold ${focus}`}>
          <span className="grid size-9 place-items-center rounded-[11px] bg-[#14382f]"><ScribeMark inverse className="size-6" /></span>
          Scribe Log
        </Link>
        <Link to="/" className={`inline-flex items-center gap-2 rounded-full border border-[#cbd9cf] px-3.5 py-2 text-sm font-semibold hover:bg-[#e9efe7] ${focus}`}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back to home
        </Link>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-8 sm:pt-8">
      <div className="overflow-hidden rounded-[24px] border border-[#dce6db] bg-[#fcfdf9] shadow-sm md:grid md:grid-cols-[1fr_1.05fr]">
        <section aria-labelledby="pricing-heading" className="flex flex-col items-start justify-center bg-[#14382f] bg-[radial-gradient(ellipse_at_top_right,#30604d,transparent_75%)] px-6 py-10 text-white sm:px-10 sm:py-12">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#ead197]">Scribe Log pricing</p>
          <h1 id="pricing-heading" className="text-balance font-display text-4xl font-semibold leading-[1.07] tracking-[-0.04em] sm:text-[3.25rem]">One workspace for your church</h1>
          <p className="mt-4 max-w-[34ch] text-sm leading-6 text-[#d6e7db] sm:text-base">Bring the main branch and local units together without losing each unit’s own records.</p>
        </section>
        <section aria-labelledby="workspace-pricing" className="p-6 sm:p-10">
          <span className="inline-flex rounded-full border border-[#e5ddc4] bg-[#f7efdc] px-3 py-1 text-xs font-semibold text-[#725016]">Coming soon</span>
          <h2 id="workspace-pricing" className="mt-4 text-2xl font-semibold tracking-tight">Workspace pricing</h2>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <strong className="font-display text-4xl font-semibold tracking-[-0.04em]">₦10,000</strong>
            <span className="text-sm font-medium text-[#53675c]">Provisional price</span>
          </p>
          <p className="mt-2 text-sm leading-6 text-[#53675c]">Online checkout isn’t open yet. Here’s what you can organise in a Scribe Log workspace.</p>
          <ul className="my-6 grid gap-3 sm:grid-cols-2">
            {areas.map(({ icon: Icon, title, text }) => <li key={title} className="flex items-start gap-2.5 rounded-xl bg-[#f2f6ef] p-3">
              <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#27614e]" />
              <div><p className="text-sm font-semibold">{title}</p><p className="mt-0.5 text-xs leading-[1.45] text-[#53675c]">{text}</p></div>
            </li>)}
          </ul>
          <p className="mb-4 text-sm leading-6 text-[#53675c]">When online checkout opens, this is where you’ll start setting up a new church.</p>
          <Link to="/login" className={`inline-flex items-center gap-2 rounded-full border border-[#cbd9cf] px-4 py-2.5 text-sm font-semibold text-[#24513f] hover:bg-[#eef4ec] ${focus}`}>
            I already have an activation code <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </section>
      </div>
    </main>
  </div>;
}
