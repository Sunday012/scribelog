import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Bell,
  Building2,
  Check,
  ChevronDown,
  CircleHelp,
  Command,
  FilePlus2,
  Menu,
  Moon,
  Palette,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useNavigate } from "@tanstack/react-router";
import { invitationApi, invitationWorkspaces, type InvitationUser } from "@/lib/invitation-api";
import { connectedWorkspaceEnabled } from "@/lib/connected-workspace";
import { WorkspaceProfileProvider } from "./workspace-church-profile";
import { clearWorkspaceWelcome, hasWorkspaceWelcome, WorkspaceWelcome } from "./workspace-welcome";
import { AppSidebar } from "./app-sidebar";
import { WorkspaceLoading } from "./workspace-loading";
import { Overview } from "./overview";
import { ModulePage } from "./module-page";
import { ConnectedMembership } from "./connected-membership";
import { WorkspaceSettings } from "./workspace-settings";
import { ConnectedOrganisation } from "./connected-organisation";
import { StaffForm } from "./staff-form";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogHeader } from "./ui/dialog";
import { navigationFor, parseWorkspaceLevel, type WorkspaceLevel } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";
import { cn } from "@/lib/utils";
import { type Accent, useAppStore } from "@/store/app-store";

const accentOptions: Array<{ value: Accent; label: string; color: string }> = [
  { value: "forest", label: "Forest", color: "#1f6a54" },
  { value: "indigo", label: "Indigo", color: "#4f5fa8" },
  { value: "terracotta", label: "Clay", color: "#a85b45" },
  { value: "plum", label: "Plum", color: "#75547d" },
];

