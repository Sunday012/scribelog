import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpenText,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  Church,
  CircleDollarSign,
  FileCheck2,
  Landmark,
  Menu,
  Network,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Button } from "./ui/button";

const features = [
  { icon: UsersRound, title: "People & leadership", copy: "Keep members, ministers, staff, roles and access permissions connected across every unit." },
  { icon: CircleDollarSign, title: "Finance & accounts", copy: "Record income, expenses, payroll and purchase reports with a clear audit trail." },
  { icon: BookOpenText, title: "Church records", copy: "Preserve meetings, events, news, sanctions and documents in one dependable archive." },
  { icon: Boxes, title: "Assets & inventory", copy: "Know what each church owns, rents and manages—from land to ministry equipment." },
  { icon: CalendarDays, title: "Attendance & ministry", copy: "Follow services, events, assignments and ministry activity without scattered spreadsheets." },
  { icon: BarChart3, title: "Reports that guide", copy: "See the health of every area, district and assembly through useful, timely summaries." },
];

const hierarchy = [
  { label: "Field", note: "Central oversight", tone: "bg-[#173f35] text-white" },
  { label: "Area", note: "Regional coordination", tone: "bg-[#24624f] text-white" },
  { label: "District", note: "Local administration", tone: "bg-[#dcebe4] text-[#173f35]" },
  { label: "Assembly", note: "Everyday ministry", tone: "bg-white text-[#173f35]" },
];

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f8f5] text-[#17271f]">
      <header className="relative z-30 border-b border-[#dfe6e1]/80 bg-[#f6f8f5]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Scribe Log home" className="flex items-center gap-3">
            <BrandMark />
            <div><div className="font-display text-[17px] font-bold leading-none text-[#173f35]">Scribe Log</div><div className="mt-1 text-[8px] font-extrabold uppercase tracking-[0.2em] text-[#849189]">Church workspace</div></div>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[#5f6d65] md:flex" aria-label="Main navigation">
            <a href="#features" className="transition hover:text-[#1d684f]">Features</a>
            <a href="#structure" className="transition hover:text-[#1d684f]">Church structure</a>
            <a href="#security" className="transition hover:text-[#1d684f]">Security</a>
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            <Button asChild variant="ghost"><Link to="/login">Sign in</Link></Button>
            <Button asChild className="rounded-full px-5"><Link to="/login">Get started <ArrowRight className="size-4" /></Link></Button>
          </div>
          <Link to="/login" aria-label="Open sign in" className="grid size-10 place-items-center rounded-xl border border-[#d7dfd9] text-[#173f35] sm:hidden"><Menu className="size-5" /></Link>
        </div>
      </header>

      <main>
        <section className="relative">
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-48 -top-48 size-[620px] rounded-full bg-[#dceae2]/65 blur-3xl" />
            <div className="absolute -left-64 top-64 size-[520px] rounded-full bg-[#f0dfb4]/30 blur-3xl" />
            <div className="absolute inset-0 opacity-[0.035] [background-image:radial-gradient(circle_at_center,#173f35_1px,transparent_1px)] [background-size:25px_25px]" />
          </div>

          <div className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pb-28 lg:pt-24">
            <div className="max-w-[610px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cdded5] bg-white/80 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#26705a] shadow-sm">
                <Sparkles className="size-3.5 text-[#c6953f]" /> Built for connected church administration
              </div>
              <h1 className="font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-[#14271e] sm:text-[62px] lg:text-[72px]">
                One faithful record.<span className="mt-2 block text-[#26705a]">Every church unit.</span>
              </h1>
              <p className="mt-7 max-w-[560px] text-[16px] leading-7 text-[#65736b] sm:text-[18px] sm:leading-8">Bring people, finances, ministry, assets and reports together—from the Field office to the local Assembly.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-13 rounded-full px-6 text-[15px]"><Link to="/login">Start your church workspace <ArrowRight className="size-4" /></Link></Button>
                <Button asChild variant="outline" className="h-13 rounded-full bg-white/70 px-6 text-[15px]"><Link to="/dashboard">Explore the demo <ChevronRight className="size-4" /></Link></Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-[#718078]">
                {["Role-based access", "Works on mobile", "Installable PWA"].map((item) => <span key={item} className="flex items-center gap-2"><span className="grid size-5 place-items-center rounded-full bg-[#dcebe4] text-[#26705a]"><Check className="size-3" /></span>{item}</span>)}
              </div>
            </div>

            <DashboardPreview />
          </div>
        </section>

        <section className="border-y border-[#e1e7e3] bg-white/75">
          <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-y-8 px-5 py-8 sm:px-8 md:grid-cols-4">
            {[['4 levels', 'of church structure'], ['One source', 'for every record'], ['Secure roles', 'for staff access'], ['Always ready', 'on web and mobile']].map(([value, label]) => <div key={value} className="border-[#e1e7e3] px-4 text-center md:border-r md:last:border-0"><div className="text-lg font-bold text-[#173f35]">{value}</div><div className="mt-1 text-xs text-[#849087]">{label}</div></div>)}
          </div>
        </section>

        <section id="features" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
          <SectionHeading eyebrow="One connected workspace" title="The daily work of church administration, in one calm place." copy="Designed around the records your leaders already keep—made easier to find, update and understand." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, copy }, index) => <article key={title} className="group rounded-[22px] border border-[#dfe6e1] bg-white p-6 shadow-[0_2px_2px_rgba(23,63,53,0.02)] transition duration-300 hover:-translate-y-1 hover:border-[#bcd3c7] hover:shadow-[0_18px_50px_rgba(23,63,53,0.08)]"><div className={`grid size-11 place-items-center rounded-2xl ${index === 0 ? 'bg-[#173f35] text-white' : 'bg-[#e7f1ed] text-[#26705a]'}`}><Icon className="size-5" /></div><h3 className="mt-5 text-lg font-bold tracking-[-0.02em] text-[#1a2d24]">{title}</h3><p className="mt-2 text-sm leading-6 text-[#768279]">{copy}</p></article>)}
          </div>
        </section>

        <section id="structure" className="bg-[#173f35] text-white">
          <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.78fr_1.22fr] lg:items-center lg:gap-20 lg:py-28">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#dfbd6c]"><Network className="size-4" /> Built around your structure</div>
              <h2 className="max-w-lg text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">Every unit connected.<br />Each role respected.</h2>
              <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/60">Give leaders the view they need while maintaining a clear line from local assemblies to central administration.</p>
              <div className="mt-8 space-y-3">
                {["Separate workspaces linked by FAC codes", "Permissions for administrators, managers and helpers", "Reports that roll up without losing local detail"].map((item) => <div key={item} className="flex items-center gap-3 text-sm text-white/78"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-[#e5c36f]"><Check className="size-3.5" /></span>{item}</div>)}
              </div>
            </div>
            <div className="relative">
              <div className="absolute left-7 right-7 top-1/2 hidden h-px bg-white/15 sm:block" />
              <div className="relative grid gap-3 sm:grid-cols-4">
                {hierarchy.map(({ label, note, tone }, index) => <div key={label} className={`relative rounded-[20px] border border-white/10 p-5 shadow-xl ${tone}`}><span className="text-[10px] font-black uppercase tracking-[0.18em] opacity-50">0{index + 1}</span><div className="mt-9"><Church className="mb-4 size-6 opacity-80" /><div className="text-xl font-bold">{label}</div><div className="mt-1 text-[11px] opacity-60">{note}</div></div>{index < hierarchy.length - 1 && <span className="absolute -right-5 top-1/2 z-10 hidden size-7 -translate-y-1/2 place-items-center rounded-full bg-[#d3ad58] text-[#173f35] sm:grid"><ChevronRight className="size-4" /></span>}</div>)}
              </div>
            </div>
          </div>
        </section>

        <section id="security" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid overflow-hidden rounded-[28px] border border-[#dbe4de] bg-white shadow-[0_24px_80px_rgba(23,63,53,0.08)] lg:grid-cols-2">
            <div className="p-7 sm:p-12 lg:p-16">
              <div className="grid size-12 place-items-center rounded-2xl bg-[#e7f1ed] text-[#26705a]"><ShieldCheck className="size-6" /></div>
              <h2 className="mt-7 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Church records deserve thoughtful protection.</h2>
              <p className="mt-4 text-[15px] leading-7 text-[#718078]">Scribe Log is designed for controlled access, traceable activity and clean separation between church workspaces.</p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {["Role permissions", "Activity history", "Secure sign-in", "Workspace separation"].map((item) => <div key={item} className="flex items-center gap-2 rounded-xl bg-[#f4f7f4] px-3 py-3 text-xs font-bold text-[#4f6057]"><BadgeCheck className="size-4 text-[#26705a]" />{item}</div>)}
              </div>
            </div>
            <div className="relative min-h-[360px] overflow-hidden bg-[#e3eee8] p-7 sm:p-12">
              <div className="absolute -right-28 -top-24 size-80 rounded-full border-[52px] border-white/40" />
              <div className="relative mx-auto max-w-sm rounded-[24px] bg-[#173f35] p-5 text-white shadow-[0_30px_80px_rgba(23,63,53,0.28)] sm:mt-5 sm:p-7">
                <div className="flex items-center justify-between"><div className="flex items-center gap-3"><BrandMark inverse /><div><div className="text-sm font-bold">Secure access</div><div className="text-[10px] text-white/45">Ondo Field workspace</div></div></div><ShieldCheck className="size-5 text-[#e2bd68]" /></div>
                <div className="mt-8 space-y-3"><FakeField label="Email or username" /><FakeField label="Password" dots /></div>
                <div className="mt-5 flex items-center justify-between text-[10px] text-white/45"><span>Role-based authentication</span><span className="text-[#e5c36f]">Protected</span></div>
                <div className="mt-5 rounded-xl bg-[#d5ac55] py-3 text-center text-xs font-bold text-[#173f35]">Continue to Scribe Log</div>
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 lg:pb-28">
          <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[30px] bg-[#245f4d] px-6 py-14 text-center text-white sm:px-12 sm:py-20">
            <div className="absolute -left-20 -top-36 size-80 rounded-full border-[55px] border-white/[0.05]" /><div className="absolute -bottom-44 -right-16 size-96 rounded-full border-[65px] border-white/[0.05]" />
            <div className="relative"><Landmark className="mx-auto size-9 text-[#e5c36f]" /><h2 className="mx-auto mt-6 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">Ready for a clearer church record?</h2><p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/60 sm:text-base">Start with one workspace and grow across every unit of your church.</p><Button asChild className="mt-8 h-13 rounded-full bg-[#e3bd68] px-7 text-[#173f35] hover:bg-[#efcf88]"><Link to="/login">Open Scribe Log <ArrowRight className="size-4" /></Link></Button></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#dfe6e1] bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8"><div className="flex items-center gap-3"><BrandMark /><div><div className="text-sm font-bold text-[#173f35]">Scribe Log</div><div className="text-[10px] text-[#8a968f]">One faithful record.</div></div></div><div className="flex flex-wrap gap-5 text-xs font-semibold text-[#748078]"><a href="#features">Features</a><a href="#structure">Church structure</a><Link to="/login">Sign in</Link></div><p className="text-[11px] text-[#9aa49e]">© 2026 Scribe Log</p></div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return <div className="relative mx-auto w-full max-w-[680px] lg:mx-0"><div className="absolute -inset-6 rounded-[40px] bg-[#dfeae4]/70 blur-2xl" /><div className="relative overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-[0_35px_90px_rgba(23,63,53,0.16)]"><div className="flex items-center justify-between border-b border-[#e5eae7] bg-[#173f35] px-4 py-3 text-white sm:px-5"><div className="flex items-center gap-2.5"><BrandMark inverse /><div><div className="text-xs font-bold">Ondo Field</div><div className="text-[8px] text-white/40">Field workspace</div></div></div><div className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#d6ae58]" /><span className="size-2 rounded-full bg-white/20" /><span className="size-2 rounded-full bg-white/20" /></div></div><div className="grid grid-cols-[76px_1fr] sm:grid-cols-[122px_1fr]"><div className="border-r border-[#e7ebe8] bg-[#f7f9f7] p-2.5 sm:p-3"><div className="space-y-2">{['Overview','People','Finance','Assets','Records'].map((item,index)=><div key={item} className={`rounded-lg px-2 py-2 text-[8px] font-bold sm:text-[10px] ${index===0?'bg-[#dcebe4] text-[#26705a]':'text-[#929c96]'}`}>{item}</div>)}</div></div><div className="min-w-0 p-3 sm:p-5"><div className="flex items-center justify-between"><div><div className="text-[8px] text-[#9aa49e] sm:text-[10px]">Wednesday, 9 December</div><div className="mt-1 text-sm font-bold tracking-[-0.02em] text-[#20342a] sm:text-lg">Good morning, Samuel.</div></div><span className="rounded-lg bg-[#26705a] px-2.5 py-2 text-[8px] font-bold text-white sm:text-[10px]">+ Create</span></div><div className="mt-4 grid grid-cols-3 gap-2">{[['₦2.4m','Accounts'],['2,184','Members'],['24','Reports']].map(([value,label])=><div key={label} className="rounded-xl border border-[#e4e9e6] p-2.5 sm:p-3"><div className="text-xs font-extrabold text-[#21372c] sm:text-base">{value}</div><div className="mt-1 text-[7px] text-[#929c96] sm:text-[9px]">{label}</div></div>)}</div><div className="mt-3 grid grid-cols-[1.25fr_.75fr] gap-2"><div className="rounded-xl border border-[#e4e9e6] p-3"><div className="flex items-center justify-between text-[8px] font-bold text-[#4d5e55] sm:text-[10px]"><span>Financial activity</span><span className="text-[#26705a]">This year</span></div><div className="mt-5 flex h-16 items-end gap-1.5">{[36,58,43,72,52,80,64,88,73,92].map((height,index)=><span key={index} className={`flex-1 rounded-t-sm ${index===9?'bg-[#d2a951]':'bg-[#b9d5c7]'}`} style={{height:`${height}%`}} />)}</div></div><div className="rounded-xl bg-[#eff5f1] p-3"><div className="text-[8px] font-bold text-[#4d5e55] sm:text-[10px]">Quick logs</div><div className="mt-3 grid grid-cols-2 gap-1.5">{['Income','Expense','Journal','Register'].map((item)=><div key={item} className="rounded-lg bg-white px-1 py-2 text-center text-[6px] font-bold text-[#718078] shadow-sm sm:text-[8px]">{item}</div>)}</div></div></div></div></div></div><div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-xl border border-white bg-white px-3 py-2 shadow-xl"><span className="grid size-7 place-items-center rounded-lg bg-[#e4f0ea] text-[#26705a]"><FileCheck2 className="size-3.5" /></span><div><div className="text-[9px] font-bold text-[#294237]">Records synced</div><div className="text-[7px] text-[#94a099]">Across 18 assemblies</div></div></div></div>;
}

function SectionHeading({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return <div className="mx-auto max-w-3xl text-center"><div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#26705a]">{eyebrow}</div><h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.045em] text-[#172b21] sm:text-5xl">{title}</h2><p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-[#758179]">{copy}</p></div>;
}

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return <span className={`relative grid size-10 shrink-0 place-items-center rounded-xl shadow-sm ${inverse ? 'bg-white text-[#173f35]' : 'bg-[#173f35] text-white'}`}><span className="font-display text-xl font-black italic">S</span><span className="absolute bottom-1.5 right-1.5 size-1.5 rounded-full bg-[#d8aa58]" /></span>;
}

function FakeField({ label, dots = false }: { label: string; dots?: boolean }) {
  return <div><div className="mb-1.5 text-[10px] font-semibold text-white/55">{label}</div><div className="h-11 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-3 text-xs text-white/70">{dots ? '••••••••••' : 'admin@church.org'}</div></div>;
}
