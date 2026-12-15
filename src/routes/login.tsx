import { createFileRoute } from "@tanstack/react-router";
import { OnboardingPage } from "@/components/onboarding-page";

export const Route = createFileRoute("/login")({
  component: OnboardingPage,
  head: () => ({ meta: [{ title: "Sign in — Scribe Log" }] }),
});