export function App({ requiredLevel, staffRoute = false, staffWorkflow, memberRoute }: {
  requiredLevel?: WorkspaceLevel;
  staffRoute?: boolean;
  staffWorkflow?: string;
  memberRoute?: { workspace: string; member: string };
}) {
  const { activePage: savedPage, accent, workspace, authSession, sidebarOpen, setActivePage, setAccent, setSidebarOpen } = useAppStore();
  const navigate = useNavigate();
  const workspaceNavigation = useMemo(() => navigationFor(workspace, connectedWorkspaceEnabled), [workspace]);
  const requestedPage = memberRoute ? "People" : staffRoute ? "Staff & roles" : savedPage;
  const activePage = workspaceNavigation.some((group) => group.items.some((item) => item.label === requestedPage)) ? requestedPage : "Overview";
  const selectPage = (page: string) => {
    if (!workspaceNavigation.some((group) => group.items.some((item) => item.label === page))) return;
    setActivePage(page);
    if (page === "Staff & roles") void navigate({ to: "/staff" });
    else if (staffRoute || memberRoute) void navigate({ to: "/dashboard" });
  };
  const [verifiedUser, setVerifiedUser] = useState<string | null>(null);
  const [accessError, setAccessError] = useState("");
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const matchesRoute = !requiredLevel || parseWorkspaceLevel(workspace.level) === requiredLevel;
  const canQuickCreate = !connectedWorkspaceEnabled && workspace.scope !== "individual" && workspace.role !== "viewer";
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useAppStore.persist.onFinishHydration(onStoreChange),
    () => useAppStore.persist.hasHydrated(),
    () => false,
  );

  useEffect(() => {
    if (!connectedWorkspaceEnabled || !hydrated) return;
    let active = true;
    async function verifyAccess() {
      setVerifiedUser(null);
      setAccessError("");
      try {
        const session = await invitationApi<{ user: InvitationUser } | null>("/api/auth/get-session");
        if (!active) return;
        if (!session?.user) {
          useAppStore.getState().signOut();
          window.location.replace("/returning");
          return;
        }
        const workspaces = await invitationWorkspaces(session.user);
        if (!active) return;
        if (!workspaces.length) {
          useAppStore.getState().signOut();
          window.location.replace("/invite");
          return;
        }
        const state = useAppStore.getState();
        const requested = new URL(window.location.href).searchParams.get("workspace");
        const requestedWorkspace = memberRoute?.workspace ?? requested;
        const requestedMembership = workspaces.find((item) => item.code === requestedWorkspace);
        if (memberRoute && !requestedMembership) {
          setAccessError("You don’t have access to this member’s workspace.");
          return;
        }
        const remembered = state.authSession?.provider === "connected" && state.authSession.userId === session.user.id ? state.workspace.code : null;
        const selected = requestedMembership
          ?? workspaces.find((item) => item.code === remembered) ?? workspaces[0];
        const membership = { provider: "connected" as const, userId: session.user.id, email: session.user.email,
          administrator: session.user.name, role: selected.role, workspaces };
        if (remembered === selected.code) useAppStore.setState({ authSession: membership, workspace: selected });
        else state.signIn(membership, selected);
        if (requested) {
          const currentUrl = new URL(window.location.href);
          currentUrl.searchParams.delete("workspace");
          window.history.replaceState(window.history.state, "", currentUrl);
        }
        setVerifiedUser(session.user.id);
      } catch {
        if (active) setAccessError("Couldn’t verify your workspace access. Refresh and try again.");
      }
    }
    const checkOnReturn = (event: PageTransitionEvent) => { if (event.persisted) void verifyAccess(); };
    window.addEventListener("pageshow", checkOnReturn);
    void verifyAccess();
    return () => { active = false; window.removeEventListener("pageshow", checkOnReturn); };
  }, [hydrated, memberRoute?.workspace]);

  useEffect(() => {
    if (connectedWorkspaceEnabled || !hydrated) return;
    if (!authSession) {
      window.location.replace(`/returning${requiredLevel ? `?level=${requiredLevel.toLowerCase()}` : ""}`);
      return;
    }
    if (requiredLevel && !matchesRoute) {
      window.location.replace(`/returning?level=${requiredLevel.toLowerCase()}`);
      return;
    }
  }, [authSession, hydrated, requiredLevel, matchesRoute]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 60);
    return () => window.clearTimeout(focusTimer);
  }, [searchOpen]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  useEffect(() => {
    setWelcomeOpen(Boolean(hydrated && authSession && !staffRoute && !memberRoute && hasWorkspaceWelcome(workspace.code)));
  }, [authSession, hydrated, staffRoute, memberRoute, workspace.code]);

  const accessReady = hydrated && authSession && (connectedWorkspaceEnabled
    ? verifiedUser === authSession.userId && authSession.provider === "connected" && authSession.workspaces.some((item) => item.code === workspace.code)
    : matchesRoute);
  if (!accessReady) {
    if (!accessError) return <WorkspaceLoading />;
    return <div className="grid min-h-[100dvh] place-items-center bg-[#f4f6f3] px-5 text-center text-sm font-semibold text-[#607068]" role="alert">{accessError}</div>;
  }

  return (
    <WorkspaceProfileProvider key={workspace.code} workspace={workspace}>
    <div className={cn("app-root min-h-screen bg-[#f4f6f3] text-[#1c2923]", `theme-${accent}`, dark && "dark-mode")}>
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} activePage={activePage} onSelect={selectPage} />
      <div className="min-h-screen lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-[#e3e7e3] bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <Button variant="ghost" size="icon" className="mr-2 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu className="size-5" /></Button>
          <h1 className="min-w-0 flex-1 truncate pr-2 font-display text-lg font-semibold tracking-[-0.02em] text-[#17251e]">{workspaceLevelLabel(workspace.level)} workspace</h1>

          <button onClick={() => setSearchOpen(true)} className="mr-2 hidden h-10 w-[250px] items-center gap-2 rounded-full border border-[#dfe4e0] bg-[#f8faf8] px-3 text-sm text-[#8a958f] transition hover:border-[#bac6bf] hover:bg-white xl:flex">
            <Search className="size-4" /><span className="flex-1 text-left">Search anything...</span><span className="flex items-center gap-0.5 rounded-md border border-[#dfe4e0] bg-white px-1.5 py-0.5 text-[10px] font-semibold"><Command className="size-2.5" />K</span>
          </button>

          {!connectedWorkspaceEnabled && <DropdownMenu.Root open={notificationsOpen} onOpenChange={setNotificationsOpen}>
            <DropdownMenu.Trigger asChild><Button variant="ghost" size="icon" className="relative" aria-label="Open notifications"><Bell className="size-[19px]" /><span className="absolute right-2.5 top-2 size-2 rounded-full border-2 border-white bg-[#d86b51]" /></Button></DropdownMenu.Trigger>
            <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-[340px] rounded-2xl border border-[#e2e7e3] bg-white p-2 shadow-xl outline-none">
              <div className="flex items-center justify-between px-3 py-2"><span className="font-display font-semibold">Notifications</span><button className="text-xs font-semibold text-[var(--brand)]">Mark all read</button></div>
              {[
                ["Return needs review", "Grace Community Branch submitted their October return", "10m"],
                ["Transfer awaiting approval", "One minister transfer requires your attention", "2h"],
                ["Upcoming council meeting", "Tomorrow at 10:00 AM", "1d"],
              ].map(([title, detail, time], i) => <DropdownMenu.Item key={title} className="flex cursor-pointer gap-3 rounded-xl p-3 outline-none hover:bg-[#f5f7f5]"><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i < 2 ? "bg-[var(--brand)]" : "bg-[#ced5d0]")} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#25332c]">{title}</span><span className="mt-0.5 block text-xs leading-5 text-[#748078]">{detail}</span></span><span className="text-[10px] text-[#9ca59f]">{time}</span></DropdownMenu.Item>)}
            </DropdownMenu.Content></DropdownMenu.Portal>
          </DropdownMenu.Root>}

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild><Button variant="ghost" size="icon" aria-label="Change appearance"><Palette className="size-[19px]" /></Button></DropdownMenu.Trigger>
            <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={8} className="z-50 w-52 rounded-2xl border border-[#e2e7e3] bg-white p-2 shadow-xl outline-none">
              <div className="px-2.5 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8b958f]">Appearance</div>
              {accentOptions.map((option) => <DropdownMenu.Item key={option.value} onSelect={() => setAccent(option.value)} className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-sm outline-none hover:bg-[#f4f7f4]"><span className="size-4 rounded-full" style={{ background: option.color }} /><span className="flex-1 font-medium">{option.label}</span>{accent === option.value && <Check className="size-4 text-[var(--brand)]" />}</DropdownMenu.Item>)}
              <DropdownMenu.Separator className="my-1 h-px bg-[#edf0ed]" />
              <DropdownMenu.Item onSelect={() => setDark(!dark)} className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium outline-none hover:bg-[#f4f7f4]">{dark ? <Sun className="size-4" /> : <Moon className="size-4" />} {dark ? "Light mode" : "Dim mode"}</DropdownMenu.Item>
            </DropdownMenu.Content></DropdownMenu.Portal>
          </DropdownMenu.Root>

          {canQuickCreate && <Button onClick={() => setCreateOpen(true)} className="ml-1 hidden sm:inline-flex"><Plus className="size-4" /> Create new</Button>}
        </header>

        <main className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activePage === "Overview" ? <Overview onCreate={() => setCreateOpen(true)} />
            : activePage === "Settings" ? <WorkspaceSettings key={workspace.code} />
            : connectedWorkspaceEnabled && activePage === "Organisation" ? <ConnectedOrganisation key={workspace.code} workspace={workspace} />
            : connectedWorkspaceEnabled && activePage === "People" ? <ConnectedMembership key={memberRoute?.member ?? workspace.code} workspace={workspace} memberId={memberRoute?.member} />
            : <ModulePage key={`${activePage}-${workspace.code}-${staffWorkflow ?? ""}`} page={activePage} staffWorkflow={staffWorkflow} connectedRecords={connectedWorkspaceEnabled} />}
        </main>
      </div>

      {canQuickCreate && <button onClick={() => setCreateOpen(true)} className="fixed bottom-5 right-5 z-30 flex size-14 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-xl sm:hidden" aria-label="Create new"><Plus className="size-6" /></button>}

      {welcomeOpen && <WorkspaceWelcome onClose={() => {
        clearWorkspaceWelcome(workspace.code);
        setWelcomeOpen(false);
      }} />}
      <SearchDialog navigation={workspaceNavigation} open={searchOpen} onOpenChange={setSearchOpen} inputRef={searchRef} onSelect={(page) => { selectPage(page); setSearchOpen(false); }} />
      {!connectedWorkspaceEnabled && <CreateDialog key={activePage} open={createOpen} onOpenChange={setCreateOpen} activePage={activePage} onOrganisation={() => { setCreateOpen(false); selectPage("Organisation"); }} />}
    </div>
    </WorkspaceProfileProvider>
  );
}

function SearchDialog({ navigation, open, onOpenChange, inputRef, onSelect }: { navigation: ReturnType<typeof navigationFor>; open: boolean; onOpenChange: (open: boolean) => void; inputRef: React.RefObject<HTMLInputElement | null>; onSelect: (page: string) => void }) {
  const [query, setQuery] = useState("");
  const pages = navigation.flatMap((group) => group.items);
  const results = useMemo(() => pages.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())), [query, pages]);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="top-[18%] max-w-xl translate-y-0 overflow-hidden p-0">
    <div className="flex h-14 items-center border-b border-[#e7eae7] px-4"><Search className="mr-3 size-5 text-[#7d8982]" /><input ref={inputRef} aria-label="Search pages, people and records" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pages, people, records..." className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#9da69f]" /><button onClick={() => onOpenChange(false)} className="rounded-md border border-[#e1e5e2] px-2 py-1 text-[10px] font-semibold text-[#89938d]">ESC</button></div>
    <div className="max-h-[390px] overflow-y-auto p-2"><div className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#98a19b]">Navigate to</div>{results.length ? results.map((item) => <button key={item.label} onClick={() => onSelect(item.label)} className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--brand-soft)]"><span className="grid size-9 place-items-center rounded-lg bg-[#eef2ef] text-[#5d6b64] group-hover:bg-white group-hover:text-[var(--brand)]"><item.icon className="size-[17px]" /></span><span className="flex-1 text-sm font-semibold text-[#2d3a34]">{item.label}</span><ArrowRight className="size-4 text-[#a7afa9] opacity-0 transition group-hover:opacity-100" /></button>) : <div className="px-4 py-10 text-center text-sm text-[#849088]">No results for “{query}”</div>}</div>
    <div className="flex items-center gap-4 border-t border-[#edf0ed] bg-[#fafbfa] px-4 py-2.5 text-[10px] font-medium text-[#929b95]"><span>↑↓ to navigate</span><span>↵ to select</span></div>
  </DialogContent></Dialog>;
}

