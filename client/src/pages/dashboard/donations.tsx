import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, Plus, Download, Receipt, Mail, Edit } from "lucide-react";
import { format } from "date-fns";
import { Breadcrumbs } from "@/components/breadcrumbs";
import type { DonationWithDonor } from "@shared/schema";

export default function DonationsPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [donationType, setDonationType] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Get orgId from session
  const { data: session } = useQuery<{ user: { orgId: string } }>({
    queryKey: ["/api/auth/session"],
  });

  const orgId = session?.user?.orgId;

  // Fetch donations with filters
  const queryParams = new URLSearchParams();
  if (donationType !== "all") queryParams.append("donationType", donationType);
  if (dateFrom) queryParams.append("startDate", dateFrom);
  if (dateTo) queryParams.append("endDate", dateTo);

  const { data: donations, isLoading } = useQuery<DonationWithDonor[]>({
    queryKey: [`/api/org/${orgId}/donations?${queryParams.toString()}`],
    enabled: !!orgId,
  });

  // Client-side search filtering
  const filteredDonations = useMemo(() => {
    if (!donations) return [];

    return donations.filter((donation) => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const donorName = `${donation.donor?.firstName} ${donation.donor?.lastName}`.toLowerCase();
        const matchesSearch = 
          donorName.includes(query) ||
          donation.donor?.email?.toLowerCase().includes(query) ||
          donation.amount.includes(query) ||
          donation.donationType.toLowerCase().includes(query) ||
          donation.notes?.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [donations, searchQuery]);

  // Calculate active filters count
  const activeFiltersCount = [
    donationType !== "all",
    dateFrom,
    dateTo,
  ].filter(Boolean).length;

  // Calculate total amount
  const totalAmount = useMemo(() => {
    if (!filteredDonations) return "0.00";
    const total = filteredDonations.reduce((sum, d) => sum + parseFloat(d.amount), 0);
    return total.toFixed(2);
  }, [filteredDonations]);

  const handleClearFilters = () => {
    setDonationType("all");
    setDateFrom("");
    setDateTo("");
  };

  const handleExport = () => {
    // Simple CSV export
    if (!filteredDonations || filteredDonations.length === 0) return;

    const headers = ["Date", "Donor", "Type", "Category", "Amount", "Currency", "Thank You Sent", "Notes"];
    const csvContent = [
      headers.join(","),
      ...filteredDonations.map(d => [
        format(new Date(d.createdAt), "yyyy-MM-dd"),
        `${d.donor?.firstName} ${d.donor?.lastName}`,
        d.donationType,
        d.category || "",
        d.amount,
        d.currency,
        d.thankYouSent ? "Yes" : "No",
        d.notes || ""
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `donations-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  return (
    <div className="p-8 space-y-6">
      <Breadcrumbs items={[{ label: "Donations" }]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Donations Journal</h1>
          <p className="text-muted-foreground mt-1">
            Track and manage all donations across campaigns, events, and manual entries
          </p>
        </div>
        <Button onClick={() => navigate("/dashboard/donations/new")} data-testid="button-add-donation">
          <Plus className="h-4 w-4 mr-2" />
          Add Donation
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Donations</CardTitle>
              <CardDescription>
                {filteredDonations?.length || 0} donations • Total: ${totalAmount}
              </CardDescription>
            </div>
            <Button variant="outline" onClick={handleExport} data-testid="button-export-donations">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by donor name, email, amount, or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-donations"
              />
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              data-testid="button-toggle-filters"
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-4 p-4 bg-muted/50 rounded-lg">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">Donation Type</label>
                <Select value={donationType} onValueChange={setDonationType}>
                  <SelectTrigger data-testid="select-donation-type-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="campaign">Campaign</SelectItem>
                    <SelectItem value="event">Event</SelectItem>
                    <SelectItem value="in-kind">In-Kind</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="bank">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">From Date</label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  data-testid="input-date-from"
                />
              </div>

              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">To Date</label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  data-testid="input-date-to"
                />
              </div>

              {activeFiltersCount > 0 && (
                <div className="flex items-end">
                  <Button variant="outline" onClick={handleClearFilters} data-testid="button-clear-filters">
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredDonations && filteredDonations.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Donor</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Receipt</TableHead>
                    <TableHead>Thank You</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDonations.map((donation) => (
                    <TableRow key={donation.id} data-testid={`row-donation-${donation.id}`}>
                      <TableCell>
                        <div className="text-sm">
                          {format(new Date(donation.createdAt), "MMM d, yyyy")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">
                            {donation.donor?.firstName} {donation.donor?.lastName}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {donation.donor?.email}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {donation.donationType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {donation.category ? (
                          <Badge variant="secondary">
                            {donation.category}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {donation.currency} {parseFloat(donation.amount).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {donation.receiptUrl ? (
                          <a
                            href={donation.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline inline-flex items-center gap-1"
                            data-testid={`link-receipt-${donation.id}`}
                          >
                            <Receipt className="h-4 w-4" />
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {donation.thankYouSent ? (
                          <div className="flex items-center gap-1 text-green-600">
                            <Mail className="h-4 w-4" />
                            <span className="text-sm">Sent</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">Not sent</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {donation.notes || "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => navigate(`/dashboard/donations/${donation.id}/edit`)}
                          data-testid={`button-edit-donation-${donation.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <div className="flex flex-col items-center gap-2">
                <Receipt className="h-12 w-12 opacity-50" />
                <p>No donations found</p>
                <Button variant="outline" onClick={() => navigate("/dashboard/donations/new")} data-testid="button-add-first-donation">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Donation
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
