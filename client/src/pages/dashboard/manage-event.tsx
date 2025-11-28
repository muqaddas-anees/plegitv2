import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, MapPin, Users, Loader2, CheckCircle, XCircle, Mail, Phone, Download, Edit, Ticket, Tag, BarChart, QrCode as QrCodeIcon } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Event, EventRegistration } from "@shared/schema";
import { TicketTypesManager } from "@/components/ticket-types-manager";
import { PromoCodesManager } from "@/components/promo-codes-manager";
import { QRCodeDisplay } from "@/components/qr-code-display";

const DEMO_ORG_SLUG = "hope-community";

export default function ManageEventPage() {
  const [, params] = useRoute("/dashboard/events/:eventId/manage");
  const eventId = params?.eventId || "";
  const { toast } = useToast();

  const { data: event, isLoading: eventLoading } = useQuery<Event>({
    queryKey: [`/api/events/${eventId}`],
    enabled: !!eventId,
  });

  const { data: registrations = [], isLoading: registrationsLoading } = useQuery<EventRegistration[]>({
    queryKey: [`/api/event-registrations`, eventId],
    queryFn: async () => {
      const res = await fetch(`/api/event-registrations?eventId=${eventId}`);
      if (!res.ok) throw new Error("Failed to fetch registrations");
      return res.json();
    },
    enabled: !!eventId,
  });

  const checkInMutation = useMutation({
    mutationFn: async (registrationId: string) => {
      return await apiRequest("PATCH", `/api/event-registrations/${registrationId}`, {
        checkedIn: true,
        checkedInAt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      toast({
        title: "Check-in Successful",
        description: "Attendee has been checked in.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/event-registrations`, eventId] });
    },
    onError: () => {
      toast({
        title: "Check-in Failed",
        description: "Failed to check in attendee. Please try again.",
        variant: "destructive",
      });
    },
  });

  const exportCSV = () => {
    if (!registrations.length) return;

    const headers = ["First Name", "Last Name", "Email", "Phone", "Tickets", "Total Paid", "Donation", "Status", "QR Code", "Checked In"];
    const rows = registrations.map(r => [
      r.firstName,
      r.lastName,
      r.email,
      r.phone || "",
      r.ticketCount,
      r.totalPaid,
      r.donationAmount || "0",
      r.status,
      r.qrCode,
      r.checkedIn ? "Yes" : "No",
    ]);

    const csv = [headers, ...rows].map(row => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `event-${eventId}-registrations.csv`;
    a.click();

    toast({
      title: "Export Successful",
      description: "Registrations exported to CSV.",
    });
  };

  if (eventLoading || registrationsLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">Event not found</p>
      </div>
    );
  }

  const totalRevenue = registrations.reduce((sum, r) => sum + parseFloat(r.totalPaid), 0);
  const totalDonations = registrations.reduce((sum, r) => sum + parseFloat(r.donationAmount || "0"), 0);
  const checkedInCount = registrations.filter(r => r.checkedIn).length;
  const currencySymbol = {
    USD: "$",
    GBP: "£",
    EUR: "€",
    AED: "AED ",
  }[event.currency || "USD"] || "$";

  return (
    <div className="p-8 space-y-6">
      {/* Event Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-event-title">{event.title}</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {new Date(event.date).toLocaleDateString()} at {event.time}
            </div>
            {event.location && (
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {event.location}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/events/${eventId}/edit`}>
            <Button variant="outline" data-testid="button-edit">
              <Edit className="h-4 w-4 mr-2" />
              Edit Event
            </Button>
          </Link>
          <Button variant="outline" onClick={exportCSV} data-testid="button-export">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" data-testid="tab-overview">
            <BarChart className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="tickets" data-testid="tab-tickets">
            <Ticket className="h-4 w-4 mr-2" />
            Tickets
          </TabsTrigger>
          <TabsTrigger value="attendees" data-testid="tab-attendees">
            <Users className="h-4 w-4 mr-2" />
            Attendees
          </TabsTrigger>
          <TabsTrigger value="promo-codes" data-testid="tab-promo-codes">
            <Tag className="h-4 w-4 mr-2" />
            Promo Codes
          </TabsTrigger>
          <TabsTrigger value="check-in" data-testid="tab-check-in">
            <CheckCircle className="h-4 w-4 mr-2" />
            Check-in
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Registrations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-registrations">
                  {registrations.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  {event.attendeeCount} / {event.capacity} capacity
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Checked In</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-checked-in">
                  {checkedInCount}
                </div>
                <p className="text-xs text-muted-foreground">
                  {registrations.length > 0 ? Math.round((checkedInCount / registrations.length) * 100) : 0}% attendance
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-revenue">
                  {currencySymbol}{totalRevenue.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">From ticket sales</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Donations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-donations">
                  {currencySymbol}{totalDonations.toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">From optional donations</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Event Summary</CardTitle>
                <CardDescription>Quick overview of your event performance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Event Type</p>
                    <p className="text-muted-foreground capitalize">{event.eventType}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Ticket Price</p>
                    <p className="text-muted-foreground">
                      {event.isFree ? "Free" : `${currencySymbol}${parseFloat(event.ticketPrice || "0").toFixed(2)}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Capacity</p>
                    <p className="text-muted-foreground">{event.capacity} attendees</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Status</p>
                    <Badge>{event.status}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <QrCodeIcon className="h-5 w-5" />
                  <CardTitle>Event QR Code</CardTitle>
                </div>
                <CardDescription>Share this QR code for members to register</CardDescription>
              </CardHeader>
              <CardContent>
                <QRCodeDisplay 
                  campaignName={event.title}
                  url={`${window.location.origin}/events/${eventId}`}
                />
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-xs text-muted-foreground">
                    Members can scan this code to access the event page and buy tickets
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets">
          <TicketTypesManager eventId={eventId} />
        </TabsContent>

        {/* Attendees Tab */}
        <TabsContent value="attendees">
          <Card>
            <CardHeader>
              <CardTitle>Attendees</CardTitle>
              <CardDescription>View all registered attendees for this event</CardDescription>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No registrations yet
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Tickets</TableHead>
                        <TableHead>Amount Paid</TableHead>
                        <TableHead>QR Code</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registrations.map((registration) => (
                        <TableRow key={registration.id} data-testid={`row-registration-${registration.id}`}>
                          <TableCell>
                            <div className="font-medium">
                              {registration.firstName} {registration.lastName}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {registration.email}
                              </div>
                              {registration.phone && (
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  {registration.phone}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{registration.ticketCount}</Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              {currencySymbol}{parseFloat(registration.totalPaid).toLocaleString()}
                            </div>
                            {parseFloat(registration.donationAmount || "0") > 0 && (
                              <div className="text-xs text-muted-foreground">
                                + {currencySymbol}{parseFloat(registration.donationAmount || "0").toLocaleString()} donation
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                              {registration.qrCode}
                            </code>
                          </TableCell>
                          <TableCell>
                            {registration.checkedIn ? (
                              <Badge variant="default" className="bg-green-600">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Checked In
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                <XCircle className="h-3 w-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Promo Codes Tab */}
        <TabsContent value="promo-codes">
          <PromoCodesManager eventId={eventId} />
        </TabsContent>

        {/* Check-in Tab */}
        <TabsContent value="check-in">
          <Card>
            <CardHeader>
              <CardTitle>Check-in Management</CardTitle>
              <CardDescription>Check in attendees using QR codes or manually</CardDescription>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No registrations to check in yet
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold">{checkedInCount}</p>
                          <p className="text-sm text-muted-foreground">Checked In</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold">{registrations.length - checkedInCount}</p>
                          <p className="text-sm text-muted-foreground">Pending</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <p className="text-2xl font-bold">
                            {registrations.length > 0 ? Math.round((checkedInCount / registrations.length) * 100) : 0}%
                          </p>
                          <p className="text-sm text-muted-foreground">Attendance Rate</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Tickets</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {registrations.map((registration) => (
                          <TableRow key={registration.id}>
                            <TableCell className="font-medium">
                              {registration.firstName} {registration.lastName}
                            </TableCell>
                            <TableCell>{registration.email}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{registration.ticketCount}</Badge>
                            </TableCell>
                            <TableCell>
                              {registration.checkedIn ? (
                                <Badge variant="default" className="bg-green-600">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Checked In
                                </Badge>
                              ) : (
                                <Badge variant="secondary">
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Pending
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {!registration.checkedIn && (
                                <Button
                                  size="sm"
                                  onClick={() => checkInMutation.mutate(registration.id)}
                                  disabled={checkInMutation.isPending}
                                  data-testid={`button-checkin-${registration.id}`}
                                >
                                  {checkInMutation.isPending ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    "Check In"
                                  )}
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
