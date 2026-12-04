import { createFileRoute } from "@tanstack/react-router";

import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { ProjectsDetail } from "@/components/site/ProjectsDetail";

const TITLE = "Projects & Architecture — MD Moinuddin";
const DESCRIPTION =
  "Comprehensive portfolio of AI/ML, Web3 security, analytics, and full-stack software projects engineered by MD Moinuddin.";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <main className="pt-16">
        <ProjectsDetail />
      </main>
      <Footer />
    </div>
  );
}
