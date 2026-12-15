import { createFileRoute } from "@tanstack/react-router";
import { App } from "@/components/app";
import { parseWorkspaceLevel } from "@/lib/data";
import { workspaceLevelLabel } from "@/lib/display-labels";

export const Route = createFileRoute("/workspace/$level")({
  head: ({ params }) => ({ meta: [{ title: `${workspaceLevelLabel(params.level.charAt(0).toUpperCase() + params.level.slice(1))} workspace — Scribe Log` }] }),
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const { level: levelParam } = Route.useParams();
  const level = parseWorkspaceLevel(levelParam);
  if (!level) return <main className="grid min-h-[100dvh] place-items-center bg-[#f4f6f3] p-6 text-center"><div><h1 className="font-display text-2xl font-semibold text-[#17271f]">Unknown workspace level</h1><a href="/login" className="mt-4 inline-flex text-sm font-bold text-[var(--brand)]">Return to secure sign in</a></div></main>;
  return <App requiredLevel={level} />;
}
