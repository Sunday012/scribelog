import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, BookOpenText, Boxes, CalendarDays, Check, CircleDollarSign, Landmark, Network, ShieldCheck, UsersRound } from "lucide-react";
import { ScribeMark } from "./brand-mark";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26705a]";
const sectionWidth = "mx-auto max-w-6xl px-5 sm:px-8";
const sectionHeading = "text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-4xl lg:text-5xl";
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
        <div className={`${sectionWidth} flex h-16 items-center justify-between gap-4 sm:h-[72px]`}>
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
          className="border-b border-[#dce7dc] bg-[#edf3eb] px-5 py-14 [background-image:radial-gradient(ellipse_at_50%_5%,#fcfcf6_10%,#edf3eb_70%,#e3ede4_100%)] sm:px-8 sm:py-[72px] lg:py-22"
        >
          <div className="mx-auto max-w-4xl text-center">
            <h1 id="landing-title" className="text-balance text-[clamp(2.65rem,6.25vw,5.25rem)] font-semibold leading-[1.02] tracking-[-0.05em]">
              Your church, in one place.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-[#405a4d] sm:text-lg sm:leading-8">
              Manage your people, finances, and records in one workspace, from headquarters to every branch.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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
        <div className={`${sectionWidth} flex flex-wrap items-center justify-between gap-4 py-6 text-sm text-[#405a4d]`}>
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
      <section id="system" aria-labelledby="features-title" className="bg-[#f7f8f4]">
        <div className={`${sectionWidth} grid items-center gap-7 py-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-10 md:py-16 lg:gap-16 lg:py-20`}>
          <div>
            <p className="text-sm font-medium text-[#26705a]">The whole church, in view</p>
            <h2 id="features-title" className={`mt-3 ${sectionHeading}`}>
              Less chasing.<br /><span className="text-[#59776a]">More knowing.</span>
            </h2>
            <p className="mt-4 max-w-sm text-base leading-7 text-[#52685d]">Keep your church’s work together across teams and locations.</p>
          </div>
          <ul className="divide-y divide-[#e0e9e0] overflow-hidden rounded-2xl border border-[#dbe6dc] bg-white px-4 sm:px-5">
            {sections.map(({ title, detail, icon: Icon }) => (
              <li key={title} className="flex items-center gap-3 py-3.5 sm:gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e7f0e9] text-[#26705a]"><Icon aria-hidden className="size-[18px]" /></span>
                <div className="min-w-0 flex-1 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-4">
                  <h3 className="min-w-20 text-base font-semibold">{title}</h3>
                  <p className="text-sm leading-5 text-[#52685d]">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="records" aria-labelledby="dashboard-title" className="bg-[#f0e1b8] text-[#10251c]">
        <div id="dashboard-preview" className={`${sectionWidth} scroll-mt-4 py-12 md:py-16 lg:py-20`}>
          <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row md:items-end md:gap-8">
            <div>
              <p className="text-sm font-medium text-[#52613d]">The command view</p>
              <h2 id="dashboard-title" className={`mt-3 ${sectionHeading}`}>Know what is happening now.</h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-[#263e32]">See people, church units, attendance, finance and reporting in one dashboard.</p>
          </div>
          <figure>
            <Link to="/dashboard" aria-label="Open the Scribe Log dashboard" className={`block overflow-hidden rounded-2xl bg-[#173f35] p-1.5 shadow-xl shadow-[#263e32]/15 sm:p-2 ${focusRing}`}>
              <img src="/dashboard-preview.jpg" alt="Example Scribe Log dashboard with church overview metrics, workspace navigation, and quick logs." width="1425" height="891" loading="lazy" decoding="async" className="block h-auto w-full rounded-xl" />
            </Link>
            <figcaption className="mt-3 text-sm text-[#263e32]">Scribe Log dashboard with sample data</figcaption>
          </figure>
        </div>
      </section>

      <section id="structure" aria-labelledby="structure-title" className="bg-[#081510] text-white">
        <div className={`${sectionWidth} py-12 md:py-16 lg:py-20`}>
          <Network aria-hidden className="mb-4 size-6 text-[#d6ad58]" />
          <h2 id="structure-title" className={sectionHeading}>
            Your church sets the structure.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/75">Start with headquarters and branches. Rename them and add levels to match how your church is organised.</p>
          <div className="mt-7 grid gap-px overflow-hidden rounded-xl border border-white/15 bg-white/15 sm:grid-cols-3">
            {levels.map((title) => (
              <article key={title} className="flex items-center gap-3 bg-[#10251c] p-4 sm:p-5">
                <Landmark aria-hidden className="size-5 shrink-0 text-[#d6ad58]" />
                <h3 className="text-base font-semibold">{title}</h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Access and installation" className="bg-[#eef2ea]">
        <div className={`${sectionWidth} grid gap-4 py-12 md:grid-cols-2 md:py-16 lg:py-20`}>
          <div className="rounded-2xl bg-[#173f35] p-6 text-white sm:p-8">
            <ShieldCheck aria-hidden className="size-7 text-[#d6ad58]" />
            <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">Private by role.<br /><span className="text-white/75">Clear by design.</span></h2>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-white/80">Secure sign-in, role permissions, and activity history keep church records organised by workspace.</p>
            <ul className="mt-7 grid gap-x-3 gap-y-2 min-[380px]:grid-cols-2">
              {["Secure sign-in", "Role permissions", "Activity history", "Workspace separation"].map((label) => (
                <li key={label} className="flex items-center gap-2 text-sm"><Check aria-hidden className="size-4 shrink-0 text-[#d6ad58]" />{label}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-between gap-7 rounded-2xl border border-[#dbe6dc] bg-[#f7f8f4] p-6 sm:p-8">
            <div>
              <CalendarDays aria-hidden className="size-7 text-[#26705a]" />
              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">The record goes where you go.</h2>
              <p className="mt-4 max-w-lg text-[15px] leading-7 text-[#52685d]">Install Scribe Log on mobile, tablet or desktop. Continue the work from the office or a local church.</p>
            </div>
            <div>
              <Link to="/login" className={`inline-flex min-h-12 items-center gap-4 rounded-full bg-[#10251c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#26705a] ${focusRing}`}>Open your workspace <ArrowRight aria-hidden className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
