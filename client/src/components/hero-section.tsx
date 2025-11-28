import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, QrCode } from "lucide-react";
import heroImage from "@assets/generated_images/Community_faith_gathering_hero_1955183e.png";

export function HeroSection() {
  const [_, setLocation] = useLocation();

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70" />
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="space-y-8">
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight">
            Empowering Faith-Based
            <br />
            <span className="text-primary">Giving in Seconds</span>
          </h1>
          
          <p className="text-xl sm:text-2xl text-white/90 max-w-3xl mx-auto leading-relaxed">
            A modern fundraising platform designed for churches and faith-based organizations. 
            Accept donations instantly via QR codes, manage campaigns, and connect with your community.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Button 
              size="lg" 
              className="text-lg px-8 py-6 min-h-14"
              onClick={() => {
                const campaignsSection = document.getElementById("campaigns");
                if (campaignsSection) {
                  campaignsSection.scrollIntoView({ behavior: "smooth" });
                }
              }}
              data-testid="button-start-giving"
            >
              Start Giving <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="text-lg px-8 py-6 min-h-14 bg-white/10 backdrop-blur-md border-white/20 text-white hover:bg-white/20"
              onClick={() => setLocation("/register")}
              data-testid="button-for-organizations"
            >
              <QrCode className="mr-2 h-5 w-5" />
              For Organizations
            </Button>
          </div>
          
          <div className="pt-8">
            <p className="text-sm text-white/70 font-medium">
              Trusted by 500+ Organizations Worldwide
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
