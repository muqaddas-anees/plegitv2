import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Loader2, RefreshCw, ArrowUp, Users, Calendar, CreditCard, TrendingUp, Crown, Zap, Check } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

type SubscriptionPlan = {
  id: string;
  tierCode: string;
  name: string;
  description: string;
  baseMonthlyPrice: string;
  baseYearlyPrice: string;
  currency: string;
  minMembers: number;
  maxMembers: number | null;
};

type OrganizationSubscription = {
  id: string;
  orgId: string;
  planId: string;
  billingCycle: string;
  memberCount: number;
  autoUpgradeQueued: boolean;
};

type SubscriptionInfo = {
  subscription: OrganizationSubscription;
  plan: SubscriptionPlan;
  usagePercentage: number;
  recommendedTier: SubscriptionPlan | null;
};

type PlanPricing = {
  currency: string;
  monthlyPrice: string;
  yearlyPrice: string;
};

type AvailablePlan = SubscriptionPlan & {
  pricing: {
    GBP: PlanPricing | null;
    USD: PlanPricing | null;
    AED: PlanPricing | null;
  };
};

type AvailablePlansResponse = {
  currentPlan: SubscriptionPlan;
  availablePlans: AvailablePlan[];
  currentMemberCount: number;
  defaultCurrency: 'GBP' | 'USD' | 'AED';
};

