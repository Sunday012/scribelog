import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, BookOpenText, Boxes, CalendarDays, Check, ChevronRight, CircleDollarSign, FileCheck2, Landmark, Menu, Network, ShieldCheck, UsersRound } from "lucide-react";

const modules = [
  { number: "01", icon: UsersRound, title: "People", note: "Members, ministers, staff and leadership" },
  { number: "02", icon: CircleDollarSign, title: "Finance", note: "Income, expenses, payroll and reports" },
  { number: "03", icon: BookOpenText, title: "Records", note: "Meetings, documents, events and history" },
  { number: "04", icon: Boxes, title: "Assets", note: "Land, buildings, equipment and inventory" },
];

const hierarchy = ["FIELD", "AREA", "DISTRICT", "ASSEMBLY"];

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#f0f3eb] text-[#10251c]">
      <div className="bg-[#d6ad58] px-4 py-2 text-center text-[10px] font-black uppercase tracking-[0.18em] text-[#173f35] sm:text-[11px]">Scribe Log is now ready for connected church administration <span className="ml-2">→</span></div>

      <header className="relative z-30 bg-[#07130f] text-white">
        <div className="mx-auto flex h-[78px] max-w-[1460px] items-center justify-between px-5 sm:px-9 lg:px-12">
          <Link to="/" aria-label="Scribe Log home" className="flex items-center gap-3"><BrandMark /><div className="text-[17px] font-extrabold tracking-[-0.03em]">Scribe Log</div></Link>
          <nav className="hidden items-center gap-10 text-[11px] font-bold uppercase tracking-[0.14em] text-white/58 lg:flex" aria-label="Main navigation"><a href="#system" className="transition hover:text-white">The system</a><a href="#structure" className="transition hover:text-white">Church structure</a><a href="#records" className="transition hover:text-white">Records</a></nav>
          <div className="hidden items-center gap-5 lg:flex"><Link to="/login" className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/70 transition hover:text-white">Sign in</Link><Link to="/login" className="group flex h-11 items-center gap-3 rounded-full bg-[#d6ad58] px-5 text-[11px] font-black uppercase tracking-[0.1em] text-[#173f35] transition hover:bg-[#ebca82]">Open workspace <ArrowRight className="size-4 transition group-hover:translate-x-1" /></Link></div>
          <Link to="/login" aria-label="Open sign in" className="grid size-10 place-items-center rounded-full border border-white/20 lg:hidden"><Menu className="size-5" /></Link>
        </div>
      </header>

      <main>
        <section className="relative min-h-[calc(100svh-110px)] overflow-hidden bg-[#07130f] text-white">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(rgba(255,255,255,.45)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.45)_1px,transparent_1px)] [background-size:72px_72px]" />
            <div className="absolute -left-48 bottom-[-220px] size-[620px] rounded-full bg-[#145541] blur-[120px]" />
            <div className="absolute right-[5%] top-[18%] hidden size-[460px] rounded-full bg-[#174b3b]/35 blur-[100px] lg:block" />
          </div>

          <div className="relative mx-auto flex min-h-[calc(100svh-110px)] max-w-[1460px] flex-col px-5 pb-6 pt-10 sm:px-9 lg:px-12 lg:pt-6">
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
              <span>Church administration / reimagined</span>
              <span className="hidden sm:block">Field · Area · District · Assembly</span>
            </div>

            <div className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.08fr_.92fr] lg:gap-6 lg:py-10">
              <div className="relative z-10">
                <div className="mb-6 flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.22em] text-[#d6ad58]">
                  <span className="h-px w-10 bg-[#d6ad58]" />One connected record
                </div>
                <h1 className="max-w-[780px] text-[16vw] font-black uppercase leading-[0.8] tracking-[-0.075em] sm:text-[11vw] lg:text-[clamp(74px,6.2vw,108px)]">
                  Church work,<br />
                  <span className="text-[#d7e4dc]">clearly kept.</span>
                </h1>
                <p className="mt-8 max-w-[520px] text-[15px] leading-7 text-white/58 sm:text-[17px]">
                  One living system for your people, finances, ministry, assets and institutional memory.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link to="/login" className="group flex h-13 w-fit items-center gap-4 rounded-full bg-[#d6ad58] px-6 text-[11px] font-black uppercase tracking-[0.13em] text-[#10251c] transition hover:bg-[#ebca82]">
                    Start the record <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                  </Link>
                  <Link to="/dashboard" className="flex h-13 w-fit items-center gap-3 rounded-full border border-white/18 px-6 text-[11px] font-black uppercase tracking-[0.13em] text-white transition hover:bg-white hover:text-[#10251c]">
                    See it working
                  </Link>
                </div>
              </div>

              <HeroOrbit />
            </div>

            <div className="grid border-t border-white/12 sm:grid-cols-[1fr_auto] sm:items-end">
              <div className="grid grid-cols-3 divide-x divide-white/12 py-5 sm:max-w-[640px]">
                {[["18", "Assemblies"], ["2,184", "People"], ["1", "Faithful record"]].map(([value, label]) => (
                  <div key={label} className="px-3 first:pl-0 sm:px-7">
                    <div className="text-2xl font-black tracking-[-0.05em] text-white sm:text-4xl">{value}</div>
                    <div className="mt-1 text-[8px] font-bold uppercase tracking-[0.16em] text-white/35 sm:text-[9px]">{label}</div>
                  </div>
                ))}
              </div>
              <a href="#system" className="hidden items-center gap-3 pb-6 text-[9px] font-bold uppercase tracking-[0.17em] text-white/40 transition hover:text-white sm:flex">
                Scroll to discover <span className="grid size-8 place-items-center rounded-full border border-white/18"><ArrowDown className="size-3.5" /></span>
              </a>
            </div>
          </div>
        </section>

        <section id="system" className="bg-[#f0f3eb]"><div className="mx-auto max-w-[1460px] px-5 py-20 sm:px-9 lg:px-12 lg:py-32"><div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20"><div className="lg:sticky lg:top-10 lg:self-start"><div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#26705a]">The whole church, in view</div><h2 className="mt-5 text-5xl font-black uppercase leading-[0.9] tracking-[-0.065em] sm:text-7xl lg:text-[84px]">Less chasing.<br /><span className="text-[#789387]">More knowing.</span></h2><p className="mt-7 max-w-md text-[15px] leading-7 text-[#64756b]">Stop piecing together ministry from chats, paper files and scattered spreadsheets. Scribe Log makes the record visible.</p></div><div className="border-t border-[#b9c6be]">{modules.map(({ number, icon: Icon, title, note }) => <div key={title} className="group grid grid-cols-[42px_1fr_auto] items-center gap-3 border-b border-[#b9c6be] py-6 transition hover:bg-[#e4ebe5] sm:grid-cols-[70px_1fr_1fr_auto] sm:gap-6 sm:px-4 sm:py-8"><div className="text-[10px] font-black tracking-[0.16em] text-[#87978e]">{number}</div><div className="flex items-center gap-4"><span className="grid size-11 place-items-center rounded-full border border-[#9db0a5] text-[#26705a] transition group-hover:bg-[#173f35] group-hover:text-white"><Icon className="size-5" /></span><span className="text-2xl font-black uppercase tracking-[-0.04em] sm:text-4xl">{title}</span></div><div className="hidden text-sm text-[#718078] sm:block">{note}</div><ChevronRight className="size-5 text-[#75877d] transition group-hover:translate-x-2 group-hover:text-[#173f35]" /></div>)}</div></div></div></section>

        <section id="records" className="relative overflow-hidden bg-[#d6ad58] text-[#10251c]"><div className="absolute inset-0 opacity-[0.1] [background-image:radial-gradient(#10251c_1px,transparent_1px)] [background-size:18px_18px]" /><div className="relative mx-auto max-w-[1460px] px-5 py-16 sm:px-9 lg:px-12 lg:py-24"><div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><div className="text-[10px] font-black uppercase tracking-[0.2em]">The command view</div><h2 className="mt-4 max-w-4xl text-5xl font-black uppercase leading-[0.86] tracking-[-0.07em] sm:text-7xl lg:text-[104px]">Know what is<br />happening now.</h2></div><p className="max-w-xs text-sm leading-6 text-[#263e32]/70">An operational view shaped by the original Scribe Log dashboard—accounts, quick logs, events, reports and leadership.</p></div><ProductStage /></div></section>

        <section id="structure" className="bg-[#081510] text-white"><div className="mx-auto max-w-[1460px] px-5 py-20 sm:px-9 lg:px-12 lg:py-28"><div className="flex flex-col justify-between gap-8 border-b border-white/12 pb-12 lg:flex-row lg:items-end"><div><div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-[#d6ad58]"><Network className="size-4" />Your structure, respected</div><h2 className="mt-5 text-5xl font-black uppercase leading-[0.88] tracking-[-0.065em] sm:text-7xl lg:text-[96px]">Four levels.<br /><span className="text-white/30">One truth.</span></h2></div><p className="max-w-md text-[15px] leading-7 text-white/48">Every leader sees what belongs to their role. Every unit keeps its identity. Every report rolls upward without losing the local story.</p></div><div className="grid divide-y divide-white/12 border-b border-white/12 sm:grid-cols-4 sm:divide-x sm:divide-y-0">{hierarchy.map((item, index) => <div key={item} className="group relative min-h-[260px] p-6 transition hover:bg-white/[0.04] sm:min-h-[360px] sm:p-7"><div className="flex items-center justify-between"><span className="text-[10px] font-black tracking-[0.18em] text-white/28">0{index + 1}</span>{index < 3 && <ChevronRight className="size-4 text-[#d6ad58] sm:hidden" />}</div><div className="absolute bottom-7 left-6 right-6 sm:left-7"><Landmark className="mb-5 size-6 text-[#d6ad58] opacity-60 transition group-hover:opacity-100" /><div className="text-3xl font-black tracking-[-0.05em] sm:text-[42px]">{item}</div><div className="mt-3 h-px w-0 bg-[#d6ad58] transition-all duration-500 group-hover:w-full" /></div></div>)}</div></div></section>

        <section className="overflow-hidden bg-[#eef2ea]"><div className="mx-auto grid max-w-[1460px] lg:grid-cols-2"><div className="relative min-h-[520px] overflow-hidden bg-[#1d604b] p-7 text-white sm:p-12 lg:min-h-[680px] lg:p-16"><div className="absolute -right-40 -top-40 size-[520px] rounded-full border-[72px] border-white/[0.05]" /><div className="absolute -bottom-32 -left-24 size-[400px] rounded-full bg-[#0f3d2f] blur-3xl" /><div className="relative"><ShieldCheck className="size-10 text-[#d6ad58]" /><h2 className="mt-8 text-5xl font-black uppercase leading-[0.9] tracking-[-0.06em] sm:text-7xl">Private by role.<br /><span className="text-white/35">Clear by design.</span></h2><p className="mt-6 max-w-md text-[15px] leading-7 text-white/56">Secure sign-in, FAC-linked workspaces, role permissions and visible activity history.</p></div><div className="absolute bottom-8 left-7 right-7 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 sm:bottom-12 sm:left-12 sm:right-12">{['Secure sign-in','Role permissions','Activity history','Workspace separation'].map(item=><div key={item} className="flex items-center gap-2 bg-[#194f3e] p-4 text-[10px] font-bold uppercase tracking-[0.1em] text-white/70"><Check className="size-3.5 text-[#d6ad58]" />{item}</div>)}</div></div><div className="flex flex-col justify-between p-7 sm:p-12 lg:p-16"><div><div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#26705a]">Ready when ministry moves</div><h2 className="mt-7 text-5xl font-black uppercase leading-[0.88] tracking-[-0.065em] sm:text-7xl">The record goes<br />where you go.</h2><p className="mt-6 max-w-lg text-[15px] leading-7 text-[#65756c]">Install Scribe Log on mobile, tablet or desktop. Continue the work from the office, the field, or the assembly.</p></div><div className="mt-14"><div className="mb-8 flex items-center gap-3 text-xs font-bold text-[#687970]"><CalendarDays className="size-5 text-[#26705a]" />A progressive web app built for everyday use</div><Link to="/login" className="group flex h-15 w-full items-center justify-between rounded-full bg-[#10251c] px-6 text-[11px] font-black uppercase tracking-[0.14em] text-white transition hover:bg-[#26705a] sm:w-[330px]"><span>Open your workspace</span><span className="grid size-9 place-items-center rounded-full bg-[#d6ad58] text-[#10251c]"><ArrowRight className="size-4 transition group-hover:translate-x-1" /></span></Link></div></div></div></section>
      </main>

      <footer className="bg-[#07130f] px-5 py-10 text-white sm:px-9 lg:px-12"><div className="mx-auto flex max-w-[1460px] flex-col gap-8 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-3"><BrandMark /><span className="text-lg font-extrabold">Scribe Log</span></div><p className="mt-5 text-xs text-white/35">One faithful record. Every church unit.</p></div><div className="flex flex-wrap gap-6 text-[10px] font-bold uppercase tracking-[0.13em] text-white/48"><a href="#system">The system</a><a href="#structure">Structure</a><Link to="/login">Sign in</Link><Link to="/dashboard">Demo</Link></div><div className="text-[9px] uppercase tracking-[0.14em] text-white/25">© 2026 Scribe Log</div></div></footer>
    </div>
  );
}

