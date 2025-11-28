import { PublicHeader } from "@/components/public-header";
import { HeroSection } from "@/components/hero-section";
import { CampaignsShowcase } from "@/components/campaigns-showcase";
import { FeaturesSection } from "@/components/features-section";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Bot } from "lucide-react";
import { useState } from "react";
import { AIAssistantChat } from "@/components/ai-assistant-chat";

export default function LandingPage() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <HeroSection />
      <CampaignsShowcase />
      <FeaturesSection />
      
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-primary/5">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <h2 className="text-3xl sm:text-4xl font-bold">
            Ready to Transform Your Fundraising?
          </h2>
          <p className="text-xl text-muted-foreground">
            Join hundreds of faith-based organizations using Plegit to raise more and build stronger communities.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-lg px-8" data-testid="button-get-started">
              Get Started Free
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8" data-testid="button-schedule-demo">
              Schedule a Demo
            </Button>
          </div>
        </div>
      </section>

      <Footer />

      {isChatOpen && (
        <div className="fixed bottom-4 right-4 z-50">
          <AIAssistantChat onClose={() => setIsChatOpen(false)} />
        </div>
      )}

      {!isChatOpen && (
        <Button
          size="icon"
          className="fixed bottom-4 right-4 z-50 h-14 w-14 rounded-full shadow-lg"
          onClick={() => setIsChatOpen(true)}
          data-testid="button-open-chat"
        >
          <Bot className="h-6 w-6" />
        </Button>
      )}
    </div>
  );
}
