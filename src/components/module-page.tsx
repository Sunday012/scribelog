import { useMemo, useState } from "react";
import { ArrowRight, Building2, Download, Filter, Home, Map, MoreHorizontal, Plus, Search, UsersRound } from "lucide-react";
import { people } from "@/lib/data";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

const pageCopy: Record<string, { title: string; description: string; action: string }> = {
  Organisation: { title: "Church organisation", description: "Manage every connected area, district and assembly.", action: "Add church unit" },
  People: { title: "People directory", description: "Members, ministers, officers and their appointments in one place.", action: "Add person" },
  "Ministry plan": { title: "Ministry plan", description: "Draft monthly plans, coordinate programmes and submit reports.", action: "New plan" },
  Attendance: { title: "Attendance", description: "Capture and review attendance across services and meetings.", action: "Take attendance" },
  Finance: { title: "Finance", description: "Account books, payments, sub-accounts and returns.", action: "New transaction" },
  Assets: { title: "Assets & inventory", description: "Land, buildings, mission houses and church inventory.", action: "Add asset" },
  Meetings: { title: "Meetings", description: "Minutes books, council meetings and attendance records.", action: "New meeting" },
  Events: { title: "Events & calendar", description: "Plan events, calendars and programme orders of service.", action: "Add event" },
  "Record book": { title: "Record book", description: "A secure archive for prophecies, teachings and announcements.", action: "Add record" },
  Documents: { title: "Documents", description: "Store, print and export church documents and images.", action: "Upload document" },
  Sanctions: { title: "Sanctions", description: "Manage sanction cases, outcomes and sanction types.", action: "Open case" },
};