function HeroOrbit() {
  const levels = [
    { label: "Field", position: "left-[3%] top-[20%]" },
    { label: "Area", position: "right-[2%] top-[28%]" },
    { label: "District", position: "bottom-[18%] left-[2%]" },
    { label: "Assembly", position: "bottom-[8%] right-[8%]" },
  ];

  return (
    <div className="relative hidden min-h-[520px] items-center justify-center lg:flex">
      <div className="relative size-[min(38vw,560px)] rounded-full border border-[#d6ad58]/25">
        <div className="absolute inset-[12%] rounded-full border border-white/12" />
        <div className="absolute inset-[27%] rounded-full border border-dashed border-[#d6ad58]/25" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-white/[0.06]" />
        <div className="absolute left-0 top-1/2 h-px w-full bg-white/[0.06]" />
        <div className="absolute inset-[18%] rounded-full bg-[#1b6049]/25 blur-3xl" />
        <div className="absolute inset-0 grid place-items-center"><Seal /></div>

        {levels.map(({ label, position }, index) => (
          <div key={label} className={`absolute ${position} flex items-center gap-3 rounded-full border border-white/12 bg-[#0b1d16]/90 py-2.5 pl-3 pr-5 shadow-2xl backdrop-blur-md`}>
            <span className="grid size-8 place-items-center rounded-full bg-[#d6ad58] text-[9px] font-black text-[#10251c]">0{index + 1}</span>
            <span className="text-[9px] font-black uppercase tracking-[0.16em] text-white/72">{label}</span>
          </div>
        ))}
      </div>
      <div className="absolute bottom-6 right-0 max-w-[220px] border-l border-[#d6ad58]/50 pl-4 text-[10px] font-bold uppercase leading-5 tracking-[0.13em] text-white/38">
        Every level connected.<br />Every record in context.
      </div>
    </div>
  );
}