export default function SubscriptionPage() {
  const { toast } = useToast();
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [selectedCurrency, setSelectedCurrency] = useState<'GBP' | 'USD' | 'AED'>('GBP');
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false);
  const [selectedUpgradePlan, setSelectedUpgradePlan] = useState<AvailablePlan | null>(null);
  const hasInitializedCurrency = useRef(false);

  const { data: session, isLoading: sessionLoading } = useQuery<{ user: { orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId;

  const { data: subscriptionInfo, isLoading: subscriptionLoading } = useQuery<SubscriptionInfo>({
    queryKey: ["/api/org", orgId, "subscription"],
    enabled: !!orgId,
  });

  const { data: availablePlansData, isLoading: plansLoading } = useQuery<AvailablePlansResponse>({
    queryKey: ["/api/org", orgId, "subscription", "available-plans"],
    enabled: !!orgId,
    onSuccess: (data) => {
      // Set default currency from organization settings (only on first load)
      if (data?.defaultCurrency && !hasInitializedCurrency.current) {
        // Ensure currency is supported (GBP, USD, AED)
        const supportedCurrencies: ('GBP' | 'USD' | 'AED')[] = ['GBP', 'USD', 'AED'];
        const safeCurrency = supportedCurrencies.includes(data.defaultCurrency) 
          ? data.defaultCurrency 
          : 'GBP';
        setSelectedCurrency(safeCurrency);
        hasInitializedCurrency.current = true;
      }
    },
  });

  const isLoading = sessionLoading || subscriptionLoading;

  const updateMemberCountMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/org/${orgId}/subscription/update-member-count`),
    onSuccess: (data: any) => {
      toast({
        title: "Success",
        description: data.message || "Member count updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/org", orgId, "subscription"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update member count",
        variant: "destructive",
      });
    },
  });

  const createCheckoutMutation = useMutation({
    mutationFn: async (data: { planId: string; billingCycle: string; currency: string }) => {
      const response = await apiRequest("POST", `/api/org/${orgId}/subscription/create-checkout`, data);
      return response.json();
    },
    onSuccess: (data: { sessionId: string; url: string }) => {
      // Redirect to Stripe Checkout
      window.location.href = data.url;
    },
    onError: (error: Error) => {
      toast({
        title: "Checkout Error",
        description: error.message || "Failed to create checkout session",
        variant: "destructive",
      });
    },
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/org/${orgId}/subscription/cancel`);
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Subscription Canceled",
        description: data.message || "Your subscription will be canceled at the end of the billing period",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/org", orgId, "subscription"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Cancellation Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!subscriptionInfo) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertTitle>No subscription found</AlertTitle>
          <AlertDescription>
            Your organization does not have an active subscription. Please contact support.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const { subscription, plan, usagePercentage, recommendedTier } = subscriptionInfo;

  if (!subscription || !plan) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertTitle>Invalid subscription data</AlertTitle>
          <AlertDescription>
            Unable to load subscription information. Please try refreshing the page or contact support.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const isNearLimit = usagePercentage > 80;
  const isOverLimit = usagePercentage > 100;
  const isFreeTier = plan.tierCode === 'free';
  const monthlyPrice = parseFloat(plan.baseMonthlyPrice);
  const yearlyPrice = parseFloat(plan.baseYearlyPrice);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-subscription-title">
            Subscription
          </h1>
          <p className="text-muted-foreground">
            Manage your subscription and view usage
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => updateMemberCountMutation.mutate()}
          disabled={updateMemberCountMutation.isPending}
          data-testid="button-refresh-member-count"
        >
          {updateMemberCountMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh Member Count
            </>
          )}
        </Button>
      </div>

      {subscription.autoUpgradeQueued && (
        <Alert data-testid="alert-upgrade-queued">
          <TrendingUp className="h-4 w-4" />
          <AlertTitle>Upgrade Recommended</AlertTitle>
          <AlertDescription>
            Your organization has exceeded the member limit for your current tier.
            An upgrade to {recommendedTier?.name} has been queued. Please contact support to complete the upgrade.
          </AlertDescription>
        </Alert>
      )}

      {isNearLimit && !isOverLimit && !subscription.autoUpgradeQueued && (
        <Alert data-testid="alert-near-limit">
          <AlertTitle>Approaching Member Limit</AlertTitle>
          <AlertDescription>
            You are using {usagePercentage.toFixed(0)}% of your member capacity.
            Consider upgrading to avoid service interruption.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-current-plan">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{plan.name}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {plan.tierCode}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-member-count">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subscription.memberCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              of {plan.maxMembers || '∞'} members
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-billing-cycle">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Billing</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isFreeTier ? 'FREE' : capitalize(subscription.billingCycle)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isFreeTier ? (
                'No payment required'
              ) : (
                <>
                  {plan.currency} {subscription.billingCycle === 'monthly' 
                    ? monthlyPrice.toFixed(2) 
                    : yearlyPrice.toFixed(2)}
                  /{subscription.billingCycle === 'monthly' ? 'mo' : 'yr'}
                </>
              )}
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-usage">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usage</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usagePercentage.toFixed(0)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {isOverLimit ? 'Over limit' : 'of capacity'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-plan-details">
        <CardHeader>
          <CardTitle>Plan Details</CardTitle>
          <CardDescription>{plan.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Member Capacity</span>
              <span className="text-sm text-muted-foreground">
                {subscription.memberCount} / {plan.maxMembers || '∞'}
              </span>
            </div>
            <Progress 
              value={Math.min(usagePercentage, 100)} 
              className="h-2"
              data-testid="progress-usage"
            />
            {isOverLimit && (
              <p className="text-sm text-destructive mt-2">
                You have exceeded your member limit. Please upgrade your plan.
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-sm text-muted-foreground">Member Range</div>
              <div className="text-lg font-semibold">
                {plan.minMembers} - {plan.maxMembers || '∞'} members
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Included Features</div>
              <div className="text-lg font-semibold">
                {isFreeTier ? 'Donor CRM, Contacts, Landing Page' : 'All Marketplace Modules'}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <div className="text-sm text-muted-foreground">Monthly Price</div>
              <div className="text-lg font-semibold">
                {isFreeTier ? (
                  'FREE'
                ) : (
                  `${plan.currency} ${monthlyPrice.toFixed(2)} / month`
                )}
              </div>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Yearly Price</div>
              <div className="text-lg font-semibold">
                {isFreeTier ? (
                  'FREE'
                ) : (
                  <>
                    {plan.currency} {yearlyPrice.toFixed(2)} / year
                    <span className="text-sm text-muted-foreground ml-2">(10% savings)</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cancel Subscription Section - Only for paid tiers */}
      {!isFreeTier && (
        <Card data-testid="card-cancel-subscription">
          <CardHeader>
            <CardTitle>Cancel Subscription</CardTitle>
            <CardDescription>
              Cancel your subscription at the end of the current billing period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              onClick={() => cancelSubscriptionMutation.mutate()}
              disabled={cancelSubscriptionMutation.isPending}
              data-testid="button-cancel-subscription"
            >
              {cancelSubscriptionMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Canceling...
                </>
              ) : (
                "Cancel Subscription"
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Plan Change Section - Show for all tiers */}
      {availablePlansData && availablePlansData.availablePlans.length > 0 && (
        <div className="space-y-6">
          {/* Hero Callout for FREE Tier Only */}
          {isFreeTier && (
            <Card className="bg-gradient-to-br from-primary/10 via-background to-background border-primary/20" data-testid="card-upgrade-callout">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-full">
                  <Zap className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Unlock Full Platform Access</CardTitle>
                  <CardDescription className="text-base mt-1">
                    Upgrade to access all marketplace modules and grow with your community
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-start gap-3">
                  <div className="p-1 bg-primary/10 rounded">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">All Modules Unlocked</div>
                    <p className="text-sm text-muted-foreground">Events, Livestream, Sermons, Activities & more</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-1 bg-primary/10 rounded">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">Advanced Features</div>
                    <p className="text-sm text-muted-foreground">AI-powered tools, analytics & automation</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-1 bg-primary/10 rounded">
                    <Check className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">Scale Your Community</div>
                    <p className="text-sm text-muted-foreground">Support for up to 5000+ members</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          )}

          {/* Plan Change Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-bold">Choose Your Plan</h2>
                <p className="text-muted-foreground">Select the tier that fits your community size</p>
              </div>
              <div className="flex items-center gap-4">
                <Tabs value={selectedCurrency} onValueChange={(v) => setSelectedCurrency(v as 'GBP' | 'USD' | 'AED')} data-testid="tabs-currency">
                  <TabsList>
                    <TabsTrigger value="GBP" data-testid="tab-gbp">GBP (£)</TabsTrigger>
                    <TabsTrigger value="USD" data-testid="tab-usd">USD ($)</TabsTrigger>
                    <TabsTrigger value="AED" data-testid="tab-aed">AED (د.إ)</TabsTrigger>
                  </TabsList>
                </Tabs>
                <Tabs value={selectedBillingCycle} onValueChange={(v) => setSelectedBillingCycle(v as "monthly" | "yearly")} data-testid="tabs-billing-cycle">
                  <TabsList>
                    <TabsTrigger value="monthly" data-testid="tab-monthly">Monthly</TabsTrigger>
                    <TabsTrigger value="yearly" data-testid="tab-yearly">
                      Yearly
                      <Badge variant="secondary" className="ml-2">Save 10%</Badge>
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {availablePlansData.availablePlans.map((upgradePlan) => {
                const currencyPricing = upgradePlan.pricing[selectedCurrency];
                const price = selectedBillingCycle === "monthly" 
                  ? currencyPricing?.monthlyPrice 
                  : currencyPricing?.yearlyPrice;
                const priceValue = price ? parseFloat(price) : null;
                const displayPrice = priceValue === 0 ? 'FREE' : priceValue ? `${selectedCurrency === 'GBP' ? '£' : selectedCurrency === 'USD' ? '$' : 'د.إ'}${priceValue.toFixed(2)}` : 'N/A';
                
                const isMostPopular = upgradePlan.tierCode === "core";
                const isUpgrade = upgradePlan.minMembers > plan.minMembers;
                const isDowngrade = upgradePlan.minMembers < plan.minMembers;
                
                return (
                  <Card 
                    key={upgradePlan.id} 
                    className={`relative ${isMostPopular ? 'border-primary shadow-lg' : ''}`}
                    data-testid={`card-plan-${upgradePlan.tierCode}`}
                  >
                    {isMostPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="gap-1">
                          <Crown className="h-3 w-3" />
                          Most Popular
                        </Badge>
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl">{upgradePlan.name}</CardTitle>
                          <Badge variant="outline" className="mt-2">{upgradePlan.tierCode}</Badge>
                        </div>
                      </div>
                      <CardDescription className="mt-2">{upgradePlan.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="text-3xl font-bold">
                          {displayPrice}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {priceValue === 0 ? '' : `per ${selectedBillingCycle === "monthly" ? "month" : "year"}`}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>{upgradePlan.minMembers} - {upgradePlan.maxMembers || '∞'} members</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Check className="h-4 w-4 text-muted-foreground" />
                          <span>All Marketplace Modules</span>
                        </div>
                      </div>

                      {subscription.memberCount >= upgradePlan.minMembers && 
                       subscription.memberCount <= (upgradePlan.maxMembers || Infinity) && (
                        <Badge variant="secondary" className="w-full justify-center">
                          <ArrowUp className="h-3 w-3 mr-1" />
                          Recommended for your size
                        </Badge>
                      )}

                      <Button 
                        className="w-full" 
                        variant={isMostPopular ? "default" : "outline"}
                        onClick={() => {
                          setSelectedUpgradePlan(upgradePlan);
                          setUpgradeDialogOpen(true);
                        }}
                        data-testid={`button-${isUpgrade ? 'upgrade' : 'downgrade'}-${upgradePlan.tierCode}`}
                      >
                        {isUpgrade ? 'Upgrade' : 'Downgrade'} to {upgradePlan.name}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Plan Change Confirmation Dialog */}
      <Dialog open={upgradeDialogOpen} onOpenChange={setUpgradeDialogOpen}>
        <DialogContent data-testid="dialog-upgrade-confirm">
          <DialogHeader>
            <DialogTitle>
              {selectedUpgradePlan && selectedUpgradePlan.minMembers > plan.minMembers ? 'Upgrade' : 'Downgrade'} to {selectedUpgradePlan?.name}
            </DialogTitle>
            <DialogDescription>
              Review your plan change details before proceeding to checkout
            </DialogDescription>
          </DialogHeader>
          
          {selectedUpgradePlan && (() => {
            const currencyPricing = selectedUpgradePlan.pricing[selectedCurrency];
            const price = selectedBillingCycle === "monthly" 
              ? currencyPricing?.monthlyPrice 
              : currencyPricing?.yearlyPrice;
            const priceValue = price ? parseFloat(price) : 0;
            const displayPrice = priceValue === 0 ? 'FREE' : `${selectedCurrency === 'GBP' ? '£' : selectedCurrency === 'USD' ? '$' : 'د.إ'}${priceValue.toFixed(2)}`;
            
            return (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Plan</span>
                    <span className="font-semibold">{selectedUpgradePlan.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Currency</span>
                    <span className="font-semibold">{selectedCurrency}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Billing Cycle</span>
                    <span className="font-semibold">{capitalize(selectedBillingCycle)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Member Capacity</span>
                    <span className="font-semibold">
                      {selectedUpgradePlan.minMembers} - {selectedUpgradePlan.maxMembers || '∞'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Price</span>
                    <span className="font-semibold">
                      {displayPrice}
                      {priceValue === 0 ? '' : selectedBillingCycle === "monthly" ? '/mo' : '/yr'}
                    </span>
                  </div>
                </div>

                <Alert>
                  <AlertDescription>
                    <strong>Pro-ration:</strong> You'll be charged immediately and your billing cycle will start today.
                    All marketplace modules will be unlocked instantly.
                  </AlertDescription>
                </Alert>
              </div>
            );
          })()}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setUpgradeDialogOpen(false)}
              data-testid="button-cancel-upgrade"
            >
              Cancel
            </Button>
            <Button 
              onClick={() => {
                if (!selectedUpgradePlan) return;
                createCheckoutMutation.mutate({
                  planId: selectedUpgradePlan.id,
                  billingCycle: selectedBillingCycle,
                  currency: selectedCurrency,
                });
              }}
              disabled={createCheckoutMutation.isPending}
              data-testid="button-proceed-checkout"
            >
              {createCheckoutMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Proceed to Checkout
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {recommendedTier && (
        <Card data-testid="card-recommended-tier">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ArrowUp className="h-5 w-5" />
              <CardTitle>Recommended Upgrade</CardTitle>
            </div>
            <CardDescription>
              Based on your current member count, we recommend upgrading to the following tier
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{recommendedTier.name}</div>
                <p className="text-sm text-muted-foreground">{recommendedTier.description}</p>
              </div>
              <Badge variant="default" className="text-base px-4 py-2">
                {recommendedTier.tierCode}
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="text-sm text-muted-foreground">Member Range</div>
                <div className="text-lg font-semibold">
                  {recommendedTier.minMembers} - {recommendedTier.maxMembers || '∞'}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Monthly Price</div>
                <div className="text-lg font-semibold">
                  {recommendedTier.currency} {parseFloat(recommendedTier.baseMonthlyPrice).toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Yearly Price</div>
                <div className="text-lg font-semibold">
                  {recommendedTier.currency} {parseFloat(recommendedTier.baseYearlyPrice).toFixed(2)}
                </div>
              </div>
            </div>

            <Button className="w-full" data-testid="button-contact-support">
              <CreditCard className="mr-2 h-4 w-4" />
              Contact Support to Upgrade
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
