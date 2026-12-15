import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";

export const Route = createFileRoute("/returning")({
  component: LoginPage,
  head: () => ({ meta: [{ title: "Existing workspace — Scribe Log" }] }),
});
