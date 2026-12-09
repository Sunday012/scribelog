import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/landing-page";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Scribe Log — One faithful record for every church unit" },
      { name: "description", content: "A secure, connected administration workspace for church people, finance, ministry, assets and records." },
    ],
  }),
  component: LandingPage,
});
