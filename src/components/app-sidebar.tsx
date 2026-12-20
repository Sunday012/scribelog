import { useId, useState } from "react";
import { ChevronDown, ChevronsUpDown, LogOut, X } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Link } from "@tanstack/react-router";
import { navigationFor, type NavGroup } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { Button } from "./ui/button";
import { ScribeMark } from "./brand-mark";
import { useWorkspaceProfile } from "./workspace-church-profile";
import { invitationApi } from "@/lib/invitation-api";
import { connectedDashboardUrl } from "@/lib/connected-workspace";
import { signOutFromSupabase } from "@/lib/supabase";

import { workspaceLevelLabel } from "@/lib/display-labels";

export function AppSidebar({ open, onClose, activePage, onSelect }: { open: boolean; onClose: () => void; activePage: string; onSelect: (page: string) => void }) {
  const { workspace, authSession, setWorkspace, signOut } = useAppStore();
  const { state: churchProfile } = useWorkspaceProfile();
  const logo = churchProfile.status === "ready" ? churchProfile.profile?.logoDataUrl : null;
  const navigation = navigationFor(workspace, authSession?.provider === "connected").map((group) => authSession?.provider === "connected" ? { ...group, items: group.items.map((item) => ({ ...item, count: undefined })) } : group);
  const levelLabel = workspaceLevelLabel(workspace.level);
  const accessibleWorkspaces = authSession?.workspaces ?? [];
  const [logoutError, setLogoutError] = useState("");
  const logOut = async () => {
    try {
      if (authSession?.provider === "connected") await invitationApi("/api/auth/sign-out", { method: "POST", body: {} });
      else await signOutFromSupabase();
      signOut();
      window.location.replace("/returning");
    } catch {
      setLogoutError("Couldn’t sign out. Try again.");
    }
  };
  return <>
    {open && <button className="fixed inset-0 z-40 bg-[var(--sidebar-scrim)] backdrop-blur-sm lg:hidden" onClick={onClose} aria-label="Close navigation" />}
    <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-white/10 bg-[var(--sidebar-surface)] text-white transition-transform duration-300 lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex h-[72px] items-center gap-3 border-b border-white/10 px-5">
        <Logo />
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu" className="ml-auto text-white/60 hover:bg-white/10 hover:text-white lg:hidden"><X className="size-5" /></Button>
      </div>
      <div className="px-3 pb-2 pt-4">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild><button className="flex w-full items-center gap-3 rounded-full border border-white/10 bg-white/[0.07] p-2.5 text-left transition hover:bg-white/[0.11]"><WorkspaceBadge key={logo} logo={logo} label={levelLabel} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{workspace.name}</span><span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/50">{levelLabel} workspace</span></span><ChevronsUpDown className="size-4 text-white/45" /></button></DropdownMenu.Trigger>
          <DropdownMenu.Portal><DropdownMenu.Content sideOffset={8} align="start" className="z-[60] w-[238px] rounded-2xl border border-[#e0e6e2] bg-white p-2 text-[#27352e] shadow-2xl outline-none">
            <div className="px-2.5 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#98a19b]">Switch workspace</div>
            {accessibleWorkspaces.map((item) => {
              const itemLabel = workspaceLevelLabel(item.level);
              return <DropdownMenu.Item key={item.code} onSelect={() => { if (authSession?.provider === "connected") window.location.assign(connectedDashboardUrl(item.code)); else { setWorkspace(item); window.location.assign("/dashboard"); } }} className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 outline-none hover:bg-[#f1f5f2]"><WorkspaceBadge key={workspace.code === item.code ? logo : undefined} logo={workspace.code === item.code ? logo : null} label={itemLabel} compact /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="block text-[10px] text-[#88938c]">{itemLabel}</span></span>{workspace.code === item.code && <span className="size-1.5 rounded-full bg-[var(--brand)]" />}</DropdownMenu.Item>;
            })}
          </DropdownMenu.Content></DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <nav aria-label="Dashboard navigation" className="scrollbar-none flex-1 overflow-y-auto px-3 py-2">
        {navigation.map((group) => (
          <SidebarGroup key={group.label} group={group} activePage={activePage} onSelect={onSelect} />
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        {logoutError && <p role="alert" className="px-1 text-xs text-[#ffdcd3]">{logoutError}</p>}
        <div className="flex items-center gap-1 rounded-xl p-1 transition hover:bg-white/[0.07]"><button className="flex min-w-0 flex-1 items-center gap-3 p-1 text-left"><span className="grid size-9 place-items-center rounded-full bg-[#e0b864] text-xs font-bold text-[#173f35]">{(authSession?.administrator ?? "User").split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{authSession?.administrator}</span><span className="block truncate text-[10px] text-white/45">{authSession?.role === "Headquarters administrator" ? "Main branch administrator" : authSession?.role}</span></span><ChevronDown className="size-4 text-white/40" /></button><button onClick={logOut} aria-label="Sign out" className="grid size-9 shrink-0 place-items-center rounded-lg text-white/45 transition hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button></div>
      </div>
    </aside>
  </>;
}

function WorkspaceBadge({ logo, label, compact }: { logo?: string | null; label: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  const image = failed ? null : logo;
  return <span aria-hidden="true" className={cn(
    "grid shrink-0 place-items-center overflow-hidden rounded-lg font-black",
    compact ? "size-8 bg-[var(--brand-soft)] text-xs text-[var(--brand)]" : "size-9 bg-[#d8aa58] text-sm text-[#173f35]",
    image && "bg-white",
  )}>
    {image ? <img src={image} alt="" className="size-full object-contain" onError={() => setFailed(true)} /> : label[0]}
  </span>;
}

function SidebarGroup({ group, activePage, onSelect }: {
  group: NavGroup;
  activePage: string;
  onSelect: (page: string) => void;
}) {
  const contentId = useId();
  const [expanded, setExpanded] = useState(() => ["Workspace", "Administration"].includes(group.label));
  const containsCurrentPage = group.items.some((item) => item.label === activePage);

  return (
    <div className="mb-2">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((current) => !current)}
        className="flex min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-white/65 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white/80"
      >
        <span className="flex-1">{group.label}</span>
        {!expanded && containsCurrentPage && <span className="size-1.5 rounded-full bg-[#e0b864]" aria-label="Contains current page" />}
        <ChevronDown aria-hidden className={cn("size-3.5 motion-safe:transition-transform", !expanded && "-rotate-90")} />
      </button>
      <ul id={contentId} hidden={!expanded} className="mt-0.5 space-y-0.5">
        {group.items.map((item) => {
          const active = item.label === activePage;
          return (
            <li key={item.label}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelect(item.label)}
                className={cn("group flex h-9 w-full items-center gap-3 rounded-xl border px-3 text-[13px] font-medium transition", active ? "border-white/20 bg-[var(--brand-soft)] text-[var(--brand)] shadow-sm" : "border-transparent text-white/68 hover:bg-white/[0.07] hover:text-white")}
              >
                <item.icon aria-hidden className={cn("size-[17px]", active ? "text-[var(--brand)]" : "text-white/50 group-hover:text-white/80")} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.count && <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-bold", active ? "bg-white/80 text-[var(--brand)]" : "bg-white/10 text-white/60")}>{item.count}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Logo() {
  return (
    <Link to="/" aria-label="Scribe Log home" className="flex min-h-11 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80">
      <ScribeMark inverse className="size-10 shrink-0" />
      <span>
        <span className="block font-display text-[17px] font-semibold tracking-[-0.02em]">Scribe Log</span>
        <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-white/40">Church workspace</span>
      </span>
    </Link>
  );
}
