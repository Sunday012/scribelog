import { createFileRoute } from "@tanstack/react-router";
import { App } from "@/components/app";
import { moduleWorkflows } from "@/lib/workflows";

export const Route = createFileRoute("/staff/$workflow")({
  head: ({ params }) => ({
    meta: [{ title: `${moduleWorkflows["Staff & roles"].find((workflow) => workflow.id === params.workflow)?.label ?? "Staff & roles"} — Scribe Log` }],
  }),
  component: StaffCategory,
});

function StaffCategory() {
  const { workflow } = Route.useParams();
  return <App staffRoute staffWorkflow={workflow} />;
}