export function ModulePage({ page, onCreate }: { page: string; onCreate: () => void }) {
  const copy = pageCopy[page] ?? pageCopy.People;
  const [query, setQuery] = useState("");
  const filteredPeople = useMemo(() => people.filter((person) => `${person.name} ${person.role} ${person.unit}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <div className="space-y-6">
    <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand)]"><span className="h-px w-5 bg-[var(--brand)]" /> Scribe Log</div><h2 className="font-display text-2xl font-semibold tracking-[-0.035em] text-[#17271f] sm:text-[28px]">{copy.title}</h2><p className="mt-1.5 text-sm text-[#758179]">{copy.description}</p></div><Button onClick={onCreate}><Plus className="size-4" />{copy.action}</Button></section>

    <section className="grid gap-3 sm:grid-cols-3">
      <MiniStat label={page === "Finance" ? "Current balance" : "Total records"} value={page === "Finance" ? "₦12.8m" : "4,284"} note="Across this workspace" />
      <MiniStat label="Added this month" value="128" note="8.2% from last month" />
      <MiniStat label="Needs attention" value="12" note="Pending review" warning />
    </section>

    {page === "Assets" ? <AssetRegistry query={query} setQuery={setQuery} onCreate={onCreate} /> : <section className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#e9ece9] p-4 sm:flex-row sm:items-center sm:p-5"><div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#99a39c]" /><input aria-label={`Search ${page.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${page.toLowerCase()}...`} className="h-10 w-full rounded-xl border border-[#dfe4e0] bg-[#f9faf9] pl-9 pr-3 text-sm outline-none transition focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /></div><Button variant="outline"><Filter className="size-4" /> Filter</Button><Button variant="outline"><Download className="size-4" /> Export</Button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="border-b border-[#ecefec] bg-[#fafbfa] text-[10px] font-bold uppercase tracking-[0.1em] text-[#8b9690]"><th className="px-5 py-3.5">Name</th><th className="px-5 py-3.5">Reference</th><th className="px-5 py-3.5">Role / type</th><th className="px-5 py-3.5">Unit</th><th className="px-5 py-3.5">Status</th><th className="w-12 px-5 py-3.5"><span className="sr-only">Actions</span></th></tr></thead><tbody className="divide-y divide-[#eef1ee]">{filteredPeople.map((person) => <tr key={person.id} className="group transition hover:bg-[#f8faf8]"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className={cn("grid size-9 place-items-center rounded-full text-[11px] font-bold", person.tone === "amber" ? "bg-[#f3e7d0] text-[#8b631d]" : person.tone === "teal" ? "bg-[#dfeee7] text-[#276e58]" : person.tone === "blue" ? "bg-[#e1e9f3] text-[#486b98]" : "bg-[#f1e3e5] text-[#9a5963]")}>{person.initials}</span><span className="text-sm font-semibold text-[#26352d]">{person.name}</span></div></td><td className="px-5 py-4 font-mono text-xs text-[#7a867f]">{person.id}</td><td className="px-5 py-4 text-sm text-[#56645c]">{person.role}</td><td className="px-5 py-4 text-sm text-[#56645c]">{person.unit}</td><td className="px-5 py-4"><span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold", person.status === "Active" ? "bg-[#e5f1eb] text-[#277058]" : "bg-[#f5ecd8] text-[#926b24]")}><span className="size-1.5 rounded-full bg-current" />{person.status}</span></td><td className="px-5 py-4"><button aria-label={`More options for ${person.name}`} className="rounded-lg p-1.5 text-[#a0a9a3] opacity-0 transition hover:bg-[#edf1ee] group-hover:opacity-100"><MoreHorizontal className="size-4" /></button></td></tr>)}{filteredPeople.length === 0 && <tr><td colSpan={6} className="px-5 py-14 text-center"><span className="mx-auto grid size-11 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><Search className="size-5" /></span><strong className="mt-3 block text-sm text-[#2d3a34]">No matching records</strong><span className="mt-1 block text-xs text-[#89938c]">Try a different name, role or church unit.</span></td></tr>}</tbody></table></div>
      <div className="flex items-center justify-between border-t border-[#ecefec] px-5 py-3 text-xs text-[#7f8b84]"><span>Showing {filteredPeople.length} of 4,284 records</span><button className="flex items-center gap-1 font-bold text-[var(--brand)]">View all <ArrowRight className="size-3" /></button></div>
    </section>}
  </div>;
}

const assets = [
  { name: "Field headquarters", reference: "AST-0012", type: "Building", location: "Akure", tenure: "Owned", icon: Building2 },
  { name: "District mission house", reference: "AST-0028", type: "Mission house", location: "Owo", tenure: "Rented", icon: Home },
  { name: "Camp ground – North wing", reference: "AST-0041", type: "Land", location: "Iju", tenure: "Owned", icon: Map },
  { name: "Victory Assembly hall", reference: "AST-0063", type: "Building", location: "Ondo", tenure: "Rented", icon: Building2 },
];

function AssetRegistry({ query, setQuery, onCreate }: { query: string; setQuery: (query: string) => void; onCreate: () => void }) {
  const filteredAssets = assets.filter((asset) => `${asset.name} ${asset.type} ${asset.location} ${asset.tenure}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="panel overflow-hidden">
    <div className="flex flex-col gap-3 border-b border-[#e9ece9] p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#99a39c]" /><input aria-label="Search assets" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assets..." className="h-10 w-full rounded-xl border border-[#dfe4e0] bg-[#f9faf9] pl-9 pr-3 text-sm outline-none transition focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /></div>
      <Button variant="outline"><Filter className="size-4" />Filter</Button><Button variant="outline"><Download className="size-4" />Export</Button>
    </div>
    <div className="grid gap-3 p-4 sm:hidden">
      {filteredAssets.map((asset) => <div key={asset.reference} className="rounded-2xl border border-[#e3e8e4] p-4"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><asset.icon className="size-[18px]" /></span><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold text-[#26352d]">{asset.name}</h3><p className="mt-0.5 text-[11px] text-[#849088]">{asset.type} · {asset.location}</p></div><span className={cn("rounded-full px-2.5 py-1 text-[10px] font-bold", asset.tenure === "Owned" ? "bg-[#e5f1eb] text-[#277058]" : "bg-[#f5ecd8] text-[#926b24]")}>{asset.tenure}</span></div><div className="mt-3 flex items-center justify-between border-t border-[#edf0ed] pt-3 text-[11px] text-[#7f8b84]"><span>{asset.reference}</span><button className="font-bold text-[var(--brand)]">View details</button></div></div>)}
    </div>
    <div className="hidden overflow-x-auto sm:block"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-[#ecefec] bg-[#fafbfa] text-[10px] font-bold uppercase tracking-[0.1em] text-[#8b9690]"><th className="px-5 py-3.5">Asset</th><th className="px-5 py-3.5">Reference</th><th className="px-5 py-3.5">Type</th><th className="px-5 py-3.5">Location</th><th className="px-5 py-3.5">Ownership</th><th className="px-5 py-3.5"><span className="sr-only">Actions</span></th></tr></thead><tbody className="divide-y divide-[#eef1ee]">{filteredAssets.map((asset) => <tr key={asset.reference} className="group hover:bg-[#f8faf8]"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><asset.icon className="size-4" /></span><span className="text-sm font-semibold text-[#26352d]">{asset.name}</span></div></td><td className="px-5 py-4 font-mono text-xs text-[#7a867f]">{asset.reference}</td><td className="px-5 py-4 text-sm text-[#56645c]">{asset.type}</td><td className="px-5 py-4 text-sm text-[#56645c]">{asset.location}</td><td className="px-5 py-4"><span className={cn("inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold", asset.tenure === "Owned" ? "bg-[#e5f1eb] text-[#277058]" : "bg-[#f5ecd8] text-[#926b24]")}>{asset.tenure}</span></td><td className="px-5 py-4"><button aria-label={`More options for ${asset.name}`} className="rounded-lg p-1.5 text-[#9ca69f] opacity-0 hover:bg-[#edf1ee] group-hover:opacity-100"><MoreHorizontal className="size-4" /></button></td></tr>)}</tbody></table></div>
    <div className="flex items-center justify-between border-t border-[#ecefec] px-5 py-3 text-xs text-[#7f8b84]"><span>{filteredAssets.length} registered assets</span><button onClick={onCreate} className="flex items-center gap-1 font-bold text-[var(--brand)]"><Plus className="size-3" />Add asset</button></div>
  </section>;
}

function MiniStat({ label, value, note, warning }: { label: string; value: string; note: string; warning?: boolean }) {
  return <div className="panel flex items-center gap-4 p-4"><span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", warning ? "bg-[#f5e9dd] text-[#ac6845]" : "bg-[var(--brand-soft)] text-[var(--brand)]")}><UsersRound className="size-5" /></span><span><span className="block text-[11px] font-semibold text-[#87928b]">{label}</span><strong className="font-display text-xl text-[#213229]">{value}</strong><span className="ml-2 text-[9px] text-[#9ba49e]">{note}</span></span></div>;
}
