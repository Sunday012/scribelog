import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpenText,
  Boxes,
  CalendarDays,
  Check,
  CircleDollarSign,
  Landmark,
  Network,
  ShieldCheck,
  Smartphone,
  UsersRound,
  Waypoints,
} from "lucide-react";
import { ScribeMark } from "./brand-mark";
import { cn } from "@/lib/utils";
import { connectedWorkspaceEnabled } from "@/lib/connected-workspace";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/app-store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#26705a]";
const sectionWidth = "mx-auto max-w-6xl px-5 sm:px-8";
const sectionHeading = "text-balance text-3xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-4xl lg:text-[3.4rem]";
const sections = [
  { title: "People", detail: "Members, ministers, staff and leadership", icon: UsersRound },
  { title: "Finance", detail: "Income, expenses, payroll and reports", icon: CircleDollarSign },
  { title: "Records", detail: "Meetings, documents, events and history", icon: BookOpenText },
  { title: "Assets", detail: "Land, buildings, equipment and inventory", icon: Boxes },
];
const levels = ["Main branch", "Optional custom levels", "Branches"];

/* ------------------------------------------------------------------ hooks */

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function useReducedMotion(staticOnShortScreen = false) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(staticOnShortScreen
      ? "(prefers-reduced-motion: reduce), (max-height: 600px)"
      : "(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [staticOnShortScreen]);
  return reduced;
}

function useInView<T extends Element>(options: IntersectionObserverInit = { threshold: 0.2 }) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), options);
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, inView] as const;
}

/** Fades and lifts its children in the first time they scroll into view. */
function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  const [shown, setShown] = useState(false);
  useEffect(() => { if (inView) setShown(true); }, [inView]);
  return (
    <div ref={ref} data-shown={shown} style={{ transitionDelay: `${delay}ms` }} className={cn("reveal", className)}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------- page */

type WorkspaceDestination = "/workspace-invitations" | "/dashboard" | "/login" | null;

export function LandingPage() {
  const destination = useWorkspaceDestination();
  return (
    <div className="min-h-screen bg-[#f7f8f4] text-[#102a21]">
      <FloatingNav destination={destination} />
      <main>
        <ZoomHero destination={destination} />
        <FeatureSections destination={destination} />
      </main>
      <footer className="bg-[#081510] text-white/70">
        <div className={`${sectionWidth} flex flex-wrap items-center justify-between gap-6 py-10 text-sm`}>
          <div>
            <Link to="/" className={`inline-flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight text-white ${focusRing}`}>
              <ScribeMark inverse className="size-8" />
              Scribe Log
            </Link>
            <p className="mt-2 text-white/55">One faithful record. Every church unit.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <span>© 2026 Scribe Log</span>
            <Link to="/pricing" className={`rounded-sm underline underline-offset-4 hover:text-white ${focusRing}`}>Pricing</Link>
            <Link to="/returning" className={`rounded-sm underline underline-offset-4 hover:text-white ${focusRing}`}>Existing workspace</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* --------------------------------------------- floating nav (Granola-style) */

function useWorkspaceDestination() {
  const [destination, setDestination] = useState<WorkspaceDestination>(null);
  useEffect(() => {
    let current: AbortController | null = null;
    const refresh = async () => {
      current?.abort();
      const request = new AbortController();
      current = request;
      try {
        // A connected workspace uses the Better Auth session on this origin.
        const response = await fetch("/api/auth/get-session", {
          credentials: "same-origin", cache: "no-store",
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]),
        });
        const session = response.ok ? await response.json() : null;
        if (!request.signal.aborted && typeof session?.user?.id === "string" && session.user.id) {
          if (!connectedWorkspaceEnabled) { setDestination("/workspace-invitations"); return; }
          const result = await fetch("/api/workspaces", {
            credentials: "same-origin", cache: "no-store",
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)]),
          });
          const membership = result.ok ? await result.json() : null;
          if (!request.signal.aborted && Array.isArray(membership?.workspaces)) {
            setDestination(membership.workspaces.length ? "/dashboard" : "/login");
          }
          return;
          return;
        }
      } catch { /* Guests still get the public navigation if auth is unavailable. */ }

      if (request.signal.aborted) return;
      const stored = useAppStore.getState().authSession;
      if (supabase && stored && !stored.userId.startsWith("demo-") && !stored.userId.startsWith("preview-")) {
        try {
          const { data, error } = await supabase.auth.getUser();
          if (!request.signal.aborted && !error && data.user?.id === stored.userId) {
            setDestination("/dashboard");
            return;
          }
        } catch { /* Don’t trust a stale browser session. */ }
      }
      if (!request.signal.aborted) setDestination(null);
    };
    void refresh();
    window.addEventListener("pageshow", refresh);
    return () => {
      current?.abort();
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return destination;
}

function FloatingNav({ destination }: { destination: WorkspaceDestination }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 sm:px-5">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-2xl border px-4 transition-all duration-500 ease-out sm:px-5",
          scrolled
            ? "mt-2.5 h-14 border-[#dfe6df] bg-[#fbfcf9]/85 shadow-[0_8px_30px_-12px_rgba(16,42,33,0.25)] backdrop-blur-xl sm:h-[60px]"
            : "mt-0 h-16 border-transparent bg-transparent sm:h-[76px]",
        )}
      >
        <Link to="/" className={`inline-flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight ${focusRing}`}>
          <ScribeMark className="size-8 shrink-0" />
          Scribe Log
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm text-[#2d4539] md:flex">
          <a href="#system" className={`rounded-sm transition hover:text-[#102a21] ${focusRing}`}>The system</a>
          <a href="#records" className={`rounded-sm transition hover:text-[#102a21] ${focusRing}`}>Records</a>
          <a href="#structure" className={`rounded-sm transition hover:text-[#102a21] ${focusRing}`}>Structure</a>
          <Link to="/pricing" className={`rounded-sm transition hover:text-[#102a21] ${focusRing}`}>Pricing</Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/pricing" className={`hidden rounded-sm px-1 py-2 text-sm font-medium text-[#2d4539] min-[380px]:inline-flex md:hidden ${focusRing}`}>Pricing</Link>
          {!destination && <Link to="/returning" className={`hidden rounded-full border border-[#cad8ce] bg-white/60 px-4 py-2 text-sm font-medium transition hover:bg-white sm:inline-flex ${focusRing}`}>
            Sign in
          </Link>}
          <Link
            to={destination ?? "/login"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors duration-500 sm:px-4",
              destination || scrolled ? "bg-[#26705a] text-white hover:bg-[#1d5a48]" : "bg-[#e9ede6] text-[#102a21] hover:bg-[#dde5dc]",
              focusRing,
            )}
          >
            {destination ? "Open workspace" : "Get started"}
            {destination && <ArrowRight aria-hidden="true" className="hidden size-4 sm:block" />}
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------ framed dashboard reveal */

