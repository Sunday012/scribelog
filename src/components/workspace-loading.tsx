import { cn } from "@/lib/utils";

const block = "rounded-md bg-[#e2e9e4]";

export function WorkspaceLoading() {
  return (
    <div className="min-h-[100dvh] bg-[#f4f6f3]" role="status" data-workspace-loading="">
      <span className="sr-only">Loading workspace…</span>
      <div className="min-h-[100dvh] motion-safe:animate-pulse" aria-hidden="true">
        <div className="fixed inset-y-0 left-0 hidden w-[264px] flex-col bg-[#173f35] p-4 lg:flex">
          <div className="mb-6 mt-2 flex items-center gap-3 px-2">
            <div className="size-9 rounded-xl bg-white/15" />
            <div className="h-4 w-24 rounded-md bg-white/15" />
          </div>
          <div className="mb-7 h-[74px] rounded-xl border border-white/10 bg-white/5" />
          {[3, 4, 3].map((count, group) => (
            <div className="mb-7 space-y-3 px-2" key={group}>
              <div className="mb-4 h-2.5 w-20 rounded bg-white/10" />
              {Array.from({ length: count }, (_, row) => (
                <div className="flex h-5 items-center gap-3" key={row}>
                  <div className="size-4 rounded bg-white/10" />
                  <div className={cn("h-2.5 rounded bg-white/10", row % 2 ? "w-24" : "w-32")} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="lg:pl-[264px]">
          <div className="flex h-[72px] items-center gap-3 border-b border-[#e3e7e3] bg-white px-4 sm:px-6 lg:px-8">
            <div className={cn(block, "size-8 lg:hidden")} />
            <div className={cn(block, "h-4 w-36 sm:w-44")} />
            <div className={cn(block, "ml-auto hidden h-9 w-56 rounded-xl sm:block")} />
          </div>
          <div className="mx-auto max-w-[1520px] space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <div className={cn(block, "h-6 w-44 sm:w-60")} />
            <div className="space-y-3 rounded-2xl border border-[#e3e7e3] bg-white p-5">
              <div className={cn(block, "h-4 w-36")} />
              <div className={cn(block, "h-3 w-2/3 max-w-64")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div className="min-h-32 space-y-4 rounded-2xl border border-[#e3e7e3] bg-white p-5" key={index}>
                  <div className={cn(block, "h-4 w-2/5")} />
                  <div className={cn(block, "h-3 w-3/4")} />
                  <div className={cn(block, "h-3 w-1/2")} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