function CreateDialog({ open, onOpenChange, activePage, onOrganisation }: { open: boolean; onOpenChange: (open: boolean) => void; activePage: string; onOrganisation: () => void }) {
  const [step, setStep] = useState<"choose" | "form" | "done">(activePage === "People" ? "form" : "choose");
  const [kind, setKind] = useState(activePage === "People" ? "member" : "record");
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) window.setTimeout(() => setStep(activePage === "People" ? "form" : "choose"), 200);
  };
  const options = [
    { id: "member", title: "Member", text: "Register a new member profile", icon: UserPlus },
    { id: "unit", title: "Church unit", text: "Manage units in your church structure", icon: Building2 },
    { id: "record", title: "Record", text: "Create a prophecy or teaching", icon: FilePlus2 },
    { id: "fac", title: "Join with FAC", text: "Connect an existing church unit", icon: Sparkles },
  ];
  const staffMode = step === "form" && kind === "member";
  return <Dialog open={open} onOpenChange={close}><DialogContent className={staffMode ? "h-[100dvh] w-full max-w-5xl rounded-none border-0 p-0 sm:h-auto sm:w-[calc(100%-2rem)] sm:rounded-2xl sm:border" : undefined}>
    {step === "choose" && <><DialogHeader title="Create something new" description={`Add to ${activePage.toLowerCase()} or choose another record type.`} /><div className="grid gap-2 sm:grid-cols-2">{options.map((option) => <button key={option.id} onClick={() => { if (option.id === "unit") { onOrganisation(); return; } setKind(option.id); setStep("form"); }} className="group rounded-2xl border border-[#e2e7e3] p-4 text-left transition hover:-translate-y-0.5 hover:border-[var(--brand)]/35 hover:bg-[var(--brand-soft)] hover:shadow-sm"><span className="mb-4 grid size-10 place-items-center rounded-xl bg-[#edf2ee] text-[#52635a] group-hover:bg-white group-hover:text-[var(--brand)]"><option.icon className="size-[19px]" /></span><span className="block text-sm font-bold text-[#23332b]">{option.title}</span><span className="mt-1 block text-xs leading-5 text-[#78847d]">{option.text}</span></button>)}</div></>}
    {step === "form" && kind === "member" && <StaffForm onCancel={() => activePage === "People" ? close(false) : setStep("choose")} onSave={() => setStep("done")} />}
    {step === "form" && kind !== "member" && <><DialogHeader title={options.find((o) => o.id === kind)?.title ?? "New record"} description={kind === "fac" ? "Enter the authorisation code shared by the parent church unit." : "Complete the essential details. You can add more information later."} /><form onSubmit={(e) => { e.preventDefault(); setStep("done"); }} className="space-y-4">
      {kind === "fac" ? <Field label="Workspace authorisation code" placeholder="SL-XX-0000" autoFocus /> : <><Field label="Name or title" placeholder={kind === "member" ? "Full legal name" : kind === "unit" ? "Church unit name" : "Record title"} autoFocus /><div className="grid gap-4 sm:grid-cols-2"><Field label={kind === "member" ? "Email address" : "Category"} placeholder={kind === "member" ? "name@example.com" : "Select category"} /><Field label={kind === "member" ? "Phone number" : "Date"} placeholder={kind === "member" ? "+234" : "08 Dec 2026"} /></div></>}
      <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="ghost" onClick={() => setStep("choose")}>Back</Button><Button type="submit">{kind === "fac" ? "Connect workspace" : "Create record"}<ArrowRight className="size-4" /></Button></div>
    </form></>}
    {step === "done" && <div className="py-4 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]"><Check className="size-7" /></span><h2 className="mt-5 font-display text-xl font-semibold text-[#1a2b22]">Successfully created</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#728078]">The new {kind === "fac" ? "workspace connection" : kind} is ready. It will sync to the database once a provider is connected.</p><Button className="mt-6" onClick={() => close(false)}>Done</Button></div>}
  </DialogContent></Dialog>;
}

function Field({ label, placeholder, autoFocus }: { label: string; placeholder: string; autoFocus?: boolean }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#526059]">{label}</span><input autoFocus={autoFocus} required placeholder={placeholder} className="h-11 w-full rounded-xl border border-[#dce2de] bg-[#fafbfa] px-3.5 text-sm outline-none transition placeholder:text-[#a5ada8] focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10" /></label>;
}
