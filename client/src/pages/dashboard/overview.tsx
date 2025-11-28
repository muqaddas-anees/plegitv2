import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Users, TrendingUp, Heart, Package, ShoppingBag } from "lucide-react";
import { Link } from "wouter";
import type { Campaign, Donation, Donor } from "@shared/schema";
import { PrayerTimesWidget } from "@/components/prayer-times-widget";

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

export default function OverviewPage() {
  // Get current user to retrieve orgId
  const { data: session } = useQuery<{ user: { orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId;

  const { data: enabledModules } = useQuery<EnabledModule[]>({
    queryKey: [`/api/org/${orgId}/modules`],
    enabled: !!orgId,
  });

  const { data: campaigns } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns", orgId],
    queryFn: async () => {
      const res = await fetch(`/api/campaigns?orgId=${orgId}`);
      if (!res.ok) throw new Error("Failed to fetch campaigns");
      return res.json();
    },
    enabled: !!orgId,
  });

  const { data: donations } = useQuery<Donation[]>({
    queryKey: ["/api/donations", orgId],
    queryFn: async () => {
      const res = await fetch(`/api/donations?orgId=${orgId}`);
      if (!res.ok) throw new Error("Failed to fetch donations");
      return res.json();
    },
    enabled: !!orgId,
  });

  const { data: donors } = useQuery<Donor[]>({
    queryKey: ["/api/donors", orgId],
    queryFn: async () => {
      const res = await fetch(`/api/donors?orgId=${orgId}`);
      if (!res.ok) throw new Error("Failed to fetch donors");
      return res.json();
    },
    enabled: !!orgId,
  });

  const totalRaised = campaigns?.reduce(
    (sum, c) => sum + parseFloat(c.currentAmount),
    0
  ) || 0;

  const totalGoal = campaigns?.reduce(
    (sum, c) => sum + parseFloat(c.goalAmount),
    0
  ) || 0;

  const donorCount = donors?.length || 0;
  const campaignCount = campaigns?.length || 0;

  const thisMonthDonations = donations?.filter((d) => {
    const donationDate = new Date(d.createdAt);
    const now = new Date();
    return (
      donationDate.getMonth() === now.getMonth() &&
      donationDate.getFullYear() === now.getFullYear()
    );
  }) || [];

  const thisMonthTotal = thisMonthDonations.reduce(
    (sum, d) => sum + parseFloat(d.amount),
    0
  );

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard Overview</h1>
        <p className="text-muted-foreground">
          Your fundraising at a glance
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Raised"
          value={`$${totalRaised.toLocaleString()}`}
          change={{ value: 12.5, trend: "up" }}
          icon={DollarSign}
        />
        <StatCard
          title="Active Donors"
          value={donorCount.toString()}
          change={{ value: 8.2, trend: "up" }}
          icon={Users}
        />
        <StatCard
          title="Campaigns"
          value={campaignCount.toString()}
          icon={TrendingUp}
        />
        <StatCard
          title="This Month"
          value={`$${thisMonthTotal.toLocaleString()}`}
          change={{ value: 3.1, trend: "down" }}
          icon={Heart}
        />
      </div>

      {/* Active Modules Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Active Modules
              </CardTitle>
              <CardDescription>
                Features enabled for your organization
              </CardDescription>
            </div>
            <Link href="/dashboard/marketplace">
              <Button variant="outline" size="sm" data-testid="button-browse-marketplace">
                <ShoppingBag className="w-4 h-4 mr-2" />
                Browse Marketplace
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {enabledModules && enabledModules.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {enabledModules.map((em) => (
                <div
                  key={em.id}
                  className="flex flex-col items-center p-3 border rounded-md hover-elevate"
                  data-testid={`module-card-${em.module.moduleKey}`}
                >
                  <Package className="w-8 h-8 text-primary mb-2" />
                  <p className="font-medium text-sm text-center" data-testid={`text-module-title-${em.module.moduleKey}`}>
                    {em.module.title}
                  </p>
                  {em.module.isDefault && (
                    <Badge variant="secondary" className="mt-2 text-xs" data-testid={`badge-default-${em.module.moduleKey}`}>
                      Default
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">
                No modules enabled yet
              </p>
              <Link href="/dashboard/marketplace">
                <Button variant="outline" className="mt-4" data-testid="button-explore-marketplace">
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Explore Marketplace
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Prayer Times Widget - only shows if prayer_timetable module is enabled */}
        {enabledModules?.some(m => m.module.moduleKey === 'prayer_timetable') && <PrayerTimesWidget />}
        
        <Card className={enabledModules?.some(m => m.module.moduleKey === 'prayer_timetable') ? "lg:col-span-1" : "lg:col-span-1"}>
          <CardHeader>
            <CardTitle>Recent Donations</CardTitle>
          </CardHeader>
          <CardContent>
            {donations && donations.length > 0 ? (
              <div className="space-y-4">
                {donations.slice(0, 5).map((donation) => (
                  <div
                    key={donation.id}
                    className="flex items-center justify-between py-2 border-b last:border-0"
                  >
                    <div>
                      <p className="font-medium">{donation.donorName || "Anonymous"}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(donation.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <p className="font-semibold text-primary">
                      ${parseFloat(donation.amount).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                No donations yet
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {campaigns && campaigns.length > 0 ? (
              <div className="space-y-3">
                {campaigns.map((campaign) => {
                  const currentAmount = parseFloat(campaign.currentAmount);
                  const goalAmount = parseFloat(campaign.goalAmount);
                  const progress = (currentAmount / goalAmount) * 100;
                  const campaignDonations = donations?.filter(d => d.campaignId === campaign.id) || [];
                  const donationCount = campaignDonations.length;
                  
                  return (
                    <Link key={campaign.id} href={`/dashboard/campaigns/${campaign.id}/manage`}>
                      <div className="p-4 border rounded-lg hover-elevate active-elevate-2 cursor-pointer space-y-3" data-testid={`campaign-card-${campaign.id}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate" data-testid={`text-campaign-name-${campaign.id}`}>
                              {campaign.title}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {donationCount} {donationCount === 1 ? "donation" : "donations"}
                            </p>
                          </div>
                          <Badge variant="secondary" className="shrink-0">
                            {progress.toFixed(0)}%
                          </Badge>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Raised</span>
                            <span className="font-semibold">${currentAmount.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Goal</span>
                            <span className="font-medium">${goalAmount.toLocaleString()}</span>
                          </div>
                        </div>
                        
                        <div className="w-full bg-muted rounded-full h-2.5">
                          <div
                            className="bg-primary rounded-full h-2.5 transition-all"
                            style={{ width: `${Math.min(progress, 100)}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">
                  No campaigns yet
                </p>
                <Link href="/dashboard/campaigns/create">
                  <Button variant="outline" size="sm">
                    <Heart className="w-4 h-4 mr-2" />
                    Create Campaign
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
