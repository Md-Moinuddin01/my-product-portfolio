import { createFileRoute } from "@tanstack/react-router";

import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { Certificates } from "@/components/site/Certificates";

const TITLE = "Certificates — MD Moinuddin";
const DESCRIPTION =
  "Certifications earned by MD Moinuddin across machine learning, full-stack web development, Web3 and cybersecurity.";

export const Route = createFileRoute("/certificates")({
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
  component: CertificatesPage,
});

function CertificatesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <main className="pt-16">
        <Certificates />
      </main>
      <Footer />
    </div>
  );
}
