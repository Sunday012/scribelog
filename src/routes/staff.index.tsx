import { createFileRoute } from "@tanstack/react-router";
import { App } from "@/components/app";

export const Route = createFileRoute("/staff/")({
  head: () => ({ meta: [{ title: "Staff & roles — Scribe Log" }] }),
  component: StaffIndex,
});

function StaffIndex() {
  return <App staffRoute />;
}
