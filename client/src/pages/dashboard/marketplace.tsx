import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Check, 
  Loader2, 
  Package, 
  ShoppingCart, 
  Calendar, 
  Video, 
  BarChart3, 
  QrCode,
  Users,
  Sparkles,
  BookOpen,
  Heart,
  Clock,
  MessageSquare,
  Contact,
  HandHeart,
  Target,
  Mail
} from "lucide-react";

interface ModulePricing {
  price: string;
  currency: string;
  billingPeriod: string;
}

interface MarketplaceModule {
  id: string;
  moduleKey: string;
  title: string;
  description: string;
  imageUrl: string | null;
  isDefault: boolean;
  isActive: boolean;
  pricing: ModulePricing | null;
}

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

const enableModuleSchema = z.object({
  moduleId: z.string().min(1, "Module ID is required"),
  confirmed: z.boolean().refine((val) => val === true, {
    message: "You must confirm to enable the module",
  }),
});

type EnableModuleFormValues = z.infer<typeof enableModuleSchema>;

export default function MarketplacePage() {
  const { toast } = useToast();
  const [selectedModule, setSelectedModule] = useState<MarketplaceModule | null>(null);
  const [showEnableDialog, setShowEnableDialog] = useState(false);

  const enableForm = useForm<EnableModuleFormValues>({
    resolver: zodResolver(enableModuleSchema),
    defaultValues: {
      moduleId: "",
      confirmed: false,
    },
  });

  // Get current user to retrieve orgId
  const { data: session } = useQuery<{ user: { orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId;

  const { data: availableModules, isLoading: modulesLoading, refetch: refetchAvailableModules } = useQuery<MarketplaceModule[]>({
    queryKey: ["/api/marketplace/modules"],
    enabled: !!orgId,
  });

  const { data: enabledModules, isLoading: enabledLoading, refetch: refetchEnabledModules } = useQuery<EnabledModule[]>({
    queryKey: [`/api/org/${orgId}/modules`],
    enabled: !!orgId,
  });

  const enableModuleMutation = useMutation({
    mutationFn: async (moduleId: string) => {
      if (!orgId) throw new Error("Organization ID not found");
      console.log("[Enable] Starting mutation for module:", moduleId);
      const response = await apiRequest("POST", `/api/org/${orgId}/modules`, { moduleId });
      console.log("[Enable] API response received, status:", response.status);
      const data = await response.json();
      console.log("[Enable] Response data:", data);
      return data;
    },
    onSuccess: async (data, moduleId) => {
      console.log("[Enable onSuccess] Called with orgId:", orgId, "moduleId:", moduleId);
      if (!orgId) {
        console.error("[Enable onSuccess] orgId is missing!");
        return;
      }
      
      // Close dialog and show toast
      setShowEnableDialog(false);
      setSelectedModule(null);
      enableForm.reset();
      console.log("[Enable onSuccess] Dialog closed, showing toast");
      
      toast({
        title: "Module enabled",
        description: "The module has been enabled and will be added to your subscription starting next billing cycle.",
      });
      
      console.log("[Enable onSuccess] Starting refetch...");
      // Force immediate refetch
      await queryClient.invalidateQueries({ 
        queryKey: [`/api/org/${orgId}/modules`],
        refetchType: 'active'
      });
      await queryClient.invalidateQueries({ 
        queryKey: ["/api/marketplace/modules"],
        refetchType: 'active'
      });
      console.log("[Enable onSuccess] Refetch complete");
    },
    onError: (error: any) => {
      console.error("[Enable onError] Error occurred:", error);
      toast({
        title: "Enable failed",
        description: error.message || "Failed to enable module",
        variant: "destructive",
      });
    },
  });

  const disableModuleMutation = useMutation({
    mutationFn: async (moduleId: string) => {
      if (!orgId) throw new Error("Organization ID not found");
      console.log("[Disable] Starting mutation for module:", moduleId);
      await apiRequest("DELETE", `/api/org/${orgId}/modules/${moduleId}`);
      console.log("[Disable] API request complete");
    },
    onSuccess: async () => {
      console.log("[Disable onSuccess] Called with orgId:", orgId);
      if (!orgId) {
        console.error("[Disable onSuccess] orgId is missing!");
        return;
      }
      
      console.log("[Disable onSuccess] Showing toast");
      toast({
        title: "Module disabled",
        description: "The module has been disabled and will be removed from your subscription in the next billing cycle.",
      });
      
      console.log("[Disable onSuccess] Starting refetch...");
      // Force immediate refetch
      await queryClient.invalidateQueries({ 
        queryKey: [`/api/org/${orgId}/modules`],
        refetchType: 'active'
      });
      await queryClient.invalidateQueries({ 
        queryKey: ["/api/marketplace/modules"],
        refetchType: 'active'
      });
      console.log("[Disable onSuccess] Refetch complete");
    },
    onError: (error: any) => {
      console.error("[Disable onError] Error occurred:", error);
      toast({
        title: "Disable failed",
        description: error.message || "Failed to disable module",
        variant: "destructive",
      });
    },
  });
  const isModuleEnabled = (moduleId: string) => {
    return enabledModules?.some((em) => em.moduleId === moduleId);
  };

  const handleEnableModule = (moduleId: string) => {
    const module = availableModules?.find(m => m.id === moduleId);
    if (!module) return;
    
    setSelectedModule(module);
    enableForm.reset({
      moduleId: module.id,
      confirmed: false,
    });
    setShowEnableDialog(true);
  };

  const onEnableSubmit = (data: EnableModuleFormValues) => {
    if (data.confirmed) {
      enableModuleMutation.mutate(data.moduleId);
    }
  };

  const formatPricing = (pricing: ModulePricing | null): string => {
    if (!pricing) return "Pricing not available";
    
    const currencySymbols: Record<string, string> = {
      GBP: "£",
      USD: "$",
      EUR: "€",
      AED: "AED ",
      PKR: "PKR ",
      ZAR: "R",
    };

    const symbol = currencySymbols[pricing.currency] || pricing.currency;
    const amount = parseFloat(pricing.price).toFixed(2);
    const period = pricing.billingPeriod === "monthly" ? "month" : pricing.billingPeriod;
    
    return `${symbol}${amount}/${period}`;
  };

  const getModuleIcon = (moduleKey: string) => {
    switch (moduleKey) {
      case "events":
        return Calendar;
      case "livestream":
        return Video;
      case "analytics":
        return BarChart3;
      case "qr_donations":
        return QrCode;
      case "volunteer_management":
        return Users;
      case "activities":
        return Calendar;
      case "sermon_library":
        return BookOpen;
      case "beneficiaries":
        return Heart;
      case "prayer_timetable":
        return Clock;
      case "ai_chatbot":
        return MessageSquare;
      case "contacts":
        return Contact;
      case "donors":
        return Users;
      case "fundraising":
        return Target;
      case "prayer_wall":
        return HandHeart;
      case "email_builder":
        return Mail;
      default:
        return Package;
    }
  };

  if (modulesLoading || enabledLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-7xl">
        <div className="space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-5 w-96" />
          </div>
          <div>
            <Skeleton className="h-8 w-48 mb-6" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="flex flex-col">
                  <CardHeader>
                    <Skeleton className="w-16 h-16 rounded-md mb-4" />
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </CardHeader>
                  <CardContent className="pt-0 mt-auto">
                    <Skeleton className="h-12 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Separate modules into enabled and available
  // For enabled modules, we need to get the marketplace module details + the org_module ID
  const enabledMarketplaceModules = availableModules?.map((m) => {
    const orgModule = enabledModules?.find((em) => em.moduleId === m.id);
    return orgModule ? { ...m, orgModuleId: orgModule.id } : null;
  }).filter(Boolean) || [];
  
  const availableMarketplaceModules = availableModules?.filter((m) => !isModuleEnabled(m.id) && !m.isDefault) || [];

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-7xl">
      <div className="space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="text-marketplace-title">
            Marketplace
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground">
            Expand your organization's capabilities with powerful modules - enable instantly and manage your subscription
          </p>
        </div>

        {/* Enabled Modules */}
        {enabledMarketplaceModules.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-xl sm:text-2xl font-semibold" data-testid="text-enabled-modules-heading">
                Your Active Modules
              </h2>
            </div>
            <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {enabledMarketplaceModules.map((module: any) => {
                const Icon = getModuleIcon(module.moduleKey);
                return (
                  <Card key={module.id} className="flex flex-col relative overflow-hidden" data-testid={`card-enabled-module-${module.id}`}>
                    <div className="absolute top-4 right-4 z-10">
                      <Badge className="bg-green-600 hover:bg-green-700 shadow-sm" data-testid={`status-enabled-${module.id}`}>
                        <Check className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    </div>
                    <CardHeader className="flex-1 pb-4">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
                      </div>
                      <CardTitle className="text-lg sm:text-xl" data-testid={`text-module-title-${module.id}`}>
                        {module.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-sm sm:text-base">
                        {module.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <Button
                        variant="outline"
                        className="w-full min-h-[44px]"
                        onClick={() => disableModuleMutation.mutate(module.id)}
                        disabled={disableModuleMutation.isPending}
                        data-testid={`button-disable-${module.id}`}
                      >
                        {disableModuleMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Disabling...
                          </>
                        ) : (
                          "Disable Module"
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Available Modules */}
        {availableMarketplaceModules.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-muted-foreground" />
              <h2 className="text-xl sm:text-2xl font-semibold" data-testid="text-available-modules-heading">
                Available Modules
              </h2>
            </div>
            <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {availableMarketplaceModules.map((module) => {
                const Icon = getModuleIcon(module.moduleKey);
                return (
                  <Card key={module.id} className="flex flex-col hover-elevate" data-testid={`card-available-module-${module.id}`}>
                    <CardHeader className="flex-1 pb-4">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-7 h-7 sm:w-8 sm:h-8 text-primary" />
                      </div>
                      <CardTitle className="text-lg sm:text-xl" data-testid={`text-module-title-${module.id}`}>
                        {module.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-3 text-sm sm:text-base leading-relaxed">
                        {module.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-4">
                      {module.pricing ? (
                        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                          <div className="flex items-center justify-between">
                            <span className="text-2xl font-bold text-primary">{formatPricing(module.pricing)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Added to your subscription when enabled
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 rounded-lg bg-muted/50 border border-muted">
                          <p className="text-sm font-medium text-muted-foreground">Pricing not available</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Contact support for pricing information
                          </p>
                        </div>
                      )}
                      <Button
                        className="w-full min-h-[44px]"
                        onClick={() => handleEnableModule(module.id)}
                        disabled={!module.pricing}
                        data-testid={`button-enable-${module.id}`}
                      >
                        <Check className="w-4 h-4 mr-2" />
                        {module.pricing ? "Enable Module" : "Pricing Unavailable"}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ) : (
          !enabledMarketplaceModules.length && (
            <Card data-testid="card-all-modules-enabled" className="border-dashed">
              <CardContent className="py-12 sm:py-16">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                    <Check className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg sm:text-xl font-semibold">All modules enabled!</h3>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
                      You have access to all available marketplace modules.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        )}

        {/* Enable Module Dialog */}
        <Dialog open={showEnableDialog} onOpenChange={setShowEnableDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle data-testid="text-enable-dialog-title">Enable Module</DialogTitle>
              <DialogDescription>
                Enable <strong data-testid="text-selected-module-title">{selectedModule?.title}</strong> for your organization?
              </DialogDescription>
            </DialogHeader>
            {selectedModule && (
              <div className="space-y-6 py-4">
                {selectedModule.pricing ? (
                  <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-primary">Module Pricing</p>
                      <span className="text-lg font-bold text-primary">{formatPricing(selectedModule.pricing)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      This module will be added to your subscription immediately. You'll be charged {formatPricing(selectedModule.pricing)} starting from your next billing cycle. You can disable it anytime, and it will be removed from your next billing cycle.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg bg-muted/50 border border-muted p-4">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Pricing not available</p>
                    <p className="text-xs text-muted-foreground">
                      Contact support to enable this module for your organization.
                    </p>
                  </div>
                )}
                <Form {...enableForm}>
                  <form onSubmit={enableForm.handleSubmit(onEnableSubmit)} id="enable-module-form">
                    <FormField
                      control={enableForm.control}
                      name="confirmed"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="checkbox-confirm-enable"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="cursor-pointer">
                              I understand this will be added to my subscription
                            </FormLabel>
                            <FormDescription className="text-xs leading-relaxed">
                              By enabling this module, you'll have instant access to all its features and the cost will be added to your subscription. You can disable it anytime.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </form>
                </Form>
              </div>
            )}
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEnableDialog(false);
                  setSelectedModule(null);
                  enableForm.reset();
                }}
                className="min-h-[44px]"
                data-testid="button-cancel-enable"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="enable-module-form"
                disabled={enableModuleMutation.isPending || !enableForm.watch("confirmed")}
                className="min-h-[44px]"
                data-testid="button-confirm-enable"
              >
                {enableModuleMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Enabling...
                  </>
                ) : (
                  "Enable Module"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
