import { createFileRoute } from "@tanstack/react-router";
import { App } from "@/components/app";

export const Route = createFileRoute("/people/$workspace/members/$member")({
  head: () => ({ meta: [{ title: "Member profile — Scribe Log" }] }),
  component: MemberRoute,
});

function MemberRoute() {
  const memberRoute = Route.useParams();
  return <App memberRoute={memberRoute} />;
}
