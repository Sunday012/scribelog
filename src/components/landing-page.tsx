import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, BookOpenText, Boxes, CalendarDays, Check, CircleDollarSign, Landmark, Network, ShieldCheck, UsersRound } from "lucide-react";
import { ScribeMark } from "./brand-mark";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26705a]";
const sections = [
  { title: "People", detail: "Members, ministers, staff and leadership", icon: UsersRound },
  { title: "Finance", detail: "Income, expenses, payroll and reports", icon: CircleDollarSign },
  { title: "Records", detail: "Meetings, documents, events and history", icon: BookOpenText },
  { title: "Assets", detail: "Land, buildings, equipment and inventory", icon: Boxes },
];
const levels = ["Headquarters", "Optional custom levels", "Branches"];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102a21]">
      <header className="border-b border-[#e0e8e1] bg-[#f7f8f4]">
        <div className="mx-auto flex h-17 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 sm:h-19">
          <Link to="/" className={`inline-flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight ${focusRing}`}>
            <ScribeMark className="size-8 shrink-0 sm:size-9" />
            Scribe Log
          </Link>
          <Link to="/login" className={`rounded-full border border-[#cad8ce] px-4 py-2 text-sm font-medium transition hover:bg-[#e7f0e9] ${focusRing}`}>
            Sign in
          </Link>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="landing-title"
          className="bg-[#eef4ed] px-5 py-16 [background-image:radial-gradient(ellipse_at_50%_0%,#fcfcf6_0%,#eef4ed_52%,#dce9df_100%)] sm:px-8 sm:py-22 lg:py-26"
        >
          <div className="mx-auto max-w-4xl text-center">
            <h1 id="landing-title" className="text-balance text-[clamp(2.75rem,7vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.055em]">
              Your church, in one place.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-[#405a4d] sm:mt-6 sm:text-lg sm:leading-8">
              Manage your people, finances, and records in one workspace, from headquarters to every branch.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-9">
              <Link to="/login" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#173f35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#245b4a] ${focusRing}`}>
                Activate your church <ArrowRight aria-hidden className="size-4" />
              </Link>
              <a href="#dashboard-preview" className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#b8cbbd] bg-white/55 px-5 py-2.5 text-sm font-medium transition hover:bg-white ${focusRing}`}>
                See the dashboard <ArrowDown aria-hidden className="size-4" />
              </a>
            </div>
          </div>

        </section>

        <FeatureSections />
      </main>

      <footer className="border-t border-[#e0e8e1]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-sm text-[#405a4d] sm:px-8">
          <span>© 2026 Scribe Log</span>
          <Link to="/returning" className={`rounded-sm underline underline-offset-4 hover:text-[#102a21] ${focusRing}`}>Existing workspace</Link>
        </div>
      </footer>
    </div>
  );
}

