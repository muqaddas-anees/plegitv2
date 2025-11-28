import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardProvider, useDashboard, DateRangePreset } from "@/contexts/dashboard-context";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Settings2, RefreshCw } from "lucide-react";
import { WIDGET_REGISTRY } from "@/components/widgets/widget-registry.tsx";
import { DashboardPreferences } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface DashboardContentProps {
  orgId: string;
  userId: string;
}

function DashboardContent({ orgId, userId }: DashboardContentProps) {
  const { preset, setPreset, dateRange } = useDashboard();
  const { toast } = useToast();
  const [isCustomizing, setIsCustomizing] = useState(false);

  // Fetch dashboard preferences
  const { data: preferences, isLoading: loadingPrefs } = useQuery<DashboardPreferences>({
    queryKey: ["/api/dashboard/preferences", orgId],
    enabled: !!orgId && !!userId,
  });

  // Update preferences mutation
  const updatePrefs = useMutation({
    mutationFn: async (updates: Partial<DashboardPreferences>) => {
      return await apiRequest("PATCH", "/api/dashboard/preferences", { ...updates, orgId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/preferences"] });
      toast({
        title: "Preferences saved",
        description: "Your dashboard has been updated",
      });
    },
  });

  const enabledWidgets = preferences?.widgetLayout?.enabled || [
    "donations",
    "campaigns",
    "events",
    "volunteers",
    "beneficiaries",
    "activities",
    "recent-activity",
  ];

  const toggleWidget = (widgetId: string) => {
    const newEnabled = enabledWidgets.includes(widgetId)
      ? enabledWidgets.filter((id) => id !== widgetId)
      : [...enabledWidgets, widgetId];

    updatePrefs.mutate({
      widgetLayout: {
        enabled: newEnabled,
        order: newEnabled,
        sizes: {},
      },
    });
  };

  if (loadingPrefs) {
    return <div className="p-6">Loading dashboard...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-analytics">
            Analytics Dashboard
          </h1>
          <p className="text-muted-foreground">
            Track your organization's performance and insights
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date Range Selector */}
          <Select value={preset} onValueChange={(value) => setPreset(value as DateRangePreset)}>
            <SelectTrigger className="w-[180px]" data-testid="select-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="last7days">Last 7 days</SelectItem>
              <SelectItem value="last30days">Last 30 days</SelectItem>
              <SelectItem value="last90days">Last 90 days</SelectItem>
              <SelectItem value="thisMonth">This Month</SelectItem>
              <SelectItem value="lastMonth">Last Month</SelectItem>
            </SelectContent>
          </Select>

          {/* Customize Button */}
          <Button
            variant={isCustomizing ? "default" : "outline"}
            size="icon"
            onClick={() => setIsCustomizing(!isCustomizing)}
            data-testid="button-customize-dashboard"
          >
            <Settings2 className="w-4 h-4" />
          </Button>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => queryClient.invalidateQueries()}
            data-testid="button-refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Customization Panel */}
      {isCustomizing && (
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Customize Dashboard</h3>
          <div className="flex flex-wrap gap-2">
            {Object.values(WIDGET_REGISTRY).map((widget) => (
              <Button
                key={widget.id}
                variant={enabledWidgets.includes(widget.id) ? "default" : "outline"}
                size="sm"
                onClick={() => toggleWidget(widget.id)}
                data-testid={`button-toggle-${widget.id}`}
                className="gap-2"
              >
                <widget.icon className="w-4 h-4" />
                {widget.title}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {enabledWidgets.map((widgetId) => {
          const widget = WIDGET_REGISTRY[widgetId];
          if (!widget) return null;

          const WidgetComponent = widget.component;

          return (
            <div
              key={widget.id}
              className={
                widget.defaultSize === "large"
                  ? "md:col-span-2 lg:col-span-3"
                  : widget.defaultSize === "medium"
                  ? "md:col-span-2 lg:col-span-2"
                  : "md:col-span-1 lg:col-span-1"
              }
              data-testid={`widget-container-${widget.id}`}
            >
              <WidgetComponent orgId={orgId} />
            </div>
          );
        })}
      </div>

      {enabledWidgets.length === 0 && (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No widgets enabled</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click the settings icon to customize your dashboard
          </p>
        </Card>
      )}
    </div>
  );
}

export default function AnalyticsDashboard() {
  // Get current user session to retrieve orgId and userId
  const { data: session } = useQuery<{ user: { id: string; orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId || "";
  const userId = session?.user?.id || "";

  if (!orgId || !userId) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <DashboardProvider>
      <DashboardContent orgId={orgId} userId={userId} />
    </DashboardProvider>
  );
}
