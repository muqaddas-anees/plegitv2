import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DonationThankYouSettings from "@/pages/dashboard/settings/donation-thank-you";
import StripeConnectionSettings from "@/pages/dashboard/settings/stripe-connection";
import { Settings as SettingsIcon } from "lucide-react";

interface SessionResponse {
  user: {
    orgId: string;
  };
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("donation-thank-you");

  const { data: sessionData } = useQuery<SessionResponse>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = sessionData?.user?.orgId;

  if (!orgId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <SettingsIcon className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-settings-title">Settings</h1>
          <p className="text-muted-foreground">Manage your organization settings and preferences</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-1 lg:grid-cols-4 gap-2">
          <TabsTrigger value="donation-thank-you" data-testid="tab-donation-thank-you">
            Donation Thank You Notes
          </TabsTrigger>
          <TabsTrigger value="payments" data-testid="tab-payments">
            Payments
          </TabsTrigger>
          <TabsTrigger value="general" disabled data-testid="tab-general">
            General Settings
          </TabsTrigger>
          <TabsTrigger value="notifications" disabled data-testid="tab-notifications">
            Notifications
          </TabsTrigger>
        </TabsList>

        <TabsContent value="donation-thank-you" className="mt-6">
          <DonationThankYouSettings orgId={orgId} />
        </TabsContent>

        <TabsContent value="payments" className="mt-6">
          <StripeConnectionSettings orgId={orgId} />
        </TabsContent>

        <TabsContent value="general" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Configure general organization settings</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Manage email and notification settings</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
