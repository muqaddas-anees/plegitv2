import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, MapPin, Users, Clock, Share2, Ticket, DollarSign, Heart, Mail, Phone, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Event, EventTicketType } from "@shared/schema";
import { useState } from "react";

export default function PublicEventPage() {
  const [, params] = useRoute("/events/:eventId");
  const eventId = params?.eventId || "";
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  // Form state
  const [selectedTicketType, setSelectedTicketType] = useState<string>("");
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [promoCode, setPromoCode] = useState("");
  const [donationAmount, setDonationAmount] = useState("");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });

  const { data: event, isLoading: eventLoading } = useQuery<Event>({
    queryKey: [`/api/events/${eventId}`],
    enabled: !!eventId,
  });

  const { data: ticketTypes = [] } = useQuery<EventTicketType[]>({
    queryKey: [`/api/events/${eventId}/ticket-types`],
    enabled: !!eventId,
  });

  const registerMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", `/api/events/${eventId}/register`, data);
    },
    onSuccess: () => {
      toast({
        title: "Registration Successful!",
        description: "You're all set! Check your email for confirmation details.",
      });
      // Invalidate registrations cache so management page shows new registration
      queryClient.invalidateQueries({ queryKey: [`/api/event-registrations`, eventId] });
      // Invalidate event cache to update attendee count
      queryClient.invalidateQueries({ queryKey: [`/api/events/${eventId}`] });
      setFormData({ firstName: "", lastName: "", email: "", phone: "" });
      setTicketQuantity(1);
      setDonationAmount("");
      setPromoCode("");
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Please try again or contact support.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.firstName || !formData.lastName || !formData.email) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Only require ticket type if the event has ticket types
    if (availableTickets.length > 0 && !selectedTicketType) {
      toast({
        title: "Select a Ticket",
        description: "Please select a ticket type to continue.",
        variant: "destructive",
      });
      return;
    }

    // Validate quantity
    const qty = ticketQuantity || 1;
    if (selectedTicket) {
      if (qty < selectedTicket.minPerOrder || qty > selectedTicket.maxPerOrder) {
        toast({
          title: "Invalid Quantity",
          description: `Please select between ${selectedTicket.minPerOrder} and ${selectedTicket.maxPerOrder} tickets.`,
          variant: "destructive",
        });
        return;
      }
      if (qty > (selectedTicket.quantity - selectedTicket.sold)) {
        toast({
          title: "Not Enough Tickets",
          description: `Only ${selectedTicket.quantity - selectedTicket.sold} tickets remaining.`,
          variant: "destructive",
        });
        return;
      }
    }

    registerMutation.mutate({
      ...formData,
      ticketTypeId: selectedTicketType || undefined,
      ticketCount: qty,
      donationAmount: donationAmount ? parseFloat(donationAmount) : 0,
      promoCode: promoCode || undefined,
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: event?.title,
          text: event?.description || "Check out this event!",
          url,
        });
      } catch (error) {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link Copied",
        description: "Event link copied to clipboard!",
      });
    }
  };

  if (eventLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading event...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Event Not Found</h2>
          <p className="text-muted-foreground">This event may have been removed or the link is incorrect.</p>
        </div>
      </div>
    );
  }

  const currencySymbol = {
    USD: "$",
    GBP: "£",
    EUR: "€",
    AED: "AED ",
  }[event.currency || "USD"] || "$";

  const availableTickets = ticketTypes.filter(t => t.isActive && t.sold < t.quantity);
  const selectedTicket = ticketTypes.find(t => t.id === selectedTicketType);
  
  // Calculate ticket price: use selected ticket type, or fall back to event base price if no ticket types exist
  const totalTicketPrice = selectedTicket 
    ? parseFloat(selectedTicket.price) * ticketQuantity 
    : availableTickets.length === 0 
      ? parseFloat(event.price) * ticketQuantity 
      : 0;
  
  const totalDonation = donationAmount ? parseFloat(donationAmount) : 0;
  const grandTotal = totalTicketPrice + totalDonation;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      {event.imageUrl && (
        <div className="relative h-96 overflow-hidden">
          <img
            src={event.imageUrl}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-8">
            <div className="max-w-4xl mx-auto">
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4" data-testid="text-event-title">
                {event.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-white/90">
                <Badge className="bg-white/20 text-white hover:bg-white/30">
                  {event.eventType.replace("-", " ").toUpperCase()}
                </Badge>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  {new Date(event.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  {event.time}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Event Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Event Details
                  <Button variant="outline" size="sm" onClick={handleShare} data-testid="button-share">
                    <Share2 className="h-4 w-4 mr-2" />
                    Share
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {event.location && (
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 mt-1 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Location</p>
                      <p className="text-muted-foreground">{event.location}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <Users className="h-5 w-5 mt-1 text-muted-foreground" />
                  <div>
                    <p className="font-medium">Capacity</p>
                    <p className="text-muted-foreground">
                      {event.attendeeCount} / {event.capacity} registered
                    </p>
                  </div>
                </div>

                {event.description && (
                  <div className="pt-4 border-t">
                    <h3 className="font-semibold mb-2">About This Event</h3>
                    <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Available Tickets */}
            {availableTickets.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Available Tickets</CardTitle>
                  <CardDescription>Choose your ticket type</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {availableTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                        selectedTicketType === ticket.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setSelectedTicketType(ticket.id)}
                      data-testid={`ticket-option-${ticket.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Ticket className="h-5 w-5" />
                            <h4 className="font-semibold">{ticket.name}</h4>
                          </div>
                          {ticket.description && (
                            <p className="text-sm text-muted-foreground mb-2">{ticket.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm">
                            <span className="text-muted-foreground">
                              {ticket.quantity - ticket.sold} available
                            </span>
                            {ticket.minPerOrder > 1 && (
                              <span className="text-muted-foreground">Min: {ticket.minPerOrder}</span>
                            )}
                            {ticket.maxPerOrder < 100 && (
                              <span className="text-muted-foreground">Max: {ticket.maxPerOrder}</span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold">
                            {parseFloat(ticket.price) === 0 ? (
                              "Free"
                            ) : (
                              <>
                                {currencySymbol}
                                {parseFloat(ticket.price).toFixed(2)}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Registration Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Register Now</CardTitle>
                <CardDescription>Secure your spot at this event</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Personal Information */}
                  <div className="space-y-2">
                    <Label htmlFor="firstName">
                      First Name <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="firstName"
                        required
                        placeholder="John"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        className="pl-9"
                        data-testid="input-first-name"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lastName">
                      Last Name <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="lastName"
                        required
                        placeholder="Doe"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="pl-9"
                        data-testid="input-last-name"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      Email <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        required
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="pl-9"
                        data-testid="input-email"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone (Optional)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="pl-9"
                        data-testid="input-phone"
                      />
                    </div>
                  </div>

                  {/* Ticket Selection */}
                  {availableTickets.length > 0 && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="quantity">Quantity</Label>
                        <Input
                          id="quantity"
                          type="number"
                          min={selectedTicket?.minPerOrder || 1}
                          max={Math.min(
                            selectedTicket?.maxPerOrder || 10,
                            selectedTicket ? selectedTicket.quantity - selectedTicket.sold : 999
                          )}
                          value={ticketQuantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            if (isNaN(val)) {
                              setTicketQuantity(selectedTicket?.minPerOrder || 1);
                            } else if (selectedTicket) {
                              const clamped = Math.max(
                                selectedTicket.minPerOrder,
                                Math.min(val, selectedTicket.maxPerOrder, selectedTicket.quantity - selectedTicket.sold)
                              );
                              setTicketQuantity(clamped);
                            } else {
                              setTicketQuantity(val);
                            }
                          }}
                          data-testid="input-quantity"
                        />
                        {selectedTicket && (
                          <p className="text-xs text-muted-foreground">
                            {selectedTicket.quantity - selectedTicket.sold} tickets remaining
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="promoCode">Promo Code (Optional)</Label>
                        <Input
                          id="promoCode"
                          placeholder="EARLYBIRD"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          data-testid="input-promo-code"
                        />
                      </div>
                    </>
                  )}

                  {/* Optional Donation */}
                  <div className="space-y-2">
                    <Label htmlFor="donation" className="flex items-center gap-2">
                      <Heart className="h-4 w-4" />
                      Add a Donation (Optional)
                    </Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="donation"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={donationAmount}
                        onChange={(e) => setDonationAmount(e.target.value)}
                        className="pl-9"
                        data-testid="input-donation"
                      />
                    </div>
                  </div>

                  {/* Total */}
                  {selectedTicket && (
                    <div className="pt-4 border-t space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Tickets ({ticketQuantity}x)</span>
                        <span>
                          {currencySymbol}
                          {totalTicketPrice.toFixed(2)}
                        </span>
                      </div>
                      {totalDonation > 0 && (
                        <div className="flex justify-between text-sm">
                          <span>Donation</span>
                          <span>
                            {currencySymbol}
                            {totalDonation.toFixed(2)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-lg pt-2 border-t">
                        <span>Total</span>
                        <span data-testid="text-total">
                          {currencySymbol}
                          {grandTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={registerMutation.isPending || (availableTickets.length > 0 && !selectedTicketType)}
                    data-testid="button-register"
                  >
                    {registerMutation.isPending ? "Processing..." : "Complete Registration"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
