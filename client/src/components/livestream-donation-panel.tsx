import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { DollarSign, Heart, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface DonationPanelProps {
  livestreamId: string;
  currency: string;
  recentDonations: Array<{
    donorName: string;
    amount: string;
    message: string;
    createdAt: string;
  }>;
}

export function LivestreamDonationPanel({ 
  livestreamId, 
  currency, 
  recentDonations 
}: DonationPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [showName, setShowName] = useState(true);
  const [showAmount, setShowAmount] = useState(true);

  const donationMutation = useMutation({
    mutationFn: async (data: {
      donorName: string;
      donorEmail: string;
      amount: string;
      message: string;
      showName: boolean;
      showAmount: boolean;
    }) => {
      return await apiRequest("POST", `/api/livestreams/${livestreamId}/donate`, data);
    },
    onSuccess: () => {
      toast({
        title: "Donation Received!",
        description: "Thank you for your generous support!",
      });
      // Reset form
      setDonorName("");
      setDonorEmail("");
      setAmount("");
      setMessage("");
      setShowForm(false);
      // Refresh livestream data
      queryClient.invalidateQueries({ queryKey: [`/api/livestreams/public/${livestreamId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Donation Failed",
        description: error.message || "Please try again later",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!donorName || !donorEmail || !amount) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid donation amount",
        variant: "destructive",
      });
      return;
    }

    donationMutation.mutate({
      donorName,
      donorEmail,
      amount: amountNum.toFixed(2),
      message,
      showName,
      showAmount,
    });
  };

  const quickAmounts = [25, 50, 100, 250];

  return (
    <div className="space-y-6">
      {/* Donation CTA */}
      {!showForm && (
        <Card className="bg-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              Support This Livestream
            </CardTitle>
            <CardDescription className="text-primary-foreground/80">
              Your donation helps make this possible
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full bg-background text-foreground hover:bg-background/90"
              size="lg"
              onClick={() => setShowForm(true)}
              data-testid="button-show-donation-form"
            >
              <DollarSign className="h-5 w-5 mr-2" />
              Donate Now
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Donation Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Make a Donation</CardTitle>
            <CardDescription>
              Support this livestream with your contribution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quick Amount Buttons */}
              <div>
                <Label>Quick Amount</Label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {quickAmounts.map((quickAmount) => (
                    <Button
                      key={quickAmount}
                      type="button"
                      variant={amount === quickAmount.toString() ? "default" : "outline"}
                      onClick={() => setAmount(quickAmount.toString())}
                      data-testid={`button-quick-amount-${quickAmount}`}
                    >
                      {currency} {quickAmount}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom Amount */}
              <div>
                <Label htmlFor="amount">Amount ({currency})</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Enter custom amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  data-testid="input-donation-amount"
                  required
                />
              </div>

              {/* Donor Name */}
              <div>
                <Label htmlFor="donorName">Your Name</Label>
                <Input
                  id="donorName"
                  type="text"
                  placeholder="John Doe"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  data-testid="input-donor-name"
                  required
                />
              </div>

              {/* Donor Email */}
              <div>
                <Label htmlFor="donorEmail">Email Address</Label>
                <Input
                  id="donorEmail"
                  type="email"
                  placeholder="john@example.com"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  data-testid="input-donor-email"
                  required
                />
              </div>

              {/* Message */}
              <div>
                <Label htmlFor="message">Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="Share your thoughts..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  data-testid="input-donation-message"
                  rows={3}
                />
              </div>

              {/* Privacy Options */}
              <div className="space-y-2 p-4 rounded-lg border bg-muted/50">
                <p className="text-sm font-medium">Privacy Settings</p>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="showName"
                    checked={showName}
                    onCheckedChange={(checked) => setShowName(checked as boolean)}
                    data-testid="checkbox-show-name"
                  />
                  <Label htmlFor="showName" className="text-sm font-normal cursor-pointer">
                    Show my name publicly
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="showAmount"
                    checked={showAmount}
                    onCheckedChange={(checked) => setShowAmount(checked as boolean)}
                    data-testid="checkbox-show-amount"
                  />
                  <Label htmlFor="showAmount" className="text-sm font-normal cursor-pointer">
                    Show donation amount publicly
                  </Label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowForm(false)}
                  disabled={donationMutation.isPending}
                  data-testid="button-cancel-donation"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={donationMutation.isPending}
                  data-testid="button-submit-donation"
                >
                  {donationMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Heart className="h-4 w-4 mr-2" />
                      Donate {amount ? `${currency} ${amount}` : ""}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Recent Donations Feed */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Donations</CardTitle>
          <CardDescription>
            Latest contributions from our supporters
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {recentDonations.length === 0 ? (
              <div className="text-center py-8">
                <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">
                  No donations yet. Be the first to give!
                </p>
              </div>
            ) : (
              recentDonations.map((donation, index) => (
                <div
                  key={index}
                  className="p-3 rounded-lg border bg-card hover-elevate"
                  data-testid={`donation-item-${index}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-medium" data-testid={`donation-name-${index}`}>
                      {donation.donorName}
                    </span>
                    {donation.amount !== "0" && (
                      <span className="font-bold text-primary" data-testid={`donation-amount-${index}`}>
                        {currency} {parseFloat(donation.amount).toFixed(2)}
                      </span>
                    )}
                  </div>
                  {donation.message && (
                    <p className="text-sm text-muted-foreground mb-1" data-testid={`donation-message-${index}`}>
                      "{donation.message}"
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(donation.createdAt), "p")}
                  </p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