function FeatureSections() {
  return (
    <>
      <section id="system" aria-labelledby="features-title" className="bg-[#f0f3eb]">
        <div className="mx-auto grid max-w-[1460px] gap-12 px-5 py-20 sm:px-9 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20 lg:px-12 lg:py-32">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#26705a]">The whole church, in view</div>
            <h2 id="features-title" className="mt-5 text-5xl font-black uppercase leading-[0.9] tracking-[-0.055em] sm:text-7xl lg:text-[84px]">
              Less chasing.<br /><span className="text-[#59776a]">More knowing.</span>
            </h2>
            <p className="mt-7 max-w-md text-[15px] leading-7 text-[#52685d]">Stop piecing together ministry from chats, paper files and scattered spreadsheets. Scribe Log makes the record visible.</p>
          </div>
          <ul className="border-t border-[#b9c6be]">
            {sections.map(({ title, detail, icon: Icon }, index) => (
              <li key={title} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-3 border-b border-[#b9c6be] py-5 sm:gap-x-5 sm:px-4 sm:py-8 xl:grid-cols-[3rem_auto_minmax(0,1fr)_minmax(0,1.15fr)]">
                <span aria-hidden className="text-[10px] font-black tracking-[0.16em] text-[#60786a]">0{index + 1}</span>
                <span className="grid size-10 place-items-center rounded-full border border-[#9db0a5] text-[#26705a]"><Icon aria-hidden className="size-5" /></span>
                <h3 className="text-2xl font-black uppercase tracking-tight sm:text-4xl">{title}</h3>
                <p className="col-start-3 mt-1 text-sm text-[#52685d] xl:col-start-auto xl:mt-0">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="records" aria-labelledby="dashboard-title" className="relative overflow-hidden bg-[#d6ad58] text-[#10251c]">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-10 [background-image:radial-gradient(#10251c_1px,transparent_1px)] [background-size:18px_18px]" />
        <div id="dashboard-preview" className="relative mx-auto max-w-[1460px] scroll-mt-4 px-5 py-16 sm:px-9 lg:px-12 lg:py-24">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em]">The command view</p>
              <h2 id="dashboard-title" className="mt-4 max-w-4xl text-5xl font-black uppercase leading-[0.9] tracking-[-0.06em] sm:text-7xl xl:text-[100px]">Know what is happening now.</h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-[#263e32]">See people, church units, attendance, finance and reporting in one dashboard.</p>
          </div>
          <figure>
            <Link to="/dashboard" aria-label="Open the Scribe Log dashboard" className={`block overflow-hidden rounded-[22px] bg-[#10251c] p-2 shadow-2xl shadow-[#263e32]/25 sm:p-3 ${focusRing}`}>
              <img src="/dashboard-preview.jpg" alt="Example Scribe Log dashboard with church overview metrics, workspace navigation, and quick logs." width="1425" height="891" loading="lazy" decoding="async" className="block h-auto w-full rounded-xl" />
            </Link>
            <figcaption className="mt-3 text-sm text-[#263e32]">Scribe Log dashboard with sample data</figcaption>
          </figure>
        </div>
      </section>

      <section id="structure" aria-labelledby="structure-title" className="bg-[#081510] text-white">
        <div className="mx-auto max-w-[1460px] px-5 py-20 sm:px-9 lg:px-12 lg:py-28">
          <h2 id="structure-title" className="flex items-start gap-4 text-5xl font-black uppercase leading-[0.95] tracking-[-0.055em] sm:text-7xl">
            <Network aria-hidden className="mt-2 hidden shrink-0 text-[#d6ad58] sm:block" />
            Your church sets the structure.
          </h2>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/70">Start with headquarters and branches. Rename them and add levels to match how your church is organised.</p>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-white/15 md:grid-cols-3">
            {levels.map((title) => (
              <article key={title} className="bg-[#0d2018] p-6 sm:p-8">
                <Landmark aria-hidden className="mb-6 size-6 text-[#d6ad58]" />
                <h3 className="text-2xl font-bold sm:text-3xl">{title}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Access and installation" className="bg-[#eef2ea]">
        <div className="mx-auto grid max-w-[1460px] lg:grid-cols-2">
          <div className="relative isolate overflow-hidden bg-[#1d604b] p-7 text-white sm:p-12 lg:p-16">
            <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 -z-10 size-[520px] rounded-full border-[72px] border-white/5" />
            <ShieldCheck aria-hidden className="size-10 text-[#d6ad58]" />
            <h2 className="mt-8 text-5xl font-black uppercase leading-[0.92] tracking-[-0.055em] sm:text-6xl">Private by role.<br /><span className="text-white/65">Clear by design.</span></h2>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-white/80">Secure sign-in, role permissions, and activity history keep church records organised by workspace.</p>
            <ul className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/15">
              {["Secure sign-in", "Role permissions", "Activity history", "Workspace separation"].map((label) => (
                <li key={label} className="flex items-center gap-2 bg-[#194f3e] p-3 text-xs font-semibold sm:p-4"><Check aria-hidden className="size-4 shrink-0 text-[#d6ad58]" />{label}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-between gap-10 p-7 sm:p-12 lg:p-16">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#26705a]">Ready when ministry moves</p>
              <h2 className="mt-7 text-5xl font-black uppercase leading-[0.9] tracking-[-0.055em] sm:text-6xl">The record goes where you go.</h2>
              <p className="mt-6 max-w-lg text-[15px] leading-7 text-[#52685d]">Install Scribe Log on mobile, tablet or desktop. Continue the work from the office or a local church.</p>
            </div>
            <div>
              <p className="mb-5 flex items-center gap-3 text-sm text-[#52685d]"><CalendarDays aria-hidden className="size-5 text-[#26705a]" />A progressive web app built for everyday use</p>
              <Link to="/login" className={`inline-flex min-h-12 items-center gap-4 rounded-full bg-[#10251c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#26705a] ${focusRing}`}>Open your workspace <ArrowRight aria-hidden className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
