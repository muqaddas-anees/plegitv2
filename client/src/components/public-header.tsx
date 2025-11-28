import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";
import { Menu, X } from "lucide-react";
import logoImage from "@assets/Plegit Logo Blue_1761395766884.png";

export function PublicHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [_, setLocation] = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-background/95 backdrop-blur-md border-b shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <img 
              src={logoImage} 
              alt="Plegit" 
              className="h-8 w-auto"
              data-testid="img-logo"
            />
            
            <nav className="hidden md:flex items-center gap-6">
              <a
                href="#campaigns"
                className={`text-sm font-medium transition-colors hover-elevate px-3 py-2 rounded-md ${
                  isScrolled ? "text-foreground" : "text-white"
                }`}
                data-testid="link-campaigns"
              >
                Campaigns
              </a>
              <a
                href="#events"
                className={`text-sm font-medium transition-colors hover-elevate px-3 py-2 rounded-md ${
                  isScrolled ? "text-foreground" : "text-white"
                }`}
                data-testid="link-events"
              >
                Events
              </a>
              <a
                href="#how-it-works"
                className={`text-sm font-medium transition-colors hover-elevate px-3 py-2 rounded-md ${
                  isScrolled ? "text-foreground" : "text-white"
                }`}
                data-testid="link-how-it-works"
              >
                How It Works
              </a>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle />
            <Button 
              variant="ghost"
              className={isScrolled ? "" : "text-white hover:bg-white/10"}
              onClick={() => setLocation("/login")}
              data-testid="button-login"
            >
              Login
            </Button>
            <Button 
              onClick={() => {
                const campaignsSection = document.getElementById("campaigns");
                if (campaignsSection) {
                  campaignsSection.scrollIntoView({ behavior: "smooth" });
                }
              }}
              data-testid="button-give-now"
            >
              Give Now
            </Button>
          </div>

          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={isScrolled ? "" : "text-white"}
              data-testid="button-mobile-menu"
            >
              {isMobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <nav className="flex flex-col gap-2">
              <a
                href="#campaigns"
                className="px-3 py-2 text-sm font-medium hover-elevate rounded-md"
                data-testid="link-campaigns-mobile"
              >
                Campaigns
              </a>
              <a
                href="#events"
                className="px-3 py-2 text-sm font-medium hover-elevate rounded-md"
                data-testid="link-events-mobile"
              >
                Events
              </a>
              <a
                href="#how-it-works"
                className="px-3 py-2 text-sm font-medium hover-elevate rounded-md"
                data-testid="link-how-it-works-mobile"
              >
                How It Works
              </a>
              <div className="flex flex-col gap-2 pt-2">
                <Button 
                  variant="ghost" 
                  className="justify-start" 
                  onClick={() => {
                    setLocation("/login");
                    setIsMobileMenuOpen(false);
                  }}
                  data-testid="button-login-mobile"
                >
                  Login
                </Button>
                <Button 
                  onClick={() => {
                    const campaignsSection = document.getElementById("campaigns");
                    if (campaignsSection) {
                      campaignsSection.scrollIntoView({ behavior: "smooth" });
                    }
                    setIsMobileMenuOpen(false);
                  }}
                  data-testid="button-give-now-mobile"
                >
                  Give Now
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