function Seal() {
  return (
    <div className="relative grid size-[220px] place-items-center rounded-full border border-[#d6ad58]/35 bg-[#0b2119]/75 shadow-[0_0_100px_rgba(38,112,90,.25)] backdrop-blur-sm">
      <div className="absolute inset-4 rounded-full border border-dashed border-white/15" />
      <div className="absolute inset-10 rounded-full border border-white/10" />
      <div className="text-center">
        <div className="text-[78px] font-black italic leading-none tracking-[-0.13em] text-white">S</div>
        <div className="mt-3 text-[8px] font-black uppercase tracking-[0.3em] text-[#d6ad58]">Faithfully kept</div>
      </div>
    </div>
  );
}

function ProductStage() {
  return (
    <div className="relative overflow-hidden rounded-[18px] bg-[#10251c] p-2 shadow-[0_40px_100px_rgba(31,44,36,.3)] sm:rounded-[28px] sm:p-3">
      <div className="overflow-hidden rounded-[12px] bg-[#f7f8f4] sm:rounded-[20px]">
        <div className="flex items-center justify-between bg-[#173f35] px-4 py-3 text-white sm:px-6 sm:py-4">
          <div className="flex items-center gap-3"><BrandMark /><div><div className="text-xs font-extrabold">Ondo Field</div><div className="text-[8px] uppercase tracking-[0.12em] text-white/40">Command workspace</div></div></div>
          <div className="hidden gap-6 text-[9px] font-bold uppercase tracking-[0.12em] text-white/45 sm:flex"><span>Overview</span><span>People</span><span>Finance</span><span>Records</span></div>
          <span className="size-7 rounded-full bg-[#d6ad58]" />
        </div>
        <div className="grid min-h-[390px] grid-cols-[64px_1fr] sm:min-h-[510px] sm:grid-cols-[180px_1fr]">
          <div className="border-r border-[#dfe5df] bg-[#edf1eb] p-2 sm:p-4"><div className="space-y-2">{['Overview','Organisation','People','Attendance','Finance','Assets','Meetings','Records'].map((item,index)=><div key={item} className={`rounded-lg px-2 py-2.5 text-[7px] font-bold sm:px-3 sm:text-[10px] ${index===0?'bg-[#173f35] text-white':'text-[#79877e]'}`}>{item}</div>)}</div></div>
          <div className="min-w-0 p-3 sm:p-7">
            <div className="flex items-start justify-between"><div><div className="text-[8px] font-bold uppercase tracking-[0.14em] text-[#849087] sm:text-[10px]">Wednesday, 9 December</div><div className="mt-1 text-lg font-black tracking-[-0.04em] text-[#173f35] sm:text-3xl">Good morning, Samuel.</div></div><div className="rounded-full bg-[#d6ad58] px-3 py-2 text-[7px] font-black uppercase tracking-[0.1em] sm:px-4 sm:text-[9px]">+ Create record</div></div>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-4">{[['₦2.4m','Accounts'],['2,184','Members'],['24','Reports']].map(([value,label])=><div key={label} className="border-t-2 border-[#173f35] bg-white p-3 shadow-sm sm:p-5"><div className="text-lg font-black tracking-[-0.05em] text-[#173f35] sm:text-3xl">{value}</div><div className="mt-2 text-[7px] font-bold uppercase tracking-[0.12em] text-[#8a968f] sm:text-[9px]">{label}</div></div>)}</div>
            <div className="mt-3 grid grid-cols-[1.35fr_.65fr] gap-2 sm:mt-4 sm:gap-4">
              <div className="bg-white p-3 shadow-sm sm:p-5"><div className="flex justify-between text-[8px] font-bold uppercase tracking-[0.1em] text-[#627268] sm:text-[10px]"><span>Financial activity</span><span className="text-[#26705a]">2026</span></div><div className="mt-5 flex h-24 items-end gap-1.5 sm:h-40 sm:gap-2">{[34,54,42,68,48,76,63,88,72,95,82,100].map((height,index)=><span key={index} className={`flex-1 ${index>9?'bg-[#d6ad58]':'bg-[#b8d2c5]'}`} style={{height:`${height}%`}} />)}</div></div>
              <div className="bg-[#dfeae3] p-3 sm:p-5"><div className="text-[8px] font-bold uppercase tracking-[0.1em] text-[#42594d] sm:text-[10px]">Quick logs</div><div className="mt-4 grid gap-2">{['Income','Expense','Journal','Register'].map(item=><div key={item} className="flex items-center justify-between border-b border-[#b8cbc0] pb-2 text-[7px] font-bold uppercase text-[#63766b] sm:text-[9px]"><span>{item}</span><ChevronRight className="size-3" /></div>)}</div></div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-5 right-5 hidden items-center gap-3 rounded-full bg-white px-4 py-3 shadow-2xl sm:flex"><span className="grid size-9 place-items-center rounded-full bg-[#dfece5] text-[#26705a]"><FileCheck2 className="size-4" /></span><div><div className="text-[9px] font-black uppercase tracking-[0.08em]">Records synced</div><div className="text-[8px] text-[#87938c]">Across 18 assemblies</div></div></div>
    </div>
  );
}

function BrandMark() { return <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-[#d6ad58]/50 bg-[#173f35] text-white"><span className="text-xl font-black italic">S</span><span className="absolute bottom-1 right-1 size-1.5 rounded-full bg-[#d6ad58]" /></span>; }
