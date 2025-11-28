import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { 
  LayoutDashboard, 
  Heart, 
  Users, 
  Calendar, 
  Settings, 
  LogOut, 
  ShoppingBag, 
  UserCircle,
  Video,
  BarChart3,
  QrCode,
  UsersRound,
  Globe,
  Receipt,
  Mail,
  HandHeart,
  FileText,
  MessageSquareHeart,
  CreditCard,
  BookOpen
} from "lucide-react";
import { Link, useLocation } from "wouter";
import logoImage from "@assets/Plegit Logo Blue_1761395766884.png";
import { ThemeToggle } from "./theme-toggle";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";

interface EnabledModule {
  id: string;
  orgId: string;
  moduleId: string;
  enabledAt: string;
  status: string;
  module: {
    id: string;
    moduleKey: string;
    title: string;
    description: string;
    isDefault: boolean;
  };
}

// Core menu items that are always visible
const coreMenuItems = [
  {
    title: "Overview",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Landing Page",
    url: "/dashboard/landing-page",
    icon: Globe,
  },
  {
    title: "Campaigns",
    url: "/dashboard/campaigns",
    icon: Heart,
  },
  {
    title: "Donors",
    url: "/dashboard/donors",
    icon: Users,
  },
  {
    title: "Contacts",
    url: "/dashboard/contacts",
    icon: UserCircle,
  },
  {
    title: "Donations",
    url: "/dashboard/donations",
    icon: Receipt,
  },
  {
    title: "Tax Relief Report",
    url: "/dashboard/gift-aid-report",
    icon: FileText,
  },
];

// Module-based menu items that only show when the module is enabled
const moduleMenuItems: Record<string, {
  title: string;
  url: string;
  icon: any;
}> = {
  events: {
    title: "Events",
    url: "/dashboard/events",
    icon: Calendar,
  },
  livestream: {
    title: "Livestreams",
    url: "/dashboard/livestreams",
    icon: Video,
  },
  analytics: {
    title: "Analytics",
    url: "/dashboard/analytics",
    icon: BarChart3,
  },
  qr_donations: {
    title: "QR Donations",
    url: "/dashboard/qr-donations",
    icon: QrCode,
  },
  volunteer_management: {
    title: "Volunteers",
    url: "/dashboard/volunteers",
    icon: UsersRound,
  },
  beneficiaries: {
    title: "Beneficiaries",
    url: "/dashboard/beneficiaries",
    icon: HandHeart,
  },
  prayer_timetable: {
    title: "Prayer Times",
    url: "/dashboard/prayer-settings",
    icon: QrCode,
  },
  prayer_wall: {
    title: "Prayer Wall",
    url: "/dashboard/prayer-wall",
    icon: MessageSquareHeart,
  },
  activities: {
    title: "Activities",
    url: "/dashboard/activities",
    icon: Calendar,
  },
  sermon_library: {
    title: "Sermons",
    url: "/dashboard/sermons",
    icon: BookOpen,
  },
  email_builder: {
    title: "Email Campaigns",
    url: "/dashboard/email-campaigns",
    icon: Mail,
  },
};

// System menu items that are always at the bottom
const systemMenuItems = [
  {
    title: "Marketplace",
    url: "/dashboard/marketplace",
    icon: ShoppingBag,
  },
  {
    title: "Subscription",
    url: "/dashboard/subscription",
    icon: CreditCard,
  },
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
];

export function AppSidebar() {
  const [location, navigate] = useLocation();
  const { toast } = useToast();

  // Get current user session to retrieve orgId
  const { data: session } = useQuery<{ user: { orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId;

  // Fetch enabled modules for the organization
  const { data: enabledModules } = useQuery<EnabledModule[]>({
    queryKey: [`/api/org/${orgId}/modules`],
    enabled: !!orgId,
  });

  // Build dynamic menu items based on enabled modules
  const dynamicModuleItems = enabledModules
    ?.map((enabledModule) => {
      const moduleKey = enabledModule.module.moduleKey;
      return moduleMenuItems[moduleKey];
    })
    .filter(Boolean) || [];

  // Combine all menu items
  const allMenuItems = [
    ...coreMenuItems,
    ...dynamicModuleItems,
    ...systemMenuItems,
  ];

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      // Clear session cache
      queryClient.setQueryData(["/api/auth/session"], null);
      sessionStorage.clear();
      navigate("/login");
      window.location.reload();
    } catch (error) {
      toast({
        title: "Logout failed",
        description: "Failed to logout. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <img src={logoImage} alt="Plegit" className="h-8 w-auto object-contain" />
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {allMenuItems.map((item) => {
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive}>
                      <Link href={item.url} data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Hope Community</span>
          <ThemeToggle />
        </div>
        <SidebarMenuButton onClick={handleLogout} data-testid="button-logout">
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </SidebarMenuButton>
      </SidebarFooter>
    </Sidebar>
  );
}
