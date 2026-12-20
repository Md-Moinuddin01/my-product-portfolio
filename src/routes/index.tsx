import { createFileRoute } from "@tanstack/react-router";

import { Nav } from "@/components/site/Nav";
import { Hero } from "@/components/site/Hero";
import { IdeaStack } from "@/components/site/IdeaStack";
import { BriefStrip } from "@/components/site/BriefStrip";
import { OrbitalSpeed } from "@/components/site/OrbitalSpeed";
import { SelectedWork } from "@/components/site/SelectedWork";
import { TechStack } from "@/components/site/TechStack";
import { PocketShowcase } from "@/components/site/PocketShowcase";
import { CommunityVoices } from "@/components/site/CommunityVoices";
import { Contact } from "@/components/site/Contact";
import { Footer } from "@/components/site/Footer";

const TITLE = "MD Moinuddin — AI/ML Developer & Web3 Builder";
const DESCRIPTION =
  "Portfolio of MD Moinuddin, an AI/ML developer, Web3 builder, 3x Mentor, 1x Judge, and full-stack engineer.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav />
      <main>
        <Hero />
        <IdeaStack />
        <BriefStrip />
        <OrbitalSpeed />
        <SelectedWork />
        <TechStack />
        <PocketShowcase />
        <CommunityVoices />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
