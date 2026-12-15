import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";
import { ScribeMark } from "./brand-mark";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26705a]";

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
          className="bg-[#eef4ed] px-5 pb-12 pt-16 [background-image:radial-gradient(ellipse_at_50%_0%,#fcfcf6_0%,#eef4ed_52%,#dce9df_100%)] sm:px-8 sm:pb-16 sm:pt-22 lg:pt-26"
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

          <figure id="dashboard-preview" className="mx-auto mt-12 max-w-5xl scroll-mt-8 sm:mt-16">
            <div className="overflow-hidden rounded-xl border border-[#b0c5b7] bg-white p-1.5 shadow-[0_20px_55px_rgba(23,63,53,0.13)] sm:rounded-2xl sm:p-2">
              <img
                src="/dashboard-preview.jpg"
                alt="Example Scribe Log dashboard with workspace navigation, a church overview, and shortcuts for common records."
                width="1425"
                height="891"
                decoding="async"
                className="block h-auto w-full rounded-lg sm:rounded-xl"
              />
            </div>
            <figcaption className="mt-4 text-center text-sm text-[#405a4d]">Scribe Log dashboard with sample data</figcaption>
          </figure>
        </section>

        <section aria-labelledby="landing-structure" className="mx-auto grid max-w-5xl gap-3 px-5 py-12 sm:px-8 md:grid-cols-[1fr_1.2fr] md:items-center md:gap-10 md:py-16">
          <h2 id="landing-structure" className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">Organise it your way.</h2>
          <p className="max-w-lg text-base leading-7 text-[#405a4d]">Start with headquarters and branches. Name your own levels and connect them the way your church works.</p>
        </section>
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
