import * as Dialog from "@radix-ui/react-dialog";
import { Building2, CalendarDays, ClipboardList, UsersRound } from "lucide-react";
import { ScribeMark } from "./brand-mark";

export function markWorkspaceWelcome(code: string) {
  try { window.sessionStorage.setItem("scribe-workspace-welcome", code); } catch { /* onboarding still works */ }
}
export function hasWorkspaceWelcome(code: string) {
  try { return window.sessionStorage.getItem("scribe-workspace-welcome") === code; } catch { return false; }
}
export function clearWorkspaceWelcome(code: string) {
  try { if (hasWorkspaceWelcome(code)) window.sessionStorage.removeItem("scribe-workspace-welcome"); } catch { /* optional welcome */ }
}

export function WorkspaceWelcome({ onClose }: { onClose: () => void }) {
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-[#07110d]/75 backdrop-blur-sm" />
      <Dialog.Content onCloseAutoFocus={(event) => {
        event.preventDefault();
        document.getElementById("workspace-page-title")?.focus();
      }} className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#385146] bg-[#14231d] text-center text-[#f3f6f3] shadow-2xl outline-none">
        <div aria-hidden="true" className="relative grid h-40 place-items-center overflow-hidden border-b border-white/10 bg-[#0b1511] [background-image:radial-gradient(ellipse_at_center,#224a37,transparent_68%)] sm:h-48">
          <Building2 className="absolute left-[18%] top-[22%] size-8 -rotate-12 rounded-lg bg-[#244338] p-1.5 text-[#b7d6c7]" />
          <UsersRound className="absolute right-[19%] top-[20%] size-8 rotate-12 rounded-lg bg-[#304439] p-1.5 text-[#d3dfd3]" />
          <CalendarDays className="absolute bottom-[16%] left-[27%] size-7 rotate-12 rounded-lg bg-[#463d29] p-1.5 text-[#e1bb72]" />
          <ClipboardList className="absolute bottom-[14%] right-[25%] size-7 -rotate-12 rounded-lg bg-[#38493f] p-1.5 text-[#c0d5c8]" />
          <div className="grid size-[72px] place-items-center rounded-2xl border border-[#719280] bg-[#153f36] shadow-lg shadow-[#081a11]/70">
            <ScribeMark inverse className="size-12" />
          </div>
        </div>
        <div className="space-y-3 px-6 pb-6 pt-5 sm:px-8">
          <Dialog.Title className="text-2xl font-semibold tracking-tight">Welcome to <span className="text-[#e1bb72]">Scribe Log</span></Dialog.Title>
          <Dialog.Description className="text-sm leading-6 text-[#acbcb2]">Keep your church’s people, finances and records together, from the main branch to every local unit.</Dialog.Description>
          <Dialog.Close className="mt-3 min-h-11 rounded-lg bg-[#e1bb72] px-8 text-sm font-semibold text-[#111b15] hover:bg-[#f2ce89] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e1bb72]">Get started</Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