function ZoomHero({ destination }: { destination: WorkspaceDestination }) {
  const reduced = useReducedMotion(true);
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const deviceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;

    const render = () => {
      frame = 0;
      const section = sectionRef.current;
      const device = deviceRef.current;
      if (!section || !device) return;

      const stage = stageRef.current;
      if (!stage) return;

      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      const travel = section.offsetHeight - vh;
      const p = clamp(-section.getBoundingClientRect().top / Math.max(1, travel));

      const rise = ease(clamp(p / 0.60));
      const settle = easeInOut(clamp((p - 0.55) / 0.22));

      // Fit the entire framed preview between the navigation and its caption.
      // Never enlarge the image beyond its natural layout size to fill the screen.
      const h = device.offsetHeight;
      const fit = Math.min(1, (vw - 32) / device.offsetWidth, (vh - 192) / h);
      const startScale = fit * (vw < 640 ? 0.86 : 0.74);
      const scale = lerp(startScale, fit, rise);
      const startY = vh * (vw < 640 ? 0.80 : 0.76) + (h * startScale) / 2 - vh / 2;
      const y = lerp(startY, 10, rise);
      const tilt = lerp(18, 0, rise);
      device.style.transform = `translate3d(-50%, calc(-50% + ${y}px), 0) perspective(1400px) rotateX(${tilt}deg) scale(${scale})`;

      const copy = copyRef.current;
      if (copy) {
        const t = clamp(p / 0.28);
        copy.style.opacity = String(1 - t);
        copy.style.transform = `translate3d(0, ${-70 * t}px, 0) scale(${1 - 0.06 * t})`;
        copy.style.filter = `blur(${8 * t}px)`;
        copy.style.visibility = t >= 1 ? "hidden" : "visible";
      }

      if (backdropRef.current) {
        backdropRef.current.style.transform = `scale(${1 + 0.045 * rise})`;
        backdropRef.current.style.opacity = String(1 - 0.18 * rise);
      }
      if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp(p / 0.06));
      if (captionRef.current) {
        captionRef.current.style.opacity = String(settle);
        captionRef.current.style.visibility = settle > 0 ? "visible" : "hidden";
        captionRef.current.style.transform = `translate3d(-50%, ${24 * (1 - settle)}px, 0)`;
      }
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    render();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [reduced]);

  const copy = (
    <div ref={copyRef} className="relative z-10 flex flex-col items-center text-center will-change-transform">
      <span className="hero-in rounded-full border border-[#dfe6df] bg-white/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1d3a2e] shadow-sm backdrop-blur">
        For main branches, districts &amp; every branch
      </span>
      <h1 id="landing-title" className="hero-in mt-7 text-balance text-[clamp(2.9rem,8.4vw,6.6rem)] font-semibold leading-[0.95] tracking-[-0.055em] [animation-delay:80ms]">
        Your church, in one place
      </h1>
      <p className="hero-in mt-6 max-w-xl text-pretty text-lg leading-8 text-[#3d5649] sm:text-[1.35rem] sm:leading-9 [animation-delay:160ms]">
        People, finance and records in one faithful workspace — from your main branch to every local unit.
      </p>
      <div className="hero-in mt-9 flex flex-wrap items-center justify-center gap-3 [animation-delay:240ms]">
        <Link to={destination ?? "/login"} className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#102a21] px-6 text-base font-medium text-white transition hover:bg-[#26705a] ${focusRing}`}>
          {destination ? "Open workspace" : "Activate your church"}
        </Link>
        <a href="#system" className={`inline-flex min-h-[52px] items-center justify-center rounded-full border border-[#dfe6df] bg-white px-6 text-base font-medium transition hover:bg-[#eef3ee] ${focusRing}`}>
          Explore the system
        </a>
      </div>
    </div>
  );

  const device = (
    <div
      ref={deviceRef}
      className={cn(
        "w-full max-w-[min(1080px,92vw)] bg-[#102a21] p-2 shadow-[0_40px_120px_-30px_rgba(16,42,33,0.55)] ring-1 ring-black/10 sm:p-3",
        reduced ? "relative mx-auto mt-14 rounded-[28px]" : "absolute left-1/2 top-1/2 origin-center rounded-[34px] will-change-transform",
      )}
      style={reduced ? undefined : { transform: "translate3d(-50%, 120vh, 0)" }}
    >
      <span aria-hidden className="absolute left-1/2 top-[5px] size-1.5 -translate-x-1/2 rounded-full bg-white/25 sm:top-[7px]" />
      <div className="overflow-hidden rounded-[24px] bg-white">
        <img
          src="/dashboard-preview.jpg"
          alt="Scribe Log dashboard with church overview metrics, workspace navigation and quick logs (sample data)."
          width="1425"
          height="891"
          fetchPriority="high"
          decoding="async"
          className="block h-auto w-full"
        />
      </div>
    </div>
  );

  const backdrop = <div ref={backdropRef} aria-hidden="true" className="hero-backdrop pointer-events-none absolute inset-0" />;

  if (reduced) {
    return (
      <section aria-labelledby="landing-title" className="relative overflow-hidden bg-[#eef1ec] px-5 pb-16 pt-28 sm:pt-36">
        {backdrop}
        {copy}
        {device}
      </section>
    );
  }

  return (
    <section ref={sectionRef} aria-labelledby="landing-title" className="relative h-[210svh] bg-[#eef1ec]">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {backdrop}

        <div className="absolute inset-x-0 top-[17vh] px-5 sm:top-[19vh]">{copy}</div>

        {device}

        <div ref={captionRef} className="invisible absolute bottom-8 left-1/2 z-20 flex items-center gap-3 whitespace-nowrap rounded-full bg-[#102a21]/90 py-2 pl-4 pr-2 text-sm text-white opacity-0 shadow-lg backdrop-blur">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#8fd6b4] opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-[#8fd6b4]" /></span>
          Know what is happening now
          <Link to="/dashboard" className={`inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25 ${focusRing}`}>
            Open <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>

        <div ref={hintRef} aria-hidden className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/60 bg-white/70 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#4b6357] backdrop-blur">
          Scroll for more
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------- live record demo (Granola-style) */

type RecordLine = { kind: "h" | "b" | "s"; text: string };
const roughNotes = ["attendance 214, 38 visitors", "offering + tithe ₦412k", "choir needs 2 new mics"];
const organised: RecordLine[] = [
  { kind: "h", text: "Attendance" },
  { kind: "b", text: "214 present, 38 first-time visitors" },
  { kind: "s", text: "Visitor follow-up list sent to ushering unit" },
  { kind: "h", text: "Finance" },
  { kind: "b", text: "Offering and tithe: ₦412,000 recorded" },
  { kind: "s", text: "Receipt #0482 filed to finance ledger" },
  { kind: "h", text: "Assets" },
  { kind: "b", text: "Choir requests 2 wireless microphones" },
  { kind: "s", text: "Added to equipment requests for approval" },
  { kind: "h", text: "Next steps" },
  { kind: "b", text: "Pastor Ade: approve microphone purchase" },
  { kind: "b", text: "Treasurer: submit monthly return by Friday" },
];

type Phase = "typing" | "organising" | "done";

function RecordDemo({ active, reduced }: { active: boolean; reduced: boolean }) {
  const [phase, setPhase] = useState<Phase>(reduced ? "done" : "typing");
  const [typed, setTyped] = useState(0); // characters typed across all rough notes
  const [shown, setShown] = useState(reduced ? organised.length : 0); // organised lines revealed
  const totalChars = roughNotes.reduce((n, line) => n + line.length, 0);

  useEffect(() => {
    if (reduced || !active) return;
    let timer: ReturnType<typeof setTimeout>;
    if (phase === "typing") {
      if (typed < totalChars) timer = setTimeout(() => setTyped((n) => n + 1), 38 + Math.random() * 45);
      else timer = setTimeout(() => setPhase("organising"), 900);
    } else if (phase === "organising") {
      if (shown < organised.length) timer = setTimeout(() => setShown((n) => n + 1), organised[shown]?.kind === "h" ? 360 : 240);
      else timer = setTimeout(() => setPhase("done"), 700);
    } else {
      timer = setTimeout(() => { setTyped(0); setShown(0); setPhase("typing"); }, 5200);
    }
    return () => clearTimeout(timer);
  }, [active, reduced, phase, typed, shown, totalChars]);

  let remaining = typed;
  const typedLines = roughNotes.map((line) => {
    const take = Math.max(0, Math.min(line.length, remaining));
    remaining -= line.length;
    return line.slice(0, take);
  });
  const caretLine = typedLines.findIndex((line, i) => line.length < roughNotes[i].length);
  const showOrganised = phase !== "typing";

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      {/* Layered art panels behind the window */}
      <div aria-hidden className="absolute -left-6 top-14 bottom-24 w-28 rounded-sm bg-[#d6ad58] sm:-left-10" />
      <div aria-hidden className="absolute -right-4 -top-6 h-[78%] w-[72%] overflow-hidden rounded-sm sm:-right-10">
        <img src="/church-hero.webp" alt="" className="size-full object-cover object-right saturate-[1.15]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,rgba(16,42,33,0.1),rgba(16,42,33,0.55))]" />
      </div>
      <div aria-hidden className="absolute -bottom-6 -left-2 h-28 w-[64%] rounded-sm bg-[#102a21] [background-image:radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:9px_9px] sm:-left-6" />

      <div className="relative flex min-h-[540px] flex-col rounded-xl border border-[#e3e6dc] bg-[#f6f5ef] p-6 shadow-[0_30px_80px_-30px_rgba(16,42,33,0.45)] sm:p-7">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <p className="mt-6 text-[1.4rem] font-medium tracking-[-0.02em]">Sunday service · Ondo Field</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-[#506457]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcdfd5] px-2.5 py-1"><CalendarDays aria-hidden className="size-3.5" /> Today</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcdfd5] px-2.5 py-1"><UsersRound aria-hidden className="size-3.5" /> 3 units</span>
        </div>

        <div className="relative mt-5 flex-1 text-[13px] leading-6">
          {phase === "organising" && (
            <div className="absolute -inset-x-2 -top-1 z-10 flex items-center gap-2 rounded-full border border-[#e2e5dc] bg-white px-3 py-1.5 text-xs text-[#405a4d] shadow-sm">
              <span className="size-3.5 animate-spin rounded-full border-2 border-[#26705a] border-t-transparent" />
              Organising record
            </div>
          )}

          {!showOrganised ? (
            <div className="space-y-3 text-[#1e3329]">
              {typedLines.map((line, i) =>
                line.length > 0 || i === caretLine ? (
                  <p key={i}>
                    {line}
                    {i === caretLine && <span className="caret ml-px inline-block h-[1.05em] w-px translate-y-[2px] bg-[#26705a]" />}
                  </p>
                ) : null,
              )}
            </div>
          ) : (
            <div className={cn("space-y-0.5", phase === "organising" && "pt-9")}>
              {organised.slice(0, shown).map((line, i) => (
                <p
                  key={i}
                  className={cn(
                    "record-line",
                    line.kind === "h" && "mt-3 text-[12px] font-semibold text-[#102a21] first:mt-0",
                    line.kind === "b" && "pl-3 text-[#1e3329] before:mr-1.5 before:content-['•']",
                    line.kind === "s" && "pl-7 text-[#6a7d72] before:mr-1.5 before:content-['–']",
                    i === shown - 1 && phase === "organising" && "record-fresh",
                  )}
                >
                  {line.text}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-center">
          {phase === "typing" ? (
            <span className="inline-flex items-center gap-2.5 rounded-full border border-[#e2e5dc] bg-white px-4 py-2 text-sm text-[#405a4d] shadow-sm">
              <span aria-hidden className="flex h-4 items-center gap-[3px]">
                {[0, 1, 2, 3].map((b) => <span key={b} className="eq-bar w-[3px] rounded-full bg-[#102a21]" style={{ animationDelay: `${b * 120}ms` }} />)}
              </span>
              Taking notes
            </span>
          ) : (
            <span className="inline-flex rounded-full border border-[#e2e5dc] bg-white p-1 text-xs shadow-sm">
              <span className="rounded-full px-3 py-1 text-[#6a7d72]">My notes</span>
              <span className={cn("rounded-full px-3 py-1 transition-colors duration-500", phase === "done" ? "bg-[#102a21] text-white" : "text-[#405a4d]")}>Organised</span>
            </span>
          )}
        </div>
      </div>

      {/* Branch phone, like a live feed coming in */}
      <div className="absolute -bottom-10 -right-3 w-[120px] rounded-[20px] bg-[#0c1712] p-1.5 shadow-2xl sm:-right-8 sm:w-[136px]">
        <div className="overflow-hidden rounded-[15px]">
          <img src="/church-hero.webp" alt="" className="h-[150px] w-full object-cover object-[72%_center] sm:h-[170px]" />
          <div className="bg-[#173f35] px-2.5 py-2 text-[10px] leading-tight text-white">
            <span className="mb-0.5 flex items-center gap-1 font-semibold text-[#8fd6b4]"><span className="size-1.5 rounded-full bg-[#8fd6b4]" /> Synced</span>
            Ilesa branch
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- sections */

function FeatureSections({ destination }: { destination: WorkspaceDestination }) {
  const reduced = useReducedMotion();
  const [demoRef, demoInView] = useInView<HTMLDivElement>({ threshold: 0.35 });

  return (
    <>
      <section id="system" aria-labelledby="features-title" className="relative z-10 bg-[#f7f8f4]">
        <div className={`${sectionWidth} grid items-center gap-8 py-16 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-12 md:py-24 lg:gap-16 lg:py-28`}>
          <Reveal>
            <p className="text-sm font-medium text-[#26705a]">The whole church, in view</p>
            <h2 id="features-title" className={`mt-3 ${sectionHeading}`}>
              Less chasing.<br /><span className="text-[#59776a]">More knowing.</span>
            </h2>
            <p className="mt-4 max-w-sm text-base leading-7 text-[#52685d]">Stop piecing ministry together from chats, paper files and scattered spreadsheets.</p>
          </Reveal>
          <ul className="divide-y divide-[#e0e9e0] border-y border-[#dbe6dc]">
            {sections.map(({ title, detail, icon: Icon }, i) => (
              <li key={title}>
                <Reveal delay={i * 90} className="group flex items-center gap-4 py-5">
                  <span className="text-xs tabular-nums text-[#7c8f84]">0{i + 1}</span>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-[#cfdcd2] text-[#26705a] transition group-hover:bg-[#26705a] group-hover:text-white">
                    <Icon aria-hidden className="size-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-x-6">
                    <h3 className="min-w-28 text-xl font-semibold tracking-[-0.02em]">{title}</h3>
                    <p className="text-sm leading-5 text-[#52685d]">{detail}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="records" aria-labelledby="records-title" className="relative bg-white">
        <div className={`${sectionWidth}`}>
          <div className="relative grid gap-16 border-x border-dashed border-[#dfe4dc] px-0 py-20 md:py-28 lg:grid-cols-2 lg:gap-10 lg:px-10">
            <div className="lg:py-16">
              <Reveal>
                <h2 id="records-title" className="text-balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.05em] sm:text-6xl">
                  Effortless notes,<br />organised instantly.
                </h2>
              </Reveal>
              <ul className="mt-12 divide-y divide-[#e7ebe4] border-y border-[#e7ebe4]">
                {[
                  { icon: Smartphone, lead: "Log from any phone", rest: ", the record shapes itself" },
                  { icon: ShieldCheck, lead: "Private by role", rest: ", easy to share up the line" },
                  { icon: Waypoints, lead: "Works for main branches, districts", rest: " and every branch in between" },
                ].map(({ icon: Icon, lead, rest }, i) => (
                  <li key={lead}>
                    <Reveal delay={i * 110} className="flex items-center gap-4 py-6 text-[15px] text-[#2d4539]">
                      <Icon aria-hidden className="size-7 shrink-0 text-[#102a21]" strokeWidth={1.5} />
                      <span><strong className="font-semibold text-[#102a21]">{lead}</strong>{rest}</span>
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
            <div ref={demoRef} className="lg:sticky lg:top-24 lg:self-start lg:py-8">
              <RecordDemo active={demoInView} reduced={reduced} />
            </div>
          </div>
        </div>
      </section>

      <section id="structure" aria-labelledby="structure-title" className="bg-[#081510] text-white">
        <div className={`${sectionWidth} py-16 md:py-24`}>
          <Reveal>
            <Network aria-hidden className="mb-4 size-6 text-[#d6ad58]" />
            <h2 id="structure-title" className={sectionHeading}>Your church sets the structure.</h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/75">Start with a main branch and local branches. Rename them and add levels to match how your church is organised.</p>
          </Reveal>
          <div className="mt-9 grid gap-px overflow-hidden rounded-xl border border-white/15 bg-white/15 sm:grid-cols-3">
            {levels.map((title, i) => (
              <Reveal key={title} delay={i * 120} className="h-full">
                <article className="flex h-full flex-col gap-6 bg-[#10251c] p-5 transition hover:bg-[#143026] sm:p-7">
                  <Landmark aria-hidden className="size-5 shrink-0 text-[#d6ad58]" />
                  <h3 className="text-xl font-semibold">{title}</h3>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Access and installation" className="bg-[#eef2ea]">
        <div className={`${sectionWidth} grid gap-4 py-16 md:grid-cols-2 md:py-24`}>
          <Reveal className="h-full">
            <div className="h-full rounded-2xl bg-[#173f35] p-6 text-white sm:p-8">
              <ShieldCheck aria-hidden className="size-7 text-[#d6ad58]" />
              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">Private by role.<br /><span className="text-white/70">Clear by design.</span></h2>
              <p className="mt-6 max-w-md text-[15px] leading-7 text-white/80">Secure sign-in, role permissions, and activity history keep church records organised by workspace.</p>
              <ul className="mt-7 grid gap-x-3 gap-y-2 min-[380px]:grid-cols-2">
                {["Secure sign-in", "Role permissions", "Activity history", "Workspace separation"].map((label) => (
                  <li key={label} className="flex items-center gap-2 text-sm"><Check aria-hidden className="size-4 shrink-0 text-[#d6ad58]" />{label}</li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={120} className="h-full">
            <div className="flex h-full flex-col justify-between gap-7 rounded-2xl border border-[#dbe6dc] bg-[#f7f8f4] p-6 sm:p-8">
              <div>
                <CalendarDays aria-hidden className="size-7 text-[#26705a]" />
                <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">The record goes where you go.</h2>
                <p className="mt-4 max-w-lg text-[15px] leading-7 text-[#52685d]">Install Scribe Log on mobile, tablet or desktop. Continue the work from the office or a local church.</p>
              </div>
              <div>
                <Link to={destination ?? "/login"} className={`group inline-flex min-h-12 items-center gap-4 rounded-full bg-[#10251c] py-2 pl-5 pr-2 text-sm font-semibold text-white hover:bg-[#26705a] ${focusRing}`}>
                  {destination ? "Open workspace" : "Get started"}
                  <span className="grid size-8 place-items-center rounded-full bg-[#d6ad58] text-[#10251c] transition group-hover:translate-x-0.5"><ArrowRight aria-hidden className="size-4" /></span>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
